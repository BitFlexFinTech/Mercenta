/**
 * §ADMIN LOGIN FOOTER LINK — the deployed marketing site click-through.
 *
 * Required by `.clinerules/ui-phase-clickthrough-verification.md`: the owner's discreet footer
 * "Admin login" link was added to the marketing site's footer and must be proven, on the
 * **actually-deployed bundle**, to be VISIBLE, FUNCTIONAL and pointed at the app sign-in.
 *
 * WHAT IT PROVES, on the live site:
 *   1. the footer carries a visible "Admin login" link (`data-testid="footer-admin-login"`);
 *   2. its target is the platform address (`app.mercenta.co.uk`), NOT a dead or self link;
 *   3. clicking it OPENS the platform's REAL sign-in form in a NEW TAB (§NEW-TAB, owner instruction
 *      2026-12-13) and does NOT navigate the marketing page itself.
 *
 * Run against the marketing site:
 *   DEPLOYED_BASE_URL=https://mercenta.co.uk npx playwright test \
 *     --config=e2e/playwright.deployed.config.ts deployed-marketing-footer-admin-login
 */
import { test, expect } from '@playwright/test';

test('the deployed footer "Admin login" link reaches the app sign-in', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });

  const link = page.locator('[data-testid="footer-admin-login"]').first();
  await link.scrollIntoViewIfNeeded();
  await expect(link, 'the footer Admin login link must be visible on the live homepage').toBeVisible({
    timeout: 20_000,
  });
  await expect(link, 'the footer Admin login link must read "Admin login"').toHaveText(/admin login/i);

  const href = await link.getAttribute('href');
  expect(href, 'the footer Admin login link must target the platform address').toMatch(
    /^https?:\/\/app\.mercenta\.co\.uk/
  );
  await expect(
    link,
    'the footer Admin login link must OPEN IN A NEW TAB (§NEW-TAB, owner instruction 2026-12-13)'
  ).toHaveAttribute('target', '_blank');

  /* §NEW-TAB (owner instruction, 2026-12-13) — the link opens the platform in a NEW TAB, so the
     click produces a POPUP and the marketing page stays put. Assert the POPUP, not the original
     page (the same-tab behaviour is what the owner asked to remove). */
  const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);

  /* The destination is the app's REAL sign-in — proven, not assumed. */
  await expect(
    popup,
    'the footer Admin login link must OPEN app.mercenta.co.uk in a NEW TAB'
  ).toHaveURL(/^https?:\/\/app\.mercenta\.co\.uk/, { timeout: 45_000 });
  await expect(
    popup.getByTestId('real-sign-in'),
    'the destination must be the app sign-in form'
  ).toBeVisible({ timeout: 60_000 });
  /* §R29 (measured 2026-12-13): the app's entry bundle is ~762 KB gzip on a slow host, so the
     sign-in form first paints at about 30 s from this machine. 60 s gives that honest headroom
     (and stays inside the deployed config's 90 s per-test limit) WITHOUT weakening the assertion —
     the form must still appear. */
  await expect(
    page,
    'the marketing page must NOT be navigated away — the platform opens in a NEW tab'
  ).not.toHaveURL(/^https?:\/\/app\.mercenta\.co\.uk/);
});
