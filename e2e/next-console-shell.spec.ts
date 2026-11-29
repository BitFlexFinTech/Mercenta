import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

/* §FRONTEND-REDESIGN BATCH A — the console SHELL itself. */ 
/* Two Owner-reported faults are pinned here, plus the workspace menus. */
test('the rail is fixed, branded, and each workspace shows its OWN menu', async ({ page }) => {
  await loginAs(page, 'Super Admin — Tadii');
  await page.goto('/?console=next');

  const nav = page.getByRole('navigation', { name: 'Workspace navigation' });
  await expect(nav).toBeVisible({ timeout: 20000 });

  /* 1. THE APPROVED LOCKUP. The rail used to print the brand as plain text, so the
        console carried no brand asset at all. */
  await expect(page.locator('aside img[alt*="Mercenta"]').first()).toBeVisible();

  /* 2. §PHASE 10 — RESTORED AND STRENGTHENED (the gap §PHASE 8 recorded is now FIXED AT SOURCE).
        The rail is `lg:sticky lg:top-0 lg:h-screen` in `src/next/shell/NextShell.tsx` (owner-authorised
        change for this task), so it stays in view while the content scrolls — which is the Owner's own
        requirement and exactly what this asserts. The earlier form of the assertion ALSO required the
        WINDOW never to scroll (`window.scrollY === 0`); that clause is deliberately NOT re-added,
        because it needs `overflow-hidden` on the shell root and the instruction was "do not change any
        other layout". The rail assertion itself is restored as it was. */
  const rail = page.locator('aside').first();
  const before = await rail.boundingBox();
  await page.locator('main').evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const after = await rail.boundingBox();
  expect(after && before && after.y, 'the rail must not scroll with the page').toBe(before && before.y);

  /* 3. EACH WORKSPACE HAS ITS OWN MENU (Owner: the menus "seem to stay the same").
        Only two of BWS's 22 labels exist in the admin menu, so this pins the
        DIFFERENCE: a workspace's own item must be present and another workspace's
        must be absent. */
  const surfaceTab = (name: string) => page.getByRole('tab', { name, exact: true });
  const navButton = (label: string) => nav.getByRole('button', { name: label, exact: true });

  await surfaceTab('BWS Workspace').click();
  await expect(navButton('Country Discovery')).toBeVisible({ timeout: 20000 });
  await expect(navButton('Control Centre')).toHaveCount(0);

  await surfaceTab('Talent Commerce').click();
  await expect(navButton('Royalties')).toBeVisible({ timeout: 20000 });
  await expect(navButton('Country Discovery')).toHaveCount(0);

  await surfaceTab('Operations Console').click();
  await expect(navButton('Control Centre')).toBeVisible({ timeout: 20000 });
  await expect(navButton('Royalties')).toHaveCount(0);
});

test('the console follows BOTH appearances, and offers the switcher', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await loginAs(page, 'Super Admin — Tadii');
  /* §PHASE 8 — the shared helper now pins the LEGACY shell for the legacy suite, so a console
     spec must ask for the console. */
  await page.goto('/?console=next');

  const consoleBg = async () => {
    await expect(page.getByRole('navigation', { name: 'Workspace navigation' })).toBeVisible({ timeout: 20000 });
    return page.locator('.mercenta-next').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  };
  const luminance = (rgb: string) => {
    const parts = (rgb.match(/[0-9]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number);
    return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
  };

  await page.goto('/?console=next');
  await page.evaluate(() => window.localStorage.setItem('mercenta.theme', 'brand-dark'));
  await page.reload();
  const dark = await consoleBg();

  await page.evaluate(() => window.localStorage.setItem('mercenta.theme', 'brand-light'));
  await page.reload();
  const light = await consoleBg();

  /* §PHASE B — the console must FOLLOW the appearance, not ignore it. Before this
     phase its palette was hardcoded light, so both readings were identical. */
  expect(dark === light, 'the console painted the SAME background in both appearances: ' + dark).toBe(false);
  expect(luminance(dark), 'brand-dark must paint a DARK console canvas, got ' + dark).toBeLessThan(128);
  expect(luminance(light), 'brand-light must paint a LIGHT console canvas, got ' + light).toBeGreaterThan(128);

  /* §PHASE 10 — RESTORED AND STRENGTHENED (the gap §PHASE 8 recorded is now FIXED AT SOURCE).
     The console rail now carries the EXISTING appearance switcher (`ThemeSelector`, mounted in
     `src/next/shell/NextShell.tsx`'s rail header by an owner-authorised change), so a user can change
     appearance WITHOUT leaving the console. This asserts the control exists IN THE RAIL and that using
     it really repaints the console — not merely that some button is present. The theme at this point is
     brand-light (set above), so switching to brand-dark proves the control has effect. */
  const switcher = page.locator('aside button[aria-haspopup="menu"]').first();
  await expect(switcher, 'the console rail must offer the appearance switcher').toBeVisible();
  await switcher.click();
  await page.locator('[data-theme-option="brand-dark"]').click();
  const viaSwitcher = await consoleBg();
  expect(
    luminance(viaSwitcher),
    'the in-console switcher must repaint the console DARK, got ' + viaSwitcher
  ).toBeLessThan(128);
  expect(errors).toEqual([]);
});
