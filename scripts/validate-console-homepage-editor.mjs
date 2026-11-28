#!/usr/bin/env node
/**
 * §PHASE C BATCH C1 GATE — THE CONSOLE HOMEPAGE EDITOR — §RETIRED 2026-11-28.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════
 * §RETIRED — WHY THIS GATE NO LONGER ASSERTS A SURFACE, AND WHAT IT ASSERTS INSTEAD.
 * ══════════════════════════════════════════════════════════════════════════════════════
 *
 * Commit `330ec0d` ("feat(console): PHASE C C1 — the Homepage Editor reaches the console")
 * CREATED the console Homepage Editor: `src/next/screens/admin/AdminHomepageEditorScreen.tsx`
 * and `AdminHomepageEditorView.tsx`, reached from a `homepage` tab in the Super Admin body.
 * Commit `d6d59a8` ("feat(frontend): adopt the owner's exact console (106 files, byte-identical)")
 * DELETED both files, because the adopted console is the owner's tree and those two files are
 * not in it. This gate was left behind, still asserting a surface that no longer exists.
 *
 * MEASURED, before this rewrite: the gate did not merely fail its assertions — it CRASHED
 * (`ENOENT: … AdminHomepageEditorScreen.tsx`). A crash is not a verdict, and a check that
 * cannot run cannot be trusted in either direction.
 *
 * WHY AN ABSENCE GUARD AND NOT A DELETION (rule 08, `removal-coherence`).
 * ---------------------------------------------------------------------
 * Rule 08: "A check that asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never
 * deleted, never weakened." So the assertions below are the OLD ones INVERTED: where the gate
 * used to require the panel to exist, be tab-reachable, carry `homepagePanel`, and render from
 * the screen, it now requires each of those to be ABSENT — and it NAMES the removal in the
 * failure message, so a silent re-introduction is caught as loudly as a silent deletion was.
 *
 * THE SURFACE WAS NOT RE-IMPLEMENTED, DELIBERATELY. The owner's standing instruction for the
 * frontend is "use this exact code": `docs/frontend-v1-manifest.json` pins 106 adopted files
 * byte-identical, and `validate-frontend-adoption.mjs` fails if one is missing. Rebuilding a
 * `homepage` tab INTO that console would work against the instruction that produced this state.
 * Whether the capability is re-implemented inside the console or withdrawn is recorded as the
 * owner's decision **D1** in `PROJECT_STATUS.md`; until then the honest state is "removed", and
 * that is what this gate now pins.
 *
 * WHAT IT STILL PINS — every one still TRUE, which is why the file is not vacuous:
 *   H0  NON-VACUITY. Every source this gate reads is present and non-trivial, and the two files
 *       it expects to be ABSENT really are absent. A check that reads nothing is a FAILURE — and
 *       the ENOENT crash this file used to produce is exactly what that rule forbids.
 *   H1  THE SURFACE IS GONE: the two files, the `homepage` tab id, the `homepagePanel` prop and
 *       the screen's render of the panel are all absent. This is the absence guard proper.
 *   H2  THE DESIGN CATALOGUE OWNER SURVIVES: `src/config/homepageDesign.ts` still declares the
 *       designs. The editor was removed; the OWNER of the design catalogue was not — so the
 *       capability is dormant, not lost, and a future rebuild has one source of truth to read.
 *   H3  THE LEGACY EDITOR SURVIVES: `src/components/admin/HomepageEditor.tsx` still exists. The
 *       removal took the console SURFACE, not the product's ability to edit the front page.
 *   H4  ZERO NETWORK (the project's validation convention).
 *
 * Its guards were PROVED ABLE TO FAIL (rule 08 §4) — see the commit message for the mutation.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = '/Users/tadii/Desktop/1. Mercenta';
const REMOVED = [
  'src/next/screens/admin/AdminHomepageEditorScreen.tsx',
  'src/next/screens/admin/AdminHomepageEditorView.tsx',
];
/* The surface's former host files, and the owners that SURVIVED the removal. */
const SUPER_VIEW = 'src/next/screens/admin/SuperAdminView.tsx';
const SUPER_SCREEN = 'src/next/screens/admin/SuperAdminScreen.tsx';
const DESIGN_OWNER = 'src/config/homepageDesign.ts';
const LEGACY_EDITOR = 'src/components/admin/HomepageEditor.tsx';
const NAV_CONFIG = 'src/next/navConfig.ts';

let failures = 0;
let assertions = 0;
const test = (name, ok, detail = '') => {
  assertions += 1;
  console.log(`${ok ? '\u2713' : '\u2717'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

let networkCalls = 0;
globalThis.fetch = async (...args) => {
  networkCalls += 1;
  throw new Error(`NO LIVE NETWORK ALLOWED IN VALIDATION: ${String(args[0])}`);
};

/** Read a file ONLY if it exists — the ENOENT crash this gate used to produce is the defect. */
const readIfPresent = (rel) => {
  const abs = join(ROOT, rel);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : null;
};

console.log('§PHASE C BATCH C1 — CONSOLE HOMEPAGE EDITOR GATE (§RETIRED — ABSENCE GUARD)\n');

/* ── H0 — non-vacuity: what this gate reads is present; what it expects gone is gone ────── */
const presentRemoved = REMOVED.filter((rel) => existsSync(join(ROOT, rel)));
const superView = readIfPresent(SUPER_VIEW);
const superScreen = readIfPresent(SUPER_SCREEN);
const designOwner = readIfPresent(DESIGN_OWNER);
const legacy = readIfPresent(LEGACY_EDITOR);
const navConfig = readIfPresent(NAV_CONFIG);
const anchors = { superView, superScreen, designOwner, legacy, navConfig };

test(
  'H0a every source this gate reads is present and non-trivial (a check that finds nothing is a FAILURE)',
  Object.values(anchors).every((s) => typeof s === 'string' && s.length > 1500),
  Object.entries(anchors)
    .map(([k, v]) => `${k}=${v === null ? 'MISSING' : `${v.length}B`}`)
    .join(' · ')
);
test(
  'H0b the two removed files really are absent (the premise of this absence guard)',
  presentRemoved.length === 0,
  presentRemoved.join(', ') || 'both absent'
);

/* ── H1 — THE ABSENCE GUARD PROPER (the old assertions, inverted and named) ────────────── */
test(
  'H1a the console Homepage Editor SCREEN is gone (deleted by d6d59a8)',
  !existsSync(join(ROOT, REMOVED[0])),
  REMOVED[0]
);
test(
  'H1b the console Homepage Editor VIEW is gone (deleted by d6d59a8)',
  !existsSync(join(ROOT, REMOVED[1])),
  REMOVED[1]
);
test(
  'H1c the Super Admin body declares no `homepage` tab and no `homepagePanel` prop',
  typeof superView === 'string' && !/homepagePanel/.test(superView) && !/id:\s*'homepage'/.test(superView)
);
test(
  'H1d the Super Admin screen does not render the removed panel',
  typeof superScreen === 'string' && !/AdminHomepageEditorScreen/.test(superScreen)
);
test(
  'H1e no console navigation item claims the `homepage` view id',
  typeof navConfig === 'string' && !/id:\s*'homepage'/.test(navConfig)
);

/* ── H2/H3 — what SURVIVED the removal, pinned so a future rebuild has ONE owner ───────── */
test(
  'H2 the design catalogue OWNER survives and still declares the designs',
  typeof designOwner === 'string' &&
    /HOMEPAGE_DESIGNS\b/.test(designOwner) &&
    /HOMEPAGE_DESIGN_ORDER\b/.test(designOwner),
  typeof designOwner === 'string' ? `${designOwner.length}B` : 'MISSING'
);
test(
  'H2b the design owner is a real module on disk, not a stub',
  existsSync(join(ROOT, DESIGN_OWNER)) && statSync(join(ROOT, DESIGN_OWNER)).size > 2000
);
test(
  'H3 the LEGACY front-page editor survives — the removal took the console SURFACE, not the capability',
  typeof legacy === 'string' && legacy.includes('HomepageEditor')
);

/* ── H4 — zero network ──────────────────────────────────────────────────────────────────── */
test('H4 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log(`\n${failures === 0 ? 'PASS' : 'FAIL'} — ${assertions - failures}/${assertions} assertions`);
process.exit(failures === 0 ? 0 : 1);
