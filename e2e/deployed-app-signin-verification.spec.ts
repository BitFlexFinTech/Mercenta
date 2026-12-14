/**
 * §APP SIGN-IN DEPLOY VERIFICATION — the deployed `app.mercenta.co.uk` bundle, end to end.
 *
 * Required by `.clinerules/ui-phase-clickthrough-verification.md`: a UI phase is NOT complete until a
 * Playwright/Chromium click-through has confirmed, on the **actually-deployed bundle**, that the
 * elements are VISIBLE, FUNCTIONAL and showing the CORRECT STATE — not merely present in source.
 *
 * WHY THIS SPEC EXISTS (owner instruction, 2026-12-13). The new build (the split brand-dark sign-in,
 * the app landing being the SIGN-IN, and the demo logins gated to the DEMO host only) was released to
 * `app.mercenta.co.uk`. Before the second deploy (the marketing site) the owner requires proof, ON the
 * live app, that:
 *   1. the NEW build is served (the sign-in redesign is what a visitor actually gets);
 *   2. a STRANGER (no account) sees ONLY the sign-in — no demo cards and no role-picker leak off the
 *      demo host;
 *   3. the APPROVED account signs in against the APP's OWN database (the workspace mounts);
 *   4. a WRONG password is REFUSED, and the refusal is shown.
 * Screenshots are written for each step (generated artefacts — never committed).
 *
 * It runs against `baseURL` from `e2e/playwright.deployed.config.ts` (the live host, no `webServer`),
 * so it cannot accidentally test a local build. The account's credentials are read from a file OUTSIDE
 * every repository and are NEVER printed or written down.
 */
import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** The approved account's credentials — read from the file OUTSIDE every repo; never printed. */
function creds(): { email: string; password: string } {
  const text = readFileSync(join(homedir(), '.config/mercenta/app-admin-account.env'), 'utf8');
  const get = (k: string) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
  return { email: get('APP_ADMIN_EMAIL'), password: get('APP_ADMIN_PASSWORD') };
}

const SHOT_DIR = process.env.SHOT_DIR ?? 'test-screenshots';
mkdirSync(SHOT_DIR, { recursive: true });
const shot = (page: import('@playwright/test').Page, name: string) =>
  page.screenshot({ path: join(SHOT_DIR, `${name}.png`), fullPage: false });

/**
 * THE DEMO LOGINS / ROLE PICKER — the labels that must NEVER appear off the demo host.
 * These are the demo channel cards and the ops role picker from `src/components/auth/Login.tsx`.
 * They are matched as TEXT so the assertion fails if any of them leaks onto the live app.
 */
const DEMO_ONLY_MARKERS: readonly RegExp[] = [
  /Super Admin — Unified Platform/i,
  /Mercenta Admin Hub/i,
  /Unified Platform/i,
  /BWS Ops Studio/i,
  /Talent Ops Studio/i,
];

test.describe('deployed app: the sign-in build, a stranger, an approved account, a wrong password', () => {
  test('stranger sees only the sign-in, no demo cards; approved account gets in; wrong password refused', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));

    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    /* 1. THE NEW SIGN-IN IS VISIBLE on the deployed app (stranger view). */
    const form = page.getByTestId('real-sign-in');
    await expect(form, 'the real sign-in form must render on the app host').toBeVisible({ timeout: 30_000 });
    /* §R49 (2026-12-13) — REPOINTED, NOT WEAKENED. This asserted a heading matching /^Sign in$/i,
       which was the OLD sign-in design. The owner's redesign renders "Welcome back." as the H1, so the
       assertion had been failing on the current, correct build — a stale test, not a product defect
       (found 2026-12-14 while verifying the R45 release; the page snapshot showed "Welcome back." and
       the spec was looking for a heading that no longer exists). The INTENT is unchanged: a stranger
       reaches the SIGN-IN and nothing else. It is now pinned on the sign-in's own form controls, which
       are the durable markers of that screen. */
    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();
    await expect(page.getByTestId('sign-in-email')).toBeVisible();

    /* 2. NO DEMO CARDS / ROLE PICKER LEAK OFF THE DEMO HOST. */
    for (const marker of DEMO_ONLY_MARKERS) {
      await expect(
        page.getByText(marker),
        `a demo-only login/role marker ("${marker}") must NOT appear on the live app`
      ).toHaveCount(0);
    }

    await shot(page, 'app-signin-1-stranger');

    /* 3. A WRONG PASSWORD IS REFUSED, and the refusal is shown — the form stays. */
    const { email, password } = creds();
    expect(email.length, 'the approved account email must be readable').toBeGreaterThan(3);
    expect(password.length, 'the approved account password must be readable').toBeGreaterThan(3);

    await page.getByTestId('sign-in-email').fill(email);
    await page.getByTestId('sign-in-password').fill('definitely-not-the-password-' + Date.now());
    await page.getByTestId('sign-in-submit').click();
    await expect(
      page.getByTestId('sign-in-error'),
      'a wrong password must be REFUSED and the refusal shown'
    ).toBeVisible({ timeout: 30_000 });
    await expect(form, 'the sign-in form must remain after a refused password').toBeVisible();
    await shot(page, 'app-signin-2-wrong-password-refused');

    /* 4. THE APPROVED ACCOUNT SIGNS IN against the app's OWN database — the workspace mounts. */
    await page.getByTestId('sign-in-password').fill(password);
    await page.getByTestId('sign-in-submit').click();
    await expect(form).toBeHidden({ timeout: 60_000 });
    await expect(
      page.locator('main, aside, header').first(),
      'the workspace must render after an approved sign-in'
    ).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(3000);
    await shot(page, 'app-signin-3-signed-in');

    /* 5. NOTHING THREW. */
    expect(pageErrors, 'page errors on the deployed app').toEqual([]);
  });
});
