#!/usr/bin/env node
/**
 * §STEP A — THE PARTNER-MARKS GATE (`scripts/validate-partner-marks.mjs`).
 *
 * WHY THIS EXISTS. On the owner's instruction (2026-12-12) the two OFFICIAL Amazon marks — the Amazon
 * Freight badge and the Amazon Vendor Central logo — are shown on the marketing homepage, on a white
 * strip inside the "Who we work with" section (05). Three things make that safe, and each is only safe
 * while something CHECKS it every run:
 *
 *   1  THE FILES ARE THE SUPPLIER'S OWN ARTWORK, UNALTERED. The two `public/imagery/partners/*.png`
 *      files must be BYTE-IDENTICAL (SHA-256) to the files the owner supplied, and their real pixel
 *      size must equal the size the owner file declares — nothing redrawn, resized or substituted.
 *   2  THE STRIP IS DATA-DRIVEN, FROM ONE OWNER. The screen must MAP OVER `PARTNER_MARKS` (the
 *      section's single data owner) and must not hard-code an `<img src="/imagery/partners/…">`.
 *   3  NO CLAIM IS ADDED. The Freight mark already says "we work with amazon freight", so our strip
 *      adds no caption; the words certified / approved / authorised / endorsed are never added by us,
 *      and the credit limit and every commercial detail must never appear on a public page.
 *
 * RULE 10 §5 — A CHECK THAT FINDS NOTHING IS A FAILURE. If the owner cannot be loaded, the supplied
 * source folder is missing, either file is absent, or the strip is not found, this exits NON-ZERO
 * rather than reporting a comfortable green.
 *
 * THE GATE PROVES IT CAN FAIL (part F): the claim scanner is run against a deliberately bad sample and
 * MUST report hits, so a green run proves the check works rather than that it is vacuous.
 *
 * Run: node scripts/validate-partner-marks.mjs   (discovered by `npm run validate:all`)
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'vite';

let failures = 0;
let assertions = 0;
const test = (name, ok, detail = '') => {
  assertions += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

const ORIGINAL_DIR = '0. Company Documents/2. Branding/Partners & Network';
const PLACED_DIR = 'public/imagery/partners';
const DESIGN = 'src/components/marketing/home/DesignE.tsx';
const LINT = 'scripts/lint-wording.mjs';

/** The two marks the owner named, and the source file each comes from. */
const EXPECTED = [
  { id: 'amazon-freight-badge', alt: 'Amazon Freight', file: 'amazon-freight-badge.png' },
  { id: 'amazon-vendor-central', alt: 'Amazon Vendor Central', file: 'amazon-vendor-central.png' },
];

const read = (p) => readFileSync(p, 'utf8');
const sha256 = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

/** The real pixel size of a PNG, read from its IHDR chunk — never a retyped number. */
function pngSize(file) {
  const b = readFileSync(file);
  if (b.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null;
  if (b.subarray(12, 16).toString('ascii') !== 'IHDR') return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

/**
 * The claim scanner. Deliberately narrow and explicitly listed so part F can prove it fires.
 * It matches ONLY wording WE would have to add — the supplier's own badge artwork is an image, so the
 * mark's own "we work with amazon freight" is neither matched nor expected here.
 */
const ADDED_CLAIM_PATTERNS = [
  /\bcertified\b/i,
  /\baccredited\b/i,
  /\bauthorised\b/i,
  /\bauthorized\b/i,
  /\bendorsed\b/i,
  /\bapproved by\b/i,
  /\bofficial amazon\b/i,
  /\bamazon (partner|partnership)\b/i,
  /\bcredit limit\b/i,
  /\bcredit terms?\b/i,
];
const claimsIn = (text) => ADDED_CLAIM_PATTERNS.filter((re) => re.test(text)).map((re) => re.source);

/**
 * Blank comment text with spaces, KEEPING newlines, before scanning. A comment that NAMES the words we
 * forbid ("the words certified / partner / authorised are never added") is a rule, not a claim — the
 * same reason `scripts/lint-wording.mjs` blanks comments. Only RENDERED copy is judged.
 */
const blankComments = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, (m) => m.replace(/[^\n]/g, ' '));
const renderedClaimsIn = (src) => claimsIn(blankComments(src));

let server;
try {
  server = await createServer({ server: { middlewareMode: true }, logLevel: 'error' });
  const owner = await server.ssrLoadModule('/src/content/mercenta.ts');
  const marks = owner.PARTNER_MARKS;

  console.log('\n── A. THE OWNER DECLARES THE TWO MARKS, AND NOTHING ELSE ──');
  test('the owner loaded and holds PARTNER_MARKS (a load of nothing is a failure)',
    Array.isArray(marks) && marks.length > 0,
    `got ${Array.isArray(marks) ? `${marks.length} entries` : typeof marks}`);
  test('the list holds EXACTLY the two marks the owner named',
    Array.isArray(marks) && marks.length === 2 && EXPECTED.every((e) => marks.some((m) => m.id === e.id)),
    Array.isArray(marks) ? marks.map((m) => m.id).join(', ') : 'n/a');
  for (const e of EXPECTED) {
    const m = Array.isArray(marks) ? marks.find((x) => x.id === e.id) : null;
    test(`the "${e.id}" mark carries the owner's exact accessible name (${e.alt})`,
      Boolean(m) && m.alt === e.alt, m ? JSON.stringify(m.alt) : 'absent');
    test(`the "${e.id}" mark points at /imagery/partners/${e.file}`,
      Boolean(m) && m.src === `/imagery/partners/${e.file}`, m ? JSON.stringify(m.src) : 'absent');
  }

  console.log('\n── B. THE FILES ARE THE SUPPLIER’S OWN ARTWORK, BYTE-IDENTICAL ──');
  test('the supplied source folder exists (a missing source is a FAILURE, not a skip)',
    existsSync(ORIGINAL_DIR), ORIGINAL_DIR);
  for (const e of EXPECTED) {
    const src = `${ORIGINAL_DIR}/${e.file}`;
    const placed = `${PLACED_DIR}/${e.file}`;
    test(`the original file exists on disk: ${e.file}`, existsSync(src), src);
    test(`the placed copy exists: ${e.file}`, existsSync(placed), placed);
    if (existsSync(src) && existsSync(placed)) {
      test(`the placed copy is BYTE-IDENTICAL to the supplied file (sha256): ${e.file}`,
        sha256(src) === sha256(placed), `${sha256(placed).slice(0, 16)}…`);
    }
    const m = Array.isArray(marks) ? marks.find((x) => x.id === e.id) : null;
    const size = existsSync(placed) ? pngSize(placed) : null;
    test(`the declared ${e.id} size equals the file's real pixels`,
      Boolean(m) && Boolean(size) && m.width === size.width && m.height === size.height,
      size ? `declared ${m?.width}x${m?.height} vs real ${size.width}x${size.height}` : 'no file');
  }

  console.log('\n── C. THE STRIP IS DATA-DRIVEN, FULL-WIDTH AND WHITE, WITH NO ADDED CLAIM ──');
  const design = read(DESIGN);
  const start = design.indexOf('data-testid="partner-marks"');
  test('the strip exists in the "Who we work with" design (a strip of nothing is a failure)',
    start !== -1, DESIGN);
  if (start !== -1) {
    const block = design.slice(Math.max(0, design.lastIndexOf('{/*', start)), design.indexOf('</section>', start));
    test('the strip renders FROM the owner (it maps over PARTNER_MARKS)',
      /PARTNER_MARKS\.map\(/.test(block));
    test('the strip contains NO hard-coded partner image path',
      !/src="\/imagery\/partners\//.test(block));
    test('the strip is WHITE (the owner asked for a white strip)',
      /className="[^"]*\bbg-white\b/.test(block));
    test('the strip is full-width, breaking out of the max-w column',
      /className="[^"]*\bw-full\b/.test(block));
    test('the strip adds NO text of its own (no caption — the marks carry their own wording)',
      !/>[A-Za-z][^<{]*<\/[a-z]/.test(blankComments(block)));
    const injected = renderedClaimsIn(block);
    test('the strip adds NO claim wording (certified / authorised / partner / credit limit)',
      injected.length === 0, injected.join(', '));
  }
  const secStart = design.indexOf('id="who-we-work-with"');
  const secEnd = design.indexOf('id="contact"', secStart);
  const sectionBlock = secStart !== -1 && secEnd !== -1 ? design.slice(secStart, secEnd) : '';
  const sectionClaims = renderedClaimsIn(sectionBlock);
  test('the "Who we work with" section carries no added claim wording',
    sectionBlock.length > 0 && sectionClaims.length === 0,
    sectionBlock ? sectionClaims.join(', ') : 'section not found');

  console.log('\n── D. THE WORDING GATE’S ALLOWANCE IS EXACTLY THE REVIEWED FIVE ──');
  const lint = read(LINT);
  const allowance = (lint.match(/const CHANNEL_NAME_ALLOWED_FILES = \[([\s\S]*?)\];/) || [])[1] || '';
  const entries = [...allowance.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  test('the §STEP A allowance lists content/mercenta.ts (the owner-authorised widening)',
    entries.includes('src/content/mercenta.ts'), entries.join(', '));
  test('the allowance holds EXACTLY five files (a sixth widens the gate and must be reviewed)',
    entries.length === 5, `${entries.length} entries`);
  test('the count is ASSERTED in the gate (it cannot grow silently)',
    /CHANNEL_NAME_ALLOWED_FILES\.length !== 5/.test(lint));

  console.log('\n── E. THE MARKS ARE NOT PRESENTED AS ANYTHING MORE THAN THE MARKS ──');
  test('the owner declares no credit-limit / commercial field on a mark',
    !/credit/i.test(JSON.stringify(marks)), 'a commercial detail reached the public owner');

  console.log('\n── F. THE GATE CAN FAIL (self-check, not vacuous) ──');
  test('the claim scanner passes the mark’s own wording (no false positive)',
    claimsIn('we work with amazon freight').length === 0);
  test('the claim scanner FLAGS a sample claim (so a green run is meaningful)',
    claimsIn('Mercenta is an official amazon certified partner — credit limit £50,000.').length >= 3,
    'the scanner did not fire on a known-bad sample');
} catch (error) {
  console.error('[validate-partner-marks] THREW:', error);
  failures += 1;
} finally {
  await server?.close();
}

console.log(`\nPARTNER_MARKS_VALIDATION_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${assertions})`}`);
process.exit(failures === 0 ? 0 : 1);

