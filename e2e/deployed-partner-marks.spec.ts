/**
 * §STEP A UI CLICK-THROUGH (2026-12-12) — THE PARTNER-MARKS STRIP, ON THE DEPLOYED SITE.
 *
 * REQUIRED BY `.clinerules/ui-phase-clickthrough-verification.md`: a phase that touches the UI is not
 * complete until a Playwright/Chromium click-through has been run against the **actually-deployed
 * bundle**. `e2e/playwright.deployed.config.ts` is the config for that — its `baseURL` is the live host
 * and it starts NO local web server, so a relative `page.goto('/')` cannot reach a local build:
 *
 *   DEPLOYED_BASE_URL=https://mercenta.co.uk \
 *     npx playwright test --config=e2e/playwright.deployed.config.ts
 *
 * WHAT IT PROVES, ON THE LIVE SITE — not in source:
 *   1. VISIBLE       — the white strip is on the page, found by its declared hook
 *                      (`data-testid="partner-marks"`), at BOTH a desktop and a mobile width.
 *   2. FUNCTIONAL    — both marks actually LOAD (a broken `<img>` is the defect a source read cannot see).
 *   3. CORRECT STATE — the two accessible names are exactly "Amazon Freight" and "Amazon Vendor Central";
 *                      the strip is WHITE and spans the full viewport width; neither mark is UPSCALED
 *                      (the rendered width never exceeds the file's own pixels); the strip adds NO text
 *                      of its own; and the forbidden commercial detail (a credit limit) is nowhere on
 *                      the page.
 */
import { test, expect, type Page } from '@playwright/test';

/** The two marks, in the order the owner's data owner declares them. */
const MARKS = [
  { alt: 'Amazon Freight', natural: 1098 },
  { alt: 'Amazon Vendor Central', natural: 1003 },
];

async function assertStrip(page: Page, viewportWidth: number, label: string) {
  await page.goto('/', { waitUntil: 'load' });

  /* The section this strip belongs to — the one numbered 05 — must be on the page. */
  await expect(page.locator('#who-we-work-with'), `${label}: section 05 is present`).toBeAttached();
  await expect(
    page.locator('#who-we-work-with h2'),
    `${label}: section 05 has its heading`
  ).toContainText(/International brands across ten UK categories/i);

  const strip = page.getByTestId('partner-marks');
  await expect(strip, `${label}: the white strip is VISIBLE`).toBeVisible();

  /* ── 2. FUNCTIONAL: both marks really loaded ───────────────────────────────────────────────── */
  const imgs = strip.locator('img');
  await expect(imgs, `${label}: exactly two marks`).toHaveCount(2);
  for (let i = 0; i < MARKS.length; i += 1) {
    const img = imgs.nth(i);
    /* The marks are `loading="lazy"`: a real visitor scrolls to the strip, so the check must too.
       Without this the browser has not fetched them yet and `complete` is legitimately false. */
    await img.scrollIntoViewIfNeeded();
    await expect(img, `${label}: mark ${i + 1} is visible`).toBeVisible();
    await expect(img, `${label}: mark ${i + 1} has the owner's accessible name`)
      .toHaveAttribute('alt', MARKS[i].alt);
    await expect
      .poll(
        async () => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
        /* 45s, not 30s. MEASURED (2026-12-12): on this SHARED host a single mark normally arrives in
           2–4s (`curl` measured 1.98s / 4.20s / 2.44s), but the FIRST cold request after a long idle
           took ~20s, and when `scripts/audit-deployed-files.sh` (232 HTTP fetches) is run AT THE SAME
           TIME the host throttles and a mark can exceed 30s — which is how this check failed once and
           then passed twice when re-run alone. Two rules follow, and both are recorded here because
           the failure is otherwise indistinguishable from a real defect: (1) NEVER run the deployed
           audit and the deployed click-through concurrently — they compete for the same shared host;
           (2) the tolerance must cover the host's measured worst case, because a timeout tighter than
           the host's real behaviour is a flaky test, and a flaky test trains the reader to ignore a
           failure. */
        { message: `${label}: mark ${i + 1} really decoded (a broken image is not "done")`, timeout: 45_000 }
      )
      .toBe(true);
    const loaded = await img.evaluate((el: HTMLImageElement) => ({
      complete: el.complete,
      naturalWidth: el.naturalWidth,
      naturalHeight: el.naturalHeight,
      renderedWidth: el.getBoundingClientRect().width,
      renderedHeight: el.getBoundingClientRect().height,
      currentSrc: el.currentSrc,
    }));
    expect(loaded.complete, `${label}: mark ${i + 1} finished loading`).toBe(true);
    expect(loaded.naturalWidth, `${label}: mark ${i + 1} really decoded (a broken image is not "done")`)
      .toBe(MARKS[i].natural);
    expect(loaded.currentSrc, `${label}: mark ${i + 1} is served from /imagery/partners/`)
      .toContain('/imagery/partners/');
    /* 3. CORRECT STATE — never upscaled: a mark stretched beyond its own pixels would look soft. */
    expect(loaded.renderedWidth, `${label}: mark ${i + 1} is NOT upscaled`).toBeLessThanOrEqual(MARKS[i].natural);
    expect(loaded.renderedHeight, `${label}: mark ${i + 1} has real height`).toBeGreaterThan(20);
  }

  /* ── 3. CORRECT STATE: white, full width, and silent ───────────────────────────────────────── */
  const box = await strip.boundingBox();
  const bg = await strip.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg, `${label}: the strip is WHITE`).toBe('rgb(255, 255, 255)');
  expect(box, `${label}: the strip has a box`).not.toBeNull();
  expect(box!.width, `${label}: the strip spans the full viewport width`)
    .toBeGreaterThanOrEqual(viewportWidth - 20);
  expect((await strip.innerText()).trim(), `${label}: the strip adds NO caption of its own`).toBe('');

  /* The forbidden commercial detail must be nowhere on the public page. */
  await expect(page.getByText(/credit limit/i), `${label}: no credit limit on a public page`).toHaveCount(0);
}

test.describe('mercenta.co.uk — the partner-marks strip, DESKTOP', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('desktop 1440 — visible, loaded, white, full width, no claim', async ({ page }) => {
    await assertStrip(page, 1440, 'desktop@1440');
    await page.getByTestId('partner-marks').screenshot({ path: 'test-screenshots/step-a-partner-marks-desktop.png' });
  });
});

test.describe('mercenta.co.uk — the partner-marks strip, MOBILE', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('mobile 390 — visible, loaded, white, full width, no claim', async ({ page }) => {
    await assertStrip(page, 390, 'mobile@390');
    await page.getByTestId('partner-marks').screenshot({ path: 'test-screenshots/step-a-partner-marks-mobile.png' });
  });
});
