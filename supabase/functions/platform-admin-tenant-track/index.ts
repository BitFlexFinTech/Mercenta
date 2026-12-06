/**
 * §Stage 0.4k — `platform-admin-tenant-track` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/tenants/:brandId/track` (switch a brand between direct shipment and Mercenta-run
 * local storage) was served only by the local Node server.
 *
 * FAITHFUL. The two allowed tracks, the derived `fulfilmentPathway` strings, the 404/400 conditions
 * and the audit action FULFILLMENT_TRACK_UPDATED are copied verbatim; the response is `{ ok, tenant }`.
 *
 * AUTHORISED. Session REQUIRED (401 without); admin only (403 otherwise).
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'PATCH, OPTIONS',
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

const TRACKS = ['direct_shipment', 'local_storage_weprep'];

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'PATCH') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'platform-admin-tenant-track', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'TENANT_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'TENANT_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'TENANT_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json({ error: 'ADMIN_REQUIRED — Brand settings are restricted to Mercenta admin staff.' }, 403);
  }

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };

  const brandId = (new URL(req.url).searchParams.get('brandId') ?? '').trim();
  if (!brandId) return json({ error: 'BRAND_ID_REQUIRED' }, 400);

  const rowsRes = await fetch(
    `${url}/rest/v1/platform_admin_state?select=id,payload&collection=eq.tenants`,
    { headers: h }
  );
  const rows = rowsRes.ok
    ? ((await rowsRes.json()) as Array<{ id?: string; payload?: Record<string, any> }>)
    : [];
  const found = rows.find((r) => r.payload?.id === brandId);
  if (!found?.id || !found.payload) return json({ error: 'TENANT_NOT_FOUND' }, 404);

  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const track = body.fulfillmentTrack;
  if (!TRACKS.includes(track)) return json({ error: 'INVALID_FULFILLMENT_TRACK' }, 400);

  /* §Stage 0.4q — annotate (see platform-admin-po-status): a spread drops the index signature, so
     the audit block below could not see the tenant's own fields. Type-only. */
  const tenant: Record<string, any> = {
    ...found.payload,
    fulfillmentTrack: track,
    fulfilmentPathway:
      track === 'direct_shipment'
        ? 'Direct Shipment (DHL Express → Amazon FC)'
        : 'Local Storage (WePrep Ipswich) — Mercenta Managed POs',
  };

  const ok = await fetch(
    `${url}/rest/v1/platform_admin_state?collection=eq.tenants&id=eq.${encodeURIComponent(found.id)}`,
    { method: 'PATCH', headers: h, body: JSON.stringify({ payload: tenant }) }
  ).then((r) => r.ok);
  if (!ok) return json({ error: 'TENANT_WRITE_FAILED' }, 500);

  await fetch(`${url}/rest/v1/platform_admin_state`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      collection: 'auditLog',
      id: `FULFILLMENT_TRACK_UPDATED-${tenant.id}-${Date.now()}`,
      brand_id: tenant.id,
      vertical: tenant.vertical ?? 'core',
      payload: {
        actorId: String(session.sub ?? ''),
        actorTier: tier,
        vertical: tenant.vertical ?? 'core',
        brandId: tenant.id,
        action: 'FULFILLMENT_TRACK_UPDATED',
        entityId: tenant.id,
        reason: `Set ${tenant.name} fulfillment track to ${track}`,
        at: new Date().toISOString(),
      },
    }),
  });
  return json({ ok: true, tenant }, 200);
});
