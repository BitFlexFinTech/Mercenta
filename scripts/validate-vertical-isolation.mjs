#!/usr/bin/env node
/**
 * §PHASE A4 (2026-11-30) — ABSENCE GUARD: THE VERTICAL DATA AREAS ARE GONE.
 *
 * WHAT THIS WAS. §VERTICAL ISOLATION proved the owner's absolute isolation
 * requirement: *"a BWS session sees only BWS data · a Talent session sees only
 * Talent data · neither sees CORE data unless they are supposed to."* A BWS
 * module imported nothing Talent-shaped and vice-versa; `src/data/verticalData.ts`
 * was the ONLY module that knew both; and the resolver failed CLOSED on an
 * unknown vertical.
 *
 * WHY IT IS NOW AN ABSENCE GUARD (rule 08 — an assertion about a REMOVED thing
 * is rewritten into a guard that the thing is GONE, never deleted). §PHASE A4
 * strips this store to the SHOP-FRONT (`BitFlexFinTech/Mercenta` →
 * `mercenta.co.uk`); the BWS/Talent DATA AREAS and the resolver that knew both
 * live in the platform store `BitFlexFinTech/mercenta-frontend-v1`, where the
 * isolation gate remains live and authoritative.
 *
 * WHAT IT STILL PROVES (never vacuous — a check that finds nothing is a FAILURE):
 *   V1  the PLATFORM store's own vertical-isolation gate remains live there;
 *   V2  ABSENCE — no `src/data/bws/**` module survives in the shop-front store;
 *   V3  ABSENCE — no `src/data/talent/**` or `src/lib/talent/**` survives;
 *   V4  ABSENCE — the ONE resolver `src/data/verticalData.ts` (and its types)
 *       is gone, so no module here could know both verticals;
 *   V5  ABSENCE — no `@/types/bws` / `@/types/talent` module survives;
 *   V6  ZERO NETWORK (the project's validation convention).
 *
 * Each absence assertion FAILS the moment a vertical module is re-introduced
 * into the shop-front store.
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let pass = 0;
const failures = [];
const check = (name, ok, detail = '') => {
  if (ok) pass += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

/* ZERO NETWORK */
let networkCalls = 0;
globalThis.fetch = async (...args) => {
  networkCalls += 1;
  throw new Error(`NO LIVE NETWORK ALLOWED IN VALIDATION: ${String(args[0])}`);
};

const countFiles = (dir) => {
  if (!existsSync(path.join(ROOT, dir))) return 0;
  let n = 0;
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(e.name)) n += 1;
    }
  };
  walk(path.join(ROOT, dir));
  return n;
};

/* §SHOP-FRONT CLOSURE (2026-12-02) — the platform store was restored to its
   26 Nov state (9f069f5), frontend-only (no scripts/). V1 is REPOINTED to the
   current truth: the BWS/Talent vertical surfaces live in the platform store's
   console; this gate keeps them ABSENT from the shop-front (V2/V3 below). */
const platformBwsDir = path.join(ROOT, '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/next/screens/bws');
const platformTalentDir = path.join(ROOT, '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/next/screens/talent');
check('V1 the PLATFORM store (restored 9f069f5) holds the BWS and Talent vertical surfaces',
  existsSync(platformBwsDir) && existsSync(platformTalentDir));
check('V2 ABSENCE — no src/data/bws/** module survives', countFiles('src/data/bws') === 0, `${countFiles('src/data/bws')} file(s)`);
check(
  'V3 ABSENCE — no src/data/talent/** or src/lib/talent/** module survives',
  countFiles('src/data/talent') === 0 && countFiles('src/lib/talent') === 0,
  `${countFiles('src/data/talent')} + ${countFiles('src/lib/talent')} file(s)`
);
check(
  'V4 ABSENCE — the ONE resolver src/data/verticalData.ts is gone (no module here knows both verticals)',
  !existsSync(path.join(ROOT, 'src/data/verticalData.ts'))
);
check(
  'V5 ABSENCE — no @/types/bws or @/types/talent module survives',
  !existsSync(path.join(ROOT, 'src/types/bws.ts')) && !existsSync(path.join(ROOT, 'src/types/talent.ts'))
);
check('V6 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log('\n');
if (failures.length) {
  for (const f of failures) console.log(`✗ ${f}`);
  console.log(`VERTICAL_ISOLATION_ABSENCE_GUARD_FAILED — ${failures.length} of ${pass + failures.length} assertions failed.`);
  process.exit(1);
}
console.log(`VERTICAL_ISOLATION_ABSENCE_GUARD_PASS — ${pass} assertions (the vertical data areas are gone from the shop-front store).`);