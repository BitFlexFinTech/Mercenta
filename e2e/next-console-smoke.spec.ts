/**
 * §PHASE A4 (2026-11-30) — ABSENCE GUARD: THE CONSOLE IS GONE.
 *
 * WHAT THIS WAS. The new-console smoke proved in a real browser that a session
 * reached `src/next/` and its shell, and that the adopted console was the DEFAULT
 * entry for a signed-in session (`src/App.tsx → readConsoleMode()`).
 *
 * WHY IT IS NOW AN ABSENCE GUARD (rule 08 — an assertion about a REMOVED thing is
 * rewritten into a guard that the thing is GONE, never deleted). §PHASE A4 strips
 * this store to the SHOP-FRONT (`BitFlexFinTech/Mercenta` → `mercenta.co.uk`);
 * the console lives in the platform store `BitFlexFinTech/mercenta-frontend-v1`,
 * where its own smoke/lands-tests remain authoritative.
 *
 * WHAT IT STILL PROVES (in a real browser, never vacuous):
 *   N1  a signed-in admin lands in the LEGACY admin shell (the shell that remains),
 *       not a console — proven by the legacy rail being visible;
 *   N2  none of the console's unmistakable surfaces is rendered anywhere
 *       (`mercenta-next`, the workspace navigation rail, the console page header);
 *   N3  the console source root is absent on disk (a static check inside the spec);
 *   N4  no uncaught page error occurred while proving the above.
 *
 * A re-introduced console surface fails N2 loudly, and the console root's absence
 * is additionally pinned by `validate-dev-port-guard` D20, the
 * `validate-console-*` gates and `validate-visual-acceptance` console-absence.
 */
import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

test('§PHASE A4 — the console is gone: a signed-in session lands in the legacy shell', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await loginAs(page, 'Super Admin — Tadii');
  /* The legacy Admin shell is the shell that remains after the console's removal:
     its rail (`nav[aria-label="Primary"]`) must be the one that appears. */
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible({ timeout: 20000 });

  /* N2 — none of the console's unmistakable surfaces may render. */
  await expect(page.locator('.mercenta-next')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Workspace navigation' })).toHaveCount(0);
  await expect(page.getByText(/open new console/i).first()).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('§PHASE A4 — the console source root is gone from this store', async () => {
  /* A static absence pin inside the browser spec (rule 08): re-introducing
     src/next anywhere fails here as loudly as a resumed screen would. */
  const { existsSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
  expect(existsSync(join(root, 'src/next'))).toBe(false);
  expect(existsSync(join(root, 'src/next/navConfig.ts'))).toBe(false);
});