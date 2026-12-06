/**
 * §Stage 0.3s — `platform-public-footer-badges` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/public/footer-badges` (the trust badges in the site footer: partner logos + UK
 * compliance marks) was served only by the local Node server, whose list lives in
 * `server/footerBadgesSeed.ts`. On the static host the footer badges failed to load.
 *
 * PUBLIC BY DESIGN — matching the server, which serves this route with NO auth. The badges are
 * public marketing artwork and carry no tenant or personal data. The rows are seeded by
 * `039_seed_footer_badges.sql`, which is GENERATED from that same platform seed, so the two cannot
 * drift (03-single-source-of-truth).
 *
 * SAME RULE AS THE SERVER: only `enabled` badges, ordered by `sortOrder`.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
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
  const limited = rateLimitGuard(req, 'platform-public-footer-badges', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return json({ ok: false, error: 'BADGES_SERVICE_UNAVAILABLE' }, 503);

  try {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.footerBadges&select=payload`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) return json({ ok: false, error: 'BADGES_READ_FAILED', status: res.status }, 502);
    const rows = (await res.json()) as Array<{ payload?: Record<string, unknown> }>;
    const badges = rows
      .map((r) => r.payload)
      .filter((b): b is Record<string, unknown> => Boolean(b) && (b as { enabled?: boolean }).enabled === true)
      .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0));
    return json({ ok: true, badges }, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'BADGES_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});
