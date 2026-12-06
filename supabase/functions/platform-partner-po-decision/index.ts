/**
 * §Stage 0.4p — `platform-partner-po-decision` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/partner/po/:poId/acknowledge` (a brand says "I have seen this PO") and
 * `/api/partner/po/:poId/decision` (a brand accepts or rejects it) were served only by the local
 * Node server. This is the BUSINESS CORE: the brand's decision is an INSTRUCTION routed on via
 * Mercenta.
 *
 * FAITHFUL. `mode=acknowledge` or `mode=decision` selects the path. Copied verbatim: the guard
 * order, the two DIFFERENT cross-tenant behaviours, the two `local_storage_weprep` refusals with
 * their own wording, the resulting status, all four audit actions with their exact reasons, the
 * fail-safe decision default (`'reject'` and nothing else means accept), and the 200
 * `{ ok, po }` whose `po` is SANITIZED — the browser never receives `internalResaleValueGbp` or
 * buyer PII.
 *
 * AUTHORISED. Session REQUIRED (401 without). A brand is PINNED to its own tenant from the TOKEN:
 * naming another brand is refused AND audited (mirrors `resolvePinnedTenant`); an admin names the
 * brand.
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

/** The partner-safe ALLOW-LIST — copied from `platformState.sanitizePoForPartner`. The internal
 *  resale value and any buyer PII are OMITTED. Never add a field here without the server adding it. */
function sanitizePoForPartner(po: Record<string, any>): Record<string, any> {
  return {
    id: po.id,
    poNumber: po.poNumber,
    brandId: po.brandId,
    brandName: po.brandName,
    vertical: po.vertical,
    vendorCode: po.vendorCode,
    asin: po.asin,
    sku: po.sku,
    productTitle: po.productTitle,
    amazonFcCode: po.amazonFcCode,
    unitsRequested: po.unitsRequested,
    partnerPayoutValueGbp: po.partnerPayoutValueGbp,
    deliveryWindowEnd: po.deliveryWindowEnd,
    fulfilmentPathway: po.fulfilmentPathway,
    status: po.status,
  };
}

const denoEnv = (key: string): string | undefined =>
  typeof Deno !== 'undefined' ? Deno.env.get(key) : undefined;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'platform-partner-po-decision', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'PO_DECISION_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'PO_DECISION_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'PO_DECISION_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };
  const params = new URL(req.url).searchParams;
  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const poId = (params.get('poId') ?? '').trim();
  const mode = params.get('mode') === 'decision' ? 'decision' : 'acknowledge';

  const appendAudit = (row: Record<string, any>) =>
    fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'auditLog',
        id: `${row.action}-${row.entityId}-${Date.now()}`,
        brand_id: row.brandId ?? null,
        vertical: row.vertical ?? 'core',
        payload: { ...row, at: new Date().toISOString() },
      }),
    });

  // ── Tenancy: a brand is PINNED to its own tenant (the token decides), an admin names the brand.
  // Mirrors `resolvePinnedTenant`: for a brand, naming another brand is refused AND audited.
  let pinnedTenantId = '';
  if (tier === 'brand') {
    const requestedBrand =
      (params.get('brandId') ?? '') ||
      (typeof body.brandId === 'string' ? body.brandId : '') ||
      String(session.tenantId ?? '');
    if (!session.tenantId || requestedBrand !== session.tenantId) {
      await appendAudit({
        actorId: String(session.sub ?? ''),
        actorTier: tier,
        vertical: String(session.operatingVertical ?? 'core'),
        brandId: String(session.tenantId ?? ''),
        action: 'CROSS_TENANT_BLOCKED',
        entityId: String(requestedBrand || 'unknown'),
        reason: `Partner "${String(session.tenantId ?? '')}" attempted cross-tenant read/mutation for "${String(requestedBrand)}"`,
      });
      return json(
        { error: 'CROSS_TENANT_BLOCKED — Access is strictly pinned to your authenticated tenant.' },
        403
      );
    }
    pinnedTenantId = String(session.tenantId);
  } else {
    pinnedTenantId = (
      (params.get('brandId') ?? '') ||
      (typeof body.brandId === 'string' ? body.brandId : '')
    ).trim();
    if (!pinnedTenantId) return json({ error: 'BRAND_ID_REQUIRED' }, 400);
  }

  // ── The PO must exist.
  const poRes = await fetch(
    `${url}/rest/v1/platform_admin_state?select=payload&collection=eq.purchaseOrders&id=eq.${encodeURIComponent(poId)}&limit=1`,
    { headers: h }
  );
  const poRows = poRes.ok ? ((await poRes.json()) as Array<{ payload?: Record<string, any> }>) : [];
  const po = poRows[0]?.payload;
  if (!po) return json({ error: 'PO_NOT_FOUND' }, 404);

  // ── Cross-tenant. NOTE THE DIFFERENCE, copied deliberately: ACKNOWLEDGE audited the attempt,
  // DECISION did NOT (a plain refusal). Do not "unify" these.
  if (po.brandId !== pinnedTenantId) {
    if (mode === 'acknowledge') {
      await appendAudit({
        actorId: String(session.sub ?? ''),
        actorTier: tier,
        vertical: String(session.operatingVertical ?? 'core'),
        brandId: pinnedTenantId,
        action: 'CROSS_TENANT_BLOCKED',
        entityId: po.poNumber,
        reason: `Partner "${pinnedTenantId}" attempted to acknowledge PO belonging to "${po.brandId}"`,
      });
    }
    return json({ error: 'CROSS_TENANT_BLOCKED' }, 403);
  }

  // ── WePrep (Local Storage) brands never self-manage POs — Mercenta does.
  const tRes = await fetch(
    `${url}/rest/v1/platform_admin_state?select=payload&collection=eq.tenants&id=eq.${encodeURIComponent(pinnedTenantId)}&limit=1`,
    { headers: h }
  );
  const tRows = tRes.ok ? ((await tRes.json()) as Array<{ payload?: Record<string, any> }>) : [];
  if (tRows[0]?.payload?.fulfillmentTrack === 'local_storage_weprep') {
    return json(
      {
        error:
          mode === 'acknowledge'
            ? 'PO_MANAGED_BY_MERCENTA — Purchase Orders under Local Storage (WePrep) are managed directly by Mercenta.'
            : 'PO_MANAGED_BY_MERCENTA — Purchase Orders for Local Storage (WePrep) brands are accepted and dispatched by Mercenta.',
      },
      403
    );
  }

  // ── The write. `decision`: only the exact string `reject` is a rejection — everything else
  // accepts (the server's fail-safe, preserved).
  let action = 'PARTNER_PO_ACKNOWLEDGED';
  let reason = `${po.brandName} acknowledged non-PII PO ${po.poNumber} for ASIN ${po.asin}`;
  if (mode === 'decision') {
    const reject = body.decision === 'reject';
    po.status = reject ? 'rejected' : 'acknowledged';
    action = reject ? 'PARTNER_PO_REJECTED' : 'PARTNER_PO_ACCEPTED';
    reason = `${po.brandName} ${reject ? 'reject' : 'accept'}ed PO ${po.poNumber} (Direct Shipment)`;
  } else {
    po.status = 'acknowledged';
  }

  const writeOk = await fetch(`${url}/rest/v1/platform_admin_state`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      collection: 'purchaseOrders',
      id: po.id,
      brand_id: po.brandId,
      vertical: po.vertical ?? 'core',
      payload: po,
    }),
  }).then((r) => r.ok);
  if (!writeOk) return json({ error: 'PO_WRITE_FAILED' }, 500);

  await appendAudit({
    actorId: String(session.sub ?? ''),
    actorTier: tier,
    vertical: po.vertical,
    brandId: po.brandId,
    action,
    entityId: po.poNumber,
    reason,
  });

  return json({ ok: true, po: sanitizePoForPartner(po) }, 200);
});
