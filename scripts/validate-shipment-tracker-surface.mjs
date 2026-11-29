#!/usr/bin/env node
/**
 * §PHASE 12 (2026-11-29) — THE TRACKER SURFACE GATE ("not grey", made checkable).
 *
 * WHY THIS EXISTS
 * ---------------
 * The owner reported the SAME defect three times: the hero shipment animation looked grey and out of place
 * on the black page. The first two attempts TUNED the grey (near-black slab → lighter → more translucent)
 * instead of DELETING it, because nothing measured "is there a surface here at all". A translucent grey fill
 * is still a grey object — so a check on the COLOUR VALUE could never fail for the right reason.
 *
 * This gate checks the STRUCTURE that makes the panel disappear: the only things the component may paint are
 * the page's own black, the brand orange, the live green, and words. Every fill, rounded corner, shadow, blur
 * and neutral-grey text token is refused. It also pins the two things the owner asked for in the same breath:
 * the caption is gone, and the showcase is the wider column.
 *
 * WHY A STATIC GATE AND A BROWSER TEST — this file proves the SOURCE cannot contain a fill;
 * `e2e/tracker-surface.spec.ts` proves the RENDERED page paints none (walking every element's computed
 * background) and measures text contrast. Source alone could be satisfied by a runtime-assembled class;
 * rendered alone would pass silently if the page failed to render. Both are the proof.
 *
 * Run: node scripts/validate-shipment-tracker-surface.mjs   (auto-discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');
const exists = (p) => existsSync(resolve(ROOT, p));

let failures = 0;
let assertions = 0;
const test = (name, ok, detail = '') => {
  assertions += 1;
  console.log(`${ok ? '\u2713' : '\u2717'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

const TRACKER = 'src/components/lovable/ShipmentTracker.tsx';
const HERO = 'src/components/marketing/home/DesignE.tsx';
const OWNER = 'src/content/mercenta.ts';

/**
 * §PHASE 12 — CHECK THE CODE, NOT THE EXPLANATION OF THE CODE.
 *
 * MEASURED GATE DEFECT (found by running this gate, not by reasoning): the first version scanned RAW source,
 * so the explanatory comments that record WHY the caption was removed — which necessarily quote the removed
 * sentence — failed the absence guard, and a comment naming `TRACKER.caption` failed the field check. A gate
 * that fails on its own documentation trains the next person to delete the documentation. Block comments are
 * therefore stripped before any "does the code do X" assertion. Only block comments are stripped, never `//`
 * line comments, because URLs in strings contain `//`.
 */
const stripBlockComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '');

/* ── T0 — the gate read real files (a check that finds nothing is a FAILURE) ── */
const source = read(TRACKER);
/** The component's CODE — comments stripped, so the assertions below judge what actually renders. */
const code = stripBlockComments(source);
test(
  'T0 the component was found and is non-trivial (fail-closed floor)',
  source.length > 400 && source.includes('TRACKER.stages'),
  `${source.length} chars`
);

/* ── T1 — NO FILLS. The only backgrounds allowed are the page black and the brand orange. ── */
const bgTokens = [...code.matchAll(/\bbg-[A-Za-z0-9/\-.[\]%]+/g)].map((m) => m[0]);
const allowedBg = new Set(['bg-ink', 'bg-signal']);
const offendingBg = [...new Set(bgTokens)].filter((t) => !allowedBg.has(t));
test(
  'T1 the component paints NO surface: every background is the page black or the brand orange',
  offendingBg.length === 0,
  offendingBg.length ? `found: ${offendingBg.join(', ')}` : `${new Set(bgTokens).size} background token(s), all allowed`
);

/* ── T2 — no card tells: rounded corners, shadows, blur, grey rim, tracker surface token ── */
/**
 * §PHASE 12 — A GLOW ON THE ORANGE DOT IS NOT A CARD SHADOW. The travelling dot carries
 * `shadow-[0_0_20px_var(--signal)]`, which paints light in the BRAND colour around the accent — the same
 * treatment the design already uses elsewhere. A card shadow (`shadow-2xl`, `shadow-lg`, …) is the defect.
 * So the rule is not "no shadow utility", it is "no shadow that is not the accent glow".
 */
const shadows = [...code.matchAll(/\bshadow-[^\s"'\`]+/g)].map((m) => m[0]);
const cardShadows = shadows.filter((s) => !s.includes('var(--signal)'));
const cardCues = [
  /rounded-(2xl|xl|lg)/,
  /\bbackdrop-blur/,
  /border-paper\/\[0?\.0?8\]/,
  /\bbg-tracker-/,
].filter((re) => re.test(code));
test(
  'T2 no card cue survives (rounded corners, card shadow, blur, grey rim, tracker surface token)',
  cardCues.length === 0 && cardShadows.length === 0,
  [...cardCues.map((r) => String(r)), ...cardShadows].join(' · ')
);

/* ── T3 — NO GREY TEXT. White in two steps, the orange, the green tick, or ink on orange. ── */
/**
 * §PHASE 12 — SIZES ARE NOT COLOURS. `text-xs` / `text-sm` are type sizes; the earlier version of this
 * assertion counted them as colours and failed for no reason. Only the COLOUR utilities are judged here.
 */
const TEXT_SIZES = new Set(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl']);
const textTokens = [...code.matchAll(/\btext-[A-Za-z0-9/\-.[\]]+/g)]
  .map((m) => m[0])
  .filter((t) => !TEXT_SIZES.has(t));
const allowedText = new Set([
  'text-paper/85',
  'text-paper/90',
  'text-paper/70',
  'text-paper',
  'text-signal',
  'text-ink',
  'text-live',
]);
const offendingText = [...new Set(textTokens)].filter((t) => !allowedText.has(t));
test(
  'T3 every text colour is white (2 steps), the orange, the green tick, or ink on orange — no grey token',
  offendingText.length === 0,
  offendingText.length ? `found: ${offendingText.join(', ')}` : [...new Set(textTokens)].join(' ')
);

/* ── T5 — THE CAPTION IS GONE, everywhere it lived (absence guard, rule 08) ── */
const SRC_SCAN = [
  'src/components/lovable/ShipmentTracker.tsx',
  'src/components/marketing/home/HeroTracker.tsx',
  'src/content/mercenta.ts',
];
const captionHits = SRC_SCAN.filter((p) => stripBlockComments(read(p)).includes('An example of the live view'));
test(
  'T5 the "An example of the live view" sentence is ABSENT from every surface that carried it',
  captionHits.length === 0,
  captionHits.join(', ')
);
test(
  'T5b the caption FIELD was deleted from its owner, not merely unrendered',
  !/caption:\s*["'][^"']*live view/.test(stripBlockComments(read(OWNER))) && !code.includes('TRACKER.caption')
);

/* ── T6 — the duplicate data file is still gone (removal coherence) ── */
test(
  'T6 the byte-identical duplicate `src/components/lovable/mercenta.ts` is still absent',
  !exists('src/components/lovable/mercenta.ts')
);
test(
  'T6b no surviving import of the deleted duplicate',
  !stripBlockComments(read(HERO)).includes('components/lovable/mercenta')
);

/* ── T7 — the animation structure the existing specs rely on is intact ── */
const dotWrap = source.match(/animate-route-dot[\s\S]{0,200}?bg-signal/);
test(
  'T7 `.animate-route-dot` still wraps a span with a saturated background (uiux specs depend on it)',
  Boolean(dotWrap)
);

/* ── T8 — SIZE: the showcase takes the wider column the owner asked for ── */
const hero = read(HERO);
const trackerColumn = hero.match(/<div className="([^"]*)"\s*>\s*<ShipmentTracker/);
const colClasses = trackerColumn ? trackerColumn[1] : '';
test(
  'T8 the tracker column is the 6-of-12 showcase (was 5), with no padding shrinking it again',
  colClasses.includes('lg:col-span-6') &&
    !colClasses.includes('lg:col-span-5') &&
    !colClasses.includes('lg:pl-4'),
  colClasses
);

/* ── T9 — the browser test has a stable hook ── */
test(
  'T9 the component carries the `shipment-tracker` test hook the browser test measures',
  source.includes('data-testid="shipment-tracker"')
);

console.log(`\n${failures === 0 ? 'PASS' : 'FAIL'} — ${assertions - failures}/${assertions} assertions`);
process.exit(failures === 0 ? 0 : 1);