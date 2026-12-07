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

/** Reach the console as Super Admin. */
async function signInAsSuperAdmin(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');

  /* The deployed entry is the demo-card picker. The Super Admin card is the one the
     product offers for this role — clicking it is the real sign-in path. */
  const superAdminCard = page
    .getByRole('button', { name: /Super Admin — Unified Platform/i })
    .first();
  if (await superAdminCard.isVisible({ timeout: 20000 }).catch(() => false)) {
    await superAdminCard.click();
    await page.waitForTimeout(2500);
  }

  /* If the console's actor switcher is present, make certain of the role. */
  const actor = page.getByLabel('Switch demo role or brand');
  if (await actor.isVisible({ timeout: 8000 }).catch(() => false)) {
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
});
