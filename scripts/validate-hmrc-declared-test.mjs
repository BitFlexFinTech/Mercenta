#!/usr/bin/env node
/**
 * §STAGE 9 (2026-12-09) — THE HMRC DECLARED-TEST GATE.
 *
 * WHY THIS EXISTS. The HMRC card's declared test was
 * `GET https://api.service.hmrc.gov.uk/hello/application` with a bearer token. Measured against the
 * credentials the project holds it answers
 *
 *   403 RESOURCE_FORBIDDEN — "The application is not subscribed to the API which it is attempting to invoke"
 *
 * so it could NEVER pass: Mercenta's HMRC app is subscribed to the **VAT API**, not to
 * hello/application. A declared test that cannot pass is worse than none — it makes a working
 * credential look broken.
 *
 * Two further facts are pinned here because each was MEASURED, and each is the kind of thing that
 * gets "tidied" back into a broken state by a later session:
 *
 *   1. THE PARAMETERS MUST GO IN A FORM BODY. The identical request with the parameters in the QUERY
 *      STRING answers
 *       403 "Blocked due to sensitive data being incorrectly passed as a query parameter"
 *      while the form body answers 200. HMRC refuses credentials in a query string outright.
 *   2. THE TEST MUST BE READ-ONLY. It mints a short-lived `read:vat` token on the SANDBOX and files
 *      no return, submits nothing and reads no taxpayer record.
 *
 * A CHECK THAT FINDS NOTHING IS A FAILURE (rule 10): if the file cannot be read, this gate FAILS
 * rather than reporting a comfortable green.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PLATFORM = '/Users/tadii/Desktop/mercenta-frontend-v1';

let failures = 0;
let checks = 0;
const test = (name, ok, detail) => {
  checks++;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) {
    failures++;
    if (detail !== undefined) console.log(`      ${String(detail).slice(0, 400)}`);
  }
};

const FN = 'supabase/functions/_shared/providerConnect.ts';
test('the shared provider-test module exists', existsSync(resolve(ROOT, FN)), FN);
const src = existsSync(resolve(ROOT, FN)) ? readFileSync(resolve(ROOT, FN), 'utf8') : '';

/* Isolate the hmrc entry so the assertions cannot accidentally read another provider's block. */
const hmrcStart = src.indexOf('hmrc: {');
const hmrcBlock = hmrcStart >= 0 ? src.slice(hmrcStart, hmrcStart + 1600) : '';

test('the hmrc declared test was found (a check that finds nothing is a FAILURE)', hmrcBlock.length > 0);

test(
  'HMRC points at the SANDBOX VAT API token endpoint, not hello/application',
  /test-api\.service\.hmrc\.gov\.uk\/oauth\/token/.test(hmrcBlock)
);
test(
  'HMRC no longer uses the hello/application endpoint that answers 403 RESOURCE_FORBIDDEN',
  !/hello\/application/.test(hmrcBlock)
);
test(
  'HMRC sends the parameters in a FORM BODY (a query string is refused with 403)',
  /formBody:/.test(hmrcBlock) && /grant_type: 'client_credentials'/.test(hmrcBlock)
);
test(
  'HMRC requests the read:vat scope the app IS subscribed to',
  /scope: 'read:vat'/.test(hmrcBlock)
);
test(
  'HMRC sends the client id and secret, never the credential in the URL',
  /client_id: credential\.trim\(\)/.test(hmrcBlock) && /client_secret:/.test(hmrcBlock) &&
    !/client_secret=\$\{/.test(hmrcBlock)
);
test(
  'the seam can send a form body at all (otherwise the declaration above is inert)',
  /test\.formBody \? test\.formBody\(credential, fields\)/.test(src) &&
    /application\/x-www-form-urlencoded/.test(src)
);
test(
  'the declared call is described as read-only (files no return, reads no taxpayer record)',
  /Files no return and reads no taxpayer record/.test(hmrcBlock)
);

/* The card must actually collect a client secret, or the test can never send one. */
const HOME_REG = resolve(ROOT, 'src/integrations/registry.ts');
const PLAT_REG = resolve(PLATFORM, 'src/integrations/registry.ts');
for (const [label, p] of [['homepage', HOME_REG], ['platform', PLAT_REG]]) {
  const reg = existsSync(p) ? readFileSync(p, 'utf8') : '';
  const i = reg.indexOf('hmrc: {');
  const block = i >= 0 ? reg.slice(i, i + 1200) : '';
  test(`the ${label} HMRC card collects a client_secret field`, /key: ?'client_secret'/.test(block));
  test(`the ${label} HMRC card labels api_key as the client id`, /HMRC Client ID/.test(block));
}

console.log(`\nHMRC_DECLARED_TEST: ${failures === 0 ? 'PASS' : 'FAIL'} — ${checks} assertion(s), ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);
