/**
 * §Stage 0.3l — `platform-spapi-governance` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/spapi/governance` (GET) was served only by the local Node server
 * (`server.ts` → `server/platformState.ts` + `server/spapiVault.ts`, in-memory). On the static
 * host the SP-API governance screen could not load. §Stage 0.3l moves that read onto Supabase.
 *
 * HOW IT IS SECURE. The rows live in `platform_admin_state` (RLS; no blanket allow-all), so the
 * browser publishable key CANNOT read them; this function reads with the SERVICE key.
 *
 * SINGLE SOURCE. `asinOwnership` is DERIVED here from the already-seeded `tenants` — it is not
 * stored a second time.
 *
 * HONESTY. It returns the platform's OWN fixtures (the vault summary is the STATUS shape only —
 * key version, algorithm, per-provider `configured` flags — never a secret VALUE); it makes no
 * provider call.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-spapi-governance', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return json({ error: 'GOVERNANCE_SERVICE_UNAVAILABLE' }, 503);

  const read = async (collection: string): Promise<Record<string, unknown>[]> => {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.${collection}&select=payload`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) throw new Error(`read ${collection}: HTTP ${res.status}`);
    return ((await res.json()) as { payload: Record<string, unknown> }[]).map((r) => r.payload);
  };

  // §Stage 0.4g SECURITY FIX — the server's route is requireAuth + requireAdmin, but THIS function
  // answered an UNAUTHENTICATED caller. The session is now REQUIRED and the caller must be an admin.
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!secret) return json({ ok: false, error: 'GOVERNANCE_SESSION_SECRET_UNCONFIGURED' }, 503);
  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ ok: false, error: 'GOVERNANCE_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json({ ok: false, error: 'ADMIN_REQUIRED — SP-API governance is restricted to Mercenta admin staff.' }, 403);
  }
  try {
    const [vault, staffAccess, securityIncidents, vulnerabilities, piiBuffer, auditLog, tenants] =
      await Promise.all([
        read('spapiVaultSummary'),
        read('spapiStaffAccess'),
        read('spapiSecurityIncidents'),
        read('spapiVulnerabilities'),
        read('spapiPiiBuffer'),
        read('spapiAuditLog'),
        read('tenants'),
      ]);

    return json(
      {
        vault: vault[0] ?? {},
        staffAccess,
        securityIncidents,
        vulnerabilities,
        directFulfillmentPiiBuffer: piiBuffer,
        auditLog,
        asinOwnership: tenants.map((t) => ({
          brandId: t.id,
          brandName: t.name,
          vertical: t.vertical,
          vendorCode: t.vendorCode,
          asins: t.ownedAsins,
        })),
      },
      200
    );
  } catch (err) {
    return json(
      { error: 'GOVERNANCE_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }


});
