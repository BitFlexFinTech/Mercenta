/**
 * §Stage 0.4c — `platform-admin-messaging` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/messages` (admin → brand live message) and `/api/admin/onboarding/:id/stage`
 * (move an onboarding application through its stages) were served only by the local Node server.
 *
 * FAITHFUL. The message shape (id `msg-u-…`, senderType mercenta_ops, the sender-name rule
 * "Super Admin — Mercenta" vs "Mercenta Ops"), the tenant+body requirement (400
 * VALID_TENANT_AND_BODY_REQUIRED) and the audit action LIVE_MESSAGE_SENT are copied verbatim; the
 * onboarding stage whitelist (5 values, 400 INVALID_ONBOARDING_STAGE, 404 ONBOARDING_NOT_FOUND) too.
 *
 * AUTHORISED. Session REQUIRED (401 without); admin only (403 otherwise).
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

const ONBOARDING_STAGES = ['applied', 'commercial_review', 'compliance_gate', 'catalog_ready', 'live'];

/* ── Handler ─────────────────────────────────────────────────────────────────────────── */

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST' && req.method !== 'PATCH') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'platform-admin-messaging', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'MESSAGING_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'MESSAGING_SESSION_SECRET_UNCONFIGURED' }, 503);

  const auth = req.headers.get('authorization') ?? '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const session = await verifyToken(secret, bearer);
  if (!session) return json({ error: 'MESSAGING_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json({ error: 'ADMIN_REQUIRED — Messaging is restricted to Mercenta admin staff.' }, 403);
  }

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };
  const payloads = async (collection: string): Promise<Record<string, any>[]> => {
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
  const writeAudit = async (
    vertical: string,
    brandId: string | null,
    action: string,
    entityId: string,
    reason: string
  ) => {
    await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'auditLog',
        id: `${action}-${entityId}-${Date.now()}`,
        brand_id: brandId,
        vertical,
        payload: {
          actorId: String(session.sub ?? ''),
          actorTier: tier,
          vertical,
          brandId,
          action,
          entityId,
          reason,
          at: new Date().toISOString(),
        },
      }),
    });
  };

  const params = new URL(req.url).searchParams;
  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const tenants = await payloads('tenants');

  // ── ONBOARDING STAGE (PATCH ?op=onboarding&id=…) ───────────────────────────────────
  if (req.method === 'PATCH' && params.get('op') === 'onboarding') {
    const id = (params.get('id') ?? '').trim();
    if (!id) return json({ error: 'ONBOARDING_ID_REQUIRED' }, 400);
    const rowsRes = await fetch(
      `${url}/rest/v1/platform_admin_state?select=id,payload&collection=eq.onboarding`,
      { headers: h }
    );
    const rows = rowsRes.ok ? ((await rowsRes.json()) as Array<{ id?: string; payload?: Record<string, any> }>) : [];
    const found = rows.find((r) => r.payload?.id === id);
    if (!found?.id || !found.payload) return json({ error: 'ONBOARDING_NOT_FOUND' }, 404);

    const stage = body.stage;
    if (!ONBOARDING_STAGES.includes(stage)) return json({ error: 'INVALID_ONBOARDING_STAGE' }, 400);

    /* §Stage 0.4q — annotate (see platform-admin-po-status): a spread drops the index signature,
       so the audit block below could not see the item's own fields. Type-only. */
    const item: Record<string, any> = { ...found.payload, stage, updatedAt: new Date().toISOString() };
    const ok = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.onboarding&id=eq.${encodeURIComponent(found.id)}`,
      { method: 'PATCH', headers: h, body: JSON.stringify({ payload: item }) }
    ).then((r) => r.ok);
    if (!ok) return json({ error: 'ONBOARDING_WRITE_FAILED' }, 500);
    await writeAudit(
      String(item.vertical ?? 'core'),
      item.brandId ? String(item.brandId) : null,
      'ONBOARDING_STAGE_ADVANCED',
      String(item.id),
      `Moved ${item.brandName} (${item.vertical}) onboarding to ${stage}`
    );
    return json({ ok: true, item }, 200);
  }

  // ── LIVE MESSAGE (POST) ────────────────────────────────────────────────────────────
  const brandId = typeof body.brandId === 'string' ? body.brandId.trim() : '';
  const text = typeof body.body === 'string' ? body.body.trim() : '';
  const tenant = tenants.find((t) => t.id === brandId);
  if (!tenant || !text) return json({ error: 'VALID_TENANT_AND_BODY_REQUIRED' }, 400);

  const msg = {
    id: `msg-u-${Date.now()}`,
    brandId: tenant.id,
    brandName: tenant.name,
    vertical: tenant.vertical,
    senderType: 'mercenta_ops',
    senderName: session.role === 'Super Admin' ? 'Super Admin — Mercenta' : 'Mercenta Ops',
    body: text,
    createdAt: new Date().toISOString(),
  };
  const ins = await fetch(`${url}/rest/v1/platform_admin_state`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      collection: 'liveMessages',
      id: msg.id,
      brand_id: tenant.id,
      vertical: tenant.vertical,
      payload: msg,
    }),
  });
  if (!ins.ok) return json({ error: 'MESSAGE_WRITE_FAILED', status: ins.status }, 500);
  await writeAudit(
    String(tenant.vertical),
    String(tenant.id),
    'LIVE_MESSAGE_SENT',
    msg.id,
    `Sent live chat message to ${tenant.name}`
  );
  return json({ ok: true, message: msg }, 200);
});

