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
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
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
  const params = new URL(req.url).searchParams;

  /* ── action=update — the ADMIN write (the server's `PATCH /api/admin/appearance`). ────────────
     §Stage 0.4v: `requireAuth, requireAdmin` — an admin session is REQUIRED, and the shape must be
     exactly `rounded` or `circle`. It writes the one `appearanceConfig` row and an audit record. */
  if (params.get('action') === 'update') {
    if (!url || !serviceKey) return json({ error: 'APPEARANCE_SERVICE_UNAVAILABLE' }, 503);
    const secret = denoEnv('MERCENTA_SESSION_SECRET');
    if (!secret) return json({ error: 'APPEARANCE_SESSION_SECRET_UNCONFIGURED' }, 503);
    const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
    if (!session) return json({ error: 'APPEARANCE_UNAUTHORIZED' }, 401);
    const tier = String(session.tier ?? '');
    if (tier !== 'super_admin' && tier !== 'admin_staff') {
      return json(
        { error: 'ADMIN_REQUIRED — Appearance is restricted to Mercenta admin staff.' },
        403
      );
    }
    const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
    const requested = body.logoShape;
    if (requested !== 'rounded' && requested !== 'circle') {
      return json({ error: 'INVALID_LOGO_SHAPE — Must be "rounded" or "circle".' }, 400);
    }
    const h: Record<string, string> = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
    };
    const rowRes = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.appearanceConfig&select=id,payload&limit=1`,
      { headers: h }
    );
    const rows = rowRes.ok
      ? ((await rowRes.json()) as Array<{ id?: string; payload?: Record<string, any> }>)
      : [];
    const rowId = rows[0]?.id ?? 'main';
    const row: Record<string, any> = { ...(rows[0]?.payload ?? {}), ok: true, logoShape: requested };
    const writeOk = await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'appearanceConfig',
        id: rowId,
        brand_id: null,
        vertical: 'core',
        payload: row,
      }),
    }).then((r) => r.ok);
    if (!writeOk) return json({ error: 'APPEARANCE_WRITE_FAILED' }, 500);
    await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'auditLog',
        id: `APPEARANCE_LOGO_SHAPE_UPDATED-${requested}-${Date.now()}`,
        brand_id: null,
        vertical: 'core',
        payload: {
          actorId: String(session.sub ?? ''),
          /* The server hardcodes `actorTier: 'super_admin'` here — copied verbatim, not "fixed". */
          actorTier: 'super_admin',
          vertical: 'core',
          action: 'APPEARANCE_LOGO_SHAPE_UPDATED',
          entityId: requested,
          reason: `Updated global brand & agency logo shape to ${requested}`,
          at: new Date().toISOString(),
        },
      }),
    });
    return json({ ok: true, logoShape: requested }, 200);
  }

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
