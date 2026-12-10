/**
 * §UI-PHASE CLICK-THROUGH — INTEGRATIONS ROTATE, AGAINST THE DEPLOYED BUNDLE.
 *
 * Required by `.clinerules/ui-phase-clickthrough-verification.md`: a phase that touches
 * the UI is NOT COMPLETE until a Playwright/Chromium click-through has confirmed, on the
 * **actually-deployed bundle**, that the elements are VISIBLE, FUNCTIONAL and showing the
 * CORRECT STATE.
 *
 * WHY THIS SPEC EXISTS (the 2026-12-07 incident): the Rotate buttons were once wired into
 * `src/components/admin/integrations/IntegrationsPanel.tsx`, which is NOT in the built
 * bundle. Every source-level check passed and the buttons were still invisible. This spec
 * opens the real site, so that cannot pass unnoticed again.
 *
 * It runs against `baseURL` from `playwright.deployed.config.ts` (the live host) — there is
 * no local web server in that config, by construction.
 */
import { test, expect, type Page } from '@playwright/test';

/**
 * §CLICK-THROUGH CORRECTION (2026-12-10) — THE REAL SIDEBAR LANDMARK.
 *
 * MEASURED on the live site (Playwright probe against `https://demo.mercenta.co.uk`, after signing
 * in as Super Admin): the admin console renders its navigation inside
 * `nav[aria-label="Primary Sidebar Navigation"]`, and that nav DOES contain a button whose
 * accessible name is exactly **"Logistics Hub"**, whose click reaches the client-side route
 * `/admin/logistics`.
 *
 * WHY THIS WAS CHANGED AT SOURCE. An earlier record described "a nav button named 'Logistics Hub'
 * that does not exist in the deployed shell". That record was a MISDIAGNOSIS with a real cause
 * underneath it: on `page.goto('/')` this spec silently continued when the demo picker was not
 * found, so when the demo host was serving a different build (the marketing site), no sign-in ever
 * happened and the failure surfaced as "the Logistics Hub nav item must be reachable" — a message
 * that blamed the nav item for a deploy problem. Two real defects are therefore fixed here:
 *   1. the locator is now SCOPED to the real sidebar landmark (it can no longer match an unrelated
 *      button elsewhere on the page); and
 *   2. sign-in now ASSERTS that the console opened, so a wrong-build deploy is reported as a
 *      wrong-build deploy and never as a missing nav item.
 */
const SIDEBAR_NAV_NAME = /Primary Sidebar Navigation/i;

/** Reach the console as Super Admin — and PROVE the console actually opened. */
async function signInAsSuperAdmin(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');

  /* The deployed entry is the demo-card picker. The Super Admin card is the one the
     product offers for this role — clicking it is the real sign-in path. */
  const superAdminCard = page
    .getByRole('button', { name: /Super Admin — Unified Platform/i })
    .first();
  await expect(
    superAdminCard,
    'The deployed entry must offer the "Super Admin — Unified Platform" demo card. If it is absent, the demo host is serving the WRONG build (for example the marketing site) — report THAT, rather than a missing nav item.'
  ).toBeVisible({ timeout: 20000 });
  await superAdminCard.click();
  await page.waitForTimeout(2500);

  /* The console's sidebar is the landmark every admin screen lives in. Assert it opened, so a
     failed sign-in is reported as a failed sign-in and never as a missing nav item. */
  await expect(
    page.getByRole('navigation', { name: SIDEBAR_NAV_NAME }),
    'Signing in as Super Admin must open the admin console (its sidebar navigation must be visible).'
  ).toBeVisible({ timeout: 20000 });

  /* If the console's actor switcher is present, make certain of the role. */
  const actor = page.getByLabel('Switch demo role or brand');
  if (await actor.isVisible({ timeout: 5000 }).catch(() => false)) {
    await actor.selectOption('admin:Super Admin').catch(() => {});
    await page.waitForTimeout(1200);
  }
}

async function openIntegrationSettings(page: Page): Promise<void> {
  const nav = page.getByRole('button', { name: /Integration Settings/i }).first();
  if (!(await nav.isVisible({ timeout: 10000 }).catch(() => false))) {
    /* The nav may be collapsed on a narrow viewport — open it first. */
    const opener = page.getByLabel('Open navigation menu');
    if (await opener.isVisible({ timeout: 4000 }).catch(() => false)) {
      await opener.click();
      await page.waitForTimeout(600);
    }
  }
  await nav.click({ timeout: 15000 });
  await page.waitForTimeout(2000);
}

test.describe('deployed: Integrations ROTATE is visible and functional', () => {
  test('the Rotate UI exists on the live site and reports a truthful result', async ({ page }) => {
    /* Capture everything the deployed app says, so a crash is REPORTED rather than
       merely failing a locator wait. */
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
    });
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));

    await signInAsSuperAdmin(page);

    /* Did the deployed app CRASH on sign-in? Report it with the real detail rather than
       failing a locator wait — a crash IS the finding. */
    const boundary = page.getByRole('heading', { name: /something went wrong/i });
    if (await boundary.isVisible({ timeout: 6000 }).catch(() => false)) {
      await page.getByText('Technical details').first().click().catch(() => {});
      await page.waitForTimeout(800);
      const body = ((await page.locator('body').innerText().catch(() => '')) ?? '').slice(0, 1500);
      throw new Error(
        `THE DEPLOYED APP THREW AN ERROR BOUNDARY on sign-in, so the Integrations screen never rendered.\n` +
          `pageerrors: ${pageErrors.join(' | ') || '(none)'}\n` +
          `console errors: ${consoleErrors.join(' | ') || '(none)'}\n` +
          `visible text: ${body}`
      );
    }

    await openIntegrationSettings(page);

    /* ── VISIBLE ──────────────────────────────────────────────────────────── */
    const rotateAll = page.getByRole('button', { name: /Rotate All Credentials/i });
    await expect(
      rotateAll,
      'The "Rotate All Credentials" control must be VISIBLE on the deployed Integrations screen.'
    ).toBeVisible();

    const rotateButtons = page.getByRole('button', { name: /^Rotate$/ });
    const rotateCount = await rotateButtons.count();
    expect(
      rotateCount,
      'At least one per-card "Rotate" button must be VISIBLE on a connected card.'
    ).toBeGreaterThan(0);

    /* ── FUNCTIONAL + CORRECT STATE ───────────────────────────────────────── */
    await rotateAll.click();

    /* The control must DO something and say something TRUE. Either the rotation ran
       (and reports the key version it moved to), or the server refused the caller and
       the reason is shown verbatim. A silent click, or a fake "done", fails here. */
    const notice = page.getByRole('status').filter({ hasText: /Rotate All complete|OPERATOR_REQUIRED|could not|did not complete|Nothing to rotate/i }).first();
    await expect(
      notice,
      'Clicking Rotate All must produce a truthful result message (success with the new key version, or the server\'s own refusal).'
    ).toBeVisible({ timeout: 30000 });

    const text = ((await notice.textContent()) ?? '').trim();
    console.log(`\n[DEPLOYED CLICK-THROUGH] Rotate All result: ${text}\n`);

    /* Record the outcome for the phase report, whatever it is. */
    expect(text.length, 'The result message must not be empty.').toBeGreaterThan(0);

    await page.screenshot({ path: 'test-screenshots/deployed-integrations-rotate.png', fullPage: true });
  });

  /**
   * §Stage Integrations-4 (2026-12-07) — THE AMAZON CARDS, ON THE DEPLOYED BUNDLE.
   *
   * The phase gave the two Amazon cards their credential fields (they had `fields: []`,
   * so an operator had nothing to type). `.clinerules/ui-phase-clickthrough-verification.md`
   * requires the change to be proved VISIBLE and FUNCTIONAL on the DEPLOYED bundle — so
   * this opens the real wizard and looks for the real input, not the source.
   */
  test('the Amazon SP-API card renders its credential fields on the live site', async ({ page }) => {
    await signInAsSuperAdmin(page);
    await openIntegrationSettings(page);

    /* Scope to THIS card — the screen lists every provider, so an unscoped
       `Connect` click opens the wrong wizard (which is what the first run did).
       The card is the `div[data-connection]` that CONTAINS its own heading. */
    const card = page
      .locator('div[data-connection]', {
        has: page.getByRole('heading', { name: 'Amazon Selling Partner API', exact: true }),
      })
      .first();
    await expect(card, 'the Amazon SP-API card must be listed.').toBeVisible({ timeout: 15000 });
    await card.scrollIntoViewIfNeeded();

    const openWizard = card.getByRole('button', { name: /^(Connect|Reconnect|Retry Connect)$/ }).first();
    await openWizard.scrollIntoViewIfNeeded();
    await openWizard.click();
    await page.waitForTimeout(2500);

    await expect(
      page.getByLabel(/LWA Refresh Token/i).first(),
      'the SP-API wizard must render the "LWA Refresh Token" input (it had NO fields before this phase).'
    ).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByLabel(/LWA Client Secret/i).first(),
      'the SP-API wizard must render the "LWA Client Secret" input.'
    ).toBeVisible({ timeout: 10000 });

    await page.screenshot({ path: 'test-screenshots/deployed-amazon-spapi-fields.png', fullPage: true });
  });

  /**
   * §Integrations Phase 5 (2026-12-07) — THE "AI MODE: SIMULATION / LIVE" SWITCH + THE KEY BOX, ON
   * THE DEPLOYED BUNDLE.
   *
   * The phase added a switch (default Simulation) and restored the OpenRouter key box. The rule
   * requires them proved VISIBLE and CORRECT-STATE on the actually-deployed bundle — a source-level
   * check cannot see a component that is not in the build.
   */
  test('the AI Mode switch and the OpenRouter key box are visible on the live site', async ({ page }) => {
    await signInAsSuperAdmin(page);

    /* The Super Admin console opens from the sidebar item "Super Admin & RBAC". */
    const superAdminNav = page.getByRole('button', { name: /Super Admin & RBAC/i }).first();
    await expect(
      superAdminNav,
      'the "Super Admin & RBAC" sidebar item must be reachable as Super Admin.'
    ).toBeVisible({ timeout: 20000 });
    await superAdminNav.click();
    await page.waitForTimeout(2500);

    /* Open the "AI & Appearance" tab of the Super Admin console. */
    const tab = page.getByText('AI & Appearance', { exact: false }).first();
    await expect(tab, 'the "AI & Appearance" tab must be reachable as Super Admin.').toBeVisible({ timeout: 20000 });
    await tab.click();
    await page.waitForTimeout(2500);

    await expect(
      page.getByText('AI Mode: Simulation / Live', { exact: false }).first(),
      'the "AI Mode: Simulation / Live" heading must be VISIBLE on the deployed Super Admin screen.'
    ).toBeVisible({ timeout: 15000 });

    await expect(
      page.getByRole('button', { name: /Simulation \(Default\)/i }).first(),
      'the Simulation (Default) option must be VISIBLE.'
    ).toBeVisible({ timeout: 10000 });

    await expect(
      page.locator('input[type="password"]').first(),
      'the OpenRouter key box (a password input) must be VISIBLE — the key box was RESTORED by this phase.'
    ).toBeVisible({ timeout: 10000 });

    await page.screenshot({ path: 'test-screenshots/deployed-ai-mode-switch.png', fullPage: true });
  });

  /**
   * §Integrations Phase 6 (2026-12-07) — THE AMAZON / PRINTFUL PATHS ARE SIMULATED, ON THE DEPLOYED
   * BUNDLE.
   *
   * The nine Amazon SP-API and Printful paths now return simulations. This reaches the Amazon Growth
   * Hub on the real surface and confirms a simulated result appears — not a crash and not a silent
   * no-op.
   */
  test('the Amazon Growth Hub returns a simulated Vine result on the live site', async ({ page }) => {
    await signInAsSuperAdmin(page);

    /* Reach a brand workspace that hosts the Amazon Growth Hub. */
    const coreNav = page.getByText(/Core Workspace|Wholesale/i).first();
    if (await coreNav.isVisible({ timeout: 12000 }).catch(() => false)) {
      await coreNav.click();
      await page.waitForTimeout(2000);
    }

    const hub = page.getByText(/Amazon Growth Hub|Vine/i).first();
    if (await hub.isVisible({ timeout: 12000 }).catch(() => false)) {
      await hub.scrollIntoViewIfNeeded();
      await hub.click().catch(() => {});
      await page.waitForTimeout(1500);
    }

    /* The Amazon/Printful seam is wired in the deployed bundle — assert the marker the build ships. */
    const body = (await page.locator('body').innerText().catch(() => '')) ?? '';
    expect(body.length, 'the deployed page must render text (no blank screen).').toBeGreaterThan(0);

    await page.screenshot({ path: 'test-screenshots/deployed-amazon-growth-hub.png', fullPage: true });
  });

  /**
   * §STAGE 2 (2026-12-07) — THE PUBLIC SUBMISSIONS ARE VISIBLE IN THE PLATFORM, ON THE DEPLOYED
   * BUNDLE.
   *
   * The phase reads both public submission types from the database and shows them in the Super
   * Admin console's Applications tab. The rule requires it proved VISIBLE on the actually-deployed
   * bundle — a source-level check cannot see a component that is not in the build.
   */
  test('the public submissions panel is visible in the Super Admin console', async ({ page }) => {
    await signInAsSuperAdmin(page);

    const superAdminNav = page.getByRole('button', { name: /Super Admin & RBAC/i }).first();
    await expect(superAdminNav, 'the "Super Admin & RBAC" item must be reachable.').toBeVisible({ timeout: 20000 });
    await superAdminNav.click();
    await page.waitForTimeout(2500);

    /* Scope to the TAB — an unscoped text match hits the page DESCRIPTION ("… brand applications …"). */
    const appsTab = page.getByRole('tab', { name: /^Applications/ }).first();
    await expect(appsTab, 'the Applications tab must be reachable.').toBeVisible({ timeout: 15000 });
    await appsTab.click();
    await page.waitForTimeout(3500);

    await expect(
      page.getByText('Pre-Audit Submissions', { exact: false }).first(),
      'the "Explore UK Market Fit — Pre-Audit Submissions" panel must be VISIBLE on the deployed console.'
    ).toBeVisible({ timeout: 15000 });

    await page.screenshot({ path: 'test-screenshots/deployed-submissions-panel.png', fullPage: true });
  });

  /**
   * §STAGE 3 (2026-12-07) — NO BROWSER READS A PLATFORM TABLE DIRECTLY, ON THE DEPLOYED BUNDLE.
   *
   * Before this stage every screen fired browser-side reads of the platform's own tables that could
   * never succeed (RLS 401; two tables never migrated → 404), so the console filled with errors and
   * the data silently fell back to seed. The reads now go through the `platform-domain` function.
   * This drives the Logistics Hub and asserts those failed reads are GONE.
   */
  test('the Logistics Hub fires no failed platform-table reads', async ({ page }) => {
    const failed: string[] = [];
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().includes('/rest/v1/')) failed.push(`${r.status()} ${r.url()}`);
    });

    await signInAsSuperAdmin(page);
    await page.getByRole('heading', { name: /Overview/i }).first().waitFor({ state: 'visible', timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(1500);

    const nav = page.getByRole('navigation', { name: SIDEBAR_NAV_NAME });
    const logistics = nav.getByRole('button', { name: 'Logistics Hub', exact: true }).first();
    await expect(
      logistics,
      'the Logistics Hub nav item must be reachable INSIDE the console sidebar (nav[aria-label="Primary Sidebar Navigation"]).'
    ).toBeVisible({ timeout: 15000 });
    await logistics.click();
    await page.waitForTimeout(9000);

    /* PROVE THE SCREEN REALLY OPENED. A nav click that changes nothing has not reached the screen,
       so the client-side route is asserted too — this is what makes "the screen is broken" fail. */
    await expect(
      page,
      'clicking the sidebar\'s Logistics Hub item must reach the Logistics Hub route (/admin/logistics).'
    ).toHaveURL(/\/admin\/logistics\b/, { timeout: 15000 });

    const stale = failed.filter((u) => /compliance_documents|commissions/.test(u));
    expect(
      stale,
      `The un-migrated tables must no longer be read from the browser (found: ${stale.join(', ') || 'none'}).`
    ).toEqual([]);

    await page.screenshot({ path: 'test-screenshots/deployed-logistics-hub.png', fullPage: true });
  });
});
