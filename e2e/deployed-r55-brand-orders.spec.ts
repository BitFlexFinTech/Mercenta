/**
 * §R55 — DEPLOYED CLICK-THROUGH: the brand's own Amazon (vendor 1P) orders on `app.mercenta.co.uk`.
 *
 * Required by `.clinerules/ui-phase-clickthrough-verification.md`: a UI phase is not complete until a
 * Playwright/Chromium click-through proves, ON the actually-deployed bundle, that the elements are
 * VISIBLE, FUNCTIONAL and showing the CORRECT STATE. This runs against the LIVE host (the deployed
 * config sets `baseURL` to the live address and starts NO web server), so it cannot test a local build.
 *
 * It proves, for each TEST brand:
 *   · the brand SIGNS IN and the workspace mounts;
 *   · the "Amazon Orders" nav item OPENS the new view;
 *   · the view renders its OWN rows only (the two seeded DEMO purchase orders);
 *   · a DEMO banner is shown (the rows are `simulated` — never presented as live);
 *   · the shipments section states the honest NOT-YET-AVAILABLE state;
 *   · the OTHER brand's order numbers are ABSENT (isolation, visible in the UI).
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

test.describe('§R55 deployed: a brand sees its OWN Amazon orders (isolation visible in the UI)', () => {
  test('TEST Proper Pecans: 2 DEMO orders, a DEMO banner, and the shipments-unavailable state', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));

    await signInAndOpenOrders(page, 'PECANS');

    /* the DEMO banner (the rows are `simulated`, so they can never be read as live) */
    await expect(page.getByTestId('vendor-orders-demo-banner'), 'the DEMO banner is shown').toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/^DEMO DATA$/).first(), 'the DEMO label reads DEMO DATA').toBeVisible();

    /* its OWN two seeded purchase orders, by their PO numbers */
    await expect(page.getByText(/DEMO-PO-PECANS-1/).first(), 'the brand sees its own first order').toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/DEMO-PO-PECANS-2/).first(), 'the brand sees its own second order').toBeVisible();

    /* ISOLATION IN THE UI — the other brand's orders are NOT visible.
       NOTE: the seed derives the PO number from the tenant
       (`brand-test-brand-b` → `DEMO-PO-BRAND-B-1`), so the OTHER brand's marker is
       `DEMO-PO-BRAND-B-` — asserting a wrong string here would pass vacuously. */
    await expect(page.getByText(/DEMO-PO-BRAND-B-/), 'Brand B orders must NOT appear for Pecans').toHaveCount(0);

    /* the honest NOT-YET-AVAILABLE shipments state (no placeholder, no empty panel) */
    await expect(page.getByTestId('vendor-shipments-unavailable'), 'the shipments-unavailable state is shown').toBeVisible();
    await expect(page.getByText(/Unavailable, awaiting Amazon permission/i).first()).toBeVisible();

    await shot(page, 'r55-pecans-1-orders-desktop');

    /* MOBILE width — the view stays reachable and legible */
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId('brand-vendor-orders'), 'the view is still present at mobile width').toBeVisible();
    await shot(page, 'r55-pecans-2-orders-mobile');

    expect(pageErrors, `no uncaught page errors: ${pageErrors.join(' | ')}`).toHaveLength(0);
  });

  test('TEST Brand B: the view renders ITS OWN orders and never Pecans’', async ({ browser }) => {
    const page = await browser.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAndOpenOrders(page, 'BRANDB');

    await expect(page.getByText(/DEMO-PO-BRAND-B-1/).first(), 'Brand B sees its own first order').toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/DEMO-PO-BRAND-B-2/).first(), 'Brand B sees its own second order').toBeVisible();
    await expect(page.getByText(/DEMO-PO-PECANS-/), 'Pecans orders must NOT appear for Brand B').toHaveCount(0);

    await shot(page, 'r55-brandb-1-orders-desktop');
    await page.close();
  });
});

