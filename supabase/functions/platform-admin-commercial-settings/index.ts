/**
 * §Stage 0.4l — `platform-admin-commercial-settings` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/brands/:brandId/commercial-settings` (a brand's service mode — managed vs
 * self-service — its Brand Registry status, and which Amazon modules are enabled) was served only by
 * the local Node server.
 *
 * FAITHFUL. `updateCommercialSettings` semantics are copied verbatim: an unknown brand is a 404; every
 * field keeps its previous value when the patch omits it; a brand with NO stored settings starts from
 * the server's own defaults; the audit action and its exact reason string are reproduced. The
 * response is `{ ok, commercialSettings }`.
 *
 * AUTHORISED. Session REQUIRED (401 without); admin only (403 otherwise) — matching the server's
 * `requireAuth` + `requireAdmin` on this route.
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

/** The server's defaults for a brand with no stored commercial settings. */
const DEFAULTS = {
  serviceMode: 'managed',
  brandRegistryStatus: 'verified',
  modules: { vineEnabled: true, aPlusEnabled: false, marketingPackagesEnabled: true },
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'PATCH') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'platform-admin-commercial-settings', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'SETTINGS_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'SETTINGS_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'SETTINGS_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json({ error: 'ADMIN_REQUIRED — Brand commercial settings are restricted to admin staff.' }, 403);
  }

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };

  const brandId = (new URL(req.url).searchParams.get('brandId') ?? '').trim();
  if (!brandId) return json({ error: 'BRAND_ID_REQUIRED' }, 400);

  const tenantsRes = await fetch(
    `${url}/rest/v1/platform_admin_state?select=payload&collection=eq.tenants`,
    { headers: h }
  );
  const tenants = tenantsRes.ok
    ? ((await tenantsRes.json()) as Array<{ payload?: Record<string, any> }>)
        .map((r) => r.payload)
        .filter((p): p is Record<string, any> => Boolean(p))
    : [];
  const tenant = tenants.find((t) => t.id === brandId);
  if (!tenant) return json({ error: 'BRAND_TENANT_NOT_FOUND' }, 404);

  const settingsRes = await fetch(
    `${url}/rest/v1/platform_admin_state?select=id,payload&collection=eq.commercialSettings`,
    { headers: h }
  );
  const rows = settingsRes.ok
    ? ((await settingsRes.json()) as Array<{ id?: string; payload?: Record<string, any> }>)
    : [];
  const existing = rows.find((r) => r.payload?.brandId === brandId);
  const current = existing?.payload ?? { brandId, ...DEFAULTS };

  const patch = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const updated = {
    brandId,
    serviceMode: patch.serviceMode ?? current.serviceMode,
    brandRegistryStatus: patch.brandRegistryStatus ?? current.brandRegistryStatus,
    modules: {
      vineEnabled: patch.modules?.vineEnabled ?? current.modules?.vineEnabled ?? DEFAULTS.modules.vineEnabled,
      aPlusEnabled: patch.modules?.aPlusEnabled ?? current.modules?.aPlusEnabled ?? DEFAULTS.modules.aPlusEnabled,
      marketingPackagesEnabled:
        patch.modules?.marketingPackagesEnabled ??
        current.modules?.marketingPackagesEnabled ??
        DEFAULTS.modules.marketingPackagesEnabled,
    },
  };

  const ok = await fetch(`${url}/rest/v1/platform_admin_state`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      collection: 'commercialSettings',
      id: existing?.id ?? brandId,
      brand_id: brandId,
      vertical: tenant.vertical ?? 'core',
      payload: updated,
    }),
  }).then((r) => r.ok);
  if (!ok) return json({ error: 'SETTINGS_WRITE_FAILED' }, 500);

  await fetch(`${url}/rest/v1/platform_admin_state`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      collection: 'auditLog',
      id: `BRAND_COMMERCIAL_TIER_UPDATED-${brandId}-${Date.now()}`,
      brand_id: brandId,
      vertical: tenant.vertical ?? 'core',
      payload: {
        actorId: String(session.sub ?? ''),
        actorTier: tier,
        vertical: tenant.vertical ?? 'core',
        brandId,
        action: 'BRAND_COMMERCIAL_TIER_UPDATED',
        entityId: brandId,
        reason: `Set ${tenant.name} mode=${updated.serviceMode}, vine=${updated.modules.vineEnabled}, aPlus=${updated.modules.aPlusEnabled}, packages=${updated.modules.marketingPackagesEnabled}`,
        at: new Date().toISOString(),
      },
    }),
  });
  return json({ ok: true, commercialSettings: updated }, 200);
});
