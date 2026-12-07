// §Stage Integrations-3 (2026-12-07) — THE CREDENTIAL ROTATION GATE.
//
// WHY THIS EXISTS
// ---------------
// "Rotate" is a claim about stored secrets: that they were RE-ENCRYPTED and that the
// key version moved. A claim like that is easy to fake (bump a number, print "done")
// and impossible to notice. This gate EXECUTES the real rotation logic against a
// SCRIPTED vault and proves the properties that make the claim true:
//
//   1. a stored secret is READ and RE-WRITTEN (the re-encryption);
//   2. a secret that is NOT stored is SKIPPED — never counted as rotated;
//   3. a write that FAILS makes the whole rotation NOT complete (`ok:false`);
//   4. the key version is EXACTLY one higher, and never invented;
//   5. no VALUE is returned in the result — only names.
import { readFileSync } from 'node:fs';

let failures = 0;
let checks = 0;
const test = (name, ok, detail) => {
  checks++;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) {
    failures++;
    if (detail !== undefined) console.log(`      ${String(detail).slice(0, 500)}`);
  }
};

const ROOT = new URL('../', import.meta.url);
const MODULE = 'supabase/functions/_shared/credentialRotation.ts';
const mod = await import(new URL(MODULE, ROOT).href);
const { rotateCredentials, CREDENTIAL_PREFIX } = mod;

test('the module exposes rotateCredentials and the credential prefix', typeof rotateCredentials === 'function' && CREDENTIAL_PREFIX === 'integration_');

/** A scripted vault: `store` holds name → value; `failOn` names fail to write. */
function scriptedVault(store, failOn = []) {
  const reads = [];
  const writes = [];
  return {
    reads,
    writes,
    deps: {
      listNames: async () => Object.keys(store),
      readSecret: async (ref) => {
        reads.push(ref);
        const name = ref.startsWith('vault:') ? ref.slice(6) : ref;
        return store[name] ?? null;
      },
      writeSecret: async (name, value) => {
        writes.push({ name, value });
        return !failOn.includes(name);
      },
      now: () => '2026-12-07T00:00:00.000Z',
    },
  };
}

/* ── 1. the happy path: stored secrets are read AND re-written ─────────────── */
{
  const v = scriptedVault({ integration_openrouter: 'sk-or-1', integration_hunter: 'h-1' });
  const r = await rotateCredentials(4, v.deps);
  test('every stored secret is READ and RE-WRITTEN (the re-encryption happens)',
    v.writes.length === 2 && v.writes.every((w) => typeof w.value === 'string' && w.value.length > 0),
    JSON.stringify(v.writes));
  test('the key version is EXACTLY one higher', r.keyVersion === 5, r.keyVersion);
  test('the rotation reports ok and the two names', r.ok === true && r.rotated.length === 2 && r.failed.length === 0 && r.skipped.length === 0, JSON.stringify(r));
  test('the result carries NAMES and a version — never a value',
    !JSON.stringify(r).includes('sk-or-1') && !JSON.stringify(r).includes('h-1'), JSON.stringify(r));
}

/* ── 2. a secret that is NOT stored is SKIPPED, never counted as rotated ───── */
{
  const v = scriptedVault({ integration_openrouter: 'sk-or-1' });
  v.deps.listNames = async () => ['integration_openrouter', 'integration_missing'];
  const r = await rotateCredentials(1, v.deps);
  test('an absent secret is SKIPPED and is NOT counted as rotated',
    r.rotated.length === 1 && r.skipped.includes('integration_missing') && v.writes.length === 1,
    JSON.stringify(r));
  test('a skipped secret does NOT fail the rotation', r.ok === true, JSON.stringify(r));
}

/* ── 3. a FAILED write makes the whole rotation NOT complete ───────────────── */
{
  const v = scriptedVault({ integration_a: 'x', integration_b: 'y' }, ['integration_b']);
  const r = await rotateCredentials(1, v.deps);
  test('a failed write is reported as failed and the rotation is NOT ok',
    r.ok === false && r.failed.includes('integration_b') && r.rotated.includes('integration_a'),
    JSON.stringify(r));
}

/* ── 4. nothing stored at all is an honest no-op, not a fake success ───────── */
{
  const v = scriptedVault({});
  const r = await rotateCredentials(7, v.deps);
  test('with nothing stored the version still moves and NOTHING is claimed rotated',
    r.ok === true && r.rotated.length === 0 && v.writes.length === 0 && r.keyVersion === 8,
    JSON.stringify(r));
}

/* ── 5. the ONE prefix owner is honoured ──────────────────────────────────── */
{
  const v = scriptedVault({ integration_x: 'a' });
  let seen = null;
  v.deps.listNames = async (prefix) => { seen = prefix; return ['integration_x']; };
  await rotateCredentials(1, v.deps, 'integration_keepa');
  test('a per-card rotation scopes the list to that card\'s prefix', seen === 'integration_keepa', seen);
}

/* ── 6. this gate is not vacuous ──────────────────────────────────────────── */
{
  const src = readFileSync(new URL(MODULE, ROOT), 'utf8');
  test('the source really writes the secret back (a re-encryption, not a number bump)',
    /writeSecret\(name, value\)/.test(src) && /readSecret\(/.test(src));
  test('the source treats an absent secret as skipped, never as rotated',
    /skipped\.push\(name\)/.test(src));
}

console.log(failures === 0 ? 'CREDENTIAL_ROTATION_PASS' : `CREDENTIAL_ROTATION_FAIL (${failures} of ${checks})`);
process.exit(failures === 0 ? 0 : 1);
