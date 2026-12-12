#!/usr/bin/env node
/**
 * §A1 (2026-12-12) — GATE: A SESSION CAN ONLY BE STARTED BY A VERIFIED ACCOUNT, AND NEVER ABOVE IT.
 *
 * WHY THIS EXISTS — the defect it was written for, PROVEN read-only on 2026-12-12:
 * `platform-auth-session` minted a platform session from the REQUEST BODY. It took `role` and
 * `tenantId` as parameters, checked only that the names were known, and was deployed with
 * `--no-verify-jwt` — so a call with **NO CREDENTIAL AT ALL** returned a valid **Super Admin** token,
 * and that token READ staff-only data (the tenant list with payouts, vendor codes and portal e-mails).
 * The sign-in screen was a convention, not a control, on `demo` AND on `app`.
 *
 * WHAT IT CHECKS.
 *   A. THE SERVER REQUIRES A VERIFIED IDENTITY — the function verifies the presented access token
 *      against Supabase Auth itself (`/auth/v1/user`) and REFUSES with 401 when it cannot.
 *   B. THE ROLE IS DERIVED FROM THE ACCOUNT, NOT THE BODY — and a request for a GREATER role than the
 *      account holds is refused (`AUTH_ROLE_ESCALATION`).
 *   C. A BRAND SESSION IS BOUND TO THE ACCOUNT'S OWN TENANT.
 *   D. THE CLIENT SENDS THE TOKEN — the call site reads the Supabase session's `access_token`, so the
 *      server has something to verify.
 *   E. RULE 10 §5 — a read that finds NOTHING is a FAILURE.
 *
 * PROVE IT CAN FAIL: delete the `verifiedIdentity(` call from the function → FAIL; then restore
 * byte-identical.
 *
 * Run: node scripts/validate-approved-accounts.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const HOME = process.cwd();
const PLATFORM = process.env.MERCENTA_PLATFORM_ROOT || path.resolve(HOME, '..', 'mercenta-frontend-v1');
const FN = path.join(HOME, 'supabase/functions/platform-auth-session/index.ts');
const CLIENT = path.join(PLATFORM, 'src/lib/api/platformClient.ts');

let failures = 0;
let checks = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');

console.log('\n── §A1 · APPROVED ACCOUNTS ONLY ──');

const fn = read(FN);
test('the session function exists (a read of nothing is a FAILURE)', fn.length > 2000, FN);

/* A. A VERIFIED IDENTITY IS REQUIRED */
test('the function VERIFIES the presented token against Supabase Auth (/auth/v1/user)', /\/auth\/v1\/user/.test(fn));
test('it CALLS that verification (not merely declares it) and refuses when it fails', /await verifiedIdentity\(/.test(fn) && /AUTH_IDENTITY_REQUIRED/.test(fn) && /401/.test(fn));

/* B. THE ROLE COMES FROM THE ACCOUNT, AND ESCALATION IS REFUSED */
test('the account\'s own role is derived from app_metadata', /app_metadata/.test(fn) && /sessionRoleFromMetadata\(/.test(fn));
test('a GREATER role than the account holds is REFUSED', /AUTH_ROLE_ESCALATION/.test(fn) && /requestedRank\s*>\s*identity\.rank/.test(fn));
test('the verified role is the fallback when the body names none', /body\.role[\s\S]{0,400}identity\.role/.test(fn));

/* C. A BRAND SESSION IS BOUND TO ITS OWN TENANT */
test('a brand identity must have its own tenant', /AUTH_TENANT_REQUIRED/.test(fn));
test('a brand may not name another tenant', /AUTH_TENANT_MISMATCH/.test(fn));
test('a STAFF identity may still view any brand (the demonstration needs it)', /isStaffIdentity/.test(fn));

/* D. THE CLIENT SENDS THE TOKEN */
const client = read(CLIENT);
test('the client exists and is readable', client.length > 5000, CLIENT);
test('the client reads the Supabase session access token', /access_token/.test(client));
test('the client sends it as the Authorization header on the session call', /Authorization: `Bearer \$\{accessToken\}`/.test(client));

/* E. §R35 — THE APPROVED-ACCOUNTS ALLOWLIST, EXECUTED */
const OWNER = path.join(HOME, 'supabase/functions/_shared/approvedAccounts.ts');
const owner = read(OWNER);
test('the allowlist owner exists (a read of nothing is a FAILURE)', owner.length > 400, OWNER);
test('it tests the marker as a LITERAL boolean (so "true"/1/{} are NOT approval)', /approved\s*===\s*APPROVED_MARKER_VALUE/.test(owner));
test('the marker value is the literal `true`', /APPROVED_MARKER_VALUE\s*=\s*true/.test(owner));
test('the function CONSULTS the allowlist owner', /isApprovedAccount/.test(fn) && /approvedAccounts\.ts/.test(fn));
test('the function REFUSES an unapproved account (403)', /ACCOUNT_NOT_APPROVED/.test(fn) && /!identity\.approved/.test(fn));

try {
  const { createServer } = await import('vite');
  const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error' });
  try {
    const mod = await server.ssrLoadModule('/supabase/functions/_shared/approvedAccounts.ts');
    const cases = [
      [{ approved: true }, true, 'the literal true IS approval'],
      [{ approved: false }, false, 'false is NOT approval'],
      [{ approved: 'true' }, false, 'the STRING "true" is NOT approval'],
      [{ approved: 1 }, false, 'the number 1 is NOT approval'],
      [{ approved: {} }, false, 'an object is NOT approval'],
      [{}, false, 'an absent marker is NOT approval'],
      [null, false, 'no metadata at all is NOT approval'],
      [undefined, false, 'undefined metadata is NOT approval'],
    ];
    for (const [input, want, label] of cases) {
      const got = mod.isApprovedAccount(input);
      test(`executed: ${label}`, got === want, `got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
    }
  } finally {
    await server.close();
  }
} catch (e) {
  test('the allowlist owner could be EXECUTED (not merely read)', false, String(e).slice(0, 200));
}

console.log(`\n[approved-accounts] ${checks - failures}/${checks} checks pass`);
console.log(`APPROVED_ACCOUNTS_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${checks})`}`);
process.exit(failures === 0 ? 0 : 1);
