#!/usr/bin/env node
/**
 * §EM-B1 (2026-12-12) — GATE: THE EMAIL SEND PATH IS REAL, ADDRESSED AND POINTED AT THE RIGHT PLACE.
 *
 * WHY THIS EXISTS. The owner's email audit (docs/EMAIL_AUDIT_AND_PLAN.md) found that the platform's
 * email could not work: the ONE deployed send function allowed only Postmark and SendGrid while the
 * configured credential is **Resend**; the decision emails were addressed to a FABRICATED
 * `{companyName}@example.com` (a reserved domain — the brand was never told); and both "log in" links
 * pointed at the PUBLIC MARKETING SITE, which cannot log anyone in. Each of those is a BEHAVIOUR, so
 * this gate reads the real files and FAILS when one comes back.
 *
 * WHAT IT CHECKS (both repos — the homepage and its sibling platform checkout):
 *   A. NO FABRICATED RECIPIENT — no send call site builds an `@example.com` address.
 *   B. NO HARDCODED HOST IN THE MAIL COPY — the template owner (both copies) names no hostname; it
 *      reads its own ONE host owner.
 *   C. THE SEND PATH SUPPORTS THE PROVIDER WE HOLD — the deployed `send-email` function allows
 *      `resend`, DEFAULTS to it, and posts to Resend's endpoint.
 *   D. THE POSTMARK `From` IS NOT THE SUBJECT — the defect found in the same function.
 *   E. RULE 10 §5 — a check that reads NOTHING is a FAILURE: the files must exist and be non-trivial,
 *      or this exits non-zero rather than reporting a comfortable green.
 *
 * PROVE IT CAN FAIL: put `@example.com` back in one send call site (or remove `'resend'` from the
 * function's allowlist) → FAIL; then restore byte-identical.
 *
 * Run: node scripts/validate-email-send-path.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const HOME = process.cwd();
const PLATFORM = process.env.MERCENTA_PLATFORM_ROOT || path.resolve(HOME, '..', 'mercenta-frontend-v1');

let failures = 0;
let checks = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');

/**
 * Blank JS/TS comments, KEEPING newlines. A rule (or a REPOINTED note) that NAMES a forbidden
 * pattern is not the pattern itself — the same reason `scripts/lint-wording.mjs` blanks comments.
 * Without this the §EM-B1 notes that QUOTE the old literals would fail their own gate.
 */
const stripComments = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m) => m.replace(/[^\n]/g, ' '));

console.log('\n── §EM-B1 · THE EMAIL SEND PATH ──');

/* ── A. NO FABRICATED RECIPIENT ─────────────────────────────────────────────── */
const SENDERS = [
  `${PLATFORM}/src/components/admin/ApplicationsPanel.tsx`,
  `${PLATFORM}/src/next/screens/admin/SuperAdminScreen.tsx`,
  `${HOME}/src/components/admin/ApplicationsPanel.tsx`,
];
const fabricated = [];
let sendSites = 0;
for (const f of SENDERS) {
  const src = read(f);
  test(`the send call site exists and is readable (${path.basename(f)})`, src.length > 500, f);
  for (const m of src.matchAll(/(?:to|email)\s*:\s*([^,\n]+)/g)) {
    sendSites += 1;
    if (/@example\.com/.test(m[1])) fabricated.push(`${f}: ${m[1].trim().slice(0, 70)}`);
  }
}
test('the send-site scan is NOT vacuous (rule 10 §5)', sendSites >= 6, `${sendSites} recipient expression(s) read`);
test(
  'NO send call site addresses a FABRICATED @example.com recipient (defect D1)',
  fabricated.length === 0,
  fabricated.slice(0, 4).join('  ·  ')
);

/* ── B. NO HARDCODED HOST IN THE MAIL COPY ─────────────────────────────────── */
const TEMPLATES = [`${PLATFORM}/src/lib/mail/templates.ts`, `${HOME}/src/lib/mail/templates.ts`];
for (const f of TEMPLATES) {
  const src = read(f);
  const code = stripComments(src);
  test(`the template owner exists (${f.startsWith(PLATFORM) ? 'platform' : 'homepage'} copy)`, src.length > 200, f);
  test(
    `the template owner hardcodes NO hostname (defect D2) — ${f.startsWith(PLATFORM) ? 'platform' : 'homepage'} copy`,
    !/https?:\/\//.test(code),
    (code.match(/https?:\/\/[^\s`'"]+/g) ?? []).join(', ')
  );
  test(
    `the template owner READS its own ONE host owner — ${f.startsWith(PLATFORM) ? 'platform' : 'homepage'} copy`,
    /from '@\/config\/(activeHost|doors)'/.test(src),
    'no host-owner import found'
  );
}

/* ── C/D. THE DEPLOYED SEND FUNCTION ───────────────────────────────────────── */
const FN = `${HOME}/supabase/functions/send-email/index.ts`;
const fn = read(FN);
test('the deployed send-email function exists (a read of nothing is a FAILURE)', fn.length > 1000, FN);
test(
  "the function ALLOWS 'resend' (defect D3 — the credential we actually hold)",
  /ALLOWED_PROVIDERS\s*=\s*\[[^\]]*'resend'[^\]]*\]/.test(fn)
);
test(
  "the function DEFAULTS to 'resend' (not Postmark, which is configured nowhere)",
  /body\.provider\s*\?\?\s*'resend'/.test(fn)
);
test(
  "the function posts to Resend's endpoint",
  /resend:\s*'https:\/\/api\.resend\.com\/emails'/.test(fn)
);
test(
  'the POSTMARK branch does NOT send the subject as the from-address (defect found with D3)',
  !/From:\s*body\.subject/.test(stripComments(fn))
);
test(
  "Resend's `{ id }` response shape is captured",
  /parsed\.id\s*\?\?/.test(fn)
);
test('the function still FAILS CLOSED (503) when no credential resolves', /503/.test(fn));
test('the function still SIMULATES unmistakably when no credential is set', /mock:msg-/.test(fn));

console.log(
  `\n[email-send-path] ${checks - failures}/${checks} checks pass · ${sendSites} recipient expression(s) · 3 send site(s) · 2 template owner(s)`
);
console.log(`EMAIL_SEND_PATH_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${checks})`}`);
process.exit(failures === 0 ? 0 : 1);

