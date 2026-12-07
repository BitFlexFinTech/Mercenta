#!/usr/bin/env node
/**
 * §STAGE 2 GATE (2026-12-07) — `validate-platform-function-deploys`.
 *
 * WHY THIS EXISTS. Two `platform-*` functions were deployed WITHOUT `--no-verify-jwt`. Every one of
 * them authenticates the caller ITSELF (it verifies the platform's HMAC session token in
 * `_shared/sessionAuth.ts`), and Supabase's gateway JWT check rejects that custom token BEFORE the
 * code runs — so those two answered `{"code":"UNAUTHORIZED_INVALID_JWT_FORMAT"}` for every real
 * session and TWO UI panels rendered empty on the deployed site, while every source-level check
 * passed. The flag is a DEPLOY-TIME property: nothing in the code can enforce it, so it is pinned
 * here against `supabase/functions/DEPLOY.md`.
 *
 * WHAT IT PROVES: every `platform-*` function folder is named in DEPLOY.md with its
 * `--no-verify-jwt` deploy command, so a new function cannot be added silently.
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FN_DIR = resolve(ROOT, 'supabase/functions');
const DOC = resolve(FN_DIR, 'DEPLOY.md');

let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) fail += 1;
};

check('the deploy manifest exists', existsSync(DOC), 'supabase/functions/DEPLOY.md');
const doc = existsSync(DOC) ? readFileSync(DOC, 'utf8') : '';

const functions = readdirSync(FN_DIR, { withFileTypes: true })
  .filter((e) => e.isDirectory() && e.name.startsWith('platform-'))
  .map((e) => e.name)
  .sort();

check('at least one platform-* function exists', functions.length > 0, `${functions.length} found`);

const missing = functions.filter((n) => !doc.includes(`functions deploy ${n} --no-verify-jwt`));
check(
  'every platform-* function is declared with --no-verify-jwt',
  missing.length === 0,
  missing.length ? `UNDECLARED: ${missing.join(', ')}` : `${functions.length} declared`
);

check(
  'the doc states WHY (the gateway rejects the platform token)',
  /UNAUTHORIZED_INVALID_JWT_FORMAT/.test(doc) && /--no-verify-jwt/.test(doc)
);

console.log(`\nPLATFORM_FUNCTION_DEPLOYS: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
