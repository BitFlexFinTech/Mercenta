#!/usr/bin/env node
/**
 * §UI/UX Wave 3 — MICRO-TYPOGRAPHY MIGRATION (idempotent).
 *
 * WHY THIS EXISTS
 * ---------------
 * The measured taste debt (docs/UNIFIED_PLATFORM_GAP_ANALYSIS_2026-09-20.md §D.2,
 * finding D-2) was 1,202 arbitrary sub-12px sizes across 113 component files:
 *
 *     text-[8px]   47
 *     text-[9px]  206
 *     text-[10px] 949
 *
 * plus 644 `text-[11px]`. docs/DESIGN_SYSTEM.md explicitly says to avoid the
 * micro sizes, but there was no NAMED operational size to use instead — so every
 * author invented one. That is a design-system failure, not 1,202 individual
 * mistakes, which is why the fix is a TOKEN FIRST and then a mechanical
 * migration (the analysis said exactly this: "a partial pass makes the
 * inconsistency worse").
 *
 * WHAT IT DOES (§PHASE 4 EXTENSION, 2026-11-28 — the WHOLE operational range)
 * ---------------------------------------------------------------------------
 * Rewrites every arbitrary size in the 8px–20px operational range to the canonical tokens
 * declared in `tailwind.config.js` → `theme.extend.fontSize` (mirrored in
 * `src/next/next.css` for the console):
 *
 *     text-[8px] | [9px] | [10px] | [11px]   →   text-ds-micro   (11px floor)
 *     text-[12px]                            →   text-ds-label   (12px)
 *     text-[13px] | [14px]                   →   text-ds-body    (14px)
 *     text-[15px] | [16px]                   →   text-ds-title   (16px)
 *     text-[18px] | [20px]                   →   text-ds-page    (20px)
 *
 * The rule is "the token whose size is N; when N is not a step, round UP to the next step"
 * — rounding up can only raise a size toward the readable scale, never shrink it.
 *
 * WHAT IT DELIBERATELY DOES NOT TOUCH
 * -----------------------------------
 * · Sizes ABOVE 20px (display/metric figures) — they have no token, so they are left
 *   alone; mapping them onto `ds-page` would shrink them.
 * · The PRESERVED DESIGN SURFACES (`scripts/lib/preserved-design-surfaces.mjs`) — that
 *   source is the delivered design, not product code, and is skipped (the gate skips it
 *   too, so script and gate now agree).
 * `text-xs` (12px) and `text-sm` (14px) are already canonical per docs/DESIGN_SYSTEM.md,
 * so they are left alone. No colour, spacing, layout or behaviour class is modified. This
 * script is presentation-only.
 *
 * Idempotent: re-running it is a no-op. `--dry-run` reports without writing.
 *
 * Run: node scripts/migrate-micro-typography.mjs [--dry-run]
 * Gate: npm run validate:typography  (fails if a micro size reappears)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
/* §LOVABLE SOURCE TRANSFER — the preserved-design set has ONE author (rule 03).
 *
 * DEFECT FIXED AT SOURCE (2026-11-28, rule 07). The GATE excludes the preserved design
 * surfaces; this script did NOT — it walked all of `src/`. Measured before the fix: the
 * preserved Lovable source carries 11 × `text-[11px]`, 9 × `text-[10px]` and 2 ×
 * `text-[15px]`, so a migration run would have REWRITTEN the delivered source the project
 * is required to preserve byte-for-byte. Both now exclude the SAME set. */
import { isPreservedDesignSurface } from './lib/preserved-design-surfaces.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

/**
 * §PHASE 4 EXTENSION (2026-11-28) — THE WHOLE OPERATIONAL RANGE, 8px–20px.
 *
 * The scale's five steps are declared ONCE, in `tailwind.config.js` (`ds-micro` 11 ·
 * `ds-label` 12 · `ds-body` 14 · `ds-title` 16 · `ds-page` 20) and mirrored in
 * `src/next/next.css` for the console. The `validate-typography-scale.mjs` gate refuses
 * ANY arbitrary px size in the 11–20px range, so the migration must cover the range, not
 * just the sub-12px part it started with.
 *
 * THE RULE IS "THE TOKEN WHOSE SIZE IS N; WHEN N IS NOT A STEP, ROUND **UP** TO THE NEXT
 * STEP." Rounding up can only RAISE a size toward the readable scale — never shrink
 * text below what its author chose — and it matches the rule's own origin (8/9/10px were
 * raised to the 11px floor). It also reproduces the two mappings already made by hand and
 * recorded in `PHASE_C4_TYPOGRAPHY_SCOPE` (13px → `ds-body`, 15px → `ds-title`).
 *
 *   8, 9, 10, 11 → ds-micro (11px)   12 → ds-label (12px)   13, 14 → ds-body (14px)
 *   15, 16 → ds-title (16px)         18, 20 → ds-page (20px)
 *
 * NOT TOUCHED (deliberate): sizes ABOVE 20px (display/metric figures) have no token, so
 * they are out of scope for both the gate and this script — mapping them onto `ds-page`
 * would SHRINK them.
 *
 * Order matters: replace in ascending size order.
 */
const RULES = [
  { from: /text-\[8px\]/g, to: 'text-ds-micro', label: 'text-[8px]  → text-ds-micro' },
  { from: /text-\[9px\]/g, to: 'text-ds-micro', label: 'text-[9px]  → text-ds-micro' },
  { from: /text-\[10px\]/g, to: 'text-ds-micro', label: 'text-[10px] → text-ds-micro' },
  /* REPOINTED (2026-11-28): 11px → `ds-micro` (the token whose size IS 11px), not
   * `ds-label`. The old rule raised 11px to 12px; the token that exists for 11px is
   * `ds-micro`, so an 11px site is a RENAME here, never a resize. */
  { from: /text-\[11px\]/g, to: 'text-ds-micro', label: 'text-[11px] → text-ds-micro' },
  { from: /text-\[12px\]/g, to: 'text-ds-label', label: 'text-[12px] → text-ds-label' },
  { from: /text-\[13px\]/g, to: 'text-ds-body', label: 'text-[13px] → text-ds-body' },
  { from: /text-\[14px\]/g, to: 'text-ds-body', label: 'text-[14px] → text-ds-body' },
  { from: /text-\[15px\]/g, to: 'text-ds-title', label: 'text-[15px] → text-ds-title' },
  { from: /text-\[16px\]/g, to: 'text-ds-title', label: 'text-[16px] → text-ds-title' },
  { from: /text-\[18px\]/g, to: 'text-ds-page', label: 'text-[18px] → text-ds-page' },
  { from: /text-\[20px\]/g, to: 'text-ds-page', label: 'text-[20px] → text-ds-page' },
];

/**
 * Scanned extensions. `.jsx` is included deliberately: the first run of this
 * script missed a `.jsx` file and that blind spot was also present in the
 * validator, so the gate reported PASS while one micro size survived. Both now
 * scan the same set. (The orphan itself — `PublicFooterTmp1.jsx` — was REMOVED as
 * obsolete in the 2026-09-21 clean-slate reconciliation; coverage stays.)
 */
const EXT = new Set(['.ts', '.tsx', '.jsx', '.js', '.css']);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (EXT.has(path.extname(entry.name))) out.push(p);
  }
  return out;
}

const dryRun = process.argv.includes('--dry-run');
let filesChanged = 0;
let totalReplacements = 0;
const perRule = Object.fromEntries(RULES.map((r) => [r.label, 0]));
let skippedPreserved = 0;

/* The SAME exclusion the gate applies — the preserved Lovable source is delivered design,
   not product code, and must not be rewritten by a migration pass (rule 03 / defect 07). */
const TARGETS = walk(SRC).filter((f) => {
  const rel = path.relative(ROOT, f);
  if (isPreservedDesignSurface(rel)) {
    skippedPreserved += 1;
    return false;
  }
  return true;
});

for (const file of TARGETS) {
  const before = fs.readFileSync(file, 'utf8');
  let after = before;
  for (const rule of RULES) {
    const hits = (after.match(rule.from) ?? []).length;
    if (hits === 0) continue;
    perRule[rule.label] += hits;
    totalReplacements += hits;
    after = after.replace(rule.from, rule.to);
  }
  if (after !== before) {
    filesChanged += 1;
    if (!dryRun) fs.writeFileSync(file, after);
  }
}

console.log(`${dryRun ? '[DRY RUN] ' : ''}OPERATIONAL TYPE-SCALE MIGRATION (8px–20px → ds-* tokens)`);
for (const [label, n] of Object.entries(perRule)) {
  console.log(`  ${label.padEnd(28)} ${n}`);
}
console.log(`  preserved files skipped: ${skippedPreserved}`);
console.log(`  files changed: ${filesChanged} · replacements: ${totalReplacements}`);
