/**
 * §Stage 0.3n — `platform-appearance` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/appearance` (GET, PUBLIC) was served only by the local Node server. On the static
 * host it fell back to a default shape. §Stage 0.3n moves that read onto Supabase.
 *
 * PUBLIC BY DESIGN (matching the server): the endpoint carries NO auth — it returns only the
 * non-sensitive logo-shape preference, so no session is required. The row lives in the
 * RLS-protected `platform_admin_state`; this function reads it with the SERVICE key.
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
  const limited = rateLimitGuard(req, 'platform-appearance', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return json({ ok: true, logoShape: 'rounded' }, 200);

  try {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.appearanceConfig&select=payload&limit=1`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) return json({ ok: true, logoShape: 'rounded' }, 200);
    const rows = (await res.json()) as { payload: { logoShape?: string } }[];
    return json(rows[0]?.payload ?? { ok: true, logoShape: 'rounded' }, 200);
  } catch {
    return json({ ok: true, logoShape: 'rounded' }, 200);
  }
});
