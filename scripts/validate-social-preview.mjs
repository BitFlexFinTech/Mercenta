#!/usr/bin/env node
/**
 * §WHATSAPP PREVIEW GATE (2026-12-12, owner report).
 *
 * WHY THIS EXISTS. The owner reported that pasting mercenta.co.uk into WhatsApp showed NO
 * preview card. MEASURED cause: `index.html` asked for a LARGE-image card
 * (`twitter:card = summary_large_image`) but `og:image` pointed at the **180x180
 * apple-touch-icon**, which that card type rejects — so WhatsApp, Facebook and LinkedIn drew
 * nothing. The fix is a 1200x630 "card on black" image (`public/imagery/og-mercenta.png`).
 *
 * WHAT IT ASSERTS (and why each one is needed):
 *   1. the page asks for the LARGE card (a wide image is only required because of this);
 *   2. `og:image` is an ABSOLUTE https URL (a relative path cannot be fetched by a crawler);
 *   3. the declared width/height are LARGE (>= 600x315 — the practical minimum for the card);
 *   4. `twitter:image` points at the SAME file (so the two cards cannot drift);
 *   5. the file it names EXISTS in `public/` and is EXACTLY the size claimed.
 *
 * It reads the PNG's own header for the real dimensions (portable — no macOS-only tool), so
 * the claim and the file cannot disagree. PROVED ABLE TO FAIL by mutation (a 180x180 claim ->
 * FAIL; restored byte-identical).
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);

const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const attr = (re) => (html.match(re) || [])[1];

console.log('SOCIAL PREVIEW (measured)\n');

/* 1. the page must request the LARGE card */
const card = attr(/name="twitter:card"\s+content="([^"]+)"/);
if (card === 'summary_large_image') pass('twitter:card is summary_large_image (a LARGE card is requested)');
else fail(`twitter:card is "${card ?? 'missing'}" \u2014 the large card is what makes a wide image required`);

/* 2. og:image must be absolute https */
const img = attr(/property="og:image"\s+content="([^"]+)"/);
if (!img) fail('og:image is MISSING from index.html');
else if (!/^https:\/\//.test(img)) fail(`og:image is not an absolute https URL: ${img}`);
else pass(`og:image is absolute: ${img}`);

/* 3. declared dimensions must be large */
const W = Number(attr(/property="og:image:width"\s+content="(\d+)"/) || 0);
const H = Number(attr(/property="og:image:height"\s+content="(\d+)"/) || 0);
if (!W || !H) fail('og:image has no width/height declared');
else if (W < 600 || H < 315) fail(`og:image is too small (${W}x${H}) \u2014 a large card needs a wide image (1200x630 recommended)`);
else pass(`og:image dimensions are large: ${W}x${H}`);

/* 4. the twitter image must be the SAME file */
const tw = attr(/name="twitter:image"\s+content="([^"]+)"/);
if (!tw) fail('twitter:image is missing');
else if (tw !== img) fail(`twitter:image (${tw}) and og:image (${img}) disagree`);
else pass('twitter:image points at the same file as og:image');

/* 5. the file must exist and be exactly the size claimed */
if (img && /^https:\/\//.test(img)) {
  const rel = img.replace(/^https:\/\/[^/]+/, '').replace(/^\//, '');
  const local = join(ROOT, 'public', rel);
  if (!existsSync(local)) {
    fail(`the named image does not exist in public/: public/${rel}`);
  } else {
    const buf = readFileSync(local);
    const isPng = buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a';
    if (!isPng) fail(`public/${rel} is not a PNG (a crawler prefers PNG/JPG)`);
    else {
      const pw = buf.readUInt32BE(16);
      const ph = buf.readUInt32BE(20);
      if (pw !== W || ph !== H) fail(`public/${rel} is ${pw}x${ph} but index.html claims ${W}x${H}`);
      else pass(`public/${rel} exists and is exactly ${pw}x${ph}`);
    }
  }
}

console.log('');
console.log(failures ? `SOCIAL_PREVIEW: FAIL (${failures})` : 'SOCIAL_PREVIEW: PASS');
process.exit(failures ? 1 : 0);
