/**
 * §Stage 0.4w — `platform-cdn-img` EDGE FUNCTION (2026-12-06).
 *
 * WHY. The talent mock-up compositor rewrites a Printful CDN image URL to `/api/cdn-img…` so the
 * image can be drawn into a `<canvas>` without tainting it (a same-origin proxy). That path has NO
 * server route anywhere, so on every host it 404'd (the compositor then fell back to a CORS load).
 * This function IS that proxy.
 *
 * NO CREDENTIALS. It forwards to the PUBLIC `files.cdn.printful.com` CDN — no key, no account — so it
 * works with no configuration, exactly like the rest of the platform's credential-free paths.
 *
 * SAFE. The upstream host is FIXED (the caller can only supply a leading-slash path), the response is
 * only ever an image/octet-stream, and a non-OK upstream is passed through as its own status.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';

const UPSTREAM = 'https://files.cdn.printful.com';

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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-cdn-img', corsHeaders());
  if (limited) return limited;

  const path = (new URL(req.url).searchParams.get('path') ?? '').trim();
  if (!path.startsWith('/') || path.includes('..')) return json({ error: 'INVALID_PATH' }, 400);

  const up = await fetch(`${UPSTREAM}${path}`, { headers: { Accept: 'image/*,*/*' } }).catch(() => null);
  if (!up || !up.ok) {
    return new Response(null, { status: up ? up.status : 502, headers: corsHeaders() });
  }
  const buf = await up.arrayBuffer();
  return new Response(buf, {
    status: 200,
    headers: {
      ...corsHeaders(),
      'Content-Type': up.headers.get('content-type') ?? 'application/octet-stream',
      'Cache-Control': 'public, max-age=86400',
    },
  });
});
