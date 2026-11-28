/**
 * DEPRECATED — replaced by frontend-v1-adoption. Do not import. Remove after one release cycle.
 *
 * WHY IT IS DEPRECATED (§PHASE 6, 2026-11-28). This was a one-off probe that navigated
 * a locally-served build at http://localhost:4199/ — an OLD, ad-hoc port that nothing
 * else in this repository uses or starts. It is referenced by NO npm script, NO validator
 * and NO test: a repository-wide search finds the string `probe-preview` only inside the
 * generated review ZIP. The adopted console is served by `npm run dev` (pinned port 5182)
 * and a build by `npm run serve:dist` (port 5223); the old preview port entry
 * (`vite preview`, Vite's default preview port 4173) was retired from package.json in the
 * same change. Kept — NOT deleted — only to satisfy the required one-release-cycle
 * deprecation, per the Phase 6 instruction. `scripts/validate-dev-port-guard.mjs` asserts
 * this header is present so the file cannot be quietly un-deprecated.
 */
import { chromium } from '@playwright/test';
const b = await chromium.launch({ headless: true });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
const p = await ctx.newPage();
const log = [];
p.on('pageerror', (e) => log.push('PAGEERROR: ' + String(e)));
await p.goto('http://localhost:4199/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await p.waitForTimeout(7000);
const t = await p.locator('body').innerText();
console.log('PAGEERROR-COUNT:', log.length);
if (log.length) console.log(log[0]);
console.log('BODYLEN:', t.length, '| head:', t.slice(0, 140).replace(/\n/g, ' | '));
await b.close();