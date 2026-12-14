/**
 * TEMPORARY VERIFICATION CONFIG (deleted after use) — R45: prove the reload fix WITHOUT a release.
 *
 * The app is served LOCALLY, but the browser is told its hostname is `app.mercenta.co.uk`
 * (`--host-resolver-rules`). That matters: the app chooses its environment mode from the ADDRESS
 * (`environmentModeForHost`), so only under the real address does it run in `live` mode against the
 * app Supabase project — exactly the conditions the defect was found under.
 */
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /local-app-.*\.spec\.ts$/,
  timeout: 180_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://app.mercenta.co.uk:5199',
    headless: true,
    launchOptions: {
      args: ['--host-resolver-rules=MAP app.mercenta.co.uk 127.0.0.1'],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
