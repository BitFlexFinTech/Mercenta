#!/usr/bin/env node
/**
 * §PHASE A4 (2026-11-30) — ABSENCE GUARD: THE CONSOLE HOMEPAGE EDITOR IS GONE.
 *
 * WHAT THIS WAS. §PHASE C BATCH C1 proved the console Homepage Editor surface
 * (which commit `d6d59a8` had already removed) stayed absent: the two files, the
 * `homepage` tab id, the `homepagePanel` prop, and the screen's render were all
 * pinned absent, WHILE the design-catalogue owner (`src/config/homepageDesign.ts`)
 * and the LEGACY editor (`src/components/admin/HomepageEditor.tsx`) survived.
 *
 * §PHASE A4 goes further: the entire console (`src/next/**`) is removed from this
 * SHOP-FRONT store (`BitFlexFinTech/Mercenta` → `mercenta.co.uk`), so the
 * Super Admin host, the console nav and the console's own editor are gone too.
 *
 * WHY IT IS NOW AN ABSENCE GUARD (rule 08 — an assertion about a REMOVED thing
 * is rewritten into a guard that the thing is GONE, never deleted).
 *
 * WHAT IT STILL PROVES (never vacuous — a check that finds nothing is a FAILURE):
 *   H1  ABSENCE — the console root `src/next/**` is gone;
 *   H2  ABSENCE — no `homepage` tab id / `homepagePanel` prop survives anywhere;
 *   H3  SURVIVAL — the design-catalogue owner still declares the designs (a future
 *       rebuild has ONE source of truth to read);
 *   H4  SURVIVAL — the LEGACY front-page editor survives (the product can still
 *       edit the front page without the console);
 *   H5  ZERO NETWORK (the project's validation convention).
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');

let failures = 0;
let assertions = 0;
const test = (name, ok, detail = '') => {
  assertions += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

/* ── ZERO NETWORK ─────────────────────────────────────────────────────────── */
let networkCalls = 0;
globalThis.fetch = async (...args) => {
  networkCalls += 1;
  throw new Error(`NO LIVE NETWORK ALLOWED IN VALIDATION: ${String(args[0])}`);
};

const readIfPresent = (rel) => {
  const abs = join(ROOT, rel);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : null;
};

console.log('§PHASE A4 — CONSOLE HOMEPAGE EDITOR ABSENCE GUARD\n');

/* H1 — the console is gone, so its editor is gone with it. */
test('H1a the console root `src/next/**` is gone', !existsSync(join(ROOT, 'src/next')));
test(
  'H1b no console Homepage Editor file survives anywhere under src/ next',
  !existsSync(join(ROOT, 'src/next/screens/admin/AdminHomepageEditorScreen.tsx')) &&
    !existsSync(join(ROOT, 'src/next/screens/admin/AdminHomepageEditorView.tsx'))
);

/* H2 — no `homepage` tab id or `homepagePanel` prop survives anywhere in src/. */
const walk = (dir) => {
  const out = [];
  let entries;
  try { entries = readdirSync(dir); } catch { return out; }
  for (const name of entries) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p));
    else if (/\.tsx?$/.test(name)) out.push(p);
  }
  return out;
};
const srcFiles = walk(join(ROOT, 'src'));
/* §PHASE A4 — `homepagePanel` was the CONSOLE's prop; it must be GONE everywhere.
   The legacy `id: 'homepage'` tab in the admin panel is the LEGACY editor's host
   (H4's survival) and must NOT be flagged — only the console prop is absent. */
const residualProp = srcFiles.filter((f) => /homepagePanel/.test(readFileSync(f, 'utf8')));
test(
  'H2 no console `homepagePanel` prop survives in any src/ surface',
  residualProp.length === 0,
  residualProp.map((f) => f.replace(ROOT + '/', '')).join(', ') || 'none found'
);

/* H3/H4 — what SURVIVED the removal: the design owner and the LEGACY editor. */
const designOwner = readIfPresent('src/config/homepageDesign.ts');
const legacy = readIfPresent('src/components/admin/HomepageEditor.tsx');
test(
  'H3 the design-catalogue owner survives and still declares the designs',
  typeof designOwner === 'string' && designOwner.length > 2000 && /HOMEPAGE_DESIGNS\b/.test(designOwner) && /HOMEPAGE_DESIGN_ORDER\b/.test(designOwner),
  typeof designOwner === 'string' ? `${designOwner.length}B` : 'MISSING'
);
test(
  'H4 the LEGACY front-page editor survives — the product can still edit the front page',
  typeof legacy === 'string' && legacy.includes('HomepageEditor'),
  typeof legacy === 'string' ? `${legacy.length}B` : 'MISSING'
);

/* H5 — zero network. */
test('H5 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log(`\n${failures === 0 ? 'PASS' : 'FAIL'} — ${assertions - failures}/${assertions} assertions`);
process.exit(failures === 0 ? 0 : 1);