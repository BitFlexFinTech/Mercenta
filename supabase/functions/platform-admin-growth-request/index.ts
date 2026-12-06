/**
 * §Stage 0.4m — `platform-admin-growth-request` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/brands/:brandId/growth-request` (a brand, or an admin on its behalf, asks to have
 * a managed Amazon module activated) was served only by the local Node server.
 *
 * FAITHFUL. The note shape, the module default (`A+ Content Manager`), the generated message, the
 * author rule (an agency sees `Agency (<id>)`, otherwise the brand's own name), the `type: 'task'`
 * with `completed: false`, the audit `GROWTH_MODULE_REQUEST_SUBMITTED` and the **201** response
 * `{ ok, note }` are copied verbatim.
 *
 * AUTHORISED. Session REQUIRED (401 without) — this route is `requireAuth`, NOT admin-only: a brand
 * may request a module for ITSELF, and the tenant comes from the token, never from the caller.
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'platform-admin-growth-request', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'GROWTH_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'GROWTH_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'GROWTH_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };

  // A brand is PINNED to its own tenant (the token decides); an admin names the brand.
  const brandId =
    tier === 'brand'
      ? String(session.tenantId ?? '')
      : (new URL(req.url).searchParams.get('brandId') ?? '').trim();
  if (!brandId) {
    return tier === 'brand'
      ? json({ error: 'BRAND_TENANT_REQUIRED' }, 403)
      : json({ error: 'BRAND_ID_REQUIRED' }, 400);
  }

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

  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const moduleName = typeof body.module === 'string' ? body.module : 'A+ Content Manager';
  const message =
    typeof body.note === 'string' && body.note.trim()
      ? body.note.trim()
      : `${tenant.name} requested Managed activation / brief for ${moduleName}.`;

  const note = {
    id: `crm-gr-${Date.now()}`,
    brandId: tenant.id,
    author:
      tier === 'agency_admin' ? `Agency (${String(session.agencyId ?? '')})` : String(tenant.name ?? ''),
    type: 'task',
    body: `[Amazon Growth Request · ${moduleName}] ${message}`,
    completed: false,
    createdAt: new Date().toISOString(),
  };

  const ok = await fetch(`${url}/rest/v1/platform_admin_state`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      collection: 'crmNotes',
      id: note.id,
      brand_id: tenant.id,
      vertical: tenant.vertical ?? 'core',
      payload: note,
    }),
  }).then((r) => r.ok);
  if (!ok) return json({ error: 'GROWTH_WRITE_FAILED' }, 500);

  await fetch(`${url}/rest/v1/platform_admin_state`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      collection: 'auditLog',
      id: `GROWTH_MODULE_REQUEST_SUBMITTED-${note.id}-${Date.now()}`,
      brand_id: tenant.id,
      vertical: tenant.vertical ?? 'core',
      payload: {
        actorId: String(session.sub ?? ''),
        actorTier: tier,
        vertical: tenant.vertical ?? 'core',
        brandId: tenant.id,
        action: 'GROWTH_MODULE_REQUEST_SUBMITTED',
        entityId: note.id,
        reason: `${tenant.name} submitted request for ${moduleName}`,
        at: new Date().toISOString(),
      },
    }),
  });
  return json({ ok: true, note }, 201);
});
