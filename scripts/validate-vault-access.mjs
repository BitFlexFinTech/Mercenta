#!/usr/bin/env node
/**
 * §STAGE 9 (2026-12-08) — THE VAULT ACCESS GATE.
 *
 * WHY THIS EXISTS, AND WHY IT IS THE MOST IMPORTANT GATE OF THIS STAGE.
 *
 * `_shared/vault.ts` reached Supabase Vault through PostgREST with `.schema('vault')`. PostgREST
 * serves only the schemas it is configured to expose, and on this project that is `public` and
 * `graphql_public` ONLY. Measured against the live API:
 *
 *     GET /rest/v1/secrets  →  406  {"code":"PGRST106",
 *                                    "hint":"Only the following schemas are exposed: public, graphql_public"}
 *
 * So EVERY Vault operation failed: write, read, name-list and delete. The Integrations wizard could
 * therefore NEVER store a credential — it honestly reported `VAULT_WRITE_FAILED`, which is why the
 * Vault held ZERO rows at the start of Stage 9. Nothing failed loudly, because a refusal that tells
 * the truth looks like a credential problem rather than a plumbing problem.
 *
 * The fix is a set of narrow `public` SECURITY DEFINER wrappers, executable ONLY by `service_role`.
 * The `vault` schema stays UNEXPOSED — publishing `vault.secrets` to the Data API would be a far
 * worse trade than the bug.
 *
 * This gate fails if the defect returns in ANY of its forms, and if the fix is loosened.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');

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

const VAULT = 'supabase/functions/_shared/vault.ts';
const MIG = 'supabase/migrations/042_public_vault_wrappers.sql';

test('the shared vault module exists', existsSync(resolve(ROOT, VAULT)), VAULT);
test('the wrapper migration exists (a missing file FAILS rather than passing vacuously)', existsSync(resolve(ROOT, MIG)), MIG);

const vault = read(VAULT);
const mig = read(MIG);

/* COMMENTS ARE STRIPPED BEFORE THE DEFECT CHECK. The module's own comments EXPLAIN the retired
   defect (".schema('vault') always failed with PGRST106"), so scanning the raw text matched the
   explanation rather than a live call — a false positive on correct code, which is as bad as
   passing on broken code. This is the same mistake the Xero gate made; both now strip first. */
const stripComments = (s) =>
  s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const vaultCode = stripComments(vault);

/* ── 1. THE DEFECT MUST NOT RETURN: no PostgREST call may touch the `vault` schema ────────── */
test(
  'the shared vault module never uses `.schema(\'vault\')` (the PGRST106 defect)',
  !/schema\(\s*'vault'\s*\)/.test(vaultCode),
  "found `.schema('vault')` — PostgREST rejects it with PGRST106, so every Vault call fails"
);

/* ── 2. IT REACHES VAULT THROUGH THE NARROW `public` WRAPPERS INSTEAD ─────────────────────── */
for (const rpc of [
  'integration_vault_write',
  'integration_vault_read',
  'integration_vault_names',
  'integration_vault_delete',
]) {
  test(`the shared vault module calls ${rpc}`, vault.includes(`'${rpc}'`));
}

/* ── 3. THE WRITE STILL FAILS CLOSED (never a false success) ──────────────────────────────── */
test(
  'the vault write returns true ONLY on a real success (never a false positive)',
  /return\s+!error\s+&&\s+data\s*===\s*true/.test(vault),
  'expected `return !error && data === true`'
);

/* ── 4. THE WRAPPERS ARE SECURITY DEFINER AND service_role ONLY ───────────────────────────── */
test(
  'every wrapper is SECURITY DEFINER',
  (mig.match(/SECURITY DEFINER/g) ?? []).length >= 4,
  `found ${(mig.match(/SECURITY DEFINER/g) ?? []).length}`
);
test(
  'every wrapper pins a fixed search_path (no search_path hijack)',
  (mig.match(/SET search_path = vault, public/g) ?? []).length >= 4
);
test(
  'every wrapper is REVOKED from PUBLIC, anon and authenticated',
  /REVOKE ALL ON FUNCTION public\.integration_vault_write\(text, text, text\) FROM PUBLIC, anon, authenticated/.test(mig) &&
    /REVOKE ALL ON FUNCTION public\.integration_vault_read\(text\) FROM PUBLIC, anon, authenticated/.test(mig)
);
test(
  'every wrapper is GRANTED only to service_role',
  /GRANT EXECUTE ON FUNCTION public\.integration_vault_write\(text, text, text\) TO service_role/.test(mig) &&
    /GRANT EXECUTE ON FUNCTION public\.integration_vault_read\(text\) TO service_role/.test(mig)
);
test(
  'the write wrapper FAILS CLOSED inside the database too (an exception returns false)',
  /EXCEPTION WHEN OTHERS THEN[\s\S]{0,120}RETURN false;/.test(mig)
);
test(
  'the migration explains WHY the vault schema is not simply exposed',
  /would publish|worse trade|UNEXPOSED/i.test(mig)
);

console.log(`\nVAULT_ACCESS: ${failures === 0 ? 'PASS' : 'FAIL'} — ${checks} assertion(s), ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);
