#!/usr/bin/env node
/**
 * §PUBLIC SURFACES BATCH 5 PART 2 (2026-11-27) — A PUBLIC PAGE CANNOT SHIP BELOW THE STANDARD.
 *
 * WHY THIS EXISTS. The owner set one standard for every public content page:
 * `opening · what you get · how it works · a labelled worked illustration · what it does NOT do ·
 * one next step`. The seven Retail Infrastructure pages met the opening and the next step and very
 * little else: no picture at all, no illustration, and no statement of their own limits. Enriching
 * them by hand fixes those seven pages and nothing else — the next page added, or the next edit to
 * one of these, can drop straight back below the standard with every existing check still green.
 *
 * WHAT IT ASSERTS, all DISCOVERED from the owners (never a retyped list):
 *   S0  the files were found at all (a check that finds nothing is a FAILURE);
 *   S1  the page set was discovered (a vacuous discovery is a FAILURE);
 *   S2  NO PAGE CARRIES HALF THE PAIR — the illustration and the limits section are added by the
 *       same standard, so a page carrying one and not the other is half-finished whichever batch it
 *       belongs to; and any page carrying both must also open with a picture and close with one
 *       `cta`. A page with only a picture is NOT flagged: it is a page a later batch has not reached
 *       yet, which is exactly what `categories` is today (its own treatment, Batch 5 Part 1). The
 *       batch's own completeness is asserted separately, against its derived scope (S1b, S3–S6);
 *   S3  every page in a group the scope names opens with a picture, declared in the imagery owner
 *       and present on disk in both sizes (the group is read from the pages, never retyped);
 *   S4  it carries a labelled worked illustration: a label, an intro, at least three labelled
 *       stages, each with real text;
 *   S5  it states its own limits: at least two, each a real sentence;
 *   S6  it offers exactly ONE next step (`cta`);
 *   S7  THE ILLUSTRATION AND THE LIMITS CARRY NO FIGURE — no currency amount and no percentage.
 *       An illustration of a SEQUENCE must never become an invented claim about money or results;
 *   S8  every picture role ANY page names (hero or block media) is declared and has both files on
 *       disk. `src/components/marketing/PublicImage.tsx` claimed from Batch 5 that
 *       `validate-public-chrome.mjs` asserts this. IT DID NOT — that check only counts chrome, so a
 *       page could name a picture whose file was never fetched and render an empty box while every
 *       gate passed. The assertion now exists, in the gate the comment names;
 *   S9  the renderer actually renders the opening picture, the illustration and the limits (source
 *       assertions against comment-stripped code, so a check cannot pass on a comment alone);
 *   S10 zero network;
 *   S11 the content-group list is DERIVED from the pages, not retyped — the absence guard for a
 *       comment that claimed derivation while retyping five names and omitting a seven-page group.
 *
 * THE GATE'S SCOPE IS A LIST OF THE GROUPS ENRICHED SO FAR, AND IT IS DERIVED, NOT RETYPED. Each
 * group name is checked against the pages' own `navGroup`, so the members cannot drift from the
 * pages, and a name matching NO page fails the run (a vacuous scope is a failure, not a green).
 *
 * §Phase §PUBLIC SURFACES BATCH 5 PART 3 (2026-11-27) — THE LIST GROWS, IT DOES NOT MOVE. Batch 5
 * Part 2 shipped `['Retail Infrastructure']`; this part APPENDS `'Platform'`. REPLACING the list
 * would have silently stopped checking the seven pages already brought to the standard — a gate that
 * drops its first batch is a weaker gate, not a moved one — so groups are only ever ADDED here, and
 * each addition is made in the same change as the enrichment it covers.
 *
 * §Phase §PUBLIC SURFACES BATCH 5 PART 4 (2026-11-28) — THE LIST GROWS AGAIN, BY THE SAME RULE.
 * `'Solutions'` is APPENDED, so the eleven pages already checked stay checked. Solutions holds four
 * pages — `new-to-uk-market`, `scaling-consumer-brands`, `agencies-service-partners` and the
 * categories page (`PUBLIC_CATEGORY_PAGE`, which already opened with a picture but carried neither
 * the illustration nor the limits). S1b is what makes the append safe: a group name matching NO page
 * fails the run, so this addition cannot quietly become a vacuous scope.
 *
 * §Phase §PUBLIC SURFACES BATCH 5 PART 5 (2026-11-28) — THE LIST GROWS AGAIN, BY THE SAME RULE.
 * `'Company'` is APPENDED, so the sixteen pages already checked stay checked. Company holds two pages
 * — `why-mercenta` and `partnerships`, the count read from S1b below and not from a task sentence
 * (Part 4's sentence named four Solutions pages and the group held five, which S1b found by name).
 *
 * §Phase §PUBLIC SURFACES BATCH 5 PART 6 (2026-11-28) — THE LIST GROWS AGAIN, BY THE SAME RULE.
 * `'Commercial'` is APPENDED, so the eighteen pages already checked stay checked. Commercial holds two
 * pages — `pricing` and `contact`, the count read from S1b below and not from a task sentence (the
 * task text named two, which S1b confirms). `pricing` is the page S7 exists for: it is about what an
 * arrangement costs, so its illustration states the ORDER in which terms are agreed and carries no
 * amount, no price and no percentage — a page about pricing must never publish a figure it has not
 * agreed with anybody.
 *
 * §Phase §PUBLIC SURFACES BATCH 5 PART 7 (2026-11-28) — THE LIST GROWS AGAIN, BY THE SAME RULE.
 * `'Resources'` is APPENDED, so the twenty pages already checked stay checked. Resources holds five
 * pages — `insights`, `blog`, `case-studies`, `guides` and `uk-retail-guide` — the count read from
 * S1b below and not from a task sentence. THREE of the five (`blog`, `case-studies`, `guides`)
 * declared NO `cta` at all before this part, so they rendered no closing section and nothing looked
 * broken while nothing was stated; each now declares exactly one, which is what S6 requires.
 * `uk-retail-guide` is the page S7 matters most on in this group: it is about figures with their
 * sources attached, so its illustration shows how a figure is ADMITTED to the page and carries no
 * figure of its own.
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

/** This batch's scope — the navigation groups whose pages have been enriched, in the order they were done. */
const SCOPE_GROUPS = ['Retail Infrastructure', 'Platform', 'Solutions', 'Company', 'Commercial', 'Resources'];

/* ── S0 — the owners were found at all ────────────────────────────────────── */
const pagesSrc = read('src/config/publicPages.ts');
const imagerySrc = read('src/config/homepageImagery.ts');
const rendererSrc = read('src/components/marketing/PublicContentPage.tsx');

const imageRoles = [...imagerySrc.matchAll(/'([a-z0-9-]+)':\s*\{\s*alt:/g)].map((m) => m[1]);

test(
  'S0 the page owner, the imagery owner and the renderer were all found (a check that finds nothing is a FAILURE)',
  pagesSrc.length > 0 && imageRoles.length > 0 && rendererSrc.length > 0,
  `${pagesSrc.length}c pages · ${imageRoles.length} declared picture roles · ${rendererSrc.length}c renderer`
);

/**
 * §MEASURED — PARSED BY FIELD BOUNDARY, NOT BY INDENTATION.
 *
 * The pages are written two ways: as inline objects inside `PUBLIC_*_PAGES` arrays (4-space
 * indentation) and as `const PAGE_X: PublicContentPage = { … }` blocks (2-space). Splitting on the
 * `id:` key itself makes the parse independent of whitespace, so a reindented entry cannot silently
 * merge into its neighbour — the exact defect `validate-category-guides.mjs` records having paid for.
 */
const pages = pagesSrc
  .split(/(?=\bid:\s*')/)
  .slice(1)
  .map((chunk) => {
    const first = (re) => {
      const m = chunk.match(re);
      return m ? m[1] : '';
    };
    const illustration = (() => {
      const at = chunk.search(/\billustration:\s*\{/);
      if (at === -1) return null;
      const body = chunk.slice(at);
      const end = body.search(/\n\s*(limits:|cta:|availability:)|\n\};/);
      return end === -1 ? body : body.slice(0, end);
    })();
    const limits = (() => {
      const at = chunk.search(/\blimits:\s*\[/);
      if (at === -1) return null;
      const body = chunk.slice(at);
      const end = body.search(/\n\s*\]\s*,/);
      return end === -1 ? body : body.slice(0, end);
    })();
    return {
      id: first(/\bid:\s*'([a-z0-9-]+)'/),
      group: first(/\bnavGroup:\s*'([^']+)'/),
      hero: first(/\bhero:\s*'([a-z0-9-]+)'/),
      media: [...chunk.matchAll(/\bmedia:\s*'([a-z0-9-]+)'/g)].map((m) => m[1]),
      hasIllustration: illustration !== null,
      illustrationLabel: illustration ? first(/\blabel:\s*'([^']+)'/) : '',
      illustrationIntro: illustration ? first(/\bintro:\s*'([^']+)'/) : '',
      stages: illustration
        ? [...illustration.matchAll(/\{\s*label:\s*'([^']+)',\s*detail:\s*'([^']+)',?\s*\}/g)].map((m) => ({
            label: m[1],
            detail: m[2],
          }))
        : [],
      limitLines: limits ? [...limits.matchAll(/'([^']{1,400})'/g)].map((m) => m[1]) : [],
      hasLimits: limits !== null,
      ctas: [...chunk.matchAll(/\bcta:\s*\{/g)].length,
    };
  })
  .filter((p) => p.id);

test(
  'S1 the page set was discovered from its owner (a vacuous discovery is a FAILURE)',
  pages.length >= 20,
  `${pages.length} content pages`
);

/* ── S2 — no page is left half-enriched ──────────────────────────────────── */
const halfPaired = pages.filter((p) => p.hasIllustration !== p.hasLimits);
const incomplete = pages.filter((p) => p.hasIllustration && p.hasLimits && (!p.hero || p.ctas !== 1));
test(
  'S2 no page carries half the illustration/limits pair, and any page carrying both also opens with a picture and closes with one next step',
  halfPaired.length === 0 && incomplete.length === 0,
  [
    ...halfPaired.map((p) => `${p.id}: illustration=${p.hasIllustration} limits=${p.hasLimits}`),
    ...incomplete.map((p) => `${p.id}: hero=${p.hero || '—'} cta=${p.ctas}`),
  ].join(' · ')
);

/* ── the batch's own scope, DERIVED from the pages ────────────────────────── */
const allGroups = [...new Set(pages.map((p) => p.group))];
const scoped = pages.filter((p) => SCOPE_GROUPS.includes(p.group));
const unknownGroups = SCOPE_GROUPS.filter((g) => !allGroups.includes(g));
test(
  `S1b every group named in the scope EXISTS in the pages, and the scope is not empty (${SCOPE_GROUPS.join(' + ')})`,
  unknownGroups.length === 0 && scoped.length > 0,
  [
    unknownGroups.length ? `no page has navGroup: ${unknownGroups.join(', ')}` : '',
    `${scoped.length} of ${pages.length} page(s): ${scoped.map((p) => p.id).join(', ')}`,
  ]
    .filter(Boolean)
    .join(' · ')
);

/* ── S3 — the opening picture, declared and on disk ───────────────────────── */
const heroProblems = [];
for (const p of scoped) {
  if (!p.hero) {
    heroProblems.push(`${p.id}: no hero`);
    continue;
  }
  if (!imageRoles.includes(p.hero)) heroProblems.push(`${p.id}: hero '${p.hero}' is not declared`);
  for (const suffix of ['lg', 'sm']) {
    if (!existsSync(resolve(ROOT, `public/imagery/${p.hero}-${suffix}.webp`)))
      heroProblems.push(`${p.id}: ${p.hero}-${suffix}.webp missing`);
  }
}
test(
  "S3 every page in this batch's scope opens with a picture that is declared and on disk (both sizes)",
  heroProblems.length === 0,
  heroProblems.join(' · ')
);

/* ── S4 — the labelled worked illustration ────────────────────────────────── */
const illustrationProblems = scoped.filter(
  (p) =>
    !p.hasIllustration ||
    p.illustrationLabel.length < 4 ||
    p.illustrationIntro.length < 40 ||
    p.stages.length < 3 ||
    p.stages.some((s) => s.label.length < 3 || s.detail.length < 40)
);
test(
  'S4 every page carries a labelled worked illustration: a label, an intro, and at least three labelled stages',
  illustrationProblems.length === 0,
  illustrationProblems
    .map(
      (p) =>
        `${p.id}: label=${p.illustrationLabel.length}c intro=${p.illustrationIntro.length}c stages=${
          p.stages.length
        }${p.stages.filter((s) => s.detail.length < 40).length ? ' (thin stages)' : ''}`
    )
    .join(' · ')
);

/* ── S5 — what the page does NOT do ───────────────────────────────────────── */
const limitsProblems = scoped.filter(
  (p) => !p.hasLimits || p.limitLines.length < 2 || p.limitLines.some((l) => l.length < 25)
);
test(
  'S5 every page states its own limits — at least two, each a real sentence',
  limitsProblems.length === 0,
  limitsProblems.map((p) => `${p.id}: ${p.limitLines.length} limit(s)`).join(' · ')
);

/* ── S6 — exactly one next step ───────────────────────────────────────────── */
const ctaProblems = scoped.filter((p) => p.ctas !== 1);
test(
  'S6 every page offers exactly one next step (one cta, no more and no fewer)',
  ctaProblems.length === 0,
  ctaProblems.map((p) => `${p.id}: ${p.ctas}`).join(' · ')
);

/* ── S7 — no figure in an illustration or a limit ─────────────────────────── */
/**
 * A money figure or a percentage. Deliberately narrow: it must never fire on ordinary prose, and it
 * must always fire on "£8,000", "20%" or "15 brands".
 */
const FIGURE = /[£$€]\s?\d|\b\d+(\.\d+)?\s?%|\b\d{2,}\s*\+?\s*(brands|clients|customers)\b/i;
const figures = [];
for (const p of scoped) {
  const copy = [
    p.illustrationLabel,
    p.illustrationIntro,
    ...p.stages.flatMap((s) => [s.label, s.detail]),
    ...p.limitLines,
  ];
  for (const line of copy) if (FIGURE.test(line)) figures.push(`${p.id}: ${line.slice(0, 60)}`);
}
test(
  'S7 the illustration and the limits carry no figure (an illustration of a sequence is never an amount)',
  figures.length === 0,
  figures.join(' · ')
);

/* ── S8 — every picture a page names is declared and on disk ─────────────── */
/**
 * THE ASSERTION `PublicImage.tsx` HAS BEEN CLAIMING SINCE BATCH 5 AND NOTHING MADE. A page can name
 * a role whose file was never fetched; `PublicImage` then paints the reserved box in the page's own
 * colour, so the page looks finished and one picture is simply missing. Measured when this was
 * added: the claim pointed at `validate-public-chrome.mjs`, which counts headers, footers and nav.
 */
const namedProblems = [];
for (const p of pages) {
  for (const role of [p.hero, ...p.media].filter(Boolean)) {
    if (!imageRoles.includes(role)) {
      namedProblems.push(`${p.id}: '${role}' is not declared in the imagery owner`);
      continue;
    }
    for (const suffix of ['lg', 'sm']) {
      if (!existsSync(resolve(ROOT, `public/imagery/${role}-${suffix}.webp`)))
        namedProblems.push(`${p.id}: ${role}-${suffix}.webp is missing`);
    }
  }
}
test(
  'S8 every picture ANY page names is declared and exists on disk in both sizes (a missing picture is an empty box, and it was silent before this check)',
  namedProblems.length === 0,
  [...new Set(namedProblems)].join(' · ')
);

/* ── S9 — the renderer renders all three, in code and not in a comment ───── */
const rendererCode = stripComments(rendererSrc);
test(
  'S9 the renderer renders the opening picture, the labelled illustration and the limits (asserted against comment-stripped code)',
  rendererCode.includes('page.hero') &&
    rendererCode.includes('page.illustration.stages.map') &&
    rendererCode.includes('page.limits.map') &&
    rendererCode.includes('PublicImage') &&
    rendererCode.includes('data-testid="public-page-illustration"') &&
    rendererCode.includes('data-testid="public-page-limits"')
);

/* ── S10 — zero network ──────────────────────────────────────────────────── */
test('S10 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

/* ── S11 — the derived content-group list is DERIVED, not retyped ─────────── */
/**
 * §PUBLIC SURFACES BATCH 5 PART 4 (2026-11-28) — THE ABSENCE GUARD FOR A FALSE CLAIM THAT WAS REAL.
 *
 * `PUBLIC_CONTENT_NAV_GROUPS` carried the comment “DERIVED from the pages themselves (never retyped)”
 * while its code retyped five group names — and those five omitted `'Retail Infrastructure'`, which
 * SEVEN pages carry, so the constant could not have described the pages it claimed to be derived from.
 * It is genuinely derived now (computed from each page's `navGroup`), and this assertion is what stops
 * the retyped list coming back: a hand-written list of group names, or a form that stops computing from
 * the pages, fails here. Source-level, against comment-stripped code, so a comment cannot satisfy it.
 */
const navGroupsSrc = (() => {
  const at = pagesSrc.indexOf('PUBLIC_CONTENT_NAV_GROUPS');
  return at === -1 ? '' : stripComments(pagesSrc.slice(at));
})();
const retypedGroupNames = [...navGroupsSrc.matchAll(/'([A-Z][^']*)'/g)].map((m) => m[1]);
test(
  'S11 the content-group list is DERIVED from the pages — a retyped list of group names is the defect this guards',
  navGroupsSrc.length > 0 &&
    navGroupsSrc.includes('new Set(PUBLIC_CONTENT_PAGES.map') &&
    retypedGroupNames.length === 0,
  navGroupsSrc.length === 0
    ? 'PUBLIC_CONTENT_NAV_GROUPS was not found — a check that finds nothing is a FAILURE'
    : retypedGroupNames.length
      ? `group names retyped: ${retypedGroupNames.join(', ')}`
      : ''
);

/* ── S12 — §STAGE 5 (2026-12-08): NO TWO PAGES SHARE AN OPENING PICTURE ───── */
/**
 * THE ACCEPTANCE CONDITION OF STAGE 5, MEASURED RATHER THAN EYEBALLED.
 *
 * Every public page opens with a picture. TWO pages opening with the SAME picture is visible to a
 * reader moving between them, and it was true of FIVE pairs before this check existed — `merc-6`,
 * `merc-19`, `merc-12`, `merc-23` and `merc-17` were each used by two different pages — while every
 * other check stayed green, because none of them compared the pages with EACH OTHER.
 *
 * The comparison is page-against-page, which is the repeat a reader can actually see: the homepage
 * designs live on a different route and only one of them renders per visit, so a picture shared with
 * a design is not a visible repeat (those are reported, not failed, by `validate-homepage-imagery`).
 */
const heroUse = new Map();
for (const p of pages) {
  if (!p.hero) continue;
  if (!heroUse.has(p.hero)) heroUse.set(p.hero, []);
  heroUse.get(p.hero).push(p.id);
}
const repeatedHeroes = [...heroUse.entries()].filter(([, ids]) => ids.length > 1);
test(
  'S12 no two public pages open with the SAME picture (a repeat is visible to a reader moving between pages)',
  repeatedHeroes.length === 0 && pages.length > 0,
  repeatedHeroes.map(([role, ids]) => `${role} → ${ids.join(', ')}`).join(' · ') ||
    `${pages.length} pages, all with their own picture`
);

/* ── S13 — a picture declared FOR a page must be USED by a page ───────────── */
/**
 * §STAGE 5 (2026-12-08) — THE ORPHAN GUARD, AND THE DEFECT IT WAS WRITTEN FOR.
 *
 * `PAGE_IMAGES` exists for one reason, recorded in its own doc comment: two Retail Infrastructure pages
 * opened on the wrong picture, and these two were chosen by eye to replace them. By this session BOTH
 * were referenced by NOTHING — the fix had been lost while its licence rows, its fetch script and its
 * doc comment all still claimed it was in use — and no check noticed, because S8 asks only whether a
 * picture a page NAMES exists, never whether a picture was LEFT UNUSED. A declared-but-unused picture
 * is how a fix silently disappears.
 */
const pageImageRoles = (() => {
  const block = imagerySrc.match(/export const PAGE_IMAGES[^=]*=\s*\{([\s\S]*?)\n\};/);
  return block ? [...block[1].matchAll(/'([a-z0-9-]+)':\s*\{/g)].map((m) => m[1]) : [];
})();
const usedHeroes = new Set(pages.map((p) => p.hero).filter(Boolean));
const orphanedPageImages = pageImageRoles.filter((r) => !usedHeroes.has(r));
test(
  'S13 every picture declared for a specific page is USED by a page (an orphaned picture means the fix it was made for was lost)',
  pageImageRoles.length > 0 && orphanedPageImages.length === 0,
  pageImageRoles.length === 0
    ? 'PAGE_IMAGES was not found — a check that finds nothing is a FAILURE'
    : orphanedPageImages.length
      ? `declared but used by no page: ${orphanedPageImages.join(', ')}`
      : `${pageImageRoles.length} page picture(s), both in use`
);

console.log(`\n${failures === 0 ? 'PASS' : 'FAIL'} — ${assertions - failures}/${assertions} assertions`);
process.exit(failures === 0 ? 0 : 1);
