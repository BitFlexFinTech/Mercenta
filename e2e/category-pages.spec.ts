/**
 * §PHASE 11 (2026-11-28, owner request) — THE TEN DEDICATED CATEGORY PAGES, IN A REAL BROWSER.
 *
 * WHY THIS FILE EXISTS. The static gates prove the ten pages have content, an address and a sitemap
 * entry. None of that proves a page actually RENDERS: the shell could resolve the address and paint the
 * wrong category, a picture could point at a path the entry does not serve, and a long checklist could
 * push the layout sideways on a narrow window — all while every static check stayed green.
 *
 * WHAT IT ASSERTS, per category, from the OWNER (never retyped):
 *   1. the address renders THAT category's own `<h1>` and its own description;
 *   2. the three questions and the deeper content (checks · range · questions) are all on the page —
 *      i.e. the page is not the same page ten times with a different title;
 *   3. the picture DECODES (`naturalWidth > 0`) — a reserved box is not a picture;
 *   4. the page does not overflow horizontally;
 *   5. no console page error.
 * Then two navigation facts: the footer's ten names are real links to these pages, and a card on
 * `/categories` links through to its page.
 */
import { test, expect } from '@playwright/test';
import { CATEGORY_GUIDES, CATEGORY_PAGE_CONTENT } from '../src/config/categoryGuides';

const pathFor = (slug: string) => `/categories/${slug}`;

/**
 * Navigate and wait for the DOCUMENT, not for network idle.
 *
 * MEASURED WHILE ADDING THESE PAGES: on a COLD dev server, `waitUntil: 'load'` hangs and the test times
 * out at 30s, because Vite discovers the new module graph on the first visit and reloads the page mid
 * navigation — the navigation promise is left pending even though the page is complete and correct
 * (verified separately: H1 rendered, all images decoded, zero console errors, no pending requests).
 * Waiting on `domcontentloaded` and then asserting the actual content is both honest and stable: what
 * these tests care about is that the PAGE renders its own category, not that the dev server was warm.
 */
const open = (page: import('@playwright/test').Page, path: string) =>
  page.goto(path, { waitUntil: 'domcontentloaded' });

test.describe('The ten dedicated category pages', () => {
  for (const guide of CATEGORY_GUIDES) {
    const content = CATEGORY_PAGE_CONTENT[guide.category];

    test(`${guide.category} → ${pathFor(content.slug)} renders its own content`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await open(page, pathFor(content.slug));

      /* 1 — its OWN heading, and its SEO description where it actually belongs.
         §PHASE 13 (2026-11-29) — REPOINTED, NOT WEAKENED. This used to require the SEO `description` to be
         VISIBLE body copy. The page's visible opening is now the brand-facing `lede` (the copy the owner asked
         for), and the `description` is published as the document's meta description — which is where a search
         result reads it. So both are asserted, each in its real place: the lede on the page, the description in
         the head. */
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(content.title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', content.description);

      /* 2 — the three questions every brand arrives with, AND the researched opening + reasons (phase 13). */
      await expect(page.getByText(content.lede).first()).toBeVisible();
      for (const reason of content.why) {
        await expect(page.getByText(reason).first()).toBeVisible();
      }
      await expect(page.getByText(guide.belongs).first()).toBeVisible();
      await expect(page.getByText(guide.strong).first()).toBeVisible();
      await expect(page.getByText(guide.watchOut).first()).toBeVisible();

      /* 2b — the deeper content that makes this page worth having its own address. */
      for (const check of content.checks) {
        await expect(page.getByText(check).first()).toBeVisible();
      }
      await expect(page.getByText(content.range).first()).toBeVisible();
      for (const question of content.questions) {
        await expect(page.getByText(question).first()).toBeVisible();
      }

      /* 3 — the picture really loads (scrolling first, so lazy loading fires). */
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const picture = page.locator('figure img').first();
      await expect(picture).toBeVisible();
      expect(await picture.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);

      /* 4 — no horizontal overflow. */
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow).toBeLessThanOrEqual(1);

      /* 5 — nothing threw while rendering. */
      expect(errors).toEqual([]);
    });
  }

  test('the footer names each category as a link to its own page', async ({ page }) => {
    await open(page, '/');
    const footer = page.locator('footer').first();
    await expect(footer).toBeVisible();

    for (const guide of CATEGORY_GUIDES) {
      const link = footer.getByRole('link', { name: guide.category, exact: true });
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAttribute('href', pathFor(CATEGORY_PAGE_CONTENT[guide.category].slug));
    }
  });

  test('a card on /categories links through to its own page', async ({ page }) => {
    await open(page, '/categories');
    const first = CATEGORY_GUIDES[0];
    const link = page.locator(`[data-category-page-link="${first.category}"]`).first();
    await expect(link).toHaveAttribute('href', pathFor(CATEGORY_PAGE_CONTENT[first.category].slug));
    await link.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      CATEGORY_PAGE_CONTENT[first.category].title
    );
  });

  /**
   * §PHASE 11 — NARROW WIDTH IS PART OF "DONE", NOT A BONUS.
   * A page built from grids and chips always looks right at 1280; the failure mode is a long unbreakable
   * string or a fixed-width row pushing the layout sideways on a phone. 320px is the narrowest width the
   * project supports, so the page is measured there rather than assumed.
   */
  test('a category page does not overflow at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    const widest = CATEGORY_GUIDES.reduce((longest, guide) =>
      CATEGORY_PAGE_CONTENT[guide.category].checks.join(' ').length >
      CATEGORY_PAGE_CONTENT[longest.category].checks.join(' ').length
        ? guide
        : longest
    );
    await open(page, pathFor(CATEGORY_PAGE_CONTENT[widest.category].slug));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});