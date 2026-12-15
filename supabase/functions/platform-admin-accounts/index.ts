/**
 * §R37 (2026-12-15) — `platform-admin-accounts` EDGE FUNCTION.
 *
 * WHY. §APP A1 (`R34`/`R35`) made the platform REFUSE every account Mercenta has not admitted, decided
 * by ONE owner (`_shared/approvedAccounts.ts`, marker `app_metadata.approved === true`). Until this
 * function existed, the ONLY way to set that marker was the Supabase admin API BY HAND — so "approved
 * accounts only" was real enforcement with no way to exercise it. This is the missing surface: LIST the
 * accounts and their marker, GRANT it and REVOKE it.
 *
 * AUTHORISED. A verified platform session is REQUIRED (401 without) and its tier MUST be `super_admin`
 * (403 otherwise). `app_metadata` is written ONLY by the server, so this function is the only writer of
 * the marker — it cannot be self-granted by a user.
 *
 * THE MARKER HAS ONE OWNER. The read uses `isApprovedAccount()` and the write uses
 * `APPROVED_MARKER_VALUE`, both imported from `_shared/approvedAccounts.ts` — the same values
 * `platform-auth-session` enforces, so this screen can never admit something the sign-in refuses.
 *
 * A CHANGE IS NEVER SILENT. The update MERGES the account's existing `app_metadata` (§R37 KEEP
 * role/tenant_id — a write that dropped `role` or `tenant_id` would silently demote a Super Admin or
 * un-bind a brand), REQUIRES a reason, REFUSES to revoke the caller's own account (that would lock the
 * last Super Admin out mid-session), READS THE USER BACK and confirms the marker before reporting
 * success, and appends ONE `audit_log` row. If the audit write fails the reply says so
 * (`auditRecorded: false`, HTTP 500) instead of reporting a clean success.
 *
 * NEVER RETURNED, in any branch: an access token, a refresh token, a password hash, a recovery link or
 * any hidden field. Only the columns the screen draws. A key or token is never logged either.
 *
 * DEPLOY: `supabase functions deploy platform-admin-accounts --no-verify-jwt`
 * (it verifies the platform's own HMAC session token itself — see `_shared/sessionAuth.ts`; the
 * Supabase gateway cannot verify that token and would reject it before the body runs).
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';
import {
  isApprovedAccount,
  APPROVED_MARKER_VALUE,
  type AccountMetadata,
} from '../_shared/approvedAccounts.ts';

const AUDIT_ACTION_APPROVE = 'account_approved';
const AUDIT_ACTION_REVOKE = 'account_revoked';
const AUDIT_ENTITY_TYPE = 'user_account';
/** Enough reason to be a record, not a keystroke. */
const MIN_REASON_LENGTH = 4;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What the screen draws — and nothing else. */
interface SafeAccount {
  id: string;
  email: string | null;
  role: string;
  tenantId: string | null;
  approved: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
}

/** The subset of a Supabase admin user this function reads (anything else is ignored). */
interface AdminUser {
  id?: unknown;
  email?: unknown;
  created_at?: unknown;
  last_sign_in_at?: unknown;
  app_metadata?: AccountMetadata | null;
}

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

/** Project the fields the screen needs — never the whole admin user. */
function safeAccount(user: AdminUser): SafeAccount {
  const meta = (user.app_metadata ?? {}) as AccountMetadata;
  return {
    id: typeof user.id === 'string' ? user.id : '',
    email: typeof user.email === 'string' ? user.email : null,
    role: typeof meta.role === 'string' ? meta.role : 'Brand Partner',
    tenantId: typeof meta.tenant_id === 'string' ? meta.tenant_id : null,
    approved: isApprovedAccount(meta),
    createdAt: typeof user.created_at === 'string' ? user.created_at : null,
    lastSignInAt: typeof user.last_sign_in_at === 'string' ? user.last_sign_in_at : null,
  };
}

const serviceHeaders = (service: string): Record<string, string> => ({
  apikey: service,
  Authorization: `Bearer ${service}`,
  'Content-Type': 'application/json',
});

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-admin-accounts', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const sessionSecret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ ok: false, error: 'ACCOUNTS_SERVICE_UNAVAILABLE' }, 503);
  if (!sessionSecret) {
    return json({ ok: false, error: 'ACCOUNTS_SESSION_SECRET_UNCONFIGURED' }, 503);
  }

  const session = await verifyToken(
    sessionSecret,
    bearerOf(req.headers.get('authorization'))
  );
  if (!session) return json({ ok: false, error: 'ACCOUNTS_UNAUTHORIZED' }, 401);

  /* THE ONE AUTHORISATION RULE: Super Admin only. A staff or brand session is refused HERE, not merely
     hidden in the navigation. */
  if (String(session.tier ?? '') !== 'super_admin') {
    return json(
      {
        ok: false,
        error:
          'SUPER_ADMIN_REQUIRED — the approved-accounts administration is restricted to Super Admin.',
      },
      403
    );
  }

  /** The project this call is really managing — stated in the reply, never guessed by the screen. */
  const projectRef = (() => {
    const m = url.match(/^https?:\/\/([a-z0-9-]+)\.supabase\.co/i);
    return m ? m[1] : null;
  })();

  const params = new URL(req.url).searchParams;

  /* ── THE READ ─────────────────────────────────────────────────────────────────────────────────── */
  if (req.method === 'GET') {
    try {
      const res = await fetch(`${url}/auth/v1/admin/users?page=1&per_page=200`, {
        headers: serviceHeaders(service),
      });
      if (!res.ok) {
        const detail = (await res.text().catch(() => '')).slice(0, 300);
        return json({ ok: false, error: 'ACCOUNTS_LIST_FAILED', status: res.status, detail }, 502);
      }
      const body = (await res.json()) as { users?: AdminUser[] } | AdminUser[];
      const users = Array.isArray(body) ? body : Array.isArray(body?.users) ? body.users : [];
      const rows = users.map(safeAccount).filter((row) => row.id !== '');
      /* Awaiting approval first — that is the queue an operator opens this screen for. */
      rows.sort((a, b) => {
        if (a.approved !== b.approved) return a.approved ? 1 : -1;
        return (a.email ?? '').localeCompare(b.email ?? '');
      });
      return json({ ok: true, projectRef, rows, total: rows.length }, 200);
    } catch (err) {
      return json(
        {
          ok: false,
          error: 'ACCOUNTS_LIST_THREW',
          detail: err instanceof Error ? err.message : String(err),
        },
        500
      );
    }
  }

  /* Anything that is neither a read nor a write is refused rather than treated as a write. */
  if (req.method !== 'POST') {
    return json({ ok: false, error: `ACCOUNTS_METHOD_NOT_ALLOWED — ${req.method}` }, 405);
  }

  const action = (params.get('action') ?? '').trim();
  if (action !== 'approve' && action !== 'revoke') {
    return json(
      { ok: false, error: 'ACCOUNTS_ACTION_REQUIRED — action must be "approve" or "revoke".' },
      400
    );
  }
  const approvedFlag = action === 'approve';

  let payload: { userId?: unknown; reason?: unknown } | null = null;
  try {
    payload = (await req.json()) as { userId?: unknown; reason?: unknown };
  } catch {
    return json({ ok: false, error: 'ACCOUNTS_BODY_INVALID_JSON' }, 400);
  }
  const userId = typeof payload?.userId === 'string' ? payload.userId.trim() : '';
  if (!UUID_RE.test(userId)) return json({ ok: false, error: 'ACCOUNTS_USER_ID_REQUIRED' }, 400);

  const reason = typeof payload?.reason === 'string' ? payload.reason.trim() : '';
  if (reason.length < MIN_REASON_LENGTH) {
    return json(
      {
        ok: false,
        error: `ACCOUNTS_REASON_REQUIRED — an approval or revocation needs a reason (at least ${MIN_REASON_LENGTH} characters) so the audit trail explains itself.`,
      },
      400
    );
  }

  /* Revoking YOURSELF would lock the operator out of the screen that grants approvals. Refused. */
  if (!approvedFlag && String(session.sub ?? '') === userId) {
    return json(
      {
        ok: false,
        error:
          'ACCOUNT_SELF_REVOKE_REFUSED — an operator may not revoke their own account; another Super Admin must do it.',
      },
      409
    );
  }

  /* READ the account first: the update merges the EXISTING `app_metadata`, so `role` and `tenant_id`
     survive. A blind write would drop them — the defect this shape prevents. */
  let currentUser: AdminUser | null = null;
  try {
    const res = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
      headers: serviceHeaders(service),
    });
    if (res.status === 404) return json({ ok: false, error: 'ACCOUNT_NOT_FOUND' }, 404);
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 300);
      return json({ ok: false, error: 'ACCOUNT_READ_FAILED', status: res.status, detail }, 502);
    }
    currentUser = (await res.json()) as AdminUser;
  } catch (err) {
    return json(
      {
        ok: false,
        error: 'ACCOUNT_READ_THREW',
        detail: err instanceof Error ? err.message : String(err),
      },
      500
    );
  }

  const before = safeAccount(currentUser ?? {});
  const existingMeta = (currentUser?.app_metadata ?? {}) as Record<string, unknown>;
  /* The marker VALUE comes from its ONE owner — never a second literal that could drift from the
     sign-in's own check (`isApprovedAccount`). */
  const nextMeta = { ...existingMeta, approved: approvedFlag ? APPROVED_MARKER_VALUE : false };

  let written: AdminUser | null = null;
  try {
    const res = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      headers: serviceHeaders(service),
      /* §R37 KEEP role/tenant_id — `nextMeta` spreads the account's own metadata FIRST, so the marker is
         the only field this function ever changes. */
      body: JSON.stringify({ app_metadata: nextMeta }),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 300);
      return json({ ok: false, error: 'ACCOUNT_UPDATE_FAILED', status: res.status, detail }, 502);
    }
    written = (await res.json().catch(() => null)) as AdminUser | null;
  } catch (err) {
    return json(
      {
        ok: false,
        error: 'ACCOUNT_UPDATE_THREW',
        detail: err instanceof Error ? err.message : String(err),
      },
      500
    );
  }

  /* READ BACK AND CONFIRM. A 200 from the write is not proof the marker is what we asked for. */
  const after = safeAccount(
    written && typeof written.id === 'string'
      ? written
      : { ...(currentUser ?? {}), app_metadata: nextMeta }
  );
  if (after.approved !== approvedFlag) {
    return json(
      {
        ok: false,
        error:
          'ACCOUNT_UPDATE_UNCONFIRMED — the account was written but does not read back with the requested state.',
        account: after,
      },
      500
    );
  }

  /* ONE audit row, in the canonical `audit_log` shape: actor, role, action, object, reason, before/after. */
  try {
    const actorId = String(session.sub ?? '');
    const res = await fetch(`${url}/rest/v1/audit_log`, {
      method: 'POST',
      headers: { ...serviceHeaders(service), Prefer: 'return=minimal' },
      body: JSON.stringify({
        actor_id: UUID_RE.test(actorId) ? actorId : null,
        actor_role: 'super_admin',
        action: approvedFlag ? AUDIT_ACTION_APPROVE : AUDIT_ACTION_REVOKE,
        entity_type: AUDIT_ENTITY_TYPE,
        entity_id: userId,
        reason,
        metadata: {
          approved: approvedFlag,
          email: after.email,
          role: after.role,
          tenantId: after.tenantId,
          before: { approved: before.approved, role: before.role, tenantId: before.tenantId },
          actorRef: actorId || null,
          projectRef,
        },
      }),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 300);
      /* The change IS applied. Say exactly that — never present it as a clean success. */
      return json(
        {
          ok: false,
          applied: true,
          auditRecorded: false,
          error:
            'ACCOUNT_AUDIT_FAILED — the account changed but the audit record could not be written. Record it by hand and re-check the account.',
          status: res.status,
          detail,
          account: after,
        },
        500
      );
    }
  } catch (err) {
    return json(
      {
        ok: false,
        applied: true,
        auditRecorded: false,
        error: 'ACCOUNT_AUDIT_THREW — the account changed but the audit record could not be written.',
        detail: err instanceof Error ? err.message : String(err),
        account: after,
      },
      500
    );
  }

  return json({ ok: true, action, auditRecorded: true, account: after }, 200);
});

