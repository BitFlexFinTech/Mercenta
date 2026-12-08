/**
 * §UI-PHASE CLICK-THROUGH — STAGE 4 (ONE SHARED WORKSPACE SHELL), DEPLOYED BUNDLE.
 *
 * Required by `.clinerules/ui-phase-clickthrough-verification.md`: a phase that touches the UI is
 * NOT COMPLETE until a Playwright/Chromium click-through has confirmed, on the **actually-deployed
 * bundle**, that the elements are VISIBLE, FUNCTIONAL and showing the CORRECT STATE.
 *
 * WHY THIS SPEC EXISTS. Stage 4 replaced five hand-written copies of the workspace layout with ONE
 * shared component (`src/components/layout/WorkspaceShell.tsx`), rendered by all three channels:
 * Core, BWS and Talent. Every source-level check passed — `typecheck`, `validate:all` 18/18, a clean
 * `vite build` — and **none of that proves a single pixel of it reached the built bundle**. The
 * 2026-12-07 incident is exactly this class: a feature was wired into a file that was not in the
 * bundle, so it was invisible to the user while every check stayed green.
 *
 * So this spec opens the LIVE site, signs into EACH of the three channels, and proves the shared
 * shell is really there: the navigation rail, the header, the channel's own menu (Stage 4 moved no
 * menu item) and a non-empty content area — with ZERO console or page errors.
 *
 * It runs against `baseURL` from `playwright.deployed.config.ts` (the live host); that config has no
 * `webServer` block, so this cannot accidentally test a local build.
 */
import { test, expect, type Page } from '@playwright/test';

interface Channel {
  readonly name: string;
  /** The demo card that signs in to this channel. */
  readonly login: RegExp;
  /** A menu item that proves THIS channel's own menu still exists. */
  readonly navItem: RegExp;
}

const CHANNELS: Channel[] = [
  { name: 'Core', login: /Unified Platform/i, navItem: /Core Control Centre/i },
  { name: 'BWS', login: /BWS Ops Studio/i, navItem: /Brand Discovery/i },
  { name: 'Talent', login: /Talent Ops Studio/i, navItem: /Agency Portfolio & Roster|Talent Directory/i },
];

async function enterChannel(page: Page, channel: Channel): Promise<void> {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  const button = page.getByRole('button', { name: channel.login }).first();
  await expect(button, `the ${channel.name} sign-in card must be offered`).toBeVisible({ timeout: 25_000 });
  await button.click();
  await page.waitForTimeout(3000);
}

for (const channel of CHANNELS) {
  test.describe(`deployed: the ${channel.name} channel renders the SHARED workspace shell`, () => {
    test('rail + header + its own menu + content, with no console errors', async ({ page }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
      });
      page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));

      await enterChannel(page, channel);

      /* A crash IS the finding — report it with the real detail rather than failing a locator wait. */
      const boundary = page.getByRole('heading', { name: /something went wrong/i });
      if (await boundary.isVisible({ timeout: 5000 }).catch(() => false)) {
        const body = ((await page.locator('body').innerText().catch(() => '')) ?? '').slice(0, 1200);
        throw new Error(
          `THE DEPLOYED APP THREW AN ERROR BOUNDARY on the ${channel.name} channel.\n` +
            `pageerrors: ${pageErrors.join(' | ') || '(none)'}\n` +
            `console errors: ${consoleErrors.join(' | ') || '(none)'}\n` +
            `visible text: ${body}`
        );
      }

      /* 1. THE SHARED RAIL — WorkspaceShell renders `Sidebar`. */
      await expect(page.locator('aside').first(), 'the shared navigation rail must render').toBeVisible({
        timeout: 20_000,
      });
      await expect(
        page.locator('nav[aria-label="Primary Sidebar Navigation"]').first(),
        'the shared rail must expose its navigation'
      ).toBeVisible({ timeout: 10_000 });

      /* 2. THE SHARED HEADER — WorkspaceShell renders `TopBar`. */
      await expect(page.locator('header').first(), 'the shared header must render').toBeVisible({
        timeout: 10_000,
      });

      /* 3. THIS CHANNEL'S OWN MENU IS UNCHANGED — Stage 4 moved no menu item. */
      await expect(
        page.getByRole('button', { name: channel.navItem }).first(),
        `the ${channel.name} menu must still contain ${channel.navItem}`
      ).toBeVisible({ timeout: 10_000 });

      /* 4. THE CONTENT AREA ACTUALLY RENDERED SOMETHING. */
      const main = page.locator('main').first();
      await expect(main, 'the content area must render').toBeVisible({ timeout: 10_000 });
      const text = ((await main.innerText().catch(() => '')) ?? '').trim();
      expect(text.length, 'the content area must not be empty').toBeGreaterThan(40);

      /* 5. NOTHING THREW. */
      expect(pageErrors, `page errors on ${channel.name}`).toEqual([]);
      expect(consoleErrors, `console errors on ${channel.name}`).toEqual([]);
    });
  });
}
