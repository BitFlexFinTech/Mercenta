/**
 * §R39 UI-PHASE CLICK-THROUGH — THE FUNCTION-BACKED DATA PATH ON THE DEPLOYED `app` BUNDLE.
 *
 * Required by `.clinerules/ui-phase-clickthrough-verification.md`: a phase that touches the UI is NOT
 * COMPLETE until a Playwright/Chromium click-through has confirmed, on the **actually-deployed
 * bundle**, that the elements are VISIBLE, FUNCTIONAL and showing the CORRECT STATE.
 *
 * WHY THIS SPEC EXISTS. §R39 removed a demo-only gate on `supabaseFunctionsBase()`: before it, on the
 * `app` address the base was `null`, so EVERY function-backed read and write failed closed (the brand's
 * onboarding SAVE and the image UPLOAD among them). Source-level checks cannot see the difference — the
 * app simply showed empty screens either way. Only the live app can prove it: after §R39, the app must
 * CALL ITS OWN project's functions and get a successful reply.
 *
 * WHAT IT PROVES, on https://app.mercenta.co.uk:
 *   1. the REAL sign-in form renders (VISIBLE);
 *   2. an approved account can sign in (FUNCTIONAL) and the workspace mounts;
 *   3. §R39 — at least one call to the APP project's `/functions/v1/…` returns a success (before §R39
 *      no such call was made at all, because the base was null);
 *   4. nothing threw.
 *
 * It runs against `baseURL` from `e2e/playwright.deployed.config.ts` (the live host, no `webServer`),
 * so it cannot accidentally test a local build. The account's credentials are read from a file OUTSIDE
 * every repository and are NEVER printed or written down.
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** The approved account's credentials — read from the file OUTSIDE every repo; never printed. */
function creds(): { email: string; password: string } {
  const text = readFileSync(join(homedir(), '.config/mercenta/app-admin-account.env'), 'utf8');
  const get = (k: string) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
  return { email: get('APP_ADMIN_EMAIL'), password: get('APP_ADMIN_PASSWORD') };
}

/** The APP project's functions host — §R39 makes the app address use ITS OWN project, not the demo's. */
const APP_FUNCTIONS = 'gqzhgngicjzeeggmvijf.supabase.co/functions/v1';

/**
 * KNOWN, DOCUMENTED REFUSALS — named EXACTLY, so this spec still fails on anything else. This is NOT a
 * blanket "ignore 403s"; each entry is one specific, separately-tracked condition that §R39 neither
 * caused nor changed (the same refusal is documented in `deployed-workspace-shell.spec.ts`):
 *   · `integration-secrets-status` needs a SUPABASE-ISSUED JWT whose signature Supabase's gateway has
 *     verified; the platform's own session is refused with `OPERATOR_REQUIRED`. Pre-existing.
 */
const KNOWN_REFUSALS: readonly RegExp[] = [/\/functions\/v1\/integration-secrets-status$/];

test.describe('deployed app: §R39 — the function-backed data path follows the ADDRESS', () => {
  test('the sign-in renders, an approved account gets in, and the app project functions answer', async ({ page }) => {
    const pageErrors: string[] = [];
    const responses: { status: number; url: string }[] = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    page.on('response', (r) => responses.push({ status: r.status(), url: r.url() }));

    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    /* 1. THE REAL SIGN-IN FORM IS VISIBLE on the deployed app. */
    const form = page.getByTestId('real-sign-in');
    await expect(form, 'the real sign-in form must render on the app host').toBeVisible({ timeout: 30_000 });

    const { email, password } = creds();
    expect(email.length, 'the approved account email must be readable').toBeGreaterThan(3);
    expect(password.length, 'the approved account password must be readable').toBeGreaterThan(3);

    await page.getByTestId('sign-in-email').fill(email);
    await page.getByTestId('sign-in-password').fill(password);
    await page.getByTestId('sign-in-submit').click();

    /* 2. THE WORKSPACE MOUNTS (the sign-in form is gone) — an approved account is admitted. */
    await expect(form).toBeHidden({ timeout: 60_000 });
    await expect(page.locator('main, aside, header').first(), 'the workspace must render after sign-in')
      .toBeVisible({ timeout: 30_000 });

    /* 3. §R39 — THE APP CALLS ITS OWN PROJECT'S FUNCTIONS AND THEY ANSWER. Before §R39 the base was
       null on `app`, so NO such call was made at all. Now there must be at least one, and at least one
       must SUCCEED. A refusal is a defect UNLESS it is the ONE documented pre-existing probe below. */
    await page.waitForTimeout(6000);
    const calls = responses.filter((r) => r.url.includes(APP_FUNCTIONS));
    expect(
      calls.length,
      'the app must call its OWN project\'s functions (§R39) — zero calls means the base is still null'
    ).toBeGreaterThan(0);
    expect(
      calls.filter((r) => r.status < 400).length,
      'at least one app-project function call must SUCCEED (§R39)'
    ).toBeGreaterThan(0);
    const refused = calls.filter((r) => r.status >= 400 && !KNOWN_REFUSALS.some((re) => re.test(r.url)));
    expect(
      refused.map((r) => `${r.status} ${r.url}`),
      'no UNEXPECTED app-project function call may be refused (see KNOWN_REFUSALS for the one named, documented refusal)'
    ).toEqual([]);

    /* 4. NOTHING THREW. */
    expect(pageErrors, 'page errors on the deployed app').toEqual([]);
  });
});
