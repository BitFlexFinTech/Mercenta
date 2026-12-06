/**
 * §Stage 0.3i — `platform-dhl-commission` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/dhl/commission` (GET) was served only by the local Node server
 * (`server/dhlApiProxy.ts`, in-memory); on the static host the Super-Admin DHL view could not
 * read it. §Stage 0.3i moves that read onto Supabase.
 *
 * SUPER-ADMIN GATED — matching the server. It VERIFIES the caller's session token (HMAC with
 * the SAME `MERCENTA_SESSION_SECRET`) and REFUSES anything whose tier is not `super_admin`
 * (HTTP 403), and refuses a token-less call (HTTP 401). The commission config is INTERNAL
 * (Mercenta's DHL commission terms) and is never served openly.
 *
 * HONESTY. It returns the platform's OWN config fixture; it invents nothing and makes no
 * provider call.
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

async function verifyToken(secret: string, token: string): Promise<Record<string, unknown> | null> {
  if (!token || !token.includes('.')) return null;
  const [bodyB64, sigB64] = token.split('.');
  if (!bodyB64 || !sigB64) return null;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), new TextEncoder().encode(bodyB64));
  if (b64url(new Uint8Array(sig)) !== sigB64) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(bodyB64)) as Record<string, unknown>;
    if (typeof parsed.exp !== 'number' || (parsed.exp as number) < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-dhl-commission', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !serviceKey) return json({ error: 'COMMISSION_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'COMMISSION_SESSION_SECRET_UNCONFIGURED' }, 503);

  const authHeader = req.headers.get('authorization') ?? '';
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const session = await verifyToken(secret, bearer);
  if (!session) return json({ error: 'COMMISSION_UNAUTHORIZED' }, 401);
  if (session.tier !== 'super_admin') {
    return json({ error: 'SUPER_ADMIN_REQUIRED — Commission configuration is restricted to Super Admin.' }, 403);
  }

  try {
    const readRes = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.dhlCommission&select=id,payload&limit=1`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!readRes.ok) return json({ ok: false, error: 'COMMISSION_READ_FAILED', status: readRes.status }, 502);
    const rows = (await readRes.json()) as Array<{ id?: string; payload: Record<string, any> }>;
    if (!rows.length) return json({ ok: false, error: 'COMMISSION_MISSING' }, 404);
    const current = rows[0].payload;
    const rowId = rows[0].id ?? 'dhl-commission';

    // ── §Stage 0.3r — WRITE (Super Admin only; already enforced above) ─────────────────
    if (req.method === 'POST') {
      const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
      const updated: Record<string, any> = { ...current };
      if (typeof body.enabled === 'boolean') updated.enabled = body.enabled;
      if (body.mode === 'percentage' || body.mode === 'flat_gbp' || body.mode === 'percentage_plus_flat') {
        updated.mode = body.mode;
      }
      if (typeof body.ratePct === 'number' && Number.isFinite(body.ratePct)) {
        updated.ratePct = Math.max(0, Math.min(45, Number(body.ratePct.toFixed(2))));
      }
      if (typeof body.flatFeeGbp === 'number' && Number.isFinite(body.flatFeeGbp)) {
        updated.flatFeeGbp = Math.max(0, Math.min(500, Number(body.flatFeeGbp.toFixed(2))));
      }
      updated.updatedAt = new Date().toISOString();
      updated.updatedBy = String(session.sub ?? '');

      const writeRes = await fetch(
        `${url}/rest/v1/platform_admin_state?collection=eq.dhlCommission&id=eq.${encodeURIComponent(rowId)}`,
        {
          method: 'PATCH',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ payload: updated }),
        }
      );
      if (!writeRes.ok) return json({ ok: false, error: 'COMMISSION_WRITE_FAILED', status: writeRes.status }, 500);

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
          id: `DHL_COMMISSION_UPDATED-${Date.now()}`,
          brand_id: null,
          vertical: 'core',
          payload: {
            actorId: String(session.sub ?? ''),
            actorTier: session.tier,
            vertical: 'core',
            action: 'DHL_COMMISSION_UPDATED',
            entityId: updated.mode,
            reason: `Updated Mercenta DHL shipment commission (${updated.mode}: ${updated.ratePct}% / £${updated.flatFeeGbp})`,
            at: new Date().toISOString(),
          },
        }),
      });
      return json({ ok: true, commission: updated }, 200);
    }

    return json({ ok: true, commission: current }, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'COMMISSION_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});

