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
 *   3. clicking it lands on the platform's REAL sign-in form.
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

  await link.click();

  /* The destination is the app's REAL sign-in — proven, not assumed. */
  await expect(
    page,
    'the footer Admin login link must navigate to app.mercenta.co.uk'
  ).toHaveURL(/^https?:\/\/app\.mercenta\.co\.uk/, { timeout: 45_000 });
  await expect(
    page.getByTestId('real-sign-in'),
    'the destination must be the app sign-in form'
  ).toBeVisible({ timeout: 30_000 });
});
