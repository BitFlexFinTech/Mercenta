/**
 * §Stage 0.4a — `platform-admin-crm-notes` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/crm/:brandId/notes` (add) and `/api/admin/crm/notes/:noteId` (tick a task) were
 * served only by the local Node server; on the static host the admin's CRM note actions failed.
 *
 * FAITHFUL. The note shape, the type whitelist (`call`/`task`, else `note`), the author rule
 * (Super Admin vs Mercenta Ops), and the `completed: false` rule for a task are copied verbatim.
 * An AUDIT row is written on create — the business model requires every important event to be
 * audited (the old server did not audit a CRM note); that is a deliberate addition, stated plainly.
 *
 * AUTHORISED. Session REQUIRED (401 without); the caller must be an admin (403 otherwise).
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, PATCH, OPTIONS',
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

/* ── Handler ─────────────────────────────────────────────────────────────────────────── */

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST' && req.method !== 'PATCH') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'platform-admin-crm-notes', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'CRM_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'CRM_SESSION_SECRET_UNCONFIGURED' }, 503);

  const auth = req.headers.get('authorization') ?? '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const session = await verifyToken(secret, bearer);
  if (!session) return json({ error: 'CRM_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json({ error: 'ADMIN_REQUIRED — CRM notes are restricted to Mercenta admin staff.' }, 403);
  }

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };
  const rowsOf = async (collection: string): Promise<Record<string, any>[]> => {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?select=payload&collection=eq.${collection}`,
      { headers: h }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{ payload?: unknown }>;
    return rows
      .map((r) => r.payload)
      .filter((p): p is Record<string, any> => Boolean(p) && typeof p === 'object');
  };

  // ── CREATE ─────────────────────────────────────────────────────────────────────────
  if (req.method === 'POST') {
    const brandId = (new URL(req.url).searchParams.get('brandId') ?? '').trim();
    const tenants = await rowsOf('tenants');
    const tenant = tenants.find((t) => t.id === brandId);
    if (!tenant) return json({ error: 'TENANT_NOT_FOUND' }, 404);

    const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
    const text = typeof body.body === 'string' ? body.body.trim() : '';
    const type = body.type === 'call' || body.type === 'task' ? body.type : 'note';
    if (!text) return json({ error: 'NOTE_BODY_REQUIRED' }, 400);

    const note = {
      id: `crm-n-${Date.now()}`,
      brandId: tenant.id,
      author: session.role === 'Super Admin' ? 'Super Admin' : 'Mercenta Ops',
      type,
      body: text,
      ...(type === 'task' ? { completed: false } : {}),
      createdAt: new Date().toISOString(),
    };

    const ins = await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'crmNotes',
        id: note.id,
        brand_id: tenant.id,
        vertical: typeof tenant.vertical === 'string' ? tenant.vertical : 'core',
        payload: note,
      }),
    });
    if (!ins.ok) return json({ error: 'CRM_WRITE_FAILED', status: ins.status }, 500);
    await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'auditLog',
        id: `CRM_NOTE_CREATED-${note.id}-${Date.now()}`,
        brand_id: tenant.id,
        vertical: typeof tenant.vertical === 'string' ? tenant.vertical : 'core',
        payload: {
          actorId: String(session.sub ?? ''),
          actorTier: tier,
          vertical: typeof tenant.vertical === 'string' ? tenant.vertical : 'core',
          brandId: tenant.id,
          action: 'CRM_NOTE_CREATED',
          entityId: note.id,
          reason: `Created a ${type} on ${tenant.name}`,
          at: new Date().toISOString(),
        },
      }),
    });
    return json({ ok: true, note }, 200);
  }

  // ── TICK A TASK ────────────────────────────────────────────────────────────────────
  const noteId = (new URL(req.url).searchParams.get('id') ?? '').trim();
  if (!noteId) return json({ error: 'NOTE_ID_REQUIRED' }, 400);
  const notes = await rowsOf('crmNotes');
  const note = notes.find((n) => n.id === noteId);
  if (!note) return json({ error: 'NOTE_NOT_FOUND' }, 404);

  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const next: Record<string, any> = { ...note };
  if (typeof body.completed === 'boolean') next.completed = body.completed;

  const upd = await fetch(
    `${url}/rest/v1/platform_admin_state?collection=eq.crmNotes&id=eq.${encodeURIComponent(noteId)}`,
    { method: 'PATCH', headers: h, body: JSON.stringify({ payload: next }) }
  );
  if (!upd.ok) return json({ error: 'CRM_WRITE_FAILED', status: upd.status }, 500);
  return json({ ok: true, note: next }, 200);
});

