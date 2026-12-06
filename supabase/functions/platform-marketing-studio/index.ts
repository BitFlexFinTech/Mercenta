/**
 * §Stage 0.3e — `platform-marketing-studio` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/marketing-studio` (social posts + email campaigns) was served only by
 * the local Node server (`server.ts` → `server/platformState.ts`, in-memory). On the static
 * host the call failed and the Marketing Studio screen errored. §Stage 0.3e moves that read
 * onto Supabase, mirroring the earlier platform functions.
 *
 * HOW IT IS SECURE. The rows live in `platform_admin_state` (RLS; no blanket allow-all), so
 * the browser publishable key CANNOT read them; this function reads with the SERVICE key.
 *
 * HONESTY. It returns exactly the platform's OWN demo fixtures (§Stage 0.3e seed) —
 * nothing invented; no provider call.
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
  const limited = rateLimitGuard(req, 'platform-marketing-studio', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    return json({ ok: false, error: 'MARKETING_SERVICE_UNAVAILABLE' }, 503);
  }

  // §Stage 0.4g SECURITY FIX — the server's route is requireAuth + requireAdmin, but THIS function
  // answered an UNAUTHENTICATED caller. The session is now REQUIRED and the caller must be an admin.
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!secret) return json({ ok: false, error: 'MARKETING_SESSION_SECRET_UNCONFIGURED' }, 503);
  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ ok: false, error: 'MARKETING_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json({ ok: false, error: 'ADMIN_REQUIRED — Marketing Studio is restricted to Mercenta admin staff.' }, 403);
  }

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

    const [socialPosts, emailCampaigns] = await Promise.all([
      read('socialPosts'),
      read('emailCampaigns'),
    ]);
    return json({ socialPosts, emailCampaigns }, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'MARKETING_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});
