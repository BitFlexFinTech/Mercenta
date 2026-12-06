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

/* §Stage 0.3w — the server's two safety filters, copied VERBATIM (server/footerBadgesSeed.ts),
   with Deno-safe base64 (Node's `Buffer` does not exist in an Edge Function). */
function toB64(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
function fromB64(s: string): string {
  return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
}

const DISALLOWED_SVG_PATTERN =
  /<\s*(script|foreignobject|iframe|object|embed|meta|link|base)\b|\son[a-z]+\s*=|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html/i;

type SanitizeResult = { ok: true; value?: string; error?: never } | { ok: false; error: string; value?: never };

function sanitizeBadgeLinkUrl(raw: unknown): SanitizeResult {
  if (raw === undefined || raw === null) return { ok: true, value: undefined };
  if (typeof raw !== 'string') return { ok: false, error: 'LINK_URL_MUST_BE_STRING' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (trimmed.length > 500) return { ok: false, error: 'LINK_URL_TOO_LONG' };
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return { ok: true, value: trimmed };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        ok: false,
        error: 'INVALID_LINK_PROTOCOL — Only https://, http://, or relative / URLs are permitted.',
      };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: 'INVALID_LINK_URL — Must be a valid https://, http://, or / path.' };
  }
}

function sanitizeBadgeArtwork(raw: unknown): SanitizeResult {
  if (raw === undefined || raw === null) return { ok: true, value: undefined };
  if (typeof raw !== 'string') return { ok: false, error: 'ARTWORK_MUST_BE_STRING' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (trimmed.length > 90_000) {
    return { ok: false, error: 'ARTWORK_TOO_LARGE — Maximum 90KB for inline SVG or data URI.' };
  }
  if (trimmed.startsWith('<svg') || trimmed.startsWith('<?xml')) {
    const svgStart = trimmed.indexOf('<svg');
    if (svgStart === -1 || !/<\/svg\s*>\s*$/i.test(trimmed)) {
      return { ok: false, error: 'INVALID_SVG_MARKUP — Must be a complete <svg>...</svg> element.' };
    }
    const svgSlice = trimmed.slice(svgStart);
    if (DISALLOWED_SVG_PATTERN.test(svgSlice)) {
      return {
        ok: false,
        error: 'UNSAFE_SVG_CONTENT — Scripts, foreignObject, and inline event handlers are prohibited.',
      };
    }
    return { ok: true, value: `data:image/svg+xml;base64,${toB64(svgSlice)}` };
  }
  if (trimmed.startsWith('data:')) {
    const allowedPrefix = /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i;
    if (!allowedPrefix.test(trimmed)) {
      return {
        ok: false,
        error: 'UNSUPPORTED_IMAGE_DATA_URI — Only base64 png, jpeg, webp, or svg+xml image data URIs are allowed.',
      };
    }
    if (/^data:image\/svg\+xml;base64,/i.test(trimmed)) {
      const decoded = fromB64(trimmed.split(',')[1] ?? '');
      if (DISALLOWED_SVG_PATTERN.test(decoded)) {
        return {
          ok: false,
          error: 'UNSAFE_SVG_CONTENT — Scripts, foreignObject, and inline event handlers are prohibited.',
        };
      }
    }
    return { ok: true, value: trimmed };
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return { ok: true, value: trimmed };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        ok: false,
        error: 'INVALID_ARTWORK_PROTOCOL — Use https://, http://, /, or an SVG/image upload.',
      };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: 'INVALID_ARTWORK_URL' };
  }
}

const VALID_BADGE_CATEGORIES = new Set(['partner_logo', 'uk_compliance']);
const VALID_BADGE_VARIANTS = new Set([
  'enterprise_nation', 'btn', 'sme_climate', 'race_to_zero', 'dhl_express',
  'companies_house', 'hmrc_vat', 'hmrc_awrs', 'custom',
]);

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

      // §Stage 0.3w — CREATE (one badge). The server's `createFooterBadge` semantics, verbatim:
      // the slug is derived from the title, the sortOrder is max+1, and the two safety filters run.
      // §Stage 0.3x FIX: this branch must EXCLUDE `?action=reorder` — otherwise a reorder POST
      // (whose body carries only `orderedIds`) was caught here and wrongly answered 400.
      if (
        req.method === 'POST' &&
        (new URL(req.url).searchParams.get('action') ?? '') !== 'reorder'
      ) {
        const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
        const category =
          typeof body.category === 'string' && VALID_BADGE_CATEGORIES.has(body.category)
            ? body.category
            : null;
        const artworkVariant =
          typeof body.artworkVariant === 'string' && VALID_BADGE_VARIANTS.has(body.artworkVariant)
            ? body.artworkVariant
            : 'custom';
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        const detail = typeof body.detail === 'string' ? body.detail.trim() : '';
        if (!category || !title || !detail) {
          return json({ ok: false, error: 'BADGE_CATEGORY_TITLE_AND_DETAIL_REQUIRED' }, 400);
        }
        const linkCheck = sanitizeBadgeLinkUrl(body.linkUrl);
        if (!linkCheck.ok) return json({ ok: false, error: linkCheck.error }, 400);
        const artCheck = sanitizeBadgeArtwork(body.customArtworkUrl);
        if (!artCheck.ok) return json({ ok: false, error: artCheck.error }, 400);

        const maxSort = rows.reduce(
          (m, r) => Math.max(m, Number((r.payload as { sortOrder?: number } | undefined)?.sortOrder ?? 0)),
          0
        );
        const baseSlug =
          title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'badge';
        const created: Record<string, unknown> = {
          id: `badge-${baseSlug}-${Date.now().toString(36)}`,
          slug: baseSlug,
          category,
          artworkVariant,
          title: title.slice(0, 120),
          detail: detail.slice(0, 180),
          ...(typeof body.subLabel === 'string' && body.subLabel.trim()
            ? { subLabel: body.subLabel.trim().slice(0, 120) }
            : {}),
          ...(typeof body.statusPill === 'string' && body.statusPill.trim()
            ? { statusPill: body.statusPill.trim().slice(0, 80) }
            : {}),
          ...(linkCheck.value ? { linkUrl: linkCheck.value } : {}),
          ...(artCheck.value ? { customArtworkUrl: artCheck.value } : {}),
          enabled: body.enabled !== false,
          sortOrder: maxSort + 1,
          updatedAt: new Date().toISOString(),
        };

        const ins = await fetch(`${url}/rest/v1/platform_admin_state`, {
          method: 'POST',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify({
            collection: 'footerBadges',
            id: created.id,
            brand_id: null,
            vertical: 'core',
            payload: created,
          }),
        });
        if (!ins.ok) return json({ ok: false, error: 'BADGE_WRITE_FAILED', status: ins.status }, 500);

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
            id: `FOOTER_BADGE_CREATED-${created.id}-${Date.now()}`,
            brand_id: null,
            vertical: 'core',
            payload: {
              actorId: String(session.sub ?? ''),
              actorTier: session.tier,
              vertical: 'core',
              action: 'FOOTER_BADGE_CREATED',
              entityId: created.id,
              reason: `Created footer badge "${created.title}" (${created.category}, enabled=${created.enabled})`,
              at: new Date().toISOString(),
            },
          }),
        });

        const all = [...rows.map((r) => r.payload), created]
          .filter((b): b is Record<string, unknown> => Boolean(b))
          .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0));
        return json({ ok: true, badge: created, badges: all }, 201);
      }

      // §Stage 0.3x — EDIT (one badge).
      const writeAudit = async (action: string, entityId: string, reason: string): Promise<void> => {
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
            id: `${action}-${entityId}-${Date.now()}`,
            brand_id: null,
            vertical: 'core',
            payload: {
              actorId: String(session.sub ?? ''),
              actorTier: session.tier,
              vertical: 'core',
              action,
              entityId,
              reason,
              at: new Date().toISOString(),
            },
          }),
        });
      };

      if (req.method === 'PATCH') {
        const id = (new URL(req.url).searchParams.get('id') ?? '').trim();
        if (!id) return json({ ok: false, error: 'BADGE_ID_REQUIRED' }, 400);
        const idx = rows.findIndex((r) => (r.payload as { id?: string } | undefined)?.id === id);
        if (idx === -1) return json({ ok: false, error: 'FOOTER_BADGE_NOT_FOUND' }, 404);
        const prev = rows[idx].payload as Record<string, unknown>;
        const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
        const next: Record<string, unknown> = { ...prev };

        if (body.category !== undefined) {
          if (typeof body.category !== 'string' || !VALID_BADGE_CATEGORIES.has(body.category)) {
            return json({ ok: false, error: 'INVALID_BADGE_CATEGORY' }, 400);
          }
          next.category = body.category;
        }
        if (body.artworkVariant !== undefined) {
          if (typeof body.artworkVariant !== 'string' || !VALID_BADGE_VARIANTS.has(body.artworkVariant)) {
            return json({ ok: false, error: 'INVALID_ARTWORK_VARIANT' }, 400);
          }
          next.artworkVariant = body.artworkVariant;
        }
        if (body.title !== undefined) {
          const clean = typeof body.title === 'string' ? body.title.trim() : '';
          if (!clean) return json({ ok: false, error: 'BADGE_TITLE_CANNOT_BE_EMPTY' }, 400);
          next.title = clean.slice(0, 120);
        }
        if (body.detail !== undefined) {
          const clean = typeof body.detail === 'string' ? body.detail.trim() : '';
          if (!clean) return json({ ok: false, error: 'BADGE_DETAIL_CANNOT_BE_EMPTY' }, 400);
          next.detail = clean.slice(0, 180);
        }
        if (body.subLabel !== undefined) {
          const v = typeof body.subLabel === 'string' ? body.subLabel.trim().slice(0, 120) : '';
          if (v) next.subLabel = v;
          else delete next.subLabel;
        }
        if (body.statusPill !== undefined) {
          const v = typeof body.statusPill === 'string' ? body.statusPill.trim().slice(0, 80) : '';
          if (v) next.statusPill = v;
          else delete next.statusPill;
        }
        if (body.linkUrl !== undefined) {
          const c = sanitizeBadgeLinkUrl(body.linkUrl);
          if (!c.ok) return json({ ok: false, error: c.error }, 400);
          if (c.value) next.linkUrl = c.value;
          else delete next.linkUrl;
        }
        if (body.customArtworkUrl !== undefined) {
          const c = sanitizeBadgeArtwork(body.customArtworkUrl);
          if (!c.ok) return json({ ok: false, error: c.error }, 400);
          if (c.value) next.customArtworkUrl = c.value;
          else delete next.customArtworkUrl;
        }
        if (body.enabled !== undefined) next.enabled = Boolean(body.enabled);
        next.updatedAt = new Date().toISOString();

        const upd = await fetch(
          `${url}/rest/v1/platform_admin_state?collection=eq.footerBadges&id=eq.${encodeURIComponent(id)}`,
          {
            method: 'PATCH',
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ payload: next }),
          }
        );
        if (!upd.ok) return json({ ok: false, error: 'BADGE_WRITE_FAILED', status: upd.status }, 500);
        await writeAudit('FOOTER_BADGE_UPDATED', id, `Updated footer badge "${next.title}"`);

        const all = rows
          .map((r) =>
            (r.payload as { id?: string }).id === id ? next : (r.payload as Record<string, unknown>)
          )
          .filter((b): b is Record<string, unknown> => Boolean(b))
          .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0));
        return json({ ok: true, badge: next, badges: all }, 200);
      }

      // §Stage 0.3x — REORDER. `reorderFooterBadges` semantics verbatim: ids take 1..n, the rest
      // keep their order after them, and every badge is re-stamped with a new sortOrder.
      if (req.method === 'POST' && (new URL(req.url).searchParams.get('action') ?? '') === 'reorder') {
        const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
        const orderedIds = Array.isArray(body.orderedIds)
          ? body.orderedIds.map((x) => String(x).trim()).filter(Boolean)
          : [];
        if (orderedIds.length === 0) {
          return json({ ok: false, error: 'ORDERED_IDS_ARRAY_REQUIRED' }, 400);
        }

        const orderMap = new Map<string, number>();
        orderedIds.forEach((oid, i) => {
          if (!orderMap.has(oid)) orderMap.set(oid, i + 1);
        });
        let tail = orderedIds.length + 1;
        const sorted = rows
          .map((r) => r.payload as Record<string, unknown>)
          .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0));
        const nowIso = new Date().toISOString();
        for (const badge of sorted) {
          badge.sortOrder = orderMap.get(String(badge.id)) ?? tail++;
          badge.updatedAt = nowIso;
        }

        const wrote = await fetch(`${url}/rest/v1/platform_admin_state`, {
          method: 'POST',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(
            sorted.map((b) => ({
              collection: 'footerBadges',
              id: b.id,
              brand_id: null,
              vertical: 'core',
              payload: b,
            }))
          ),
        });
        if (!wrote.ok) return json({ ok: false, error: 'BADGE_WRITE_FAILED', status: wrote.status }, 500);
        await writeAudit('FOOTER_BADGES_REORDERED', 'footer-trust-strip', `Reordered ${sorted.length} footer badges`);
        return json({ ok: true, badges: sorted }, 200);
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
