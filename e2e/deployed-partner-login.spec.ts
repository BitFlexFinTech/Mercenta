import { test, expect } from '@playwright/test';

/**
 * §DOORS OPEN (OWNER DECISION, 2026-12-12) — THE DEPLOYED CLICK-THROUGH FOR "PARTNER LOGIN".
 *
 * WHY THIS EXISTS. The owner directed that the public site's **Partner Login button must WORK** and
 * take the visitor to the **sign-in screen**, because a stranger who reaches that screen still cannot
 * get in without account details. Until this change the button was deliberately INERT (§DOORS
 * 2026-12-03: "a gated click navigates nowhere and shows nothing"), so NOTHING proved it went
 * anywhere. A source-level check cannot see a dead click — only a real click in a real browser can.
 *
 * It runs against the ACTUALLY-DEPLOYED bundle (`playwright.deployed.config.ts`, no local server),
 * so it cannot pass on a local build.
 *
 * WHAT IT PROVES, on the live site:
 *   1. the button is present and visible;
 *   2. clicking it OPENS the platform address (`app.mercenta.co.uk`) IN A NEW TAB — the door is open
 *      and the marketing page is left where it was (§NEW-TAB, owner instruction 2026-12-13);
 *   3. NEGATIVE: it does not sit inert (the old behaviour this replaces), and it does NOT navigate
 *      the marketing page itself (the same-tab behaviour the owner asked to remove).
 *
 * Run against the marketing site:
 *   DEPLOYED_BASE_URL=https://mercenta.co.uk npx playwright test \
 *     --config=e2e/playwright.deployed.config.ts deployed-partner-login
 */
test('the deployed Partner Login button opens the platform sign-in (not inert)', async ({ page }) => {
  /* The header button appears from the `xl` breakpoint, so use a real desktop width. */
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });

  /* The LIVE homepage's header button. The `designShared` component carries a different testid
     (`homepage-partner-login`) but the deployed default design renders `PublicNav`, whose Partner
     Login button is `PRE_AUDIT_TESTIDS.headerUtility` = `public-header-partner-login`. */
  const button = page.locator('[data-testid="public-header-partner-login"]').first();
  await expect(button, 'the Partner Login button must be visible on the live homepage').toBeVisible({
    timeout: 20_000,
  });

  /* §NEW-TAB (owner instruction, 2026-12-13) — the button now OPENS the platform in a NEW TAB, so
     the click produces a POPUP and the marketing page stays put. Assert the POPUP's URL (the old
     contract asserted the original page navigated — that same-tab behaviour is what the owner asked
     to remove). */
  const [popup] = await Promise.all([page.waitForEvent('popup'), button.click()]);

  await expect(
    popup,
    'clicking Partner Login must OPEN app.mercenta.co.uk in a NEW TAB — an inert click IS the old defect'
  ).toHaveURL(/^https?:\/\/app\.mercenta\.co\.uk/, { timeout: 45_000 });

  await expect(
    page,
    'the marketing page must NOT be navigated away — the platform opens in a NEW tab'
  ).not.toHaveURL(/^https?:\/\/app\.mercenta\.co\.uk/);
});
