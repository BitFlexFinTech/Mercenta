// §PHASE A4 (2026-11-30) — ABSENCE GUARD: THE CONSOLE TOKEN LADDER IS GONE.
//
// WHAT THIS WAS. §WAVE 3m proved the console (`src/next/**`) authored ZERO
// grey-family and ZERO literal white/black class sites, that every console token
// was DECLARED in `src/next/next.css` (the dead-class guard), and that the
// console used no literal Tailwind palette family.
//
// WHY IT IS NOW AN ABSENCE GUARD (rule 08 — an assertion about a REMOVED thing
// is rewritten into a guard that the thing is GONE, never deleted). §PHASE A4
// strips this store to the SHOP-FRONT (`BitFlexFinTech/Mercenta` →
// `mercenta.co.uk`); the console — and its token ladder — live in the platform
// store `BitFlexFinTech/mercenta-frontend-v1`, where this gate remains live and
// authoritative.
//
// WHAT IT STILL PROVES (never vacuous — a check that finds nothing is a FAILURE):
//   T1  the PLATFORM store's own copy of this gate exists (this store no longer owns it);
//   T2  ABSENCE — the console stylesheet `src/next/next.css` is gone;
//   T3  ABSENCE — the console root `src/next/**` is gone;
//   T4  ABSENCE — the main entry imports neither `next.css` nor any `@/next` module;
//   T5  ZERO NETWORK (the project's validation convention).
//
// A re-introduced console token ladder fails here loudly, and is additionally
// refused by `validate-dev-port-guard` D20.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

let failures = 0;
let assertions = 0;
const test = (name, ok, detail = '') => {
  assertions += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');

/* ── ZERO NETWORK ─────────────────────────────────────────────────────────── */
let networkCalls = 0;
globalThis.fetch = async (...args) => {
  networkCalls += 1;
  throw new Error(`NO LIVE NETWORK ALLOWED IN VALIDATION: ${String(args[0])}`);
};

const CSS = 'src/next/next.css';
const ROOT_DIR = 'src/next';
const MAIN = 'src/main.tsx';

/* §SHOP-FRONT CLOSURE (2026-12-02) — the platform store was restored to its
   26 Nov state (9f069f5), frontend-only (no scripts/). T1 is REPOINTED to the
   current truth: the console's token owner (`next.css`) lives in the platform
   store; this gate keeps the console stylesheet ABSENT from the shop-front
   (T2–T4). */
const platformNextCss = join(ROOT, '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/next/next.css');
test('T1 the PLATFORM store (restored 9f069f5) holds the console token owner next.css', existsSync(platformNextCss), platformNextCss);
test('T2 ABSENCE — the console stylesheet `src/next/next.css` is gone', !existsSync(join(ROOT, CSS)), CSS);
test('T3 ABSENCE — the console root `src/next/**` is gone', !existsSync(join(ROOT, ROOT_DIR)));

const mainSrc = readFileSync(join(ROOT, MAIN), 'utf8');
test('T4 ABSENCE — the main entry imports neither next.css nor any @/next module', !/next\.css/.test(mainSrc) && !/@\/next\//.test(mainSrc));

test('T5 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log(`\n${assertions} assertions · ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);