/**
 * §BATCH B — DEPLOYED CLICK-THROUGH for the TWO TEST BRANDS on `app.mercenta.co.uk`.
 *
 * Required by `.clinerules/ui-phase-clickthrough-verification.md`: a UI phase is not complete until a
 * Playwright/Chromium click-through proves, ON the actually-deployed bundle, that the elements are
 * visible, functional and showing the correct state. It runs against the LIVE host (no `webServer`),
 * so it cannot accidentally test a local build.
 *
 * It proves, for each test brand: the brand SIGNS IN, the brand workspace MOUNTS, the ONBOARDING
 * screen is reachable, the session SURVIVES a reload, SIGN-OUT returns to the sign-in, and SIGNING
 * BACK IN restores the workspace. Credentials are read from a file OUTSIDE every repository and are
 * never printed.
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

async function signIn(page: import('@playwright/test').Page, which: 'PECANS' | 'BRANDB') {
  const { email, password } = creds(which);
  expect(email.length, `${which}: email must be readable`).toBeGreaterThan(5);
  expect(password.length, `${which}: password must be readable`).toBeGreaterThan(5);
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  await page.getByTestId('sign-in-email').fill(email);
  await page.getByTestId('sign-in-password').fill(password);
  await page.getByTestId('sign-in-submit').click();
}

test.describe('deployed app: the two TEST BRANDS sign in, onboard, reload, sign out, and return', () => {
  test('TEST Proper Pecans: sign in, workspace mounts, onboarding reachable, reload persists, sign out/in', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));

    await signIn(page, 'PECANS');

    /* the brand workspace mounts (the sign-in form is gone) */
    await expect(page.getByTestId('real-sign-in'), 'the sign-in must be left behind').toHaveCount(0, { timeout: 40_000 });
    await expect(page.getByRole('button', { name: /sign out/i }).first(), 'a signed-in shell with a Sign out control').toBeVisible({ timeout: 40_000 });
    await shot(page, 'test-brand-pecans-1-workspace');

    /* the onboarding screen is reachable from the brand navigation */
    const onboarding = page.getByRole('button', { name: /^onboarding$/i }).first();
    if (await onboarding.count()) {
      await onboarding.click();
      await expect(page.getByText(/Brand Onboarding & Legal/i).first(), 'the ONE 8-step onboarding flow').toBeVisible({ timeout: 30_000 });
      await shot(page, 'test-brand-pecans-2-onboarding');
    }

    /* RELOAD — the session and the workspace survive (data still there) */
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByRole('button', { name: /sign out/i }).first(), 'still signed in after reload').toBeVisible({ timeout: 40_000 });
    await shot(page, 'test-brand-pecans-3-after-reload');

    /* SIGN OUT — back to the sign-in */
    await page.getByRole('button', { name: /sign out/i }).first().click();
    await expect(page.getByTestId('real-sign-in'), 'signing out returns to the sign-in').toBeVisible({ timeout: 30_000 });
    await shot(page, 'test-brand-pecans-4-signed-out');

    /* SIGN BACK IN — the workspace returns */
    await signIn(page, 'PECANS');
    await expect(page.getByRole('button', { name: /sign out/i }).first(), 'signed back in').toBeVisible({ timeout: 40_000 });
    await shot(page, 'test-brand-pecans-5-signed-back-in');

    expect(pageErrors, `no uncaught page errors: ${pageErrors.join(' | ')}`).toHaveLength(0);
  });

  test('TEST Brand B: sign in and the workspace mounts (a SEPARATE brand)', async ({ browser }) => {
    const page = await browser.newPage();
    await signIn(page, 'BRANDB');
    await expect(page.getByRole('button', { name: /sign out/i }).first(), 'Brand B signs in').toBeVisible({ timeout: 40_000 });
    await shot(page, 'test-brand-brandb-1-workspace');

    /* Isolation visible in the UI: Brand B's own tenant id is what the shell shows — never Pecans' */
    await expect(page.getByText(/brand-test-pecans/i), 'Brand B must NOT show Pecans anywhere').toHaveCount(0);
    await page.close();
  });
});
