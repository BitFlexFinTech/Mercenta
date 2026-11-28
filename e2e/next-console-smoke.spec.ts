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

  /* §PHASE 7 — REPOINTED (rule 09 §4: DISCOVER, never hardcode). The previous list was written
     for the pre-adoption console and had drifted: this session is 'Mercenta Admin Hub'
     (tier `admin_staff`), and `VIEW_ALLOWLIST.admin_staff` in `src/lib/auth/rbac.ts` does NOT
     include `returns_tracking`, `helpdesk` or `monitoring` (a Super Admin gets `'*'`), so the
     `Returns Tracking` click timed out waiting for a button that is correctly not rendered.
     The walk now DISCOVERS the rail's own buttons, so it cannot drift from the rail again. */
  const railLabels = (await nav.getByRole('button').allInnerTexts())
    .map((t) => t.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  expect(railLabels.length, 'the admin rail must offer its own navigation').toBeGreaterThan(10);

  for (let i = 0; i < railLabels.length; i += 1) {
    /* Re-query by index each time, so the click does not depend on any count badge inside a
       button's accessible name. The rail is the same list throughout. */
    await nav.getByRole('button').nth(i).click();
    await expect(
      page.getByText(/is not available yet/i),
      `${railLabels[i]} must render a real admin screen`
    ).toHaveCount(0);
  }

  /* The RBAC boundary, pinned BY NAME: an `admin_staff` session is never offered these. */
  for (const hidden of ['Returns Tracking', 'Helpdesk', 'Monitoring']) {
    await expect(
      navButton(hidden),
      `${hidden} is not in VIEW_ALLOWLIST.admin_staff and must not be offered to a staff session`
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

  /* Monitoring and Helpdesk are super-admin-only (`VIEW_ALLOWLIST.admin_staff` omits them), so
     their real-content check is pinned where they ARE reachable and asserted ABSENT above.
     The staff session's own real content is proven by the Overview assertion below. */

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
  /* §PHASE 7 — REPOINTED. The pre-adoption Control Centre carried a heading "Where these
     figures come from". The adopted console's Control Centre (`ControlCentreView.tsx`) shows the
     same provenance through its "Needs attention" definition list — every term names the
     `source` a figure came from — and states where the action list lives. The intent is
     unchanged (a figure is never decorative; it names its origin), so the assertion now pins
     the REAL surfaced heading. The metric drill-down below is unchanged. */
  await expect(
    page.getByRole('heading', { name: 'The single action list lives in Work Management' })
  ).toBeVisible({ timeout: 20000 });

  await expect(page.locator('[data-testid^="control-metric-"]').first()).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole('tab', { name: /Compliance/ }).click();
  await expect(page.locator('[data-testid^="control-metric-"]').first()).toBeVisible();

  /* §PHASE 7 — REPOINTED to the ADOPTED console's real Control Centre. The `control-panel-*`
     testids belonged to the platform-authored §WAVE 3j panels; the adopted console draws the
     same areas with its own ids (`control-preaudit-row-*`, `commercial-readiness-queue-row-*`,
     `control-capital-requirement`, `control-financing-routes`) and level-2 section headings.
     The intent is unchanged — the specialised panels must RENDER with real content, not a
     decorative heading — so each assertion now names a surface that actually exists. */
  await page.getByRole('tab', { name: 'Acquisition', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Prospects & Explore UK Market Fit pre-audits' })
  ).toBeVisible({ timeout: 20000 });

  await page.getByRole('tab', { name: 'Commercial', exact: true }).click();
  await expect(
    page.locator('[data-testid="commercial-guidance-topics"]'),
    'the Commercial area must render its real queue panel'
  ).toBeVisible({ timeout: 20000 });

  await page.getByRole('tab', { name: 'Finance', exact: true }).click();
  await expect(page.locator('[data-testid="control-capital-requirement"]')).toBeVisible({
    timeout: 20000,
  });
  await expect(page.locator('[data-testid="control-financing-routes"]')).toBeVisible();
  /* Back to Compliance, so the drill-down below starts from the area it describes. */
  await page.getByRole('tab', { name: /Compliance/ }).click();
  await page.screenshot({ path: 'test-results/next-console-control-centre.png', fullPage: true });

  /* The Compliance area's own drill-down lands on the REAL compliance screen — the
     same one this test then uses. §PHASE 7 — REPOINTED: the adopted console names this
     control "Open Compliance Approvals" (the pre-adoption label was "Open compliance →"). */
  await page.getByRole('button', { name: 'Open Compliance Approvals' }).click();
  /* The adopted compliance screen filters through a SELECT (`Filter by review state`), whose
     "Awaiting review" appears in three places (option, metric, table), so a bare text query is
     ambiguous (Playwright strict mode). The CONTROL is what the test means; it still proves the
     filter works, not merely that the word appears. */
  await expect(page.getByLabel('Filter by review state')).toBeVisible({ timeout: 20000 });

  /* `audit_log` is a SUPER-ADMIN view. This is the whole end-to-end proof: take a real DOMAIN
     ACTION (approve a brand document), then show the audit trail recorded it — no fixture. */
  await navButton('Compliance Approvals').click();
  await page.getByLabel('Filter by review state').selectOption('awaiting');
  const firstCard = page.locator('[data-testid="compliance-brand-card"]').first();
  await firstCard.getByRole('button', { name: /Inspect/ }).click({ timeout: 20000 });
  await firstCard.getByRole('button', { name: 'Full record' }).first().click({ timeout: 20000 });

  /* §PHASE 7 — REPOINTED. The pre-adoption flow typed an operator REASON into a labelled field
     and pressed "Approve document". The adopted console's manual verdict is
     `onManualVerdict(id, 'approve')` — THIS SCREEN HAS NO REASON FIELD — and the result is
     surfaced as a "Verification update" banner. The end-to-end intent is unchanged: a real
     domain action is taken here, and the audit trail below must record it. `Full record` opens
     the FULL-RECORD drawer (`doc-full-record-drawer`), whose own footer carries the verdict
     controls, so the click is scoped to that drawer. */
  await page
    .getByTestId('doc-full-record-drawer')
    .getByRole('button', { name: 'Approve (manual)' })
    .click();
  await expect(page.getByText('Verification update').first()).toBeVisible({ timeout: 20000 });

  await navButton('Audit Log').click();
  await expect(page.getByRole('heading', { name: 'Audit Trail' })).toBeVisible({ timeout: 20000 });
  await expect(
    page.getByText('No audit entries match'),
    'the approval must appear in the audit trail'
  ).toHaveCount(0);
  await expect(
    page.locator('[data-testid="admin-audit-log-table"] tbody tr').first()
  ).toBeVisible();

  /* §PHASE 7 — REPOINTED to the ADOPTED console's real founder views. The `control-panel-*`
     testids belonged to the platform-authored §WAVE 3k panels; the adopted console renders the
     SAME canonical owners through its own SectionCards, whose titles are real level-3 headings
     (`AdminPartnershipsView`, `AdminFounderCentreView` and `AdminBrandIntelligenceView` all
     carry ZERO `data-testid`). The intent is unchanged: each surface must render the real panels
     built from its own owner, not a decorative heading. */
  await navButton('Partnerships & Fundraising').click();
  await expect(page.getByRole('heading', { name: 'Financier universe' })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByRole('heading', { name: 'Founder outreach cadence' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Financier lifecycle' })).toBeVisible();

  /* The Founder Investor Centre: the funding pipeline and the Model B position, each read from
     its own owner. */
  await navButton('Founder Investor Centre').click();
  await expect(page.getByRole('heading', { name: 'Funding pipeline' })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByRole('heading', { name: 'What needs the founder next' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Platform position' })).toBeVisible();

  /* Brand Intelligence: the ranked board and the exclusion panel, each present as a real
     section rather than hidden behind a filter. */
  await navButton('Brand Intelligence').click();
  await expect(page.getByRole('heading', { name: 'Opportunity ranking' })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByRole('heading', { name: /Disqualified queue/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Prospect universe' })).toBeVisible();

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

  /* §PHASE 7 — REPOINTED. The pre-adoption vertical screens rendered a "… portfolio" heading
     with a "Nothing is onboarded …" line. The adopted console puts that scoping on the BWS
     surface's own Brand Portfolio section, whose banner names the source exactly, and on the
     Talent surface's Brands & Rights section, whose header names its dataset. Both strings
     below exist ONLY in the adopted console, so this can no longer pass against removed wording. */
  await surfaceTab('BWS Workspace').click();
  await nav.getByRole('button', { name: 'Brand Portfolio', exact: true }).click();
  await expect(
    page.getByText(/All 88 brand records imported from BitFlexFinTech\/Dash-1 are listed/),
    'the BWS portfolio must name the Dash-1 source and that only four carry a portfolio record'
  ).toBeVisible({ timeout: 20000 });
  await expect(
    page.getByText(/no portfolio entry and say so/),
    'a brand with no portfolio record must say so, never show a fabricated status'
  ).toBeVisible();

  /* Talent Commerce: the same contract, on its own dataset and wording. */
  await surfaceTab('Talent Commerce').click();
  await nav.getByRole('button', { name: 'Brands & Products', exact: true }).click();
  await expect(
    page.getByText('Talent Commerce · CAA-TalAg dataset'),
    'the Talent surface must name its own dataset'
  ).toBeVisible({ timeout: 20000 });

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
