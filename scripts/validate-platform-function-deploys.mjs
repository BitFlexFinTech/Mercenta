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
 *
 * §STAGE 9 (2026-12-08) — WIDENED, AND THE DEFECT THAT FORCED IT.
 * The gate only ever looked at folders whose name STARTS WITH `platform-`. The app also calls
 * functions NOT named that way — `integration-connect`, `integration-secrets-status`,
 * `spapi-token-exchange`, `xero-token` — and they were covered by NOTHING, so the SAME defect
 * recurred in a second place: the deployed `spapi-token-exchange` answered
 * `401 UNAUTHORIZED_INVALID_JWT_FORMAT` to the app's own session token, exactly as the two
 * `platform-*` functions had. A gate that covers a NAMING CONVENTION instead of the ACTUAL CALL
 * SITES cannot catch the second instance of the bug it was written for.
 *
 * It now DISCOVERS the functions the app calls (a quoted literal in the platform repo's `src/`
 * that exactly matches a real function folder) and checks the flag in BOTH directions: a called
 * function that authenticates its own caller MUST carry the flag, and one that does not MUST NOT,
 * because the gateway check is then the only thing authenticating it.
 *
 * RULE 10 — a check that finds NOTHING is a FAILURE: an empty discovery fails loudly rather than
 * reporting a comfortable green.
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FN_DIR = resolve(ROOT, 'supabase/functions');
const DOC = resolve(FN_DIR, 'DEPLOY.md');
/** The platform repo holds the CALL SITES; this repo holds the functions. */
const PLATFORM_SRC = '/Users/tadii/Desktop/mercenta-frontend-v1/src';

/** Every .ts/.tsx file under a directory, recursively. */
function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(p);
  }
  return out;
}

let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) fail += 1;
};

check('the deploy manifest exists', existsSync(DOC), 'supabase/functions/DEPLOY.md');
const doc = existsSync(DOC) ? readFileSync(DOC, 'utf8') : '';

const functions = readdirSync(FN_DIR, { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith('_'))
  .map((e) => e.name)
  .sort();

check('at least one function folder exists', functions.length > 0, `${functions.length} found`);

/* ── the retained `platform-*` coverage ───────────────────────────────────── */
const platformFns = functions.filter((n) => n.startsWith('platform-'));
const missingPlatform = platformFns.filter(
  (n) => !doc.includes(`functions deploy ${n} --no-verify-jwt`)
);
check(
  'every platform-* function is declared with --no-verify-jwt',
  missingPlatform.length === 0,
  missingPlatform.length
    ? `UNDECLARED: ${missingPlatform.join(', ')}`
    : `${platformFns.length} declared`
);

/* ── DISCOVERY — the functions the app actually CALLS ─────────────────────── */
/* TWO call shapes, because the app uses both and a regex that knew only one of them missed
   `xero-token` entirely (it is called as `${baseUrl}/functions/v1/xero-token`):
     · a quoted literal that EXACTLY matches a real function folder — `postFunction('integration-connect')`;
     · the Edge-Function URL form — `/functions/v1/<name>` in any quote style.
   A provider id such as 'xero' matches no folder and is ignored; 'dhl' matches the real `dhl`
   function and is correctly treated as a call site. */
const fnSet = new Set(functions);
const called = new Set();
if (existsSync(PLATFORM_SRC)) {
  for (const file of walk(PLATFORM_SRC)) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/'([a-z][a-z0-9-]{2,})'/g)) {
      if (fnSet.has(m[1])) called.add(m[1]);
    }
    for (const m of src.matchAll(/functions\/v1\/([a-z][a-z0-9-]{2,})/g)) {
      if (fnSet.has(m[1])) called.add(m[1]);
    }
  }
}
const calledSorted = [...called].sort();

check(
  'the discovery step found the call sites (an EMPTY discovery FAILS rather than passing vacuously)',
  calledSorted.length > 0,
  `${calledSorted.length} called: ${calledSorted.join(', ')}`
);

/* A declared command, with a BOUNDARY — `functions deploy send-email` may be followed by a flag,
   a backtick or a newline, so requiring a trailing space (the original form) wrongly reported a
   correctly-declared flagless function as UNDECLARED. The negative lookahead stops `send-email`
   from matching a longer name such as `send-email-v2`. */
const declaredSomehow = (n) => new RegExp(`functions deploy ${n}(?![a-z0-9-])`).test(doc);
const undeclared = calledSorted.filter((n) => !declaredSomehow(n));
check(
  'every function the app CALLS is declared in DEPLOY.md',
  undeclared.length === 0,
  undeclared.length ? `UNDECLARED: ${undeclared.join(', ')}` : `${calledSorted.length} declared`
);

/* THE TWO AUTH HELPERS DEMAND OPPOSITE FLAGS, AND CONFLATING THEM IS A SECURITY DEFECT.
   This distinction was got wrong on the first attempt at this gate, and the correction matters:
     · `sessionAuth` (verifyToken / HMAC-SHA256) VERIFIES THE SIGNATURE ITSELF, so the gateway
       CANNOT verify a custom token → the function MUST carry `--no-verify-jwt`, or it can never
       be called at all.
     · `operatorFromAuthorization` DECODES THE PAYLOAD WITHOUT VERIFYING IT — its own header says
       the role claim is "only safe because Supabase's gateway VERIFIES the token signature before
       the function runs" → the function MUST NOT carry the flag, because with it set a FORGED,
       unsigned token would be trusted as an operator. */
const SELF_VERIFIES = /sessionAuth|verifyToken/;
const GATEWAY_TRUSTING = /operatorFromAuthorization/;
const selfVerifying = new Set();
const gatewayTrusting = new Set();
for (const n of functions) {
  const entry = resolve(FN_DIR, n, 'index.ts');
  if (!existsSync(entry)) continue;
  const src = readFileSync(entry, 'utf8');
  if (SELF_VERIFIES.test(src)) selfVerifying.add(n);
  else if (GATEWAY_TRUSTING.test(src)) gatewayTrusting.add(n);
}
const declaredWithFlag = (n) => doc.includes(`functions deploy ${n} --no-verify-jwt`);

const needsFlagButLacks = calledSorted.filter((n) => selfVerifying.has(n) && !declaredWithFlag(n));
check(
  'every CALLED function that verifies its own signature IS declared with --no-verify-jwt',
  needsFlagButLacks.length === 0,
  needsFlagButLacks.length
    ? `CAN NEVER BE CALLED (the gateway cannot verify its custom token): ${needsFlagButLacks.join(', ')}`
    : `${calledSorted.filter((n) => selfVerifying.has(n)).length} self-verifying`
);

const flagButMustNot = calledSorted.filter((n) => !selfVerifying.has(n) && declaredWithFlag(n));
check(
  'NO called function carries --no-verify-jwt unless it verifies its own signature',
  flagButMustNot.length === 0,
  flagButMustNot.length
    ? `PRIVILEGE ESCALATION — a FORGED unsigned token would be trusted: ${flagButMustNot.join(', ')}`
    : `none (${calledSorted.filter((n) => gatewayTrusting.has(n)).length} trust the gateway instead)`
);

check(
  'the doc states WHY (the gateway rejects the platform token)',
  /UNAUTHORIZED_INVALID_JWT_FORMAT/.test(doc) && /--no-verify-jwt/.test(doc)
);

console.log(`\nPLATFORM_FUNCTION_DEPLOYS: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
