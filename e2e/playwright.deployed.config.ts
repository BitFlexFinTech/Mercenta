/**
 * §UI-PHASE CLICK-THROUGH (2026-12-07) — THE DEPLOYED-BUNDLE CONFIG.
 *
 * `.clinerules/ui-phase-clickthrough-verification.md` requires every UI phase to be
 * verified by a Playwright/Chromium click-through against **the actually-deployed
 * bundle**, not against source and not against a local dev server.
 *
 * This config exists so that is what happens BY CONSTRUCTION:
 *   · `baseURL` is the LIVE host, so a relative `page.goto('/')` cannot reach a local build;
 *   · there is NO `webServer` block, so Playwright can never start one for this run.
 *
 * Run it with:
 *   npx playwright test --config=e2e/playwright.deployed.config.ts
 */
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  /* Only the deployed click-through specs — never the localhost suite. */
  testMatch: /deployed-.*\.spec\.ts$/,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.DEPLOYED_BASE_URL ?? 'https://demo.mercenta.co.uk',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
