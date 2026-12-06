/**
 * §Stage 0.4d — `platform-admin-po-status` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/po/:poId/status` (moving a purchase order through its fulfilment statuses) was
 * served only by the local Node server.
 *
 * FAITHFUL. The five allowed statuses, the 404 PO_NOT_FOUND, the 400 INVALID_PO_STATUS and the
 * audit PO_STATUS_UPDATED are copied verbatim.
 *
 * AUTHORISED. Session REQUIRED (401 without); admin only (403 otherwise).
 *
 * NOTE: this is the FIRST function to import the shared `_shared/sessionAuth.ts` verifier instead of
 * copying it — see that module for the consolidation note.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
  });
}

const denoEnv = (key: string): string | undefined =>
  typeof Deno !== 'undefined' ? Deno.env.get(key) : undefined;

const PO_STATUSES = [
  'awaiting_confirmation',
  'acknowledged',
  'asn_queued',
  'dispatched',
  'received_fc',
];

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'platform-admin-po-status', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'PO_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'PO_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'PO_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json({ error: 'ADMIN_REQUIRED — PO management is restricted to Mercenta admin staff.' }, 403);
  }

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };

  const poId = (new URL(req.url).searchParams.get('poId') ?? '').trim();
  if (!poId) return json({ error: 'PO_ID_REQUIRED' }, 400);

  const rowsRes = await fetch(
    `${url}/rest/v1/platform_admin_state?select=id,payload&collection=eq.purchaseOrders`,
    { headers: h }
  );
  const rows = rowsRes.ok
    ? ((await rowsRes.json()) as Array<{ id?: string; payload?: Record<string, any> }>)
    : [];
  const found = rows.find((r) => r.payload?.id === poId);
  if (!found?.id || !found.payload) return json({ error: 'PO_NOT_FOUND' }, 404);

  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const status = body.status;
  if (!PO_STATUSES.includes(status)) return json({ error: 'INVALID_PO_STATUS' }, 400);

  /* §Stage 0.4q — annotate: TS drops an index signature when a Record is spread with a new
     property, so without this the audit block below cannot see the PO's own fields. Type-only. */
  const po: Record<string, any> = { ...found.payload, status };
  const ok = await fetch(
    `${url}/rest/v1/platform_admin_state?collection=eq.purchaseOrders&id=eq.${encodeURIComponent(found.id)}`,
    { method: 'PATCH', headers: h, body: JSON.stringify({ payload: po }) }
  ).then((r) => r.ok);
  if (!ok) return json({ error: 'PO_WRITE_FAILED' }, 500);

  await fetch(`${url}/rest/v1/platform_admin_state`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      collection: 'auditLog',
      id: `PO_STATUS_UPDATED-${po.poNumber}-${Date.now()}`,
      brand_id: po.brandId ?? null,
      vertical: po.vertical ?? 'core',
      payload: {
        actorId: String(session.sub ?? ''),
        actorTier: tier,
        vertical: po.vertical ?? 'core',
        brandId: po.brandId ?? null,
        action: 'PO_STATUS_UPDATED',
        entityId: po.poNumber,
        reason: `Updated ${po.poNumber} status to ${status}`,
        at: new Date().toISOString(),
      },
    }),
  });
  return json({ ok: true, po }, 200);
});
