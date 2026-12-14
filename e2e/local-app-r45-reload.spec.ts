/**
 * TEMPORARY VERIFICATION (deleted after use) — §R45: does a reload keep a brand signed in?
 *
 * Served locally under the REAL address (see playwright.local-app.config.ts), so the app runs in
 * `live` mode against the app database. Mirrors the failing live step: sign in → workspace → RELOAD
 * → the workspace must still be there.
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

function creds(which: 'PECANS' | 'BRANDB') {
  const text = readFileSync(join(homedir(), '.config/mercenta/test-brand-accounts.env'), 'utf8');
  const get = (k: string) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
  return { email: get(`TEST_${which}_EMAIL`), password: get(`TEST_${which}_PASSWORD`) };
}

test('R45 fix: a signed-in brand survives a reload', async ({ page }) => {
  const { email, password } = creds('PECANS');

  await page.goto('/');
  await page.getByTestId('sign-in-email').fill(email);
  await page.getByTestId('sign-in-password').fill(password);
  await page.getByTestId('sign-in-submit').click();

  const signOut = page.getByRole('button', { name: /sign out/i }).first();
  await expect(signOut, 'the workspace mounts after sign-in').toBeVisible({ timeout: 120_000 });
  console.log('AFTER SIGN-IN url =', await page.evaluate(() => window.location.pathname));

  await page.reload();
  await page.waitForLoadState('domcontentloaded');

  await expect(
    page.getByRole('button', { name: /sign out/i }).first(),
    'STILL SIGNED IN after reload (this is the R45 defect)'
  ).toBeVisible({ timeout: 120_000 });
  await expect(page.getByTestId('sign-in-email'), 'the sign-in must NOT be shown').toHaveCount(0);
  console.log('AFTER RELOAD url =', await page.evaluate(() => window.location.pathname));
});
