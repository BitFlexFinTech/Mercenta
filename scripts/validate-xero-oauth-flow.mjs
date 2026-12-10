#!/usr/bin/env node
/**
 * §STAGE 9 (2026-12-08) — THE XERO ONE-CLICK FLOW GATE.
 *
 * WHY THIS EXISTS. Adding the one-click Xero sign-in exposed FOUR defects that no existing gate
 * could see, and each is pinned here so it cannot return:
 *
 *   1. THE TOKENS WERE STORED IN PLAINTEXT. `019_create_xero_tables.sql` documents
 *      `xero_connections.access_token` / `.refresh_token` as "encrypted at rest" — but NOTHING
 *      encrypted them; the OAuth flow wrote LIVE tokens into ordinary text columns. A comment that
 *      promises encryption is worse than no comment, because it is believed.
 *   2. THE SAME COLUMNS ARE `NOT NULL`, so a fix that writes `null` would fail at runtime.
 *   3. There was NO `secret_ref` column for the encrypted value's reference (migration 041 adds it,
 *      with a constraint that it must be a `vault:` reference).
 *   4. The flow must request `offline_access`, or Xero issues NO refresh token and the user is forced
 *      to re-login — which is exactly what the one-click flow exists to avoid.
 *
 * Every fact is read from the SOURCE, and every check FAILS LOUDLY if its source disappears
 * (rule 10: a check that finds nothing is a failure, not a pass).
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PLATFORM = '/Users/tadii/Desktop/mercenta-frontend-v1';
const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');
const readPlatform = (p) => readFileSync(resolve(PLATFORM, p), 'utf8');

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

const FN = 'supabase/functions/xero-token/index.ts';
const MIG = 'supabase/migrations/041_xero_tokens_to_vault.sql';
/* §Stage 0.4x (2026-12-10) — the PLATFORM-LEVEL correction migration. */
const PLAT_MIG = 'supabase/migrations/043_xero_platform_connection.sql';
const TM = 'src/services/xero/tokenManager.ts';

test('the xero-token function exists', existsSync(resolve(ROOT, FN)), FN);
test('the vault migration exists (a missing file FAILS rather than passing vacuously)', existsSync(resolve(ROOT, MIG)), MIG);

const fn = read(FN);

/* ── 1. THE TOKENS GO TO THE VAULT, ENCRYPTED ─────────────────────────────── */
test(
  'xero-token writes the tokens through the Vault writer (encrypted at rest)',
  /writeVaultSecret\(/.test(fn),
  'expected a writeVaultSecret(...) call'
);
test(
  'xero-token FAILS CLOSED when the Vault write fails (it does not pretend to have stored)',
  /if\s*\(!stored\)/.test(fn) && /VAULT_WRITE_FAILED/.test(fn)
);

/* ── 2. NO LIVE TOKEN IS EVER PUT BACK INTO A PLAINTEXT COLUMN ───────────── */
/* SCOPE MATTERS HERE: the tokens DO appear in the Vault PAYLOAD (`JSON.stringify({access_token:
   data.access_token, …})`), which is correct — that is how they reach the encrypted store. The
   defect is writing them into the `xero_connections` UPDATE, so this check reads THAT object
   specifically rather than the whole file. (The first version of this gate matched the payload and
   reported a false failure — a gate that fails on correct code is as bad as one that passes on
   broken code.) */
const connUpdate = fn.match(/\.from\('xero_connections'\)\s*\.update\(\{([\s\S]*?)\}\)/);
const connBody = connUpdate ? connUpdate[1] : '';
test(
  'the xero_connections UPDATE object was found (otherwise this check proves nothing)',
  connUpdate !== null
);
test(
  'the xero_connections UPDATE never writes a LIVE token into a plaintext column',
  connUpdate !== null && !/data\.(access|refresh)_token/.test(connBody),
  connUpdate ? connBody.replace(/\s+/g, ' ').slice(0, 200) : 'no update object found'
);
test(
  'xero-token CLEARS the plaintext columns (the NOT NULL columns use \'\', never null)',
  /access_token:\s*''/.test(connBody) &&
    /refresh_token:\s*''/.test(connBody) &&
    !/access_token:\s*null/.test(connBody)
);
test(
  'xero-token stores the row REFERENCE as a vault: reference',
  /vaultSecretRef\(/.test(fn) && /secret_ref:/.test(fn)
);

/* ── 3. THE MIGRATION PROVIDES THE COLUMN AND THE vault: CONSTRAINT ───────── */
const mig = read(MIG);
test(
  'migration 041 adds secret_ref',
  /ADD COLUMN IF NOT EXISTS secret_ref/.test(mig)
);
test(
  'migration 041 CONSTRAINS secret_ref to a `vault:` reference',
  /CHECK\s*\(secret_ref IS NULL OR secret_ref LIKE 'vault:%'\)/.test(mig)
);
test(
  'migration 041 CORRECTS the false "encrypted at rest" comments (the describer is repaired)',
  /DEPRECATED and MUST stay empty/.test(mig) && /COMMENT ON COLUMN/.test(mig)
);

/* ── 4. offline_access IS REQUESTED, or no refresh token is ever issued ───── */
const tm = readPlatform(TM);
test(
  'the authorization URL requests offline_access (otherwise no refresh token is issued)',
  /buildAuthorizationUrl/.test(tm) && /offline_access/.test(tm)
);
test(
  'the authorization URL carries a `state` parameter (CSRF protection)',
  /state/.test(tm) && /response_type:\s*'code'/.test(tm)
);

/* ── 5. NO UNSIGNED TOKEN IS TRUSTED, IN THIS FLOW TOO ───────────────────── */
test(
  'xero-token VERIFIES the session signature itself (never a decode-only check)',
  /verifyToken\(/.test(fn) && /MERCENTA_SESSION_SECRET/.test(fn) && !/operatorFromAuthorization/.test(fn)
);
test(
  'xero-token refuses with a stated code when the session secret is unconfigured (fail-closed)',
  /if\s*\(!sessionSecret\)/.test(fn) && /SESSION_SECRET_UNCONFIGURED/.test(fn)
);

/* ── 6. THE ONE-CLICK FLOW: BUTTON + CALLBACK (added 2026-12-09) ─────────────
   The platform repo holds the UI and the static callback; these assert the SAFETY properties, not
   just that the files exist. */
const CALLBACK = `${PLATFORM}/public/api/accounting/xero/callback/index.html`;
/* §Stage 9 (2026-12-09) — REPOINTED TO THE LIVE SCREEN, AND THAT IS THE WHOLE POINT.
   The gate first pointed at `components/admin/integrations/IntegrationsPanel.tsx` — which is imported
   by NOTHING and is therefore NOT IN THE BUILT BUNDLE. A control added there is invisible to every
   user, and every source-level check still passes. That is the 2026-12-07 defect verbatim.
   `src/next/screens/admin/AdminIntegrationsView.tsx` is the file the built chunk
   (`AdminIntegrationsScreen-*.js`) actually renders, so it is the one the gate must read. */
const PANEL = `${PLATFORM}/src/next/screens/admin/AdminIntegrationsView.tsx`;
/** The dead file, kept ONLY so the gate can assert nobody mistakes it for the live one again. */
const DEAD_PANEL = `${PLATFORM}/src/components/admin/integrations/IntegrationsPanel.tsx`;

test('the Xero callback page exists at the registered redirect path', existsSync(CALLBACK), CALLBACK);
test('the Integrations panel exists', existsSync(PANEL), PANEL);

const cb = existsSync(CALLBACK) ? readFileSync(CALLBACK, 'utf8') : '';
const panel = existsSync(PANEL) ? readFileSync(PANEL, 'utf8') : '';

test(
  'the callback VERIFIES state and REFUSES a mismatch (CSRF)',
  /state !== expected/.test(cb) && /REFUSED/.test(cb)
);
test(
  'the callback clears the state after use (single use — a replay cannot pass again)',
  /removeItem\(STATE_KEY\)/.test(cb)
);
/* Strip HTML/JS comments before the "courier, not an authority" check: the page's own comment
   EXPLAINS that the exchange happens in `xero-token`, so scanning raw text matched the explanation
   rather than a live call. Same false-positive class as the other gates; strip first. */
const cbCode = cb.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
test(
  'the callback performs NO token exchange and holds NO credential (it is a courier, not an authority)',
  !/xero-token/.test(cbCode) && !/client_secret/i.test(cbCode)
);
test(
  'the callback hands the code back via postMessage, same-origin only',
  /postMessage/.test(cb) && /window\.location\.origin/.test(cb)
);
test(
  'the panel has a "Connect Xero" button, shown ONLY on the xero card',
  /'Connect Xero'/.test(panel) && /id === 'xero'/.test(panel)
);
test(
  'the button builds the authorize URL and exchanges through the session-bearing helper',
  /buildAuthorizationUrl\(/.test(panel) && /exchangeCodeForTokens\(/.test(panel)
);
/* ── §Stage 0.4x (2026-12-10) — XERO IS PLATFORM-LEVEL: NO BRAND IS REQUIRED. ────────────────────
   This REPLACES the older assertion 'the button refuses when no brand is open …'. That assertion
   described the per-brand model, which the owner has corrected: Xero is Mercenta's OWN company
   accounting connection, set up once by the Super Admin. Per the removal-coherence rule the old
   assertion is not deleted — it is REPOINTED so the opposite fact is now pinned. */
test(
  'the connect button REQUIRES NO BRAND (Xero is platform-level, not per brand)',
  /NO BRAND IS REQUIRED/.test(panel) &&
    !/No brand is open/.test(panel) &&
    !/activeBrandId/.test(panel),
  'the live screen must no longer refuse for want of a brand'
);
test(
  'the exchange sends NO partnerId (the function writes the PLATFORM row)',
  !/exchangeCodeForTokens\([^)]*partnerId/.test(panel),
  'a partnerId in the exchange call would re-create the per-brand model'
);
test(
  'the platform migration makes partner_id NULLABLE and DROPS NO COLUMN (no data destroyed)',
  existsSync(resolve(ROOT, PLAT_MIG)) &&
    /ALTER COLUMN partner_id DROP NOT NULL/.test(read(PLAT_MIG)) &&
    !/DROP COLUMN/i.test(read(PLAT_MIG)),
  PLAT_MIG
);
test(
  'AT MOST ONE platform Xero row can exist (partial unique index on a constant)',
  /xero_connections_one_platform_row/.test(read(PLAT_MIG)),
  'two competing company connections must be impossible'
);
test(
  'the server reads the platform scope from ONE owner module',
  existsSync(resolve(ROOT, 'supabase/functions/_shared/xeroConnection.ts')) &&
    /PLATFORM_XERO_SCOPE/.test(read('supabase/functions/_shared/xeroConnection.ts')) &&
    /readPlatformXeroTokens/.test(fn),
  'supabase/functions/_shared/xeroConnection.ts'
);
test(
  'AUTO-REFRESH IS SERVER-SIDE: no plaintext-column read remains and the function reads Vault',
  !/readTokensFromDb/.test(tm) && /readPlatformXeroTokens/.test(fn),
  'the emptied plaintext columns made the old refresh impossible'
);
test(
  'every client-side Xero read targets the PLATFORM row (no per-brand filter remains)',
  !/eq\('partner_id'/.test(tm) &&
    !/eq\('partner_id'/.test(readPlatform('src/services/xero/xeroSync.ts')) &&
    !/eq\('partner_id'/.test(readPlatform('src/components/admin/AccountingPanel.tsx')),
  'a surviving .eq(partner_id) would read a row that no longer exists'
);
test(
  'the LIVE screen is the one wired to the built chunk (the dead panel is not imported anywhere)',
  /AdminIntegrationsView/.test(readFileSync(`${PLATFORM}/src/next/screens/admin/AdminIntegrationsScreen.tsx`, 'utf8')) &&
    !/IntegrationsPanel'/.test(readFileSync(`${PLATFORM}/src/next/screens/admin/AdminIntegrationsScreen.tsx`, 'utf8'))
);
test(
  'the DHL test-environment label is set in the LIVE screen (not only in the dead panel)',
  /DHL test environment/.test(readFileSync(`${PLATFORM}/src/next/screens/admin/AdminIntegrationsScreen.tsx`, 'utf8'))
);
test(
  'the dead panel still exists but is NOT the source of the live controls (documented, not relied on)',
  existsSync(DEAD_PANEL)
);

console.log(`\nXERO_OAUTH_FLOW: ${failures === 0 ? 'PASS' : 'FAIL'} — ${checks} assertion(s), ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);
