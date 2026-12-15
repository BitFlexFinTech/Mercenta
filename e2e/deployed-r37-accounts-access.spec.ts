/**
 * §R37 — DEPLOYED CLICK-THROUGH: the Super Admin "Accounts & Access" screen on `app.mercenta.co.uk`.
 *
 * Required by `.clinerules/ui-phase-clickthrough-verification.md`: a UI phase is not complete until a
 * Playwright/Chromium click-through proves, ON the actually-deployed bundle, that the elements are
 * VISIBLE, FUNCTIONAL and showing the CORRECT STATE. This runs against the LIVE host (the deployed
 * config sets `baseURL` to the live address and starts NO web server), so it cannot test a local build.
 *
 * WHAT IT PROVES, end to end (screen → session → function → Supabase admin API → the rendered list):
 *   · a Super Admin SIGNS IN and the shell mounts;
 *   · the "Accounts & Access" nav item is present and OPENS the view;
 *   · the view lists the project's accounts (so the function authenticated the caller and read them);
 *   · each row states its real approval state, and the decision control is present;
 *   · the reason box is REAL — confirm is DISABLED until a reason is typed — and Cancel closes it.
 *     NOTHING IS APPROVED OR REVOKED by this test: a click-through must never change who may sign in.
 *   · no uncaught page error.
 *
 * Screenshots are taken at desktop and mobile widths.
 *
 * Run:  DEPLOYED_BASE_URL=https://app.mercenta.co.uk \
 *         npx playwright test --config=e2e/playwright.deployed.config.ts deployed-r37-accounts-access.spec.ts
 * Credentials are read from files OUTSIDE every repository and are never printed.
 */
import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * The Super Admin account for the LIVE app.
 *
 * §CORRECTED (2026-12-15) — THE ORDER IS NOT ARBITRARY. The first run of this spec tried
 * `.config/mercenta/platform-admin.env` first and the live sign-in REFUSED it ("Those sign-in details
 * were not recognised."): that file holds the DEMONSTRATION project's admin (`admin@mercenta.co.uk`),
 * which does not exist on the `app` project. The `app` project's only Super Admin is the approved
 * account in `.config/mercenta/app-admin-account.env` (verified by reading the project's accounts:
 * role `super_admin`, approved). So the app account is tried FIRST, and the demo one is only a fallback.
 */
function creds(): { email: string; password: string } {
  const candidates = [
    {
      file: '.config/mercenta/app-admin-account.env',
      email: 'APP_ADMIN_EMAIL',
      password: 'APP_ADMIN_PASSWORD',
    },
    {
      file: '.config/mercenta/platform-admin.env',
      email: 'PLATFORM_ADMIN_EMAIL',
      password: 'PLATFORM_ADMIN_PASSWORD',
    },
  ];
  for (const c of candidates) {
    const p = join(homedir(), c.file);
    if (!existsSync(p)) continue;
    const text = readFileSync(p, 'utf8');
    const get = (k: string) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
    const email = get(c.email);
    const password = get(c.password);
    if (email && password) return { email, password };
  }
  return { email: '', password: '' };
}

const SHOT_DIR = process.env.SHOT_DIR ?? 'test-screenshots';
mkdirSync(SHOT_DIR, { recursive: true });
const shot = (page: import('@playwright/test').Page, name: string) =>
  page.screenshot({ path: join(SHOT_DIR, `${name}.png`), fullPage: false });

test.describe('§R37 deployed: the Super Admin approval screen', () => {
  test('the nav item opens the screen, the accounts are listed, and the reason gate is real', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));

    const { email, password } = creds();
    expect(email.length, 'the Super Admin email must be readable').toBeGreaterThan(5);
    expect(password.length, 'the Super Admin password must be readable').toBeGreaterThan(5);

    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await page.getByTestId('sign-in-email').fill(email);
    await page.getByTestId('sign-in-password').fill(password);
    await page.getByTestId('sign-in-submit').click();

    /* the admin workspace mounts (the sign-in form is gone) */
    await expect(page.getByTestId('real-sign-in'), 'the sign-in must be left behind').toHaveCount(0, {
      timeout: 45_000,
    });
    await expect(
      page.getByRole('button', { name: /sign out/i }).first(),
      'a signed-in shell'
    ).toBeVisible({ timeout: 45_000 });

    /* the NEW nav item, found by its ROLE and LABEL (never by CSS), opens the view */
    const navItem = page.getByRole('button', { name: /^Accounts & Access$/i }).first();
    await expect(navItem, 'the "Accounts & Access" nav item is present').toBeVisible({
      timeout: 30_000,
    });
    await navItem.click();

    /* THE SCREEN: its heading, and NOT the honest "unavailable" state — the function answered. */
    await expect(
      page.getByRole('heading', { name: 'Accounts & Access' }),
      'the screen renders'
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByText(/ACCOUNTS_UNAVAILABLE/),
      'the screen must NOT be in its unavailable state'
    ).toHaveCount(0);

    /* THE LIST really came from the function: the table is present and states approval honestly. */
    await expect(
      page.getByTestId('admin-accounts-table'),
      'the accounts table renders'
    ).toBeVisible({ timeout: 30_000 });
    const approved = page.getByText(/^Approved$/).first();
    const awaiting = page.getByText(/^Awaiting approval$/).first();
    const either = (await approved.count()) + (await awaiting.count());
    expect(either, 'at least one account must state its approval state').toBeGreaterThan(0);

    await shot(page, 'r37-1-accounts-desktop');

    /* THE REASON GATE IS REAL, AND NOTHING IS CHANGED: open the decision, prove confirm is DISABLED
       until a reason is typed, then CANCEL. No approval or revocation is submitted. */
    const decision = page.getByRole('button', { name: /^(Approve|Revoke access)$/ }).first();
    await expect(decision, 'a decision control is present').toBeVisible();
    await decision.click();

    const reasonBox = page.getByLabel(/^Reason \((approving|revoking)\)/i).first();
    await expect(reasonBox, 'the reason box appears').toBeVisible();

    const confirm = page.getByRole('button', { name: /^Confirm (approval|revocation)$/ }).first();
    await expect(confirm, 'the confirm button is present').toBeVisible();
    await expect(confirm, 'confirm is DISABLED until a reason is typed').toBeDisabled();

    await reasonBox.fill('click-through check — not submitted');
    await expect(confirm, 'a typed reason enables confirm').toBeEnabled();

    await shot(page, 'r37-2-reason-gate-desktop');

    await page.getByRole('button', { name: /^Cancel$/ }).first().click();
    await expect(reasonBox, 'Cancel closes the decision').toHaveCount(0);

    /* MOBILE width — the screen stays reachable and legible. */
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(
      page.getByRole('heading', { name: 'Accounts & Access' }),
      'the screen is still present at mobile width'
    ).toBeVisible();
    await shot(page, 'r37-3-accounts-mobile');

    expect(pageErrors, `no uncaught page errors: ${pageErrors.join(' | ')}`).toHaveLength(0);
  });
});

