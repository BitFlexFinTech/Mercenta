/**
 * §R55 — DEPLOYED CLICK-THROUGH: the brand's own Amazon (vendor 1P) orders on `app.mercenta.co.uk`.
 *
 * Required by `.clinerules/ui-phase-clickthrough-verification.md`: a UI phase is not complete until a
 * Playwright/Chromium click-through proves, ON the actually-deployed bundle, that the elements are
 * VISIBLE, FUNCTIONAL and showing the CORRECT STATE. This runs against the LIVE host (the deployed
 * config sets `baseURL` to the live address and starts NO web server), so it cannot test a local build.
 *
 * §R67 (2026-12-15) — REPOINTED TO THE HONEST LIVE STATE, NOT WEAKENED.
 *
 * The owner reported: "there is demo data leaking into the app.mercenta.co.uk platform. this is
 * unacceptable." The demo rows were PURGED from the live project and, in `live` mode,
 * `fetchVendorOrdersForBrand` now DROPS any `simulated` row outright. So this click-through asserts
 * the state that is now CORRECT on `app`: the honest EMPTY state, with NO demo data visible at all.
 * (It used to assert the two seeded DEMO orders and a DEMO banner; asserting those now would be
 * asserting the defect. The block below the imports records the full contract.)
 *
 * Screenshots are taken at desktop and mobile widths.
 *
 * Run:  DEPLOYED_BASE_URL=https://app.mercenta.co.uk \
 *         npx playwright test --config=e2e/playwright.deployed.config.ts deployed-r55-brand-orders.spec.ts
 * Credentials are read from a file OUTSIDE every repository and are never printed.
 */
import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

function creds(which: 'PECANS' | 'BRANDB'): { email: string; password: string } {
  const text = readFileSync(join(homedir(), '.config/mercenta/test-brand-accounts.env'), 'utf8');
  const get = (k: string) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
  return { email: get(`TEST_${which}_EMAIL`), password: get(`TEST_${which}_PASSWORD`) };
}

const SHOT_DIR = process.env.SHOT_DIR ?? 'test-screenshots';
mkdirSync(SHOT_DIR, { recursive: true });
const shot = (page: import('@playwright/test').Page, name: string) =>
  page.screenshot({ path: join(SHOT_DIR, name + '.png'), fullPage: false });

async function signInAndOpenOrders(page: import('@playwright/test').Page, which: 'PECANS' | 'BRANDB') {
  const { email, password } = creds(which);
  expect(email.length, `${which}: email must be readable`).toBeGreaterThan(5);
  expect(password.length, `${which}: password must be readable`).toBeGreaterThan(5);
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  await page.getByTestId('sign-in-email').fill(email);
  await page.getByTestId('sign-in-password').fill(password);
  await page.getByTestId('sign-in-submit').click();

  /* the brand workspace mounts (the sign-in form is gone) */
  await expect(page.getByTestId('real-sign-in'), 'the sign-in must be left behind').toHaveCount(0, { timeout: 45_000 });
  await expect(page.getByRole('button', { name: /sign out/i }).first(), 'a signed-in shell').toBeVisible({ timeout: 45_000 });

  /* the NEW nav item, found by its ROLE and LABEL (never by CSS), opens the view */
  const navItem = page.getByRole('button', { name: /^Amazon Orders$/i }).first();
  await expect(navItem, 'the "Amazon Orders" nav item is present').toBeVisible({ timeout: 30_000 });
  await navItem.click();
  await expect(page.getByTestId('brand-vendor-orders'), 'the brand vendor-orders view renders').toBeVisible({ timeout: 30_000 });
}

/**
 * §R67 (2026-12-15) — REPOINTED, NOT WEAKENED.
 *
 * This spec used to assert that each TEST brand saw its OWN two seeded DEMO orders with a DEMO banner.
 * The owner then reported the consequence: "there is demo data leaking into the app.mercenta.co.uk
 * platform. this is unacceptable." The demo rows were PURGED from the live project, and in `live` mode
 * `fetchVendorOrdersForBrand` now DROPS any `simulated` row outright. The CORRECT state on `app` is
 * therefore the HONEST EMPTY STATE — asserting the old demo rows would be asserting a defect.
 *
 * What it proves now, for each TEST brand:
 *   · the brand SIGNS IN and the workspace mounts;
 *   · the "Amazon Orders" nav item OPENS the view;
 *   · the view renders its honest EMPTY state ("No purchase orders yet") — and NO demo banner;
 *   · NO demo order number appears at all (neither its own nor the other brand's);
 *   · no uncaught page error.
 * Screenshots are taken at desktop and mobile widths.
 */
test.describe('§R67 deployed: the live app shows NO demo data (the honest empty state)', () => {
  for (const which of ['PECANS', 'BRANDB'] as const) {
    test(`TEST ${which}: the Amazon Orders view is EMPTY and shows no demo row`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));

      await signInAndOpenOrders(page, which);

      /* THE HONEST EMPTY STATE — the correct live state while no real order exists. */
      await expect(page.getByTestId('vendor-orders-empty'), 'the honest empty state is shown').toBeVisible({ timeout: 30_000 });
      await expect(page.getByText(/No purchase orders yet/i).first()).toBeVisible();

      /* NO DEMO ANYTHING — the banner is gone, and no demo PO number appears for EITHER brand. */
      await expect(page.getByTestId('vendor-orders-demo-banner'), 'the DEMO banner must NOT be shown').toHaveCount(0);
      await expect(page.getByText(/DEMO-PO-/), 'no DEMO order number may appear anywhere').toHaveCount(0);

      await shot(page, `r67-${which.toLowerCase()}-1-orders-desktop`);

      /* MOBILE width — the view stays reachable and legible. */
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(page.getByTestId('brand-vendor-orders'), 'the view is still present at mobile width').toBeVisible();
      await shot(page, `r67-${which.toLowerCase()}-2-orders-mobile`);

      expect(pageErrors, `no uncaught page errors: ${pageErrors.join(' | ')}`).toHaveLength(0);
    });
  }
});

