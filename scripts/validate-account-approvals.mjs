#!/usr/bin/env node
/**
 * §R37 (2026-12-15) — GATE: THE APPROVAL THE SIGN-IN ENFORCES HAS A REAL, AUDITED SURFACE.
 *
 * WHY THIS EXISTS. `R34`/`R35` made the platform refuse every account Mercenta has not admitted, decided
 * by ONE owner (`supabase/functions/_shared/approvedAccounts.ts`, marker `app_metadata.approved === true`).
 * That is genuine enforcement — but until this gate's subject existed, the ONLY way to set the marker was
 * the Supabase admin API BY HAND, so the control could not be exercised by the product at all.
 *
 * WHAT IT CHECKS (the whole class, not the instance):
 *   A. THE SERVER — a Super-Admin-only function that verifies the platform session BEFORE any Supabase
 *      admin call, requires the `super_admin` tier, reads and writes the marker through its ONE owner,
 *      MERGES the account's existing `app_metadata` (so `role`/`tenant_id` survive), requires a REASON,
 *      refuses self-revocation, READS THE ACCOUNT BACK before claiming success, and appends ONE audit row.
 *      An ABSENCE guard proves it never returns or logs a token, a password hash or a key.
 *   B. THE CLIENT — one seam, calling that one function, with NO invented `/api` fallback (a fallback
 *      that could never reach the admin API is a call that "succeeds" against nothing).
 *   C. THE SURFACE — a screen that really lists, approves and revokes; a nav item that is SUPER-ADMIN
 *      ONLY; a routed view; and a staff tier that cannot see it.
 *
 * RULE 10 §5 — a read that finds NOTHING is a FAILURE, not a comfortable green.
 *
 * PROVE IT CAN FAIL: remove the tier check → FAIL; restore byte-identical.
 *
 * Run: node scripts/validate-account-approvals.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const HOME = process.cwd();
const PLATFORM = process.env.MERCENTA_PLATFORM_ROOT || path.resolve(HOME, '..', 'mercenta-frontend-v1');

const FN = path.join(HOME, 'supabase/functions/platform-admin-accounts/index.ts');
const RATE = path.join(HOME, 'supabase/functions/_shared/rateLimit.ts');
const DEPLOY = path.join(HOME, 'supabase/functions/DEPLOY.md');
const EDGE_AUTH = path.join(HOME, 'scripts/validate-edge-function-auth.mjs');
const CLIENT = path.join(PLATFORM, 'src/lib/api/platformClient.ts');
const SCREEN = path.join(PLATFORM, 'src/next/screens/admin/AdminAccountsScreen.tsx');
const VIEW = path.join(PLATFORM, 'src/next/screens/admin/AdminAccountsView.tsx');
const SIDEBAR = path.join(PLATFORM, 'src/components/layout/Sidebar.tsx');
const WORKSPACE = path.join(PLATFORM, 'src/components/core/CoreWorkspace.tsx');
const RBAC = path.join(PLATFORM, 'src/lib/auth/rbac.ts');

let failures = 0;
let checks = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1 ');

console.log('\n── §R37 · ACCOUNTS & ACCESS (the approval the sign-in enforces) ──');

/* ── A. THE SERVER ─────────────────────────────────────────────────────────── */
const fnRaw = read(FN);
const fn = stripComments(fnRaw);
test('the account-administration function exists (a read of nothing is a FAILURE)', fn.length > 2500, FN);
test(
  'it VERIFIES the platform session, and does so BEFORE any Supabase admin call',
  /verifyToken\(/.test(fn) &&
    /MERCENTA_SESSION_SECRET/.test(fn) &&
    fn.indexOf('verifyToken') < fn.indexOf('/auth/v1/admin/users')
);
test(
  'it REFUSES when the session secret is unset (fail-closed, not fail-open)',
  /if\s*\(\s*!sessionSecret\s*\)/.test(fn) && /503/.test(fn)
);
test(
  'it requires the super_admin tier and REFUSES every other tier (403)',
  /!==\s*'super_admin'/.test(fn) && /SUPER_ADMIN_REQUIRED/.test(fn) && /403/.test(fn)
);
test(
  'the marker is READ through its ONE owner (never a second literal test)',
  /import\s*\{[\s\S]*isApprovedAccount[\s\S]*\}\s*from\s*'\.\.\/_shared\/approvedAccounts\.ts'/.test(fnRaw) &&
    /isApprovedAccount\(/.test(fn)
);
test(
  'the marker VALUE written comes from its ONE owner',
  /APPROVED_MARKER_VALUE/.test(fn)
);
test(
  'a change MERGES the existing app_metadata, so role/tenant_id survive (§R37 KEEP)',
  /§R37 KEEP role\/tenant_id/.test(fnRaw) && /\{\s*\.\.\.existingMeta/.test(fn)
);
test('an approval or revocation REQUIRES a reason', /ACCOUNTS_REASON_REQUIRED/.test(fn));
test(
  "it REFUSES to revoke the caller's own account (that would lock the last Super Admin out)",
  /ACCOUNT_SELF_REVOKE_REFUSED/.test(fn)
);
test(
  'it READS THE ACCOUNT BACK and refuses to report an unconfirmed change',
  /ACCOUNT_UPDATE_UNCONFIRMED/.test(fn)
);
test(
  'every change appends ONE audit row naming the account, the actor, the reason and before/after',
  /\/rest\/v1\/audit_log/.test(fn) &&
    /AUDIT_ENTITY_TYPE/.test(fn) &&
    /account_approved/.test(fnRaw) &&
    /account_revoked/.test(fnRaw) &&
    /before:/.test(fn)
);
test(
  'ABSENCE GUARD — it never returns or logs a token, a password hash or a key',
  /* the scan must be reading REAL code, otherwise "nothing found" means nothing (rule 10 §5) */
  fn.length > 2500 && !/access_token|refresh_token|encrypted_password|recovery_link|password_hash/i.test(fn),
  'a token, hash or link in the reply would hand out a credential'
);
test(
  'the rate-limit bucket is DECLARED and the guard is CALLED',
  /'platform-admin-accounts'/.test(read(RATE)) &&
    /rateLimitGuard\(req,\s*'platform-admin-accounts'/.test(fn)
);
test(
  'DEPLOY.md declares its --no-verify-jwt deploy command',
  /platform-admin-accounts --no-verify-jwt/.test(read(DEPLOY))
);
test(
  'the edge-auth gate DECLARES it, so a new public endpoint cannot appear silently',
  /'platform-admin-accounts':\s*\{/.test(read(EDGE_AUTH))
);

/* ── B. THE CLIENT ─────────────────────────────────────────────────────────── */
const client = read(CLIENT);
const clientCode = stripComments(client);
test('the client seam exists (a read of nothing is a FAILURE)', clientCode.length > 2000, CLIENT);
test(
  'the client calls the ONE account function for the read AND the write, through ONE path owner',
  /export function fetchPlatformAccounts/.test(clientCode) &&
    /export function setPlatformAccountApproval/.test(clientCode) &&
    /* the endpoint literal is named ONCE (one owner), and both calls go through it */
    (clientCode.match(/platform-admin-accounts/g) || []).length === 1 &&
    (clientCode.match(/accountsFunctionBase\(\)/g) || []).length >= 2
);
test(
  'ABSENCE GUARD — the client invents NO /api fallback that could never reach the admin API',
  clientCode.length > 2000 && !/\/api\/admin\/accounts/.test(clientCode),
  'a local route cannot hold the service key, so a fallback would succeed against nothing'
);

/* ── C. THE SURFACE ────────────────────────────────────────────────────────── */
const screen = stripComments(read(SCREEN));
const view = stripComments(read(VIEW));
test('the screen exists (a read of nothing is a FAILURE)', screen.length > 800, SCREEN);
test(
  'the screen READS the accounts and can BOTH approve and revoke',
  /fetchPlatformAccounts\(/.test(screen) && /setPlatformAccountApproval\(/.test(screen)
);
test(
  'the surface really offers Approve and Revoke, and asks for the reason',
  /Approve/.test(view) && /Revoke access/.test(view) && /onReasonChange/.test(view) && /MIN_REASON_LENGTH/.test(view)
);
test(
  'the surface states honestly when a change was applied but NOT audited',
  /the change WAS applied but the audit entry could not be written/.test(screen)
);

const sidebar = read(SIDEBAR);
const navLine = sidebar.split('\n').find((line) => line.includes("id: 'accounts_access'")) ?? '';
test(
  "the nav item exists and is SUPER-ADMIN ONLY (a staff session may not reach it)",
  navLine.length > 0 && /superAdminOnly:\s*true/.test(navLine),
  navLine.trim()
);

const workspace = stripComments(read(WORKSPACE));
test(
  'the workspace ROUTES the view to the screen',
  /case\s*'accounts_access':/.test(workspace) &&
    /case\s*'accounts_access':[\s\S]{0,240}AdminAccountsScreen/.test(workspace)
);
test(
  'the screen is lazily imported (it must not be pulled into the entry bundle)',
  /const AdminAccountsScreen = lazy\(/.test(workspace) &&
    /import\('@\/next\/screens\/admin\/AdminAccountsScreen'\)/.test(workspace)
);

const rbac = read(RBAC);
const staffBlock = (rbac.match(/admin_staff:\s*\[([\s\S]*?)\]/) || [])[1] ?? '';
test(
  'ABSENCE GUARD — no staff tier lists the view (the allowlist is read, not assumed)',
  staffBlock.length > 0 && !/'accounts_access'/.test(staffBlock),
  staffBlock.slice(0, 120)
);

console.log(
  `\n${failures === 0 ? 'ACCOUNT_APPROVALS_PASS' : `ACCOUNT_APPROVALS_FAIL (${failures} of ${checks})`}`
);
console.log(`checks: ${checks} · failures: ${failures}`);
if (failures > 0) process.exitCode = 1;

