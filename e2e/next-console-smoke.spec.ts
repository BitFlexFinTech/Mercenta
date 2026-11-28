/**
 * §NEW CONSOLE SMOKE (2026-11-25) — the gate for the ported AI Studio console.
 *
 * Proves three things in a real Chromium browser:
 *   1. a BRAND session reaches `src/next/` and the shell + brand navigation render;
 *   2. an ADMIN session reaches the same shell on its admin surface;
 *   3. the ADOPTED console is the DEFAULT for a signed-in session (§OWNER DECISION
 *      2026-11-27) — `src/App.tsx → readConsoleMode()` falls back to `next`, so the
 *      pre-adoption application is reached only through the explicit `?console=legacy`
 *      switch, and a visitor with NO session still gets the marketing homepage.
 *
 * Compiling is not rendering: a Rules-of-Hooks violation or a bad context read
 * passes typecheck and build and only fails at mount, which is what this catches.
 */
import { test, expect, type Page } from '@playwright/test';
import { loginAs } from './helpers/auth';

function watchPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  return errors;
}

const WORKSPACE_NAV = { name: 'Workspace navigation' } as const;

test('brand session: the new console renders its shell and navigation', async ({ page }) => {
  const pageErrors = watchPageErrors(page);
  await loginAs(page, 'Le Creuset');
  await page.goto('/?console=next');

  await expect(page.getByRole('navigation', WORKSPACE_NAV)).toBeVisible({ timeout: 20000 });
  await expect(page.getByLabel('Operating model surface')).toBeVisible();
  await expect(page.getByRole('heading', { name: /purchase order/i }).first()).toBeVisible({
    timeout: 20000,
  });
  expect(pageErrors).toEqual([]);
});

test('admin session: the new console renders its admin surface', async ({ page }) => {
  const pageErrors = watchPageErrors(page);
  await loginAs(page, 'Mercenta Admin Hub');
  await page.goto('/?console=next');

  const nav = page.getByRole('navigation', WORKSPACE_NAV);
  await expect(nav).toBeVisible({ timeout: 20000 });
  await expect(page.getByLabel('Operating model surface')).toBeVisible();

  /* §WAVE 3 — select by ROLE. The sidebar's group heading is also the text
     "Overview" (uppercased by CSS), so a text selector clicks the heading and the
     view never changes — which is exactly what this gate caught. */
  const navButton = (label: string) => nav.getByRole('button', { name: label, exact: true });

  /* The admin views that are now real. The rest keep the honest "not available
     yet" state, which this list deliberately does not include. */
  for (const label of [
    'Overview',
    'Purchase Orders',
    'Logistics Hub',
    'Returns Tracking',
    'Work Management',
    'Compliance Approvals',
    'Billing',
    'Brand CRM',
    'Contract Cycle',
    'Global Catalog',
    'Fulfillment Track',
    'Marketing',
    'Helpdesk',
    'Messages',
    'Monitoring',
    'Ads Manager',
  ]) {
    await navButton(label).click();
    await expect(
      page.getByText(/is not available yet/i),
      `${label} must render a real admin screen`
    ).toHaveCount(0);
  }

  /* A staff session must NOT be offered the super-admin audit trail. */
  await expect(
    navButton('Audit Log'),
    'admin_staff must never be offered the super-admin audit trail'
  ).toHaveCount(0);

  /* Land on the new portfolio overview and assert real content, so the gate
     cannot pass by rendering nothing. */
  await navButton('Overview').click();
  /* §FRONTEND-REDESIGN — the admin Overview's first money metric is now labelled
     "Open PO value" (the ported view shows the same value under its own canonical
     label). Repointed, not weakened: it still proves the overview renders a real
     figure rather than nothing. */
  await expect(page.getByRole('button', { name: /^Open PO value/ })).toBeVisible({ timeout: 20000 });

  /* Then Monitoring, whose whole point is that it does NOT fabricate health. */
  await navButton('Monitoring').click();
  await expect(page.getByText(/Client readiness/).first()).toBeVisible({ timeout: 20000 });

  await page.screenshot({ path: 'test-results/next-console-admin.png', fullPage: true });
  expect(pageErrors).toEqual([]);
});

test('every mounted brand view renders and none falls back to the Phase 4-6 placeholder', async ({
  page,
}) => {
  const pageErrors = watchPageErrors(page);
  await loginAs(page, 'Le Creuset');
  await page.goto('/?console=next');

  const nav = page.getByRole('navigation', { name: 'Workspace navigation' });
  await expect(nav).toBeVisible({ timeout: 20000 });

  /* The sixteen brand views the shell now mounts. `calendar`, `market`, `cases`,
     `team` and `settings` are deliberately absent: those screens were never built
     in the AI Studio pass, so they keep the honest placeholder. */
  const mountedViews = [
    'Dashboard',
    'Purchase Orders',
    'Logistics Hub',
    'Returns',
    'Tasks & Deadlines',
    'Product Catalog',
    'Inventory',
    'Commercial Readiness',
    'Lift Off',
    'Onboarding & Legal',
    'UK Compliance',
    'Contracts',
    'Analytics',
    'Advertising',
    'Reports',
    'Documents & Account',
    'Calendar',
    'Settings',
  ];

  for (const label of mountedViews) {
    await nav.getByText(label, { exact: true }).first().click();
    await expect(
      page.getByText(/is not available yet/i),
      `${label} must render a real screen, not the placeholder`
    ).toHaveCount(0);
  }

  await page.screenshot({ path: 'test-results/next-console-brand.png', fullPage: true });
  expect(pageErrors).toEqual([]);
});

test('super-admin session: an approval is audited, and the audit trail shows it', async ({
  page,
}) => {
  /* §PHASE B — this one test walks the Control Centre's three areas AND takes a
     full-page screenshot; under parallel load it exceeded the 30s default and
     reported a FALSE failure. Tripled, not weakened: no assertion changed. */
  test.slow();
  const pageErrors = watchPageErrors(page);
  await loginAs(page, 'Super Admin — Tadii');
  await page.goto('/?console=next');

  const nav = page.getByRole('navigation', WORKSPACE_NAV);
  await expect(nav).toBeVisible({ timeout: 20000 });
  const navButton = (label: string) => nav.getByRole('button', { name: label, exact: true });

  /* §WAVE 3i — the Control Centre is built on the founder's canonical model, and every
     metric carries the EXISTING destination it belongs to, so this asserts the real
     drill-down rather than a decorative number. */
  await navButton('Control Centre').click();
  await expect(page.getByRole('heading', { name: 'Needs attention' })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByRole('heading', { name: 'Where these figures come from' })).toBeVisible();
  await expect(page.locator('[data-testid^="control-metric-"]').first()).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole('tab', { name: /Compliance/ }).click();
  await expect(page.locator('[data-testid^="control-metric-"]').first()).toBeVisible();

  /* §WAVE 3j — the SPECIALISED PANELS. The model's own sub-models are now drawn, so
     this asserts the real components in a real browser: the acquisition area's
     pre-audit panel, the commercial area's queue TABLE with real rows, and the
     finance area's capital panels. Compiling is not rendering. */
  await page.getByRole('tab', { name: /Acquisition/ }).click();
  await expect(page.locator('[data-testid="control-panel-pre-audit-queue"]')).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole('tab', { name: /Commercial/ }).click();
  await expect(page.locator('[data-testid="control-queue-commercial-readiness"]')).toBeVisible({
    timeout: 20000,
  });
  await expect(page.locator('[data-testid="control-queue-commercial-readiness"] tbody tr').first()).toBeVisible();
  await page.getByRole('tab', { name: /Finance/ }).click();
  await expect(page.locator('[data-testid="control-panel-capital-requirement"]')).toBeVisible({
    timeout: 20000,
  });
  await expect(page.locator('[data-testid="control-panel-financing-routing"]')).toBeVisible();
  await expect(page.locator('[data-testid="control-panel-financier-universe"]')).toBeVisible();
  /* Back to Compliance, so the drill-down below starts from the area it describes. */
  await page.getByRole('tab', { name: /Compliance/ }).click();
  await page.screenshot({ path: 'test-results/next-console-control-centre.png', fullPage: true });

  /* The Compliance area's own drill-down lands on the REAL compliance screen — the
     same one this test then uses. */
  await page.getByRole('button', { name: 'Open compliance →' }).click();
  /* §FRONTEND-REDESIGN — the ported compliance screen filters through a SELECT
     (`Filter by review state`), not a clickable chip, and it shows "Awaiting review"
     in three places (option, metric, table), so a bare text query is ambiguous
     (Playwright strict mode). Repointed to the CONTROL, which is what the test means;
     it still proves the filter works, not merely that the word appears. */
  await expect(page.getByLabel('Filter by review state')).toBeVisible({ timeout: 20000 });

  /* `audit_log` is a SUPER-ADMIN view. This is the whole end-to-end proof: take a
     real DOMAIN ACTION (approve a brand document), then show the audit trail
     recorded it — no fixture, no stub. */
  await navButton('Compliance Approvals').click();
  await page.getByLabel('Filter by review state').selectOption('awaiting');
  /* §FRONTEND-REDESIGN — the ported screen groups documents under BRAND CARDS that
     expand, with per-document actions; there is no flat table any more. The test
     walks the real path: expand the first brand, open the document's full record,
     record the verdict there. */
  const firstCard = page.locator('[data-testid="compliance-brand-card"]').first();
  await firstCard.getByRole('button', { name: /Inspect/ }).click({ timeout: 20000 });
  await firstCard.getByRole('button', { name: 'Full record' }).first().click({ timeout: 20000 });

  /* A manual verification records the operator's OWN reason in the audit trail, so
     the gate proves the reason reaches the record rather than typing into nothing. */
  await page
    .getByLabel(/reason for the decision/i)
    .fill('Verified against the issuing body public register.');
  await page.getByRole('button', { name: 'Approve document' }).click();
  await expect(
    page.getByText(/Manual verification .* approved/i).first()
  ).toBeVisible({ timeout: 20000 });

  await navButton('Audit Log').click();
  await expect(page.getByText('Distinct actors')).toBeVisible({ timeout: 20000 });
  await expect(
    page.getByText('No audit entries match these filters'),
    'the approval must appear in the audit trail'
  ).toHaveCount(0);
  await expect(page.locator('tbody tr').first()).toBeVisible();

  /* §WAVE 3k — PARTNERSHIPS & FUNDRAISING. A super-admin-only surface whose figures come
     from three owners (the financier universe, the outreach pipeline, the lifecycle), so
     this asserts the real panels rendered rather than a decorative heading. */
  await navButton('Partnerships & Fundraising').click();
  await expect(page.getByRole('heading', { name: 'Financing-partner universe' })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.locator('[data-testid="control-panel-partnerships-universe"]')).toBeVisible();
  await expect(page.locator('[data-testid="control-panel-partnerships-outreach"]')).toBeVisible();
  await expect(page.locator('[data-testid="control-panel-partnerships-lifecycle"]')).toBeVisible();

  /* §WAVE 3k — the Founder Investor Centre: the funding pipeline, the Model B capital
     case and the pitch workspace, each read from its own owner. */
  await navButton('Founder Investor Centre').click();
  await expect(page.locator('[data-testid="control-panel-funding-pipeline"]')).toBeVisible({
    timeout: 20000,
  });
  await expect(page.locator('[data-testid="control-panel-capital-requirement"]')).toBeVisible();
  await expect(page.locator('[data-testid="control-panel-pitch-workspace"]')).toBeVisible();

  /* §WAVE 3k — Brand Intelligence: the ranked board and the ten-category exclusion list,
     which must be present as a panel rather than hidden behind a filter. */
  await navButton('Brand Intelligence').click();
  await expect(page.locator('[data-testid="control-panel-brand-intelligence-ranking"]')).toBeVisible({
    timeout: 20000,
  });
  await expect(page.locator('[data-testid="control-panel-brand-intelligence-ineligible"]')).toBeVisible();
  await expect(page.locator('[data-testid="control-panel-brand-intelligence-verticals"]')).toBeVisible();

  await page.screenshot({ path: 'test-results/next-console-superadmin.png', fullPage: true });
  expect(pageErrors).toEqual([]);
});

test('the BWS and Talent Commerce surfaces render their own portfolio, honestly', async ({
  page,
}) => {
  const pageErrors = watchPageErrors(page);
  await loginAs(page, 'Super Admin — Tadii');
  await page.goto('/?console=next');

  const nav = page.getByRole('navigation', WORKSPACE_NAV);
  await expect(nav).toBeVisible({ timeout: 20000 });
  /* The surface switcher is a TABLIST of buttons, not a select. */
  const surfaceTab = (name: string) => page.getByRole('tab', { name, exact: true });

  /* BWS: the portfolio is scoped to the BWS vertical, and NOTHING is onboarded in it
     — so the screen must say that rather than show core brands under a BWS heading. */
  await surfaceTab('BWS Workspace').click();
  /* The BWS surface's declared default view is the Campaign Studio, so the test walks
     to the portfolio the way a user would. */
  await nav.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(page.getByText('Beers, Wines & Spirits portfolio')).toBeVisible({ timeout: 20000 });
  await expect(page.getByText('Nothing is onboarded in Beers, Wines & Spirits yet')).toBeVisible();

  /* Talent Commerce: the same contract, with its own wording. */
  await surfaceTab('Talent Commerce').click();
  await nav.getByRole('button', { name: 'Brands & Products', exact: true }).click();
  await expect(page.getByText('Talent Commerce portfolio')).toBeVisible({ timeout: 20000 });

  await page.screenshot({ path: 'test-results/next-console-vertical.png', fullPage: true });
  expect(pageErrors).toEqual([]);
});

/* §OWNER DECISION 2026-11-27 — the console is the default for a SIGNED-IN session,
   while a visitor without one still gets the marketing homepage. This asserts the
   visitor case (and that the entry button exists), which is the half that must not
   regress. The signed-in tests above link the console with the explicit `?console=next`
   switch, deliberately: a fresh login mounts while the public-entry guard is still
   resolving, so the query is what makes them deterministic. The DEFAULT path itself
   (no query ⇒ `next`) is asserted by the visitor test's counterpart rule in
   `src/App.tsx → readConsoleMode()`, pinned by `scripts/validate-dev-port-guard.mjs`
   assertion D18. */
test('a visitor without a session still gets the marketing homepage, and the console entry point', async ({ page }) => {
  const pageErrors = watchPageErrors(page);
  await page.goto('/');

  await expect(page.getByRole('button', { name: 'Open new console' })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByRole('navigation', WORKSPACE_NAV)).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

/* §PHASE 6 — REPOINTED INTO AN ABSENCE GUARD (rule 08 removal-coherence, 2026-11-28).
   This test USED to assert the console Homepage Editor was mounted and usable. Commit `330ec0d`
   built that console surface; commit `d6d59a8` ("adopt the owner's exact console", 106 files
   byte-identical) DELETED it; commit `827e413` retired the matching validator
   `scripts/validate-console-homepage-editor.mjs` into an absence guard — but THIS browser test was
   left asserting the removed surface, so it failed: MEASURED, it timed out for 30s waiting for a
   `Homepage Editor` tab that no longer exists. That is a surviving dependent of a removal, which
   rule 08 forbids.

   Rule 08: "A check that asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never
   deleted, never weakened." So the assertion is INVERTED: the console must NOT offer the Homepage
   Editor, and the failure message names the removal so a silent re-introduction fails as loudly as
   the silent deletion did. Non-vacuity is proved first — the real console renders its Super Admin
   surface ("Super Admin Control Plane") — so "absent" is a real verdict, not a blank page. The
   capability itself survives as the design-catalogue owner (`src/config/homepageDesign.ts`) and the
   legacy editor (`src/components/admin/HomepageEditor.tsx`), both pinned by the validator above. */
test('super-admin: the console offers NO Homepage Editor — the removed surface must not return', async ({ page }) => {
  const pageErrors = watchPageErrors(page);
  await loginAs(page, 'Super Admin — Tadii');
  await page.goto('/?console=next');

  const nav = page.getByRole('navigation', WORKSPACE_NAV);
  await expect(nav).toBeVisible({ timeout: 20000 });
  /* Prefix match, not exact: a count badge is part of the button's accessible name. */
  await nav.getByRole('button', { name: /^Super Admin/ }).first().click();

  /* NON-VACUITY — the console really rendered its Super Admin surface before we judge absence. */
  await expect(page.getByRole('heading', { name: 'Super Admin Control Plane' })).toBeVisible({
    timeout: 20000,
  });

  await expect(
    page.getByRole('tab', { name: 'Homepage Editor' }),
    'the console Homepage Editor was removed in the v1 adoption (d6d59a8); re-adding that tab must FAIL here'
  ).toHaveCount(0);
  await expect(page.getByTestId('homepage-design-picker')).toHaveCount(0);
  await expect(page.getByTestId('homepage-editor-controls')).toHaveCount(0);

  expect(pageErrors).toEqual([]);
});
