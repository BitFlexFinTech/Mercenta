/**
 * §APP A1 (2026-12-12) — THE ONE OWNER OF "IS THIS ACCOUNT APPROVED?" (the allowlist contract).
 *
 * WHY THIS EXISTS. The owner's decision for `app.mercenta.co.uk` is that it may be deployed
 * "restricted to **approved accounts only**". The identity core (`platform-auth-session`) already
 * proves WHO the caller is and refuses role escalation — but proving who someone is does not say
 * whether Mercenta has admitted them. THIS module is that second half: the ONE place that decides it.
 *
 * THE MARKER. `app_metadata.approved === true`. `app_metadata` is written ONLY by the server (a user
 * can edit `user_metadata`, never `app_metadata`), so the marker cannot be self-granted — which is
 * exactly what makes it an allowlist rather than a preference.
 *
 * FAIL-CLOSED, deliberately: anything other than the literal boolean `true` — absent, false, the
 * string "true", null, undefined — is NOT approved. A missing marker therefore refuses, never admits.
 *
 * This module is PURE (it reads nothing, fetches nothing), so the same rules can be EXECUTED and
 * proved by `scripts/validate-approved-accounts.mjs`.
 */

/** The account metadata shape this contract reads (Supabase `app_metadata`). */
export interface AccountMetadata {
  role?: unknown;
  tenant_id?: unknown;
  approved?: unknown;
}

/** The exact value that marks an account as admitted by Mercenta. */
export const APPROVED_MARKER_VALUE = true;

/**
 * True ONLY when Mercenta has explicitly approved this account. Anything else is refused.
 * The literal-boolean test is the point: `"true"`, `1`, `"yes"` and `{}` are all NOT approval.
 */
export function isApprovedAccount(meta: AccountMetadata | null | undefined): boolean {
  return !!meta && meta.approved === APPROVED_MARKER_VALUE;
}

/** The reason to return when an account is not approved — one wording, used by every caller. */
export const NOT_APPROVED_ERROR =
  'ACCOUNT_NOT_APPROVED — this account has not been admitted to the Mercenta platform. Ask Mercenta to approve it.';
