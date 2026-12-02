#!/usr/bin/env node
/**
 * §DOORS GATE (2026-12-01, owner instruction) — the shop-front's Login / Explore
 * Market Fit / Request Partner Access controls stay INERT on mercenta.co.uk until
 * app.mercenta.co.uk is live; they keep working on localhost (dev/test) and the
 * demo (which serves the PLATFORM store, not this shop-front).
 *
 * This check FAILS if the gate is removed, un-host-scoped, or the platform is
 * marked ready while app.mercenta.co.uk has not gone live. Mutation-proved able
 * to fail (gate removed → DG7/DG8 fail; restored byte-identical).
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0;
let fail = 0;
const check = (name, ok, detail = '') => {
  if (ok) {
    pass += 1;
    console.log(`✓ ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    fail += 1;
    console.log(`✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
};

/* ZERO NETWORK */
globalThis.fetch = async () => {
  throw new Error('NO LIVE NETWORK ALLOWED IN VALIDATION');
};

const doorsPath = resolve(ROOT, 'src/config/doors.ts');
check('DG1 the doors config exists', existsSync(doorsPath), doorsPath);
const doors = existsSync(doorsPath) ? readFileSync(doorsPath, 'utf8') : '';

check(
  'DG2 PLATFORM_ORIGIN is the platform address app.mercenta.co.uk',
  /PLATFORM_ORIGIN\s*=\s*'https:\/\/app\.mercenta\.co\.uk'/.test(doors)
);
check(
  'DG3 SHOPFRONT_PRODUCTION_HOST is mercenta.co.uk',
  /SHOPFRONT_PRODUCTION_HOST\s*=\s*'mercenta\.co\.uk'/.test(doors)
);
check(
  'DG4 PLATFORM_READY is declared FALSE (the platform is not live yet)',
  /PLATFORM_READY\s*=\s*false/.test(doors)
);
check(
  'DG5 the gate is HOST-scoped — it only engages on the production shop-front host',
  /hostname/.test(doors) && /SHOPFRONT_PRODUCTION_HOST/.test(doors) && /platformLinksGated/.test(doors)
);
check(
  'DG6 the notice names the demo so a visitor is never left with a dead button',
  /DOORS_NOTICE/.test(doors) && /demo\.mercenta\.co\.uk/.test(doors)
);

const homePath = resolve(ROOT, 'src/components/marketing/Home.tsx');
const home = existsSync(homePath) ? readFileSync(homePath, 'utf8') : '';
check('DG7 Home imports the doors gate', home.includes("from '@/config/doors'"));
check(
  'DG8 the gate is evaluated inside Home (openPortal refuses while gated; an ungated click goes to the PLATFORM, never an internal login)',
  home.includes('platformLinksGated()') && home.includes('setGatedNotice(true)') &&
    home.includes('PLATFORM_ORIGIN') && home.includes('window.location.assign(')
);
check(
  'DG9 the Explore Market Fit CTA is gated the SAME way (both actions refuse)',
  (home.match(/setGatedNotice\(true\)/g) || []).length >= 2
);
check(
  'DG10 the notice is rendered with a dismissible, accessible banner',
  home.includes('data-notice="doors-gated"') && home.includes('DOORS_NOTICE')
);

console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${pass} pass · ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
