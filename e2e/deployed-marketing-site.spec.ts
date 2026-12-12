/**
 * §UI-PHASE CLICK-THROUGH (2026-12-10) — THE LIVE MARKETING SITE (mercenta.co.uk).
 *
 * REQUIRED BY `.clinerules/ui-phase-clickthrough-verification.md`: a phase that touches the UI is
 * not complete until a Playwright/Chromium click-through has been run against the ACTUALLY-DEPLOYED
 * bundle. `e2e/playwright.deployed.config.ts` is the config for that — its `baseURL` is the live
 * host and it starts NO local web server, so a relative `page.goto('/')` cannot reach a local build.
 *
 *   DEPLOYED_BASE_URL=https://mercenta.co.uk \
 *     npx playwright test --config=e2e/playwright.deployed.config.ts
 *
 * WHAT IT PROVES, ON THE LIVE SITE — not in source:
 *   1. VISIBLE      — the header controls and the hero CTA are present, found by their declared
 *                     test ids (`PRE_AUDIT_TESTIDS`, `src/config/ukMarketFit.ts`), not by CSS.
 *   2. FUNCTIONAL   — each control does what its name says when clicked.
 *   3. CORRECT STATE— (a) the header controls are present and carry their declared labels.
 *                     §REPOINTED 2026-12-12 — this used to assert the partner **Login** control was
 *                     GATED (`PLATFORM_READY === false`, clicking navigated NOWHERE). §STAGE 1.3
 *                     (owner decision 2026-12-12) OPENED that door, so the gated assertion became a
 *                     FALSE statement about the shipped product and is removed, not left to fail. The
 *                     OPEN door is now proved by `e2e/deployed-partner-login.spec.ts` — ONE owner for
 *                     that behaviour. The public page must still never ADVERTISE the platform
 *                     addresses. (b) The two §STAGE 1 on-site features ARE open. (c) A submitted
 *                     application reaches the form's own "Application Received" state — the store
 *                     records it and never fakes success.
 *
 * THE TEST ROW IS DELIBERATELY MARKED, AND IS DELETED AFTERWARDS. This spec creates exactly ONE
 * row, named `TEST_APPLICATION_NAME`, so the operator can delete that exact row by name and show
 * the count returning to where it started. The row's existence in the `applications` table — the
 * SAME table the platform's Super Admin → Applications panel renders through the staff-only
 * `platform-submissions` function — is verified out-of-band (a browser cannot read the table
 * directly, and the panel is staff-only, so its payload is checked at its data source).
 */
import { test, expect } from '@playwright/test';
/* The submission gate's OWN policy, read rather than copied, so this spec cannot drift from the
   rule it must respect `minFillMs` for. */
import { APPLICATION_SPAM_POLICY } from '../src/config/partnerApplication';

/** The one clearly-marked row this spec creates — deleted by exact name after the run. */
export const TEST_APPLICATION_NAME = 'ZZ TEST - DELETE ME';

test.describe('mercenta.co.uk — the deployed marketing site', () => {
  test('1. the site is live and its header controls are present', async ({ page }) => {
    await page.goto('/');

    // ── VISIBLE: the two header controls, by their declared test ids ──────────────────────────
    const login = page.getByTestId('public-header-partner-login');
    const request = page.getByTestId('public-nav-request-access');
    await expect(login, 'the Partner Login control is on the live page').toBeVisible();
    await expect(login).toContainText(/Partner Login/i);
    await expect(request, 'the Request Partner Access control is on the live page').toBeVisible();
    await expect(request).toContainText(/Request Partner Access/i);

    // ── §REPOINTED 2026-12-12 — THE OLD "GATED LOGIN" ASSERTIONS ARE GONE, NOT WEAKENED. ─────
    // This test used to prove the Login control was GATED: clicking it navigated nowhere and never
    // reached app.mercenta.co.uk (PLATFORM_READY === false). §STAGE 1.3 (owner decision 2026-12-12)
    // OPENED that door, so those two assertions became FALSE statements about the shipped product.
    // The OPEN-door behaviour is now owned by `e2e/deployed-partner-login.spec.ts`, which clicks the
    // button and proves it reaches app.mercenta.co.uk — one owner for that behaviour, not two.
    // The surviving guard from the old contract: the public page must never ADVERTISE the platform.
    await expect(page.getByText(/opens soon/i)).toHaveCount(0);
    await expect(page.getByText(/demo\.mercenta\.co\.uk/i)).toHaveCount(0);
  });

  test('2. Explore UK Market Fit is OPEN and renders the pre-audit surface', async ({ page }) => {
    await page.goto('/');
    /* The LIVE default design is `e-concept` (DesignE, `DEFAULT_HOMEPAGE_DESIGN`), and its hero CTA
       is a plain button whose text is "Explore Market Fit" — it does NOT apply the shared
       `PRE_AUDIT_TESTIDS.cta`. That is a documented, already-repointed state, not something this
       session found: `e2e/uk-market-fit.spec.ts` §PHASE 9 carries the same note. So this spec
       asserts the control the deployed page ACTUALLY renders, by its accessible name. */
    await page.getByRole('button', { name: /Explore Market Fit/ }).first().click();
    await expect(page.getByTestId('uk-market-fit-surface')).toBeVisible();
  });

  test('3. Request Partner Access is OPEN and the marked test application is RECORDED', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('public-nav-request-access').click();

    const company = page.locator('[data-cg-field="companyName"]');
    await expect(company, 'the on-site application form opened').toBeVisible();
    await company.fill(TEST_APPLICATION_NAME);

    // Country FIRST: the phone field only renders once a country is selected.
    await page.locator('#cg-country').click();
    await page.locator('#cg-country').fill('United Kingdom');
    await page.locator('button', { hasText: 'United Kingdom' }).first().click();

    // The country code is auto-filled from the chosen country, so the field takes the REST of the
    // number (`phone: { minDigits: 6, maxDigits: 15 }`).
    await page.locator('[data-cg-field="phone"]').fill('7700 900123');
    await page.locator('[data-cg-field="skuCount"]').fill('12');
    await page.locator('[data-cg-field="websiteUrl"]').fill('https://example.com/zz-test-delete-me');
    await page
      .locator('[data-cg-field="description"]')
      .fill('Clearly-marked click-through test row. Submitted once, deleted straight after.');

    /* THE SUBMISSION GATE REFUSES A FORM FILLED FASTER THAN A PERSON CAN READ IT. MEASURED on the
       first run of this spec: the deployed page answered
         "This form was submitted faster than a person can read it, so it was NOT recorded."
       and wrote NO row — the gate working exactly as designed, and refusing to fake success. The
       test must therefore respect the declared dwell time; the figure comes from the app's own
       `APPLICATION_SPAM_POLICY.minFillMs`, so it cannot silently drift. */
    await page.waitForTimeout(APPLICATION_SPAM_POLICY.minFillMs + 2000);

    await page.getByRole('button', { name: /Submit Application/i }).click();

    // CORRECT STATE: the form's OWN received state. Reaching it means the store accepted and
    // recorded the application — the form never shows success for a refused or dropped submit.
    await expect(page.getByRole('heading', { name: /Application Received/i })).toBeVisible({
      timeout: 30_000,
    });
  });
});
