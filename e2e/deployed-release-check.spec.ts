/**
 * §RELEASE SAFETY (owner message, item 2 — 2026-12-14) — THE POST-RELEASE CLEAN-BROWSER CHECK.
 *
 * After every release, this proves the LIVE site from a CLEAN browser: the address answers, the page
 * it serves actually boots, EVERY file it references loads (no 404 on a hashed asset — the exact
 * symptom of an `index.html` that went live before its files), and there is no uncaught error.
 *
 * It runs against the DEPLOYED host (`e2e/playwright.deployed.config.ts`, no `webServer`), so it
 * cannot test a local build. Point it at whichever site was released:
 *   DEPLOYED_BASE_URL=https://app.mercenta.co.uk \
 *     npx playwright test --config=e2e/playwright.deployed.config.ts deployed-release-check
 *
 * A CLEAN browser means: a fresh context per test, with no stored session — Playwright gives that
 * by default, and this spec stores nothing.
 */
import { test, expect } from '@playwright/test';

test('the released site boots from a clean browser: the page loads and every file it references does too', async ({ page, baseURL }) => {
  const failedAssets: string[] = [];
  const pageErrors: string[] = [];

  page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
  page.on('response', (res) => {
    const url = res.url();
    if (!baseURL || !url.startsWith(baseURL)) return;
    const status = res.status();
    /* Any same-origin asset the page pulls that is NOT OK is a broken release. */
    if (status >= 400) failedAssets.push(`${status} ${url}`);
  });

  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  expect(response?.status(), 'the site must answer with HTTP 200').toBe(200);

  /* The bundle(s) the served index.html names — recorded so a release is identifiable. */
  const scripts = await page
    .locator('script[src]')
    .evaluateAll((els) => els.map((e) => (e as HTMLScriptElement).getAttribute('src') || '').filter(Boolean));
  expect(scripts.length, 'the served page must reference at least one script bundle').toBeGreaterThan(0);
  // eslint-disable-next-line no-console
  console.log(`[release-check] ${baseURL} serves bundle(s): ${scripts.join(', ')}`);

  /* Give the app a moment to boot and pull its chunks. */
  await page.waitForLoadState('networkidle').catch(() => {});

  expect(failedAssets, `every file the page references must be on the server — got:\n${failedAssets.join('\n')}`).toEqual([]);
  expect(pageErrors, `the released page must not throw:\n${pageErrors.join('\n')}`).toEqual([]);

  /* The app must be USABLE, not merely loaded: its landing is the sign-in. If that is not present,
   * the release is broken in a way a 200 alone would hide. */
  const signIn = page.getByTestId('real-sign-in');
  const hasSignIn = (await signIn.count()) > 0 && (await signIn.first().isVisible().catch(() => false));
  const hasWelcome = (await page.getByText(/welcome back/i).count()) > 0;
  expect(hasSignIn || hasWelcome, 'the released app must render its sign-in, not a blank shell').toBe(true);
});
