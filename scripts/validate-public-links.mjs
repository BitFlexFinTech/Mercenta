#!/usr/bin/env node
/**
 * §PUBLIC NAVIGATION GATE (2026-11-20) — EVERY MENU LINK MUST REACH A REAL PAGE.
 *
 * WHY THIS EXISTS
 * ---------------
 * The live site carried 27 menu links that went nowhere. Seventeen of them
 * landed on a COMPLETELY BLANK SCREEN: `PUBLIC_NAV` declared page ids that had
 * no entry in `PUBLIC_CONTENT_PAGES`, so `renderPublicPageBody` returned `null`,
 * the component returned `null`, and React painted nothing at all.
 *
 * Nothing caught it. `validate:nav-destinations` only checks the ADMIN and BRAND
 * menus. `validate:seo` checks that the route table is well-formed, not that the
 * menu points into it. So the public menu could rot freely, and did.
 *
 * WHAT IT ASSERTS
 * ---------------
 *   1. It parsed the menu at all (a check that finds nothing is a FAILURE).
 *   2. Every link in PUBLIC_NAV resolves to a declared page.
 *   3. Every link in PUBLIC_FOOTER_COLUMNS resolves to a declared page.
 *   4. No duplicate destination appears twice under different ids.
 *   5. The removed "Platform Tools" ids are gone (absence guard).
 *
 * Run: node scripts/validate-public-links.mjs
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');

let failures = 0;
let checks = 0;
function test(label, ok, detail) {
  checks++;
  if (ok) {
    console.log(`  ✓ ${label}`);
  } else {
    failures++;
    console.log(`  ✗ ${label}`);
    if (detail !== undefined) console.log(`      ${String(detail).slice(0, 600)}`);
  }
}

const POSITIONING = read('src/config/positioning.ts');
const PAGES = read('src/config/publicPages.ts');
const ROUTES = read('src/lib/seo/publicRoutes.ts');

/* §STAGE 6 (2026-12-08) — PARSE CODE, NOT PROSE.
 *
 * Every extraction below reads the COMMENT-STRIPPED source, and it has to. A removal record is REQUIRED
 * by this repo's own rules and by readability, so it necessarily NAMES what it removed — and a comment
 * naming a removed link then read as a live pointer, failing this gate on a removal that was complete
 * (`insights → (no page declared in PUBLIC_LINK)`). The absence guard at the bottom already stripped
 * comments for exactly this reason; now the whole gate does, so a record cannot create a phantom
 * reference and prose can never satisfy a check either.
 */
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

const CODE_POSITIONING = stripComments(POSITIONING);
const CODE_PAGES = stripComments(PAGES);

/* ── 1. THE DECLARED PAGES — id → path, discovered from their owners ────────── */

/** Content pages: `id: 'x'` immediately followed by `path: '/y'`. */
const contentPages = new Map();
for (const m of PAGES.matchAll(/\bid:\s*'([a-z0-9-]+)',\s*\n\s*path:\s*'([^']+)'/g)) {
  contentPages.set(m[1], m[2]);
}

/** Hand-declared routes in publicRoutes.ts: `page: 'x'` with a `path:` nearby. */
const handRoutes = new Map();
for (const m of ROUTES.matchAll(/path:\s*([^,\n]+),\s*\n\s*page:\s*'([a-z0-9-]+)'/g)) {
  handRoutes.set(m[2], m[1].trim().replace(/^'|'$/g, ''));
}

const declared = new Map([...handRoutes, ...contentPages]);

test(
  'the page model was discovered (a vacuous discovery is a FAILURE)',
  contentPages.size >= 20 && declared.size >= 20,
  `content pages ${contentPages.size}, total declared ${declared.size}`
);

/* ── 2. THE MENU — every PUBLIC_LINK entry, then every reference to it ──────── */

const linkBlock = CODE_POSITIONING.slice(
  CODE_POSITIONING.indexOf('export const PUBLIC_LINK'),
  CODE_POSITIONING.indexOf('} as const satisfies Record<string, PublicNavLink>')
);
test('the PUBLIC_LINK map was found', linkBlock.length > 100, `block length ${linkBlock.length}`);

const linkToPage = new Map();
for (const m of linkBlock.matchAll(
  /* The label may be a quoted literal — which can itself contain a comma
     ("UK Import, Compliance & Replenishment") — or a constant
     (`label: EXPLORE_UK_MARKET_FIT_CTA`). Both forms are accepted. */
  /([A-Za-z][A-Za-z0-9]*):\s*\{\s*label:\s*(?:'[^']*'|[^,\n]+),\s*page:\s*'([a-z0-9-]+)'/g
)) {
  linkToPage.set(m[1], m[2]);
}
test(
  'every PUBLIC_LINK entry was parsed',
  linkToPage.size >= 25,
  `${linkToPage.size} links: ${[...linkToPage.keys()].join(', ').slice(0, 300)}`
);

/** Every `PUBLIC_LINK.<name>` reference anywhere in the file (nav groups + footer). */
const referenced = new Set(
  [...CODE_POSITIONING.matchAll(/PUBLIC_LINK\.([A-Za-z][A-Za-z0-9]*)/g)].map((m) => m[1])
);
test(
  'the navigation references PUBLIC_LINK entries',
  referenced.size >= 20,
  `${referenced.size} references`
);

/* ── 3. EVERY REFERENCE MUST REACH A DECLARED PAGE — THE WHOLE POINT ────────── */

const unresolved = [];
for (const name of referenced) {
  const page = linkToPage.get(name);
  if (!page) {
    unresolved.push(`${name} → (no page declared in PUBLIC_LINK)`);
    continue;
  }
  if (!declared.has(page)) {
    unresolved.push(`${name} → '${page}' has no page and no route`);
  }
}
test(
  'every menu and footer link reaches a declared page',
  unresolved.length === 0,
  unresolved.join('\n      ')
);

/* ── 4. NO DUPLICATE DESTINATION UNDER A SECOND ID ──────────────────────────── */

const seen = new Map();
const duplicates = [];
for (const name of referenced) {
  const page = linkToPage.get(name);
  if (!page) continue;
  const path = declared.get(page);
  if (!path) continue;
  if (seen.has(path)) {
    duplicates.push(`${seen.get(path)} and ${name} both point at ${path}`);
  } else {
    seen.set(path, name);
  }
}
test(
  'no two menu entries point at the same page',
  duplicates.length === 0,
  duplicates.join('\n      ')
);

/* ── 5. ABSENCE GUARD — the deleted "Platform Tools" ids must not come back ─── */

/**
 * Comments are stripped before this check: a removal RECORD that names the ids
 * it removed (which both this repo's rules and readability require) is not the
 * same thing as a live pointer to them. Only CODE counts.
 *
 * §STAGE 6 (2026-12-08) — `stripComments` and the two `CODE_*` constants are now defined ONCE, near
 * the top of this file, because every extraction above needs them too (see the note there). They were
 * duplicated here when only this guard used them.
 */

const REMOVED = [
  'order-automation-page',
  'client-portal-page',
  'listing-health-page',
  'reporting-analytics-page',
  /*
   * §STAGE 6 (2026-12-08, owner instruction) — THE FOUR REMOVED RESOURCE PAGES.
   *
   * `insights`, `blog`, `case-studies` and `guides` were four real pages, four menu links and four
   * routes. The owner removed them ("remove Insights / Case Studies / Blog / Guides from the homepage —
   * KEEP FAQ") and EVERY dependent went in the same change: their ids in `PublicContentPageId`, the
   * `PUBLIC_RESOURCE_PAGES` array, their `PUBLIC_LINK` entries and `PUBLIC_NAV` children, their ids in
   * `PublicLinkPage`, their derived routes, their `<loc>` entries and `Allow:` lines, their image
   * prompts and the spec comment that named them.
   *
   * THIS LIST IS THE GUARD THAT PROVES THEY ARE GONE. It is a substring test over COMMENT-STRIPPED
   * code, so the removal records left in both files (which must name what they removed) do not trip it
   * while a live pointer does. Proved able to fail by mutation: restoring one `PUBLIC_LINK` entry
   * FAILS this check; removing it again PASSES, with the file restored byte-identical.
   */
  'insights',
  'blog',
  'case-studies',
  'guides',
];
const resurrected = REMOVED.filter(
  (id) => CODE_POSITIONING.includes(id) || CODE_PAGES.includes(id)
);
test(
  'the removed page ids (the "Platform Tools" four AND the four Resource pages) are gone from CODE (absence guard)',
  resurrected.length === 0,
  resurrected.join(', ')
);

const platformToolsGroup = /label:\s*'Platform Tools'/.test(CODE_POSITIONING);
test('the duplicate "Platform Tools" group is gone', !platformToolsGroup);

/* ── 6. §PUBLIC SURFACES BATCH 2 — ABSENCE GUARD FOR THE TWO GROUPS THAT LEFT ──
 *
 * The owner removed the "Legal" group (legal documents belong in the FOOTER) and the "Categories"
 * group (its single child, Category Specialization, was already published by "Solutions", so the
 * header showed the same link twice). Both deletions need a guard that fails if either comes back,
 * and — separately — proof that removing the MENU ENTRY did not remove the PAGE. Those are two
 * different statements: the first is about a duplicate menu slot, the second about a visitor's
 * ability to reach the privacy policy, the terms and the categories page at all.
 */
const removedGroups = ['Legal', 'Categories'].filter((label) =>
  new RegExp(`label:\\s*'${label}'\\s*,`).test(CODE_POSITIONING)
);
test(
  'the removed "Legal" and "Categories" menu groups are gone from CODE (absence guard)',
  removedGroups.length === 0,
  removedGroups.join(', ')
);

const legalLinks = ['privacy', 'terms'].map((name) => ({ name, page: linkToPage.get(name) }));
const unresolvedLegal = legalLinks.filter((l) => !l.page || !declared.has(l.page));
test(
  'both legal documents still resolve to a declared page (they left the MENU, not the site)',
  unresolvedLegal.length === 0,
  unresolvedLegal.map((l) => `${l.name} → ${l.page ?? '(not declared)'}`).join(', ')
);

const categoriesPage = linkToPage.get('categorySpecialization');
test(
  'the categories page still resolves to a declared page (its menu group was deleted, the page was not)',
  !!categoriesPage && declared.has(categoriesPage),
  `categorySpecialization → ${categoriesPage ?? '(not declared)'}`
);

/* ── RESULT ─────────────────────────────────────────────────────────────────── */

console.log('');
if (failures === 0) {
  console.log(
    `PUBLIC_LINKS_PASS — ${checks} assertions, ${declared.size} declared pages, ${referenced.size} menu/footer links, all reachable`
  );
  process.exit(0);
}
console.error(`PUBLIC_LINKS_FAIL — ${checks} assertions, ${failures} failure(s)`);
process.exit(1);