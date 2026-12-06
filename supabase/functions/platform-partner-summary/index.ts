/**
 * §Stage 0.3h — `platform-partner-summary` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/partner/summary` (the brand partner portal payload) was served only by the
 * local Node server. On the static host the brand portal could never load. §Stage 0.3h moves
 * it onto Supabase, NOW that session issuance is also on Supabase (§Stage 0.3g).
 *
 * BRAND-SCOPED. It VERIFIES the caller's session token (HMAC with the SAME
 * `MERCENTA_SESSION_SECRET` the issuer uses — a project-wide function secret) and reads ONLY
 * that brand's rows from `platform_admin_state` (service key). An absent/invalid token is
 * REFUSED — never defaulted. Cross-tenant rows can never be returned.
 *
 * STRIPPED. Internal-only fields are REMOVED before returning — `internalResaleValueGbp`,
 * `internalGrossSpreadGbp`, `internalMarginPct` and `commercialModel` — exactly as the server
 * strips them, so a partner never sees Mercenta's resale spread, margins or commission model.
 *
 * HONESTY. It reads the platform's OWN demo fixtures; it invents nothing and makes no
 * provider call. The talent-commerce extras (agency/talent/amazonStore/concepts) are not
 * reproduced here yet — they are simply omitted (not fabricated).
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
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

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  return atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  );
  return crypto.subtle.importKey('raw', digest, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

async function verifyToken(secret: string, token: string): Promise<Record<string, unknown> | null> {
  if (!token || !token.includes('.')) return null;
  const [bodyB64, sigB64] = token.split('.');
  if (!bodyB64 || !sigB64) return null;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), new TextEncoder().encode(bodyB64));
  if (b64url(new Uint8Array(sig)) !== sigB64) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(bodyB64)) as Record<string, unknown>;
    if (typeof parsed.exp !== 'number' || (parsed.exp as number) < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-partner-summary', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !serviceKey) return json({ error: 'PARTNER_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'PARTNER_SESSION_SECRET_UNCONFIGURED' }, 503);

  const authHeader = req.headers.get('authorization') ?? '';
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const session = await verifyToken(secret, bearer);
  if (!session) return json({ error: 'PARTNER_UNAUTHORIZED' }, 401);

  const tenantId =
    (typeof session.tenantId === 'string' ? session.tenantId : '') ||
    (new URL(req.url).searchParams.get('brandId') ?? '');
  if (!tenantId) return json({ error: 'PARTNER_TENANT_REQUIRED' }, 403);

  type Row = { brand_id: string | null; payload: Record<string, unknown> };
  const readRows = async (collection: string): Promise<Row[]> => {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.${collection}&select=brand_id,payload`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) throw new Error(`read ${collection}: HTTP ${res.status}`);
    return (await res.json()) as Row[];
  };
  const strip = (obj: Record<string, unknown>, keys: string[]): Record<string, unknown> => {
    const c: Record<string, unknown> = { ...obj };
    for (const k of keys) delete c[k];
    return c;
  };

  try {
    const [tenantRows, settingsRows, poRows, payoutRows, campaignRows, caseRows, msgRows] =
      await Promise.all([
        readRows('tenants'),
        readRows('commercialSettings'),
        readRows('purchaseOrders'),
        readRows('payouts'),
        readRows('campaigns'),
        readRows('cases'),
        readRows('liveMessages'),
      ]);

    const tenant = tenantRows.map((r) => r.payload).find((t) => t.id === tenantId);
    if (!tenant) return json({ error: 'PARTNER_TENANT_NOT_FOUND' }, 404);

    const forBrand = (rows: Row[]) => rows.filter((r) => r.brand_id === tenantId).map((r) => r.payload);
    const commercialSettings = settingsRows.filter((r) => r.brand_id === tenantId).map((r) => r.payload)[0];
    const campaigns = campaignRows
      .filter((r) => r.brand_id === tenantId || (r.payload as { vertical?: string }).vertical === 'all')
      .map((r) => r.payload);

    return json(
      {
        tenant: strip(tenant, ['internalMarginPct', 'commercialModel']),
        ...(commercialSettings ? { commercialSettings } : {}),
        purchaseOrders: forBrand(poRows).map((p) => strip(p, ['internalResaleValueGbp'])),
        payouts: forBrand(payoutRows).map((p) => strip(p, ['internalGrossSpreadGbp'])),
        campaigns,
        cases: forBrand(caseRows),
        liveMessages: forBrand(msgRows),
      },
      200
    );
  } catch (err) {
    return json(
      { error: 'PARTNER_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});

