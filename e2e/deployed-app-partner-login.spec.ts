/**
 * §R47 — DEPLOYED CLICK-THROUGH: "PARTNER LOGIN" MUST LAND ON THE SIGN-IN, NEVER A CONSOLE.
 *
 * Required by `.clinerules/ui-phase-clickthrough-verification.md`: a UI phase is not complete until a
 * Playwright/Chromium click-through proves, on the ACTUALLY-DEPLOYED bundle, that the element does what
 * its name says.
 *
 * WHY THIS SPEC EXISTS. The owner: *"the partner login button is still open the super admin dashboard!"*
 * The marketing site's Partner Login navigates to `https://app.mercenta.co.uk` — correct — but the app
 * turned that ARRIVAL into a workspace whenever the browser already held a session, so a staff (Super
 * Admin) browser landed in the console. The previous "verification" only proved the button NAVIGATES; it
 * never asserted WHICH SCREEN you land on. This spec closes that class:
 *
 *   1. the app front door, with NO session, is the SIGN-IN;
 *   2. signing in as Super Admin reaches the console at ITS OWN address (`/admin/overview`);
 *   3. going back to the front door WITH that session held STILL shows the SIGN-IN  ← the defect;
 *   4. `mercenta.co.uk` → Partner Login → lands on the app front door, which is the SIGN-IN.
 *
 * HONEST NOTE ON TIME: this shared host throttles bursts (measured ~11 KB/s on a cold 2.7 MB bundle),
 * so the first load can take minutes — hence the long timeouts. It runs against the LIVE host (no
 * `webServer`), so it cannot accidentally test a local build. Credentials come from a file OUTSIDE
 * every repository and are never printed.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

function creds(): { email: string; password: string } {
  const text = readFileSync(join(homedir(), '.config/mercenta/app-admin-account.env'), 'utf8');
  const get = (k: string) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
  return { email: get('APP_ADMIN_EMAIL'), password: get('APP_ADMIN_PASSWORD') };
}

const SHOT_DIR = process.env.SHOT_DIR ?? 'test-screenshots';
mkdirSync(SHOT_DIR, { recursive: true });
const shot = (page: Page, name: string) => page.screenshot({ path: join(SHOT_DIR, `${name}.png`) });

const isSignIn = async (page: Page, ms: number): Promise<boolean> => {
  try {
    await page.getByTestId('real-sign-in').first().waitFor({ timeout: ms });
    return true;
  } catch {
    return false;
  }
};

test.describe('deployed app: the front door is the SIGN-IN, never a staff console', () => {
  test('clean front door = sign-in; a held Super Admin session does NOT open the console at the front door', async ({ page }) => {
    test.setTimeout(900_000); // the host throttles: a cold bundle can take minutes
    page.setDefaultNavigationTimeout(600_000);

    /* 1. CLEAN front door → the SIGN-IN. */
    await page.goto('https://app.mercenta.co.uk/');
    expect(await isSignIn(page, 120_000), 'the app front door must be the sign-in').toBe(true);
    await shot(page, 'app-partner-login-1-front-door');

    /* 2. Sign in as Super Admin → the console, at ITS OWN address. */
    const { email, password } = creds();
    expect(email.length, 'the admin email must be readable').toBeGreaterThan(5);
    expect(password.length, 'the admin password must be readable').toBeGreaterThan(5);
    await page.getByTestId('sign-in-email').fill(email);
    await page.getByTestId('sign-in-password').fill(password);
    await page.getByTestId('sign-in-submit').click();
    await page.waitForURL(/\/admin\//, { timeout: 120_000 });
    await shot(page, 'app-partner-login-2-console');

    /* 3. THE DEFECT — back to the front door with that session held: the SIGN-IN, not the console. */
    await page.goto('https://app.mercenta.co.uk/');
    expect(
      await isSignIn(page, 120_000),
      'the app front door must STILL be the sign-in even while a Super Admin session is held',
    ).toBe(true);
    await expect(page, 'the front door must not silently open a staff console').toHaveURL(/app\.mercenta\.co\.uk\/$/);
    await shot(page, 'app-partner-login-3-front-door-with-session');

    /* 4. The owner's exact path: mercenta.co.uk → Partner Login → the app front door = the SIGN-IN. */
    await page.goto('https://mercenta.co.uk/');
    await page.getByRole('button', { name: /partner login/i }).first().click();
    await page.waitForURL(/app\.mercenta\.co\.uk/, { timeout: 120_000 });
    expect(await isSignIn(page, 120_000), 'Partner Login must land on the sign-in').toBe(true);
    await shot(page, 'app-partner-login-4-from-marketing-site');
  });
});
