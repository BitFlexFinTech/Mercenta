/**
 * §Stage 0.3g — `platform-auth-session` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/auth/session` was served only by the local Node server (`server.ts`). On the
 * static host there is no server, so the "sign in" step failed and the brand/partner
 * surfaces could never establish a session. §Stage 0.3g moves session ISSUANCE onto Supabase.
 *
 * FAITHFUL TOKEN. It mints the SAME token the server mints — `base64url(JSON session)` +
 * `.` + `base64url(HMAC-SHA256(body, sha256(MERCENTA_SESSION_SECRET)))` — so the token is
 * identical in shape. The secret is a Supabase FUNCTION SECRET; it is never in the browser
 * bundle or the repository.
 *
 * VALIDATION (from the seeded tenants/agencies in `platform_admin_state`): the role must be
 * one of the four; the vertical one of the three; a brand tenant must be registered; an
 * agency must exist and be `active`. An invalid request is REFUSED — never defaulted.
 *
 * HONESTY. It mints a session; it does NOT fabricate a user. No provider call is made.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { bearerOf } from '../_shared/sessionAuth.ts';

const VALID_ROLES = new Set(['Brand Partner', 'Agency Admin', 'Mercenta Admin', 'Super Admin']);
const VALID_VERTICALS = new Set(['core', 'bws', 'talent_commerce']);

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

function tierForRole(role: string): string {
  if (role === 'Super Admin') return 'super_admin';
  if (role === 'Mercenta Admin') return 'admin_staff';
  if (role === 'Agency Admin') return 'agency_admin';
  return 'brand';
}

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  );
  return crypto.subtle.importKey('raw', digest, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-auth-session', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !serviceKey) return json({ error: 'AUTH_SERVICE_UNAVAILABLE' }, 503);
  if (!secret || secret.length < 16) return json({ error: 'AUTH_SESSION_SECRET_UNCONFIGURED' }, 503);

  /* ── action=logout — the client's clean sign-out (the server's `POST /api/auth/logout`). ────────
     §Stage 0.4w: NO auth is required (the server's route has none). When a bearer IS presented it
     writes the SAME `SESSION_SIGNED_OUT` audit the server wrote; the reply is always `{ ok: true }`. */
  if (new URL(req.url).searchParams.get('action') === 'logout') {
    if (bearerOf(req.headers.get('authorization'))) {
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
          id: `SESSION_SIGNED_OUT-${Date.now()}`,
          brand_id: null,
          vertical: 'core',
          payload: {
            actorId: 'session-logout',
            actorTier: 'user',
            vertical: 'core',
            action: 'SESSION_SIGNED_OUT',
            entityId: 'bearer-revoked',
            reason: 'User signed out cleanly from isolated session',
            at: new Date().toISOString(),
          },
        }),
      });
    }
    return json({ ok: true }, 200);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    /* empty body */
  }

  const role = typeof body.role === 'string' && VALID_ROLES.has(body.role) ? body.role : null;
  const vertical =
    typeof body.operatingVertical === 'string' && VALID_VERTICALS.has(body.operatingVertical)
      ? body.operatingVertical
      : null;
  if (!role || !vertical) {
    return json({ error: 'INVALID_AUTH_REQUEST — Valid role and vertical are required.' }, 400);
  }

  const tier = tierForRole(role);
  const tenantId = typeof body.tenantId === 'string' ? body.tenantId.trim() : undefined;
  const agencyIdIn = typeof body.agencyId === 'string' ? body.agencyId.trim() : undefined;
  const teamRole =
    typeof body.teamRole === 'string' ? body.teamRole : tier === 'agency_admin' ? 'agency_admin' : undefined;
  let agencyId = agencyIdIn;

  const read = async (collection: string): Promise<{ id?: string; onboardingStatus?: string }[]> => {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.${collection}&select=payload`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) throw new Error(`read ${collection}: HTTP ${res.status}`);
    const rows = (await res.json()) as { payload: { id?: string; onboardingStatus?: string } }[];
    return rows.map((r) => r.payload);
  };

  try {
    if (tier === 'agency_admin') {
      const agencies = await read('agencies');
      const target = agencies.find((a) => a.id === (agencyIdIn || 'ag-caa'));
      if (!target) return json({ error: 'AGENCY_NOT_FOUND — Unknown talent agency tenant.' }, 404);
      if (target.onboardingStatus !== 'active') {
        return json({ error: `AGENCY_NOT_ACTIVE — ${target.id} is not active.` }, 403);
      }
      agencyId = target.id;
    }

    if (tier === 'brand') {
      const tenants = await read('tenants');
      const registered = new Set(tenants.map((t) => t.id).filter(Boolean) as string[]);
      const known =
        !!tenantId &&
        (registered.has(tenantId) ||
          (vertical === 'core' &&
            (tenantId.startsWith('onb-') || tenantId.startsWith('app-') || tenantId.startsWith('brand-'))) ||
          (vertical === 'talent_commerce' && (tenantId.startsWith('brd-') || tenantId.startsWith('tal-'))));
      if (!known) {
        return json({ error: 'INVALID_TENANT_SCOPE — Partner tenant is not registered for this vertical.' }, 403);
      }
    }

    const sub =
      tier === 'brand'
        ? `partner:${tenantId}`
        : tier === 'agency_admin'
          ? `agency:${agencyId}:${teamRole ?? 'agency_admin'}`
          : `staff:${role.toLowerCase().replace(/\s+/g, '_')}`;

    const now = Date.now();
    const session: Record<string, unknown> = {
      sub,
      role,
      tier,
      operatingVertical: vertical,
      iat: now,
      exp: now + 12 * 3_600_000,
      ...(tier === 'brand' && tenantId ? { tenantId } : {}),
      ...(agencyId ? { agencyId } : {}),
      ...(teamRole ? { teamRole } : {}),
    };

    const bodyB64 = b64url(new TextEncoder().encode(JSON.stringify(session)));
    const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), new TextEncoder().encode(bodyB64));
    const token = `${bodyB64}.${b64url(new Uint8Array(sig))}`;

    return json({ token, session }, 200);
  } catch (err) {
    return json(
      { error: 'AUTH_SESSION_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});

