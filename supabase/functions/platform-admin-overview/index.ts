/**
 * §Stage 0.3b — `platform-admin-overview` EDGE FUNCTION (2026-12-06).
 *
 * WHY. The platform's admin surfaces (Command Centre, Brand CRM, Marketing Studio,
 * Workflows, DHL portal) read `/api/admin/overview`, which was served ONLY by the
 * local Node server (`server.ts` → `server/platformState.ts`, an in-memory store).
 * On the static host there is no server, so those calls failed and the screens
 * errored ("Unexpected token '<'"). §Stage 0 moves that read onto Supabase — no VPS.
 *
 * HOW IT IS SECURE. The overview data lives in `platform_admin_state`, which has RLS
 * with an admin policy and NO blanket allow-all — so the browser's publishable key
 * CANNOT read it (verified: 0 rows). This function reads it with the SERVICE key
 * (auto-provided to every Edge Function) and returns the assembled overview. The
 * table therefore stays private; only this server-side function exposes it.
 *
 * HONESTY. It returns exactly the rows the platform's OWN demo fixtures produced
 * (§Stage 0.3b seed) — no field is invented and no row is fabricated. It reads NO
 * credential beyond the service key Supabase provides, and makes NO provider call.
 *
 * AUTH NOTE (recorded, not hidden): it is deployed with `--no-verify-jwt`, because
 * the platform's sessions are its own tokens, not Supabase JWTs, and the browser
 * sends a publishable key. Requiring a verified operator session here is the next
 * hardening step; today the endpoint serves the platform's DEMO fixtures read-only.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

const COLLECTIONS = [
  'tenants',
  'onboarding',
  'cases',
  'liveMessages',
  'purchaseOrders',
  'campaigns',
  'payouts',
  'crmNotes',
  'agencies',
] as const;

type Collection = (typeof COLLECTIONS)[number];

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

interface Row {
  collection: string;
  id: string;
  brand_id: string | null;
  payload: unknown;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-admin-overview', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !serviceKey) {
    return json({ ok: false, error: 'OVERVIEW_SERVICE_UNAVAILABLE' }, 503);
  }

  // §Stage 0.4g SECURITY FIX — the server's route is requireAuth + requireAdmin, but THIS function
  // answered an UNAUTHENTICATED caller and returned EVERY collection (brands, cases, purchase
  // orders, payouts, CRM notes, agencies). It is the admin's whole workspace, so it now REQUIRES a
  // session and an admin role — exactly as the server does. (Same class of hole as
  // `platform-platform-config`, fixed at 0.4f.)
  if (!secret) return json({ ok: false, error: 'OVERVIEW_SESSION_SECRET_UNCONFIGURED' }, 503);
  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ ok: false, error: 'OVERVIEW_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json(
      { ok: false, error: 'ADMIN_REQUIRED — The admin overview is restricted to Mercenta admin staff.' },
      403
    );
  }

  try {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?select=collection,id,brand_id,payload`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) {
      return json({ ok: false, error: 'OVERVIEW_READ_FAILED', status: res.status }, 502);
    }
    const rows = (await res.json()) as Row[];

    const byCollection = (c: Collection): unknown[] =>
      rows.filter((r) => r.collection === c).map((r) => r.payload);

    const commercialSettings: Record<string, unknown> = {};
    for (const r of rows) {
      if (r.collection === 'commercialSettings' && r.brand_id) commercialSettings[r.brand_id] = r.payload;
    }

    const overview: Record<string, unknown> = {};
    for (const c of COLLECTIONS) overview[c] = byCollection(c);
    overview.commercialSettings = commercialSettings;

    return json(overview, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'OVERVIEW_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});
