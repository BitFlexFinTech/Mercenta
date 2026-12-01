// §PHASE A4 (2026-11-30) — ABSENCE GUARD: THE CONSOLE CONTROL-CENTRE PANELS ARE GONE.
//
// WHAT THIS WAS. §WAVE 3j proved the console's Control Centre drew EVERY key the
// owner built, that every panel was navigable and named a real owner, that no
// value leaked `undefined`/`NaN`/`null`/`[object Object]`, and that every queue
// panel carried every row the model carried.
//
// WHY IT IS NOW AN ABSENCE GUARD (rule 08 — an assertion about a REMOVED thing
// is rewritten into a guard that the thing is GONE, never deleted). §PHASE A4
// strips this store to the SHOP-FRONT (`BitFlexFinTech/Mercenta` →
// `mercenta.co.uk`); the console Control Centre and its panel modules live in the
// platform store `BitFlexFinTech/mercenta-frontend-v1`, where this gate remains
// live and authoritative.
//
// WHAT IT STILL PROVES (never vacuous — a check that finds nothing is a FAILURE):
//   C1  the PLATFORM store's own copy of this gate exists (this store no longer owns it);
//   C2  ABSENCE — the console Control Centre PANEL module is gone;
//   C3  ABSENCE — the console Control Centre SCREEN and VIEW are gone;
//   C4  ABSENCE — the console root itself is gone (the whole panel surface);
//   C5  ZERO NETWORK (the project's validation convention).
//
// A re-introduced console panel is additionally refused by
// `validate-dev-port-guard` D20 and `validate-visual-acceptance` console-absence.
import { existsSync } from 'node:fs';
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

const PANELS = 'src/next/screens/admin/controlCentrePanels.ts';
const SCREEN = 'src/next/screens/admin/ControlCentreScreen.tsx';
const VIEW = 'src/next/screens/admin/ControlCentreView.tsx';
const ROOT_DIR = 'src/next';

const platformGate = join(ROOT, '.reference/mercenta-frontend-v1/scripts/validate-control-centre-panels.mjs');
test('C1 the PLATFORM store\'s own control-centre-panels gate remains live there', existsSync(platformGate));
test('C2 ABSENCE — the console Control Centre PANEL module is gone', !existsSync(join(ROOT, PANELS)), PANELS);
test('C3 ABSENCE — the console Control Centre SCREEN and VIEW are gone', !existsSync(join(ROOT, SCREEN)) && !existsSync(join(ROOT, VIEW)));
test('C4 ABSENCE — the console root `src/next/**` is gone (the whole panel surface)', !existsSync(join(ROOT, ROOT_DIR)));

test('C5 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log(`\n${assertions} assertions · ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);