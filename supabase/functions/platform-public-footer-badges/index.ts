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

/* §Stage 0.3u — the session check the admin scope needs (the public scope needs none). */
function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  return atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  );
  return crypto.subtle.importKey('raw', digest, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function verifyToken(secret: string, token: string): Promise<Record<string, any> | null> {
  if (!token || !token.includes('.')) return null;
  const [bodyB64, sigB64] = token.split('.');
  if (!bodyB64 || !sigB64) return null;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), new TextEncoder().encode(bodyB64));
  if (b64url(new Uint8Array(sig)) !== sigB64) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(bodyB64)) as Record<string, any>;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-public-footer-badges', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return json({ ok: false, error: 'BADGES_SERVICE_UNAVAILABLE' }, 503);

  // §Stage 0.3u — the ADMIN scope (`?scope=admin`): Super Admin only, returning ALL badges
  // (enabled AND disabled), exactly as the server's requireSuperAdmin route does.
  const isAdmin = (new URL(req.url).searchParams.get('scope') ?? '') === 'admin';

  try {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.footerBadges&select=payload`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) return json({ ok: false, error: 'BADGES_READ_FAILED', status: res.status }, 502);
    const rows = (await res.json()) as Array<{ payload?: Record<string, unknown> }>;

    if (isAdmin) {
      const secret = denoEnv('MERCENTA_SESSION_SECRET');
      if (!secret) return json({ ok: false, error: 'BADGES_SESSION_SECRET_UNCONFIGURED' }, 503);
      const authHeader = req.headers.get('authorization') ?? '';
      const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
      const session = await verifyToken(secret, bearer);
      if (!session) return json({ ok: false, error: 'BADGES_UNAUTHORIZED' }, 401);
      if (session.tier !== 'super_admin') {
        return json(
          { ok: false, error: 'SUPER_ADMIN_REQUIRED — Footer badges are restricted to Super Admin.' },
          403
        );
      }

      // §Stage 0.3v — REMOVE (one badge). The server's `deleteFooterBadge(id, actor)` deletes the
      // record and audits it; here the row is deleted, an audit row is written, and the ADMIN list
      // is returned (the same shape the server returns).
      if (req.method === 'DELETE') {
        const id = (new URL(req.url).searchParams.get('id') ?? '').trim();
        if (!id) return json({ ok: false, error: 'BADGE_ID_REQUIRED' }, 400);
        const exists = rows.some((r) => (r.payload as { id?: string } | undefined)?.id === id);
        if (!exists) return json({ ok: false, error: 'FOOTER_BADGE_NOT_FOUND' }, 404);

        const del = await fetch(
          `${url}/rest/v1/platform_admin_state?collection=eq.footerBadges&id=eq.${encodeURIComponent(id)}`,
          { method: 'DELETE', headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
        );
        if (!del.ok) return json({ ok: false, error: 'BADGE_DELETE_FAILED', status: del.status }, 500);

        await fetch(`${url}/rest/v1/platform_admin_state`, {
          method: 'POST',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify({
            collection: 'auditLog',
            id: `FOOTER_BADGE_DELETED-${id}-${Date.now()}`,
            brand_id: null,
            vertical: 'core',
            payload: {
              actorId: String(session.sub ?? ''),
              actorTier: session.tier,
              vertical: 'core',
              action: 'FOOTER_BADGE_DELETED',
              entityId: id,
              reason: `Deleted footer badge ${id}`,
              at: new Date().toISOString(),
            },
          }),
        });

        const remaining = rows
          .map((r) => r.payload)
          .filter((b): b is Record<string, unknown> => Boolean(b) && (b as { id?: string }).id !== id)
          .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0));
        return json({ ok: true, removedId: id, badges: remaining }, 200);
      }
    }

    const badges = rows
      .map((r) => r.payload)
      .filter(
        (b): b is Record<string, unknown> =>
          Boolean(b) && (isAdmin || (b as { enabled?: boolean }).enabled === true)
      )
      .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0));
    return json({ ok: true, badges }, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'BADGES_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});
