/**
 * §Stage 0.3c — `platform-dhl-shipments` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/dhl/shipments` was served only by the local Node server
 * (`server/dhlApiProxy.ts`, in-memory). On the static host there is no server, so the
 * Brand CRM and the My-DHL portal (which read booked shipments + pickups) errored.
 * §Stage 0.3c moves that read onto Supabase, mirroring `platform-admin-overview`.
 *
 * HOW IT IS SECURE. The rows live in `platform_admin_state`, which has RLS with no
 * blanket allow-all, so the browser's publishable key CANNOT read them. This function
 * reads them with the SERVICE key (auto-provided to every Edge Function).
 *
 * HONESTY. It returns exactly the platform's OWN demo fixtures (§Stage 0.3c seed) —
 * nothing is invented; it makes no provider call.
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
  const limited = rateLimitGuard(req, 'platform-dhl-shipments', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !serviceKey) {
    return json({ ok: false, error: 'DHL_SERVICE_UNAVAILABLE' }, 503);
  }

  // §Stage 0.4h SECURITY FIX (the last of the sweep, and the one that leaked MOST: it returned every
  // brand's shipments). The server's route is `requireAuth` WITH TENANT FILTERING — a brand sees ONLY
  // its own rows, an admin sees all. Both halves are enforced here.
  if (!secret) return json({ ok: false, error: 'DHL_SESSION_SECRET_UNCONFIGURED' }, 503);
  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ ok: false, error: 'DHL_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  const tenantId = String(session.tenantId ?? '');

  try {
    const read = async (collection: string): Promise<unknown[]> => {
      const res = await fetch(
        `${url}/rest/v1/platform_admin_state?collection=eq.${collection}&select=payload`,
        { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
      );
      if (!res.ok) throw new Error(`read ${collection} failed: HTTP ${res.status}`);
      const rows = (await res.json()) as { payload: unknown }[];
      return rows.map((r) => r.payload);
    };

    const [allShipments, allPickups] = await Promise.all([read('dhlShipments'), read('dhlPickups')]);
    const mine = (rows: unknown[]): unknown[] =>
      tier === 'brand'
        ? rows.filter((r) => (r as { brandId?: string } | null)?.brandId === tenantId)
        : rows;
    return json({ ok: true, shipments: mine(allShipments), pickups: mine(allPickups) }, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'DHL_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});
