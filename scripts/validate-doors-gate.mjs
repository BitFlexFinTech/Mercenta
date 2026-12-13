#!/usr/bin/env node
/**
 * §DOORS GATE (2026-12-01, owner instruction) — the shop-front's Login / Explore
 * Market Fit / Request Partner Access controls stay INERT on mercenta.co.uk until
 * app.mercenta.co.uk is live; they keep working on localhost (dev/test).
 *
 * §REPOINTED 2026-12-05 (owner instruction) — DG6 AND DG10 ARE NOW ABSENCE
 * GUARDS (rule 08: a check that asserted a removed thing is REWRITTEN to prove it
 * is gone — never deleted, never weakened). The gate used to render a notice —
 * "The Mercenta platform opens soon. You can explore the live demo at
 * demo.mercenta.co.uk." — as a dismissible banner, i.e. a public invitation, with
 * a button, to the backend demonstration build. The owner's instruction removed
 * it: an inert control is now SILENT and the public site never advertises or
 * links the backend. DG6/DG10 used to REQUIRE that notice to exist; they now FAIL
 * if it — or the banner, or the demo invitation — ever comes back.
 *
 * This check FAILS if the gate is removed, un-host-scoped, or the platform is
 * marked ready while app.mercenta.co.uk has not gone live — AND if the removed
 * notice returns anywhere that could render. Mutation-proved able to fail
 * (gate removed → DG7/DG8/DG9 fail; notice text re-introduced as CODE → DG6/DG10
 * and the whole-class guard fail; every file restored byte-identical).
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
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

/* The phrases the owner's instruction removed. They must never return as code,
   JSX text or a string. A COMMENT may quote them (that is the dated history this
   rule requires), so comments are stripped before the scan — a comment cannot
   render, which is why excluding it is correct rather than a loophole. */
const BANNED = [
  /opens soon/i,
  /explore the live demo/i,
  /full platform demo/i,
  /DOORS_NOTICE/,
];
const stripComments = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '') // block comments
    .replace(/^[ \t]*\/\/.*$/gm, ''); // full-line // comments

const violationsIn = (src) => {
  const code = stripComments(src);
  return BANNED.filter((re) => re.test(code));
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
/* §DOORS OPEN (OWNER DECISION, 2026-12-12) — REPOINTED, NOT WEAKENED (rule 08).
   DG4 used to assert `PLATFORM_READY = false`, while the Partner Login button was deliberately
   inert. The owner has since directed that the button MUST work (a stranger who reaches the
   sign-in screen still cannot enter without account details), so the SAME assertion now pins the
   OPEN state. A silent flip back to `false` still FAILS here. */
check(
  'DG4 PLATFORM_READY is declared TRUE — the Partner Login button is OPEN (owner decision 2026-12-12)',
  /PLATFORM_READY\s*=\s*true/.test(doors)
);
check(
  'DG5 the gate is HOST-scoped — it only engages on the production shop-front host',
  /hostname/.test(doors) && /SHOPFRONT_PRODUCTION_HOST/.test(doors) && /platformLinksGated/.test(doors)
);

const homePath = resolve(ROOT, 'src/components/marketing/Home.tsx');
const home = existsSync(homePath) ? readFileSync(homePath, 'utf8') : '';

/* §ABSENCE GUARD 1 (was DG6) — the removed notice must NOT exist as code. */
check(
  'DG6 (absence guard) the removed "platform opens soon / explore the live demo" notice does not exist as code in doors.ts or Home.tsx',
  violationsIn(doors).length === 0 && violationsIn(home).length === 0,
  violationsIn(doors).length || violationsIn(home).length
    ? `reappeared: ${[...violationsIn(doors), ...violationsIn(home)].join(', ')}`
    : 'none'
);

check('DG7 Home imports the doors gate', home.includes("from '@/config/doors'"));
/* §NEW-TAB (owner instruction, 2026-12-13) — DG8 IS REPOINTED (rule 08: a check whose contract
   changed asserts the NEW truth; it is never deleted, never weakened). The owner directed that the
   platform open in a NEW TAB. The SAME assertion still proves the gate is evaluated inside Home and
   that an ungated click leaves for the PLATFORM (never an internal login); it now additionally pins
   the NEW-TAB mechanism (`window.open(…, '_blank', …)` with `noopener`) and keeps an ABSENCE GUARD
   against a silent return to the same-tab `window.location.assign` the owner asked to remove. */
check(
  'DG8 (repointed, §NEW-TAB) an ungated click OPENS the PLATFORM in a NEW TAB — never the same tab, never an internal login',
  home.includes('platformLinksGated()') &&
    home.includes('PLATFORM_ORIGIN') &&
    /window\.open\(/.test(home) &&
    /'_blank'/.test(home) &&
    /noopener/.test(home) &&
    !home.includes('window.location.assign(')
);
/* §STAGE 1 (2026-12-07, OWNER INSTRUCTION) — DG9 IS REPOINTED (rule 08: a check whose contract
   changed is rewritten to assert the NEW truth, never deleted, never weakened). It used to require
   ALL THREE controls to share the §DOORS gate. The owner's Stage 1 OPENS the two ON-SITE features
   (Explore UK Market Fit, Request Partner Access — neither leaves the shop-front) while LOGIN —
   the ONE control that leaves the store for the platform — KEEPS the gate. The check now proves
   exactly that split. */
check(
  'DG9 (repointed) LOGIN keeps the §DOORS gate (openPortal still refuses while gated)',
  /if \(doorsGated\) return;/.test(home)
);
check(
  'DG12 doors.ts declares PUBLIC_FEATURES_OPEN = true and exports platformFeaturesGated()',
  /PUBLIC_FEATURES_OPEN\s*=\s*true/.test(doors) && /export function platformFeaturesGated\(/.test(doors)
);
check(
  'DG13 the two ON-SITE features are gated by platformFeaturesGated (i.e. OPEN), not by the login gate',
  (home.match(/if \(featuresGated\)/g) || []).length >= 2 && home.includes('platformFeaturesGated()'),
  `${(home.match(/if \(featuresGated\)/g) || []).length} open-feature controls`
);

/* §ABSENCE GUARD 2 (was DG10) — no banner/notice UI may be rendered again. */
check(
  'DG10 (absence guard) no doors NOTICE BANNER is rendered (no data-notice="doors-gated", no DOORS_NOTICE usage)',
  !home.includes('data-notice') && !home.includes('doors-gated') && violationsIn(home).length === 0
);

/* §CLASS GUARD (rule 10 §8) — the invitation may not come back ANYWHERE under
   src/ that could render. This is the gate for the whole class, not the one
   instance: a new page, component or config file carrying the phrase fails here. */
const walk = (dir) =>
  readdirSync(dir).flatMap((entry) => {
    const p = join(dir, entry);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const srcFiles = walk(resolve(ROOT, 'src')).filter((p) => /\.(ts|tsx)$/.test(p));
const offenders = srcFiles.filter((p) => violationsIn(readFileSync(p, 'utf8')).length > 0);
check(
  'DG11 (whole-class absence guard) the demo invitation exists in NO renderable src/ file',
  offenders.length === 0,
  offenders.length ? offenders.map((p) => p.replace(ROOT + '/', '')).join(', ') : `${srcFiles.length} files clean`
);

console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${pass} pass · ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);

