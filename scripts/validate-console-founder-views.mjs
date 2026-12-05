// §PHASE A4 (2026-11-30) — ABSENCE GUARD: THE CONSOLE'S FOUNDER VIEWS ARE GONE.
//
// WHAT THIS WAS. §WAVE 3k proved the console's three founder surfaces
// (Partnerships · Founder Centre · Brand Intelligence) were built on canonical
// owners, mounted by `src/next/navConfig.ts` + `src/next/shell/NextShell.tsx`,
// each screen read its owner, each view called no authority engine, and exactly
// one `PanelCard` renderer served all three.
//
// WHY IT IS NOW AN ABSENCE GUARD (rule 08 — an assertion about a REMOVED thing
// is rewritten into a guard that the thing is GONE, never deleted). §PHASE A4
// strips this store to the SHOP-FRONT (`BitFlexFinTech/Mercenta` →
// `mercenta.co.uk`); the console — and these three surfaces — live in the
// platform store `BitFlexFinTech/mercenta-frontend-v1`, where this gate remains
// live and authoritative.
//
// WHAT IT STILL PROVES (never vacuous — a check that finds nothing is a FAILURE):
//   F1  the PLATFORM store's own copy of this gate exists (this store no longer owns it);
//   F2  ABSENCE — the three founder VIEW files are gone from the shop-front store;
//   F3  ABSENCE — their SCREEN hosts are gone;
//   F4  ABSENCE — the console shell and navConfig that mounted them are gone;
//   F5  ZERO NETWORK (the project's validation convention).
//
// A re-introduced founder view/screen/shell fails here loudly; the console shell
// is additionally refused by `validate-dev-port-guard` D20 and
// `validate-visual-acceptance` console-absence.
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

/* The three founder surfaces (WAVE 3k), each: view + screen. */
const FOUNDER_SURFACES = [
  { name: 'partnerships', view: 'src/next/screens/admin/AdminPartnershipsView.tsx', screen: 'src/next/screens/admin/AdminPartnershipsScreen.tsx' },
  { name: 'founder_centre', view: 'src/next/screens/admin/AdminFounderCentreView.tsx', screen: 'src/next/screens/admin/AdminFounderCentreScreen.tsx' },
  { name: 'brand_intelligence', view: 'src/next/screens/admin/AdminBrandIntelligenceView.tsx', screen: 'src/next/screens/admin/AdminBrandIntelligenceScreen.tsx' },
];
const SHELL = 'src/next/shell/NextShell.tsx';
const NAV_CONFIG = 'src/next/navConfig.ts';

/* §SHOP-FRONT CLOSURE (2026-12-02) — the platform store was restored to its
   26 Nov state (9f069f5), which is frontend-only (it carries no scripts/).
   F1 is REPOINTED to the current truth: the founder VIEW lives in the platform
   store's console, and this gate keeps the founder surface ABSENT from the
   shop-front (F2/F3 below). */
const platformFounderView = join(ROOT, '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/next/screens/admin/FounderInvestorView.tsx');
test('F1 the PLATFORM store (restored 9f069f5) holds the founder view surface', existsSync(platformFounderView), platformFounderView);

for (const s of FOUNDER_SURFACES) {
  test(`F2 ABSENCE — the ${s.name} founder VIEW is gone from the shop-front store`, !existsSync(join(ROOT, s.view)), s.view);
  test(`F3 ABSENCE — the ${s.name} founder SCREEN is gone`, !existsSync(join(ROOT, s.screen)), s.screen);
}
test('F4 ABSENCE — the console shell (NextShell) and its navConfig are gone', !existsSync(join(ROOT, SHELL)) && !existsSync(join(ROOT, NAV_CONFIG)));

test('F5 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log(`\n${assertions} assertions · ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);