// §Stage Integrations-2 (2026-12-07) — THE TWO INTEGRATION REGISTRIES CANNOT DRIFT.
//
// WHY THIS EXISTS
// ---------------
// The Integrations registry exists TWICE: once in this repository (the public
// site) and once in the platform repository
// (`/Users/tadii/Desktop/mercenta-frontend-v1/src/integrations/registry.ts`).
// They had genuinely DRIFTED: the homepage registry carried `palletline` and
// `delta_fulfillment` with credential fields, while the platform's did not — so
// the platform could not configure a carrier §13.3 of the operating model says
// MUST STAY. Nothing failed, because nothing compared them.
//
// Two repositories cannot share one file without a build step, so the honest
// fix is the one this project uses everywhere else: ONE OWNER, PINNED BY A GATE.
// This gate reads BOTH files and fails on any difference in the provider set, the
// display order, the auth method, or a provider's field keys.
//
// RULE 10 — A CHECK THAT FINDS NOTHING IS A FAILURE. If the platform registry is
// absent this gate FAILS LOUDLY rather than reporting a comfortable green: on
// this machine both repositories always exist, so a missing file means the check
// has silently stopped checking.
import { readFileSync, existsSync } from 'node:fs';

let failures = 0;
let checks = 0;
const test = (name, ok, detail) => {
  checks++;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) {
    failures++;
    if (detail !== undefined) console.log(`      ${String(detail).slice(0, 700)}`);
  }
};

const HOME_REGISTRY = new URL('../src/integrations/registry.ts', import.meta.url);
const PLATFORM_REGISTRY =
  '/Users/tadii/Desktop/mercenta-frontend-v1/src/integrations/registry.ts';

/* ── the discovery step — and it must find BOTH files ──────────────────────── */
test('the homepage registry exists', existsSync(HOME_REGISTRY));
test(
  'the PLATFORM registry exists (a missing file FAILS rather than passing vacuously)',
  existsSync(PLATFORM_REGISTRY),
  PLATFORM_REGISTRY
);
if (!existsSync(HOME_REGISTRY) || !existsSync(PLATFORM_REGISTRY)) {
  console.log(
    failures === 0 ? 'REGISTRY_PARITY_PASS' : `REGISTRY_PARITY_FAIL (${failures} of ${checks})`
  );
  process.exit(failures === 0 ? 0 : 1);
}

const home = readFileSync(HOME_REGISTRY, 'utf8');
const platform = readFileSync(PLATFORM_REGISTRY, 'utf8');

/* ── extraction: the top-level provider blocks, brace-matched ──────────────── */
function providerBlocks(src) {
  const from = src.indexOf('export const INTEGRATION_REGISTRY');
  const to = src.indexOf('export const INTEGRATION_ORDER');
  if (from < 0 || to < 0) return null;
  const body = src.slice(from, to);
  const out = {};
  const re = /^  ([a-z][a-z0-9_]*): \{/gm;
  const hits = [];
  let m;
  while ((m = re.exec(body))) hits.push({ id: m[1], at: m.index + m[0].length - 1 });
  for (const hit of hits) {
    let depth = 0;
    let j = hit.at;
    for (; j < body.length; j++) {
      if (body[j] === '{') depth++;
      else if (body[j] === '}') {
        depth--;
        if (depth === 0) break;
      }
    }
    out[hit.id] = body.slice(hit.at, j + 1);
  }
  return out;
}

function orderOf(src) {
  const m = src.match(/export const INTEGRATION_ORDER: IntegrationId\[\] = \[([\s\S]*?)\n\];/);
  if (!m) return null;
  return [...m[1].matchAll(/'([a-z][a-z0-9_]*)'/g)].map((x) => x[1]);
}

const homeBlocks = providerBlocks(home);
const platformBlocks = providerBlocks(platform);
const homeOrder = orderOf(home);
const platformOrder = orderOf(platform);

test('the homepage registry parsed', Boolean(homeBlocks) && Boolean(homeOrder));
test('the platform registry parsed', Boolean(platformBlocks) && Boolean(platformOrder));
if (!homeBlocks || !platformBlocks || !homeOrder || !platformOrder) {
  console.log(`REGISTRY_PARITY_FAIL (${failures} of ${checks})`);
  process.exit(1);
}

/* ── 1. the same providers ─────────────────────────────────────────────────── */
const homeIds = Object.keys(homeBlocks).sort();
const platformIds = Object.keys(platformBlocks).sort();
test(
  'both registries declare the SAME set of providers',
  homeIds.join(',') === platformIds.join(','),
  `homepage-only=[${homeIds.filter((i) => !platformIds.includes(i)).join(', ')}] platform-only=[${platformIds
    .filter((i) => !homeIds.includes(i))
    .join(', ')}]`
);

/* ── 2. the same display order ─────────────────────────────────────────────── */
test(
  'both registries declare the SAME display order',
  homeOrder.join(',') === platformOrder.join(','),
  `homepage=[${homeOrder.join(',')}] platform=[${platformOrder.join(',')}]`
);

/* ── 3. the same auth method and the same FIELD KEYS per provider ──────────── */
const authOf = (b) => (b.match(/authMethod:\s*'([a-z_]+)'/) || [, '?'])[1];
const fieldKeysOf = (b) =>
  [...b.matchAll(/key:\s*'([a-z0-9_]+)'/g)].map((x) => x[1]).join(',');

const drift = [];
for (const id of homeIds) {
  if (!platformBlocks[id]) continue;
  const a = authOf(homeBlocks[id]);
  const b = authOf(platformBlocks[id]);
  if (a !== b) drift.push(`${id}: authMethod ${a} vs ${b}`);
  const fa = fieldKeysOf(homeBlocks[id]);
  const fb = fieldKeysOf(platformBlocks[id]);
  if (fa !== fb) drift.push(`${id}: fields [${fa}] vs [${fb}]`);
}
test(
  'every provider has the SAME auth method and the SAME field keys in both registries',
  drift.length === 0,
  drift.join(' | ')
);

/* ── 4. the gate is not vacuous — it is actually comparing something ───────── */
test('the comparison is non-empty (a gate that compares nothing proves nothing)', homeIds.length >= 20, homeIds.length);

console.log(
  failures === 0 ? 'REGISTRY_PARITY_PASS' : `REGISTRY_PARITY_FAIL (${failures} of ${checks})`
);
process.exit(failures === 0 ? 0 : 1);
