/**
 * §PHASE 12 (2026-11-29, owner report: "why is the font different in some places? this is unacceptable")
 *
 * WHY THIS FILE EXISTS. The owner could SEE that the typeface changed between pages. The cause was measurable
 * but invisible in a source review: `src/index.css` set the document default to a ported leftover (Geist),
 * and the live homepage additionally rooted its own subtree at `font-geist`, so the homepage was Geist while
 * every other public page was Plus Jakarta Sans — including the same footer, which therefore rendered in two
 * different typefaces depending on which page you were on.
 *
 * WHAT IT ASSERTS, ACROSS FOUR PAGES:
 *   1. one interface family — the computed font of body text and of the biggest heading is IDENTICAL on every
 *      page (read from the browser, never retyped);
 *   2. one mono face — label type is identical on every page (the project uses mono for eyebrows/labels, and
 *      it is part of the look, so it must not drift either);
 *   3. only the declared faces are DOWNLOADED — no page fetches a font whose family nothing uses. The old
 *      document pulled eight faces; five were dead weight.
 */
import { test, expect } from '@playwright/test';

/** Four surfaces that must look like one site: the homepage, the category index, a category page, a content page. */
const PAGES = ['/', '/categories', '/categories/home', '/how-it-works'];

const collect = async (page: import('@playwright/test').Page, path: string) => {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
  return page.evaluate(() => {
    const family = (el: Element | null) => (el ? getComputedStyle(el).fontFamily : 'MISSING');
    const h1 = document.querySelector('h1');
    const mono = document.querySelector('[class*="font-mono"]');
    /* BODY TEXT means prose, not a label: the first paragraph in <main> that is NOT set in the mono face.
       The first version selected `main p` blindly, so on the category pages it measured a mono eyebrow and
       reported a "difference" that was its own measurement error. */
    const p = document.querySelector('main p:not([class*="font-mono"])');
    return { heading: family(h1), mono: family(mono), bodyText: family(p) };
  });
};

test.describe('Typography — one site, one typeface', () => {
  test('every page sets the same interface family', async ({ page }) => {
    const seen: Record<string, unknown>[] = [];
    for (const path of PAGES) seen.push({ path, ...(await collect(page, path)) });

    const headingFamilies = [...new Set(seen.map((s) => String(s.heading)))];
    const bodyFamilies = [...new Set(seen.map((s) => String(s.bodyText)))];

    expect(headingFamilies, `headings differ across pages: ${JSON.stringify(seen)}`).toHaveLength(1);
    expect(bodyFamilies, `body text differs across pages: ${JSON.stringify(seen)}`).toHaveLength(1);
    /* The one family must be the declared one, not merely "the same wrong family everywhere". */
    expect(String(seen[0].heading)).toContain('Plus Jakarta Sans');
  });

  test('every page sets the same mono face for labels', async ({ page }) => {
    const monoFamilies = new Set<string>();
    for (const path of PAGES) monoFamilies.add(String((await collect(page, path)).mono));
    expect([...monoFamilies]).toHaveLength(1);
    expect([...monoFamilies][0]).toContain('Geist Mono');
  });

  test('only the faces the site actually uses are downloaded', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    /* §PHASE 12 — the font stylesheet is requested with `media="print" onload="this.media='all'"`, i.e. AFTER
       first paint. Reading the resource list at DOMContentLoaded returned an empty list and the assertion
       failed on its own timing, not on the product. Wait for the request to actually be recorded. */
    await page.waitForTimeout(1200);
    const requested = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map((entry) => entry.name)
        .filter((url) => url.includes('fonts.googleapis.com'))
    );
    const requestedFamilies = requested.join(' ');
    expect(requestedFamilies).toContain('Plus+Jakarta+Sans');
    expect(requestedFamilies).toContain('Geist+Mono');
    /* The ported leftovers: nothing in src/ uses them any more, so requesting them is pure weight. */
    for (const dead of ['Archivo', 'Bricolage', 'Schibsted', 'Source+Serif', 'family=Geist:', 'IBM+Plex+Mono']) {
      expect(requestedFamilies, `a font nothing uses is still downloaded: ${dead}`).not.toContain(dead);
    }
  });
});