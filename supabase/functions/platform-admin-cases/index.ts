/**
 * §Stage 0.4b — `platform-admin-cases` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/cases/:caseId/reply` and `/api/admin/cases/:caseId/status` were served only by
 * the local Node server; on the static host the admin's case actions failed.
 *
 * FAITHFUL. The reply rules (404 CASE_NOT_FOUND, 400 MESSAGE_BODY_REQUIRED, the sender name default,
 * `open` → `in_progress`, the updatedAt stamp) and the status rules (the four allowed values,
 * updatedAt) are copied verbatim, and each writes its audit row (CASE_REPLY_ADMIN /
 * CASE_STATUS_UPDATED).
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

const CASE_STATUSES = ['open', 'in_progress', 'escalated', 'resolved'];

/* ── Handler ─────────────────────────────────────────────────────────────────────────── */

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST' && req.method !== 'PATCH') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'platform-admin-cases', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'CASES_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'CASES_SESSION_SECRET_UNCONFIGURED' }, 503);

  const auth = req.headers.get('authorization') ?? '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const session = await verifyToken(secret, bearer);
  if (!session) return json({ error: 'CASES_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json({ error: 'ADMIN_REQUIRED — Case management is restricted to Mercenta admin staff.' }, 403);
  }

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };
  const caseRows = async (): Promise<Array<{ rowId: string; payload: Record<string, any> }>> => {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?select=id,payload&collection=eq.cases`,
      { headers: h }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{ id?: string; payload?: Record<string, any> }>;
    return rows
      .filter((r) => r.id && r.payload)
      .map((r) => ({ rowId: String(r.id), payload: r.payload as Record<string, any> }));
  };
  const writeAudit = async (target: Record<string, any>, action: string, reason: string) => {
    await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'auditLog',
        id: `${action}-${target.caseRef ?? target.id}-${Date.now()}`,
        brand_id: target.brandId ?? null,
        vertical: target.vertical ?? 'core',
        payload: {
          actorId: String(session.sub ?? ''),
          actorTier: tier,
          vertical: target.vertical ?? 'core',
          brandId: target.brandId ?? null,
          action,
          entityId: target.caseRef ?? target.id,
          reason,
          at: new Date().toISOString(),
        },
      }),
    });
  };

  const caseId = (new URL(req.url).searchParams.get('caseId') ?? '').trim();
  if (!caseId) return json({ error: 'CASE_ID_REQUIRED' }, 400);
  const found = (await caseRows()).find((c) => c.payload.id === caseId);
  if (!found) return json({ error: 'CASE_NOT_FOUND' }, 404);
  const target = { ...found.payload };
  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const now = new Date().toISOString();

  // ── REPLY (POST) ───────────────────────────────────────────────────────────────────
  if (req.method === 'POST') {
    const text = typeof body.body === 'string' ? body.body.trim() : '';
    if (!text) return json({ error: 'MESSAGE_BODY_REQUIRED' }, 400);
    const senderName =
      typeof body.senderName === 'string' && body.senderName.trim()
        ? body.senderName.trim()
        : 'Mercenta Operations';

    const messages = Array.isArray(target.messages) ? target.messages : [];
    messages.push({ id: `cm-${Date.now()}`, senderType: 'mercenta_ops', senderName, body: text, createdAt: now });
    target.messages = messages;
    if (target.status === 'open') target.status = 'in_progress';
    target.updatedAt = now;

    const ok = await patchCase(url, h, found.rowId, target);
    if (!ok) return json({ error: 'CASE_WRITE_FAILED' }, 500);
    await writeAudit(target, 'CASE_REPLY_ADMIN', `Ops replied to ${target.brandName} case ${target.caseRef}`);
    return json({ ok: true, item: target }, 200);
  }

  // ── STATUS (PATCH) ─────────────────────────────────────────────────────────────────
  const status = body.status;
  if (!CASE_STATUSES.includes(status)) return json({ error: 'INVALID_CASE_STATUS' }, 400);
  target.status = status;
  target.updatedAt = now;

  const ok = await patchCase(url, h, found.rowId, target);
  if (!ok) return json({ error: 'CASE_WRITE_FAILED' }, 500);
  await writeAudit(target, 'CASE_STATUS_UPDATED', `Updated ${target.caseRef} status to ${status}`);
  return json({ ok: true, item: target }, 200);
});

async function patchCase(
  url: string,
  h: Record<string, string>,
  rowId: string,
  payload: Record<string, any>
): Promise<boolean> {
  const res = await fetch(
    `${url}/rest/v1/platform_admin_state?collection=eq.cases&id=eq.${encodeURIComponent(rowId)}`,
    { method: 'PATCH', headers: h, body: JSON.stringify({ payload }) }
  );
  return res.ok;
}

