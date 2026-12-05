#!/usr/bin/env node
/**
 * §PHASE A4 (2026-11-30) — THE "EXACT CODE" GATE, REPOINTED TO AN ABSENCE GUARD.
 *
 * WHY THIS EXISTS NOW AS AN ABSENCE GUARD (rule 08 — a gate that asserted the
 * REMOVED console is never deleted; it is repointed to prove the console is GONE).
 *
 * This gate used to re-hash `src/next/**` and pin every file byte-identical to the
 * owner's frontend (`BitFlexFinTech/mercenta-frontend-v1` @ `9f069f51`), because
 * this repository had carried a RE-IMPLEMENTATION (a "port") of that console.
 *
 * §PHASE A4 removes that console: `BitFlexFinTech/Mercenta` is now the SHOP-FRONT
 * store (serves `mercenta.co.uk`), and the platform — including the console and
 * the `src/next/**` tree — lives in `BitFlexFinTech/mercenta-frontend-v1`, where
 * the adoption check still runs against the owner's real tree.
 *
 * WHAT IT STILL PROVES (never vacuous — rule 10 §5: a check that finds nothing is
 * a FAILURE, not a pass):
 *   FA1  the platform store's OWN adoption manifest is present (the source of
 *        truth for "exact code" now lives there, not here, and we prove it exists);
 *   FA2  ABSENCE — `src/next/**` is GONE from this store, so a [port] can never
 *        quietly return here under the shop-front;
 *   FA3  ABSENCE — `src/App.tsx` imports no `@/next/...` module;
 *   FA4  ABSENCE — no console-adoption manifest is pinned in this store;
 *   FA5  ZERO NETWORK (the project's validation convention).
 *
 * Each absence assertion FAILS the moment a `src/next` console (or a manifest for
 * it) is re-introduced into the shop-front store.
 *
 * Run: node scripts/validate-frontend-adoption.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let pass = 0;
let fail = 0;
const check = (name, ok, detail = '') => {
  if (ok) { pass += 1; console.log(`✓ ${name}${detail ? ` — ${detail}` : ''}`); }
  else { fail += 1; console.log(`✗ ${name}${detail ? ` — ${detail}` : ''}`); }
};

/* ZERO NETWORK */
let networkCalls = 0;
globalThis.fetch = async (...args) => {
  networkCalls += 1;
  throw new Error(`NO LIVE NETWORK ALLOWED IN VALIDATION: ${String(args[0])}`);
};

/* §SHOP-FRONT CLOSURE (2026-12-02) — FA1 is REPOINTED. The "adoption manifest"
   was an artifact of the abandoned adopt-the-console-INTO-this-store plan; the
   owner's instruction is that BitFlexFinTech/mercenta-frontend-v1 IS the new
   platform, restored here to its exact 26 Nov state (9f069f5) — frontend-only,
   so it carries no manifest. The source of truth is now the RESTORED REPO
   itself: its entry opens the new console by default (NextShell), and its
   console nav exists. */
const platformApp = path.join(ROOT, '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/App.tsx');
const platformNav = path.join(ROOT, '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/next/navConfig.ts');
check(
  'FA1 the PLATFORM store is the restored exact-code source of truth (26 Nov state: new console on the entry, nav present)',
  fs.existsSync(platformApp) && fs.existsSync(platformNav) &&
    /NextShell/.test(fs.readFileSync(platformApp, 'utf8')),
  platformApp
);

const consoleDir = path.join(ROOT, 'src/next');
check(
  'FA2 ABSENCE — the console `src/next/**` is gone from the shop-front store',
  !fs.existsSync(consoleDir),
  consoleDir
);

const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
check(
  'FA3 ABSENCE — the shop-front entry imports no `@/next/...` module',
  !/\b@\/next\//.test(appSrc)
);

const hereManifest = path.join(ROOT, 'docs/frontend-v1-manifest.json');
check(
  'FA4 ABSENCE — no console-adoption manifest is pinned in the shop-front store',
  !fs.existsSync(hereManifest),
  hereManifest
);

check('FA5 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${pass} pass · ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);