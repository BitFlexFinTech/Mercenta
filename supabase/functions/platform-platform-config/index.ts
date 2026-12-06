/**
 * §Stage 0.3f — `platform-platform-config` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/platform-config` (GET) was served only by the local Node server
 * (`server.ts` → `server/platformState.ts`, in-memory). On the static host the call failed
 * and the SP-API governance screen errored. §Stage 0.3f moves that read onto Supabase.
 *
 * HOW IT IS SECURE. The row lives in `platform_admin_state` (RLS; no blanket allow-all), so
 * the browser publishable key CANNOT read it; this function reads with the SERVICE key.
 *
 * SECRETS: the stored payload contains ONLY what the endpoint returns (clientId, region,
 * configured) — never `clientSecret` or `refreshToken`. Nothing sensitive is exposed.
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-platform-config', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    return json({ ok: false, error: 'CONFIG_SERVICE_UNAVAILABLE' }, 503);
  }

  try {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.platformConfig&select=payload&limit=1`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) {
      return json({ ok: false, error: 'CONFIG_READ_FAILED', status: res.status }, 502);
    }
    const rows = (await res.json()) as { payload: unknown }[];
    if (!rows.length) return json({ ok: false, error: 'CONFIG_MISSING' }, 404);
    return json(rows[0].payload, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'CONFIG_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});
