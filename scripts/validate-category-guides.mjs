#!/usr/bin/env node
/**
 * §PUBLIC SURFACES BATCH 5 (2026-11-27) — THE CATEGORIES PAGE CANNOT SHIP INCOMPLETE.
 *
 * WHY THIS EXISTS. The categories page now promises, for each of the ten approved categories, an
 * explanation of what belongs there and a picture of that kind of product. That promise is kept by
 * DATA (`src/config/categoryGuides.ts`), and data can go missing silently: an eleventh category added
 * to `APPROVED_CATEGORIES` would render no card at all, and a picture whose file was never fetched
 * would render an empty box — both while every existing check passed.
 *
 * WHAT IT ASSERTS, all DISCOVERED from the owners (never a retyped list):
 *   C0  both sources were found (a check that finds nothing is a FAILURE);
 *   C1  the guides are EXACTLY the approved categories — none missing, none extra, no duplicates;
 *   C2  every guide answers all three questions, in real sentences, and captions its picture;
 *   C3  every guide's picture is declared in the imagery owner, and every declared category picture
 *       is used by a guide (no orphan files, no undefined role);
 *   C4  both files exist on disk for every picture (`-lg.webp` and `-sm.webp`);
 *   C5  every picture has a licence row in `public/imagery/CREDITS-CATEGORIES.md`;
 *   C6  the page RENDERS the guides (and no longer renders the old pill list);
 *   C7  zero network.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');

let failures = 0;
let assertions = 0;
const test = (name, ok, detail = '') => {
  assertions += 1;
  console.log(`${ok ? '\u2713' : '\u2717'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

let networkCalls = 0;
globalThis.fetch = async (...args) => {
  networkCalls += 1;
  throw new Error(`NO LIVE NETWORK ALLOWED IN VALIDATION: ${String(args[0])}`);
};

const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

/* ── C0 — the owners were found at all ────────────────────────────────────── */
const typesSrc = read('src/types.ts');
const guidesSrc = read('src/config/categoryGuides.ts');
const imagerySrc = read('src/config/homepageImagery.ts');
const rendererSrc = read('src/components/marketing/PublicContentPage.tsx');
const creditsPath = 'public/imagery/CREDITS-CATEGORIES.md';

const approved = (() => {
  const m = typesSrc.match(/export const APPROVED_CATEGORIES = \[([\s\S]*?)\] as const;/);
  return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [];
})();

const guideBlock = (() => {
  const at = guidesSrc.indexOf('export const CATEGORY_GUIDES');
  return at === -1 ? '' : guidesSrc.slice(at);
})();

/**
 * §MEASURED, 2026-11-27 — PARSED BY FIELD BOUNDARY, NOT BY INDENTATION.
 *
 * The first version split entries on `\n  {\n`, and one entry that lost its indentation during an
 * edit was silently merged into its neighbour: the gate then reported "missing: Consumer Electronics"
 * — correct, but the PARSER was part of the reason it was easy to get wrong. Splitting on the
 * `category:` key itself makes the parse independent of whitespace, so an entry cannot vanish into the
 * one above it.
 */
const guides = guideBlock
  .split(/(?=category:\s*')/)
  .slice(1)
  .map((chunk) => {
    const field = (key) => {
      const m = chunk.match(new RegExp(`${key}:\\s*\\n?\\s*'([^']*)'`));
      return m ? m[1] : '';
    };
    return {
      category: field('category'),
      belongs: field('belongs'),
      strong: field('strong'),
      watchOut: field('watchOut'),
      image: field('image'),
      caption: field('caption'),
    };
  });

const declaredImages = [...imagerySrc.matchAll(/'(cat-[a-z]+)':\s*\{/g)].map((m) => m[1]);

test(
  'C0 the approved list, the guides and the imagery owner were all found (a check that finds nothing is a FAILURE)',
  approved.length === 10 && guides.length > 0 && declaredImages.length > 0,
  `${approved.length} approved · ${guides.length} guides · ${declaredImages.length} declared pictures`
);

/* ── C1 — exactly the approved categories ─────────────────────────────────── */
const guideNames = guides.map((g) => g.category);
const missing = approved.filter((c) => !guideNames.includes(c));
const extra = guideNames.filter((c) => !approved.includes(c));
const duplicated = guideNames.filter((c, i) => guideNames.indexOf(c) !== i);
test(
  'C1 every approved category is explained, and nothing outside the approved list is described',
  missing.length === 0 && extra.length === 0 && duplicated.length === 0,
  [
    missing.length ? `missing: ${missing.join(', ')}` : '',
    extra.length ? `not approved: ${extra.join(', ')}` : '',
    duplicated.length ? `duplicated: ${duplicated.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
);

/* ── C2 — three real answers, and a caption ───────────────────────────────── */
const thin = guides.filter(
  (g) =>
    g.belongs.length < 40 ||
    g.strong.length < 40 ||
    g.watchOut.length < 40 ||
    g.caption.length < 10
);
test(
  'C2 each category says what belongs there, what works and what to watch — in real sentences',
  thin.length === 0,
  thin
    .map(
      (g) =>
        `${g.category}: belongs=${g.belongs.length}c strong=${g.strong.length}c watchOut=${g.watchOut.length}c caption=${g.caption.length}c`
    )
    .join(' · ')
);

/* ── C3 — every picture is declared, and every declared picture is used ───── */
const undeclared = guides.filter((g) => !declaredImages.includes(g.image));
const unusedImages = declaredImages.filter((role) => !guides.some((g) => g.image === role));
test(
  'C3 every guide names a picture the imagery owner declares, and no category picture is left unused',
  undeclared.length === 0 && unusedImages.length === 0,
  [
    undeclared.map((g) => `${g.category} → ${g.image || '(none)'}`).join(', '),
    unusedImages.length ? `unused: ${unusedImages.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
);

/* ── C4 — both files exist on disk ────────────────────────────────────────── */
const missingFiles = [];
for (const role of declaredImages) {
  for (const suffix of ['lg', 'sm']) {
    if (!existsSync(resolve(ROOT, `public/imagery/${role}-${suffix}.webp`))) {
      missingFiles.push(`${role}-${suffix}.webp`);
    }
  }
}
test(
  'C4 every category picture has BOTH files on disk (-lg and -sm)',
  missingFiles.length === 0,
  missingFiles.join(', ')
);

/* ── C5 — every picture has a licence row ─────────────────────────────────── */
const credits = existsSync(resolve(ROOT, creditsPath)) ? read(creditsPath) : '';
const unlicensed = declaredImages.filter((role) => !credits.includes(`\`${role}\``));
test(
  'C5 every category picture is recorded in CREDITS-CATEGORIES.md with its licence (a picture without provenance is not shippable)',
  credits.length > 0 && unlicensed.length === 0,
  credits.length === 0 ? `${creditsPath} is missing` : unlicensed.join(', ')
);

/* ── C6 — the page renders the guides, not the old pills ──────────────────── */
const rendererCode = stripComments(rendererSrc);
test(
  'C6 the categories page renders the guides, and the old pill list is gone (absence guard)',
  rendererCode.includes('CATEGORY_GUIDES.map') &&
    !rendererCode.includes('APPROVED_CATEGORIES.map(') &&
    rendererCode.includes('PublicImage')
);

/* ── C7 — zero network ────────────────────────────────────────────────────── */
test('C7 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

/* ── C8 — §PHASE 11: EVERY CATEGORY HAS ITS OWN PAGE, ASSERTED BOTH DIRECTIONS ────────────────────
 *
 * MEASURED DEFECT THIS PREVENTS: a category with copy but no address (unreachable), or an address with no
 * category behind it (a blank or 404 page — the exact defect class the 2026-11-20 navigation repair fixed).
 *
 * HOW THE CHAIN IS PROVED WITHOUT GUESSING: the routes are DERIVED from this owner, and
 * `validate-seo-foundation.mjs` proves the sitemap equals the route table and that the category routes
 * number exactly the approved categories. So requiring each slug HERE — and the derivation expression in
 * the route file — closes the loop: copy → address → sitemap.
 */
const guidesSource = read('src/config/categoryGuides.ts');
const pageContentSection = guidesSource.split('CATEGORY_PAGE_CONTENT')[1] ?? '';
const categorySlugs = [...pageContentSection.matchAll(/slug:\s*'([a-z0-9-]+)'/g)].map((m) => m[1]);
const routesSource = read('src/lib/seo/publicRoutes.ts');
const sitemapSource = read('public/sitemap.xml');
const routesDerivedFromGuides = routesSource.includes('categoryPathForSlug(page.slug)');
const everySlugInSitemap = categorySlugs.every((slug) => sitemapSource.includes(`/categories/${slug}`));
test(
  'C8 every category has a unique URL-safe slug, a derived route and a sitemap entry',
  categorySlugs.length === 10 &&
    new Set(categorySlugs).size === 10 &&
    categorySlugs.every((slug) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) &&
    routesDerivedFromGuides &&
    everySlugInSitemap,
  `${categorySlugs.length} slug(s): ${categorySlugs.join(', ')}`
);

/* ── C9 — §PHASE 11: THE FOOTER'S TEN CATEGORIES ARE LINKS, NOT LABELS ──────────────────────────────
 *
 * MEASURED DEFECT THIS PINS: the footer printed the ten categories as plain `<span>`s — readable names a
 * visitor could not click. Owner asked for links. This fails if the spans come back, or if the href stops
 * being read from the owner (a retyped slug would drift from the page it points at).
 */
const footerSource = read('src/components/marketing/PublicFooter.tsx');
test(
  'C9 the footer renders each category as a real link to its own page',
  footerSource.includes('CATEGORY_PAGE_CONTENT[cat].slug') &&
    /href=\{`\$\{CATEGORIES_PATH\}\/\$\{CATEGORY_PAGE_CONTENT\[cat\]\.slug\}`\}/.test(footerSource) &&
    !/<span\s+key=\{cat\}/.test(footerSource),
  footerSource.includes('CATEGORY_PAGE_CONTENT[cat].slug') ? '' : 'the footer no longer reads the slug from its owner'
);

/* ── C10 — §PHASE 12: THE HOMEPAGE STRIP IS THE APPROVED TEN (a compliance fix, not copy drift) ────
 *
 * MEASURED DEFECT THIS CLOSES: the homepage's category strip was a hand-written list that had drifted from
 * `APPROVED_CATEGORIES`. It advertised **"Beer & wine"** — an ALCOHOL category that is NOT one of the ten
 * approved categories, so the live homepage invited brands into a category the ABSOLUTE LIMIT forbids
 * prospecting, onboarding or uploading into — and it OMITTED **"Personal Computer"**, and renamed five
 * others. The strip is now DERIVED from the approved list; these assertions pin the derivation, the icons,
 * and the absence of the unapproved name.
 */
const contentSrc = read('src/content/mercenta.ts');
const contentCode = contentSrc.replace(/\/\*[\s\S]*?\*\//g, '');
test(
  'C10 the homepage category strip is DERIVED from APPROVED_CATEGORIES (no hand-written ten)',
  /export const CATEGORIES[^=]*=\s*APPROVED_CATEGORIES\.map\(/.test(contentCode)
);
const iconsBlock =
  /const CATEGORY_ICONS: Record<ApprovedCategory, LucideIcon> = \{([\s\S]*?)\};/.exec(contentCode)?.[1] ?? '';
/**
 * §PHASE 12 — THREE LEGAL KEY FORMS IN ONE OBJECT LITERAL. The first version of this parse only understood
 * quoted keys followed by a colon, so it counted 4 of the 10 real keys and reported six categories "missing"
 * that were present. The map is written with double-quoted keys (`"Office Products": Paperclip`), plain keys
 * (`Kitchen: CookingPot`) and SHORTHAND (`Home,`), so all three are matched, and the delimiter may be `:` or
 * the shorthand `,`.
 */
const iconKeys = [
  ...iconsBlock.matchAll(/(?:^|\n)\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z][A-Za-z ]*?))\s*[:,]/g),
]
  .map((m) => (m[1] || m[2] || m[3] || '').trim())
  .filter(Boolean);
const missingIcons = approved.filter((category) => !iconKeys.includes(category));
test(
  'C10b every approved category has an icon, and the icon map has no extra key (a new category fails the build)',
  approved.length === 10 && missingIcons.length === 0 && iconKeys.length === approved.length,
  `missing: ${missingIcons.join(', ') || 'none'} · keys: ${iconKeys.length}`
);
const CATEGORY_SURFACES = [
  'src/content/mercenta.ts',
  'src/config/categoryGuides.ts',
  'src/config/publicPages.ts',
  'src/components/marketing/home/DesignE.tsx',
];
const beerHits = CATEGORY_SURFACES.filter((p) =>
  /beer|wine/i.test(read(p).replace(/\/\*[\s\S]*?\*\//g, ''))
);
test(
  'C10c no unapproved (alcohol) category is advertised on any category surface (absence guard)',
  beerHits.length === 0,
  beerHits.join(', ')
);

/* ── C11 — §PHASE 13 (2026-11-29, owner request): THE COPY IS BRAND-FACING AND HONEST ────────────────
 *
 * THE OWNER'S REQUEST, verbatim: the categories "should be appealing to brands, they should be able to read and
 * understand why they should partner with mercenta … research how other competitors and amazon actually describe
 * the categories and make it the mercenta voice". The research is recorded in
 * `docs/CATEGORY_VOICE_RESEARCH_2026-11-29.md`; these assertions pin the RULES that research produced, so the
 * copy cannot quietly drift back to a list of names or into a claim we cannot support.
 */
const pageBlock = guidesSrc.slice(guidesSrc.indexOf('CATEGORY_PAGE_CONTENT'));
const pageCode = pageBlock.replace(/\/\*[\s\S]*?\*\//g, '');
const ledes = [...pageCode.matchAll(/lede:\s*'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
const whyBlocks = [...pageCode.matchAll(/why:\s*\[([\s\S]*?)\]/g)].map((m) =>
  [...m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((x) => x[1])
);
test(
  'C11 every category page opens with a brand-facing lede (2 sentences, 60–420 characters)',
  ledes.length === approved.length && ledes.every((l) => l.length >= 60 && l.length <= 420),
  `${ledes.length} lede(s)`
);
test(
  'C11b every category page carries exactly THREE reasons, each starting with "We"',
  whyBlocks.length === approved.length &&
    whyBlocks.every((list) => list.length === 3 && list.every((w) => /^We\b/.test(w) && w.length >= 30)),
  whyBlocks.map((l) => l.length).join(',')
);
const figuresInCopy = [...ledes, ...whyBlocks.flat()].filter((line) => /\d|%/.test(line));
test(
  'C11c no invented figure in the category copy (no digit, no percentage)',
  figuresInCopy.length === 0,
  figuresInCopy.slice(0, 3).join(' | ')
);
const channelInCopy = /amazon|marketplace|vendor central|seller central/i.test(pageCode);
test('C11d the category copy never names the retail channel', !channelInCopy);
const categoryRendererSrc = read('src/components/marketing/CategoryPage.tsx');
test(
  'C11e the category page RENDERS the lede and the reasons (copy that is not rendered is not copy)',
  categoryRendererSrc.includes('page.lede') && categoryRendererSrc.includes('page.why.map(')
);
const indexPageSrc = read('src/config/publicPages.ts');
test(
  'C11f the categories index argues the partnership before listing the ten',
  indexPageSrc.includes('Why brands partner with us in these categories')
);

console.log(`\n${failures === 0 ? 'PASS' : 'FAIL'} — ${assertions - failures}/${assertions} assertions`);
process.exit(failures === 0 ? 0 : 1);