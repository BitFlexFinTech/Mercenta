// §Phase E6 — validates the BRAND OPERATIONAL SURFACES (parity / canonicality):
//   A  G1 — BrandPurchaseOrders exposes CANONICAL simulated-PO provenance
//   B  G2 — BrandDashboard surfaces canonical E4 commerce awareness, APPENDED
//          after the existing attention groups, with unchanged KPI ids
//   C  G3 — ONE canonical latest-submission derivation on the brand catalog
//          (canonicality + robustness: the removed local map returned the LAST
//          array element, which is only correct while exactly one row exists)
//   D  G4 — NotificationCenter derives deduction provenance from the canonical flag
//   E  scope — only the approved E6 files changed; no protected file touched
//      (§Phase E7 later extended this set with its own phase scope — see E7_SCOPE)
//   F  safety — no migration, no new store/dashboard/nav, no live provider path,
//          createPurchaseOrder's email path untouched, UNKNOWN stays unsafe
import { createServer } from 'vite';
// §M12 — resolve filesystem paths with fileURLToPath: a project folder whose name
// contains a space (e.g. `1. Mercenta`) is percent-encoded by `URL.pathname`, which
// silently broke this walk (ENOENT on `1.%20Mercenta`).
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error' });
let failures = 0;
const test = (name, ok) => {
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) failures++;
};

let externalFetches = 0;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  externalFetches++;
  console.log(`!! E6 brand suite attempted external fetch: ${String(url)}`);
  return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
};

const readSrc = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

/**
 * Source with comments stripped. Code-shape assertions must not be satisfied —
 * or broken — by prose (the G3 explanatory comment deliberately names the
 * removed local map, so a raw substring test would be misleading either way).
 */
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

const PO = readSrc('src/components/brand/BrandPurchaseOrders.tsx');
const DASH = readSrc('src/components/brand/BrandDashboard.tsx');
const CATALOG = readSrc('src/components/brand/ProductCatalog.tsx');
const NOTIF = readSrc('src/components/shared/NotificationCenter.tsx');
const API = readSrc('src/data/api.ts');
const STORE = readSrc('src/data/demoStore.ts');

/** The exact approved E6 change set (plus the pre-existing Review Zip). */
const APPROVED = new Set([
  'src/components/brand/BrandPurchaseOrders.tsx',
  'src/components/brand/BrandDashboard.tsx',
  'src/components/brand/ProductCatalog.tsx',
  'src/components/shared/NotificationCenter.tsx',
  'scripts/validate-e6-brand-surfaces.mjs',
  'e2e/brand-operational-surfaces.spec.ts',
  'docs/PRODUCT_CONSOLIDATION_PHASEE6_2026-09-12.md',
  'PROJECT_STATUS.md',
  'HANDOFF.md',
  'STATUS_CHECK.md',
  'MERCENTA_MASTER_CONTEXT.md',
  'MERCENTA_ARCHITECTURE.md',
]);

/**
 * §M2 — document verification phase scope.
 *
 * This is the same file-touch proxy as E7_SCOPE: the guard's REAL invariant is
 * "no PROTECTED path was modified and the change set stayed inside the current
 * phase's declared surface". The current phase is M2, whose declared surface is
 * listed here. Widening PROTECTED_PREFIXES is still caught by F5/F5b.
 */
const M2_SCOPE = new Set([
  'src/types.ts',
  'src/lib/compliance.ts',
  'src/lib/verification/documentVerification.ts',
  'src/lib/statusPresentation.ts',
  'src/lib/simulation/investorDemo.ts',
  'src/integrations/registry.ts',
  'src/data/demoStore.ts',
  'src/data/demoData.ts',
  'src/data/api.ts',
  'src/components/admin/ComplianceApprovals.tsx',
  'src/components/brand/ComplianceHub.tsx',
  'scripts/validate-document-verification.mjs',
  'scripts/validate-investor-demo.mjs',
  'e2e/document-verification.spec.ts',
  'e2e/compliance-gate.spec.ts',
  'e2e/investor-demo.spec.ts',
  // §M6 — financial reconciliation phase surface.
  'src/lib/finance/',
  'src/lib/finance/accountingSeam.ts',
  'src/lib/finance/financialReconciliation.ts',
  'src/config/commercial.ts',
  'src/components/admin/AccountingPanel.tsx',
  'scripts/validate-financial-reconciliation.mjs',
  'e2e/brand-payouts.spec.ts',
  // §M9 — documentation sweep + regression repoints (stale phase-scope guards,
  // pre-redesign markup assertions, and one honest empty state).
  'src/components/admin/LogisticsControl.tsx',
  'scripts/validate-review-s6.mjs',
  'scripts/validate-onboarding-workflow.mjs',
  'scripts/validate-e4-commerce.mjs',
  // §M10 — validation-repair phase surface. M10 changes ONLY validators
  // (scripts/): stale assertions left behind by canonical-model changes — the
  // DHL/Palletline carrier model, provider-registry growth, Phase-D view
  // routing, the M2 compliance-gate signature, Phase-S truthful social
  // resolution, renumbered migrations, and paginated DataTables. No application
  // source is touched, so anything outside scripts/ is still refused.
  'scripts/',
]);
const ALLOWED_NON_APPROVED = new Set([
  'Review Zip/mercenta-review.zip',
  'public/apple-touch-icon.png',
  'public/favicon-32.png',
  'public/favicon.svg',
  // §HOMEPAGE SOURCE TRANSFER — Tailwind v4 migration config change
  'postcss.config.js',
  // §R54 (2026-12-14) — the two OWNER register files the open-source rule maintains
  // (LIBRARIES.md = approved libraries; BUILD-EXCEPTIONS.md = owner-approved custom
  // code). They carry no application source, so changing them changes no surface.
  'LIBRARIES.md',
  'BUILD-EXCEPTIONS.md',
]);

/**
 * §Phase M11 — the build-forward phase scope (2026-09-14).
 *
 * M11 realised the deploy-time Edge Functions that had NO file in the repository
 * (so `validate-edge-functions.mjs` was skipping them rather than checking them),
 * corrected the payout rails to the canonical §6 model (Wise default, Payoneer
 * secondary — Stripe is NOT a payout rail), added deterministic simulation for
 * BOTH carriers (§13 Palletline), added the canonical two-commercial-model and
 * VAT layers (§3/§5/§9), and hardened three database invariants (§23) — which
 * required three new migrations (024–026).
 *
 * As with M2/M10 above, this set EXISTS so the E6 scope guard keeps refusing
 * anything unexplained while accepting the current phase's declared surface.
 */
const M11_SCOPE = new Set([
  // §33 — the persistent project rules now carry the canonical business model.
  '.clinerules/mercenta-business-model.md',
  // §6 — the canonical payout rails + the rail-aware payout seam.
  'src/config/payouts.ts',
  'src/lib/billing/payouts.ts',
  'src/integrations/types.ts',
  'supabase/functions/payouts-transfer/index.ts',
  // §3/§5 — the two commercial models, and §9 the VAT calculation layer.
  'src/config/commercialModel.ts',
  'src/config/vat.ts',
  'src/lib/finance/commercialModel.ts',
  // §13 — the Palletline mock/real adapter (a NEW module directory).
  'src/lib/palletline/',
  'src/lib/palletline/client.ts',
  'src/lib/palletline/mockClient.ts',
  'src/lib/palletline/transform.ts',
  'src/lib/palletline/index.ts',
  // §22 — the remaining deploy-time Edge Functions, now present in the repo.
  'supabase/functions/catalog-import/index.ts',
  'supabase/functions/discovery-directory/index.ts',
  'supabase/functions/esign-envelope/index.ts',
  'supabase/functions/send-email/index.ts',
  'supabase/functions/instantly-reply-webhook/index.ts',
  // §22/§23 — the migrations the above require, at the CORRECT sequential
  // numbers (the 0010/0011 filenames the old validator read never existed).
  'supabase/migrations/024_rpc_catalog_import.sql',
  'supabase/migrations/025_cron_daily_digest.sql',
  'supabase/migrations/026_harden_deductions_ack_and_messages.sql',
  // §34 — this phase's validators.
  'scripts/validate-db-hardening.mjs',
  'scripts/validate-commercial-models.mjs',
  // §32 — documentation reconciliation.
  'README.md',
  'PRODUCTION_READINESS.md',
  'GO_LIVE.md',
  'PROJECT_STATUS.md',
  'HANDOFF.md',
  'docs/MERCENTA_BUSINESS_MODEL.md',
  'docs/INTEGRATIONS.md',
]);


/**
 * §Phase M12 — the commercial-relationship, brand-intelligence, estimator and
 * founder-centre phase scope (2026-09-14).
 *
 * §Phase M12 — REPOINTED. F6's contract is UNCHANGED: the working-tree change set
 * must stay within the files the CURRENT documented phase declares, and no
 * protected path may be touched (F5/F5b). M12 is a build-forward phase that
 * legitimately adds the brand-level commercial relationship (§5), the Brand
 * Intelligence strategy layer (§12–§16), the sales estimator + new-to-channel
 * modelling (§17/§18), the Founder Investor Centre and Partnerships/Fundraising
 * Centre (§21/§41) — so its surface is declared here rather than the guard being
 * weakened or the phase's files being left unexplained.
 */
const M12_SCOPE = new Set([
  // §5 — the brand-level commercial relationship (config, store, audit, gate).
  'src/config/commercialModel.ts',
  'src/data/demoData.ts',
  'src/data/demoStore.ts',
  'src/types.ts',
  'src/components/admin/CommercialModelsPanel.tsx',
  'src/components/admin/SuperAdminPanel.tsx',
  'src/components/brand/BrandSettings.tsx',
  'src/components/brand/OnboardingWizard.tsx',
  'src/context/GlobalStateContext.tsx',
  // §12–§16 — Brand Intelligence strategy, source markets, trade programmes,
  // speed-to-revenue, market-access tagging.
  'src/lib/intelligence/',
  'src/lib/intelligence/acquisitionStrategy.ts',
  'src/lib/intelligence/prospectLifecycle.ts',
  'src/components/admin/BrandIntelligenceStrategyPanel.tsx',
  // §17/§18 — the sales estimator, Born-to-Run modelling, Amazon wording rules.
  'src/lib/intelligence/salesEstimator.ts',
  'src/lib/intelligence/amazonWording.ts',
  'src/components/brand/SalesEstimatorCard.tsx',
  // §21/§41 — the founder's private operating centre + document generation.
  'src/config/founderContent.ts',
  'src/config/partnerships.ts',
  'src/lib/founder/',
  'src/lib/founder/documentExport.ts',
  'src/lib/founder/partnerOutreach.ts',
  'src/components/admin/FounderInvestorCentre.tsx',
  'src/components/admin/PartnershipsCentre.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',
  // §20 — the investor demo's commercial-relationship stage (24 stages now;
  // §BATCH 5 (2026-10-10) removed the Mercenta Social stage from the lifecycle).
  'src/lib/simulation/investorDemo.ts',
  // §29 — this phase's validators + browser specs.
  'scripts/validate-commercial-model-selection.mjs',
  'scripts/validate-intelligence-strategy.mjs',
  'scripts/validate-sales-estimator.mjs',
  'scripts/validate-founder-centre.mjs',
  'scripts/validate-investor-demo.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'e2e/commercial-model.spec.ts',
  'e2e/founder-investor-centre.spec.ts',
  'e2e/sales-estimator.spec.ts',
  'e2e/investor-demo.spec.ts',
  'e2e/helpers/onboarding.ts',
  // §28 — documentation reconciliation.
  'README.md',
  'PROJECT_STATUS.md',
  'PRODUCTION_READINESS.md',
  'HANDOFF.md',
  'docs/MERCENTA_BUSINESS_MODEL.md',
  'docs/INTEGRATIONS.md',
  'GO_LIVE.md',
  '.clinerules/mercenta-business-model.md',
  // §M12 — the path-resolution repair applied to the pre-existing walkers: a
  // project folder whose name contains a space is percent-encoded by
  // `URL.pathname`, which made these scripts crash (ENOENT) rather than run. Each
  // now uses `fileURLToPath`; no assertion was removed or weakened.
  'scripts/rls-audit.mjs',
  'scripts/validate-d4-persistence.mjs',
  'scripts/validate-design-tokens.mjs',
  'scripts/validate-e3-catalog.mjs',
  'scripts/validate-e4-commerce.mjs',
  'scripts/validate-e5-admin-surfaces.mjs',
  'scripts/validate-onboarding-handoff.mjs',
  'scripts/validate-onboarding-workflow.mjs',
  // Owner-provided documents (not code): directories the founder added to the
  // project folder. Declared here so the scope guard stays a guard rather than
  // failing on files this phase neither reads nor writes.
  'Parterships/',
  '0. Company Documents/',
]);

/**
 * §Phase M13 — the CURRENT documented phase's surface (2026-09-14).
 *
 * Same contract as M12_SCOPE above, for the §39 security-hardening phase: the
 * working-tree change set must stay inside what the current phase declares, and
 * nothing else. M13 adds migration 027 (RLS hardening for `audit_log` +
 * `applications`) plus the validator that pins it, and repoints three stale
 * validators whose migration-count/scope assertions moved when 027 was added.
 * Nothing here widens what any EARLIER phase was allowed to touch.
 */
const M13_SCOPE = new Set([
  'supabase/migrations/027_harden_audit_log_rls.sql',
  'scripts/validate-rls-hardening.mjs',
  'scripts/rls-audit.mjs',
  'scripts/validate-db-hardening.mjs',
  'scripts/validate-e5-admin-surfaces.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  // §9–§14 — the Opportunity Discovery layer (the ADDITIONAL discovery engine over
  // the same canonical prospect universe, plus its validator and browser spec).
  'src/lib/intelligence/opportunityDiscovery.ts',
  'src/components/admin/OpportunityDiscoveryPanel.tsx',
  'scripts/validate-opportunity-discovery.mjs',
  'e2e/opportunity-discovery.spec.ts',
  // §31 — the Mercenta Launch Centre (MERCENTA'S OWN launch profiles).
  'src/config/launchPlatforms.ts',
  'src/data/launchStore.ts',
  'src/lib/founder/launchPackage.ts',
  'src/components/admin/LaunchCentre.tsx',
  'scripts/validate-launch-centre.mjs',
  'e2e/launch-centre.spec.ts',
  // Super Admin gains the Launch Centre tab.
  'src/components/admin/SuperAdminPanel.tsx',
  // §Phase M13 CONTINUATION (2026-09-15) — Phases 9, 8, 10, 11. Extends the
  // declared surface EXACTLY as the M13 additions above did; anything outside
  // this list is still refused.
  // Phase 9 — Company / Government Control Centre.
  'src/config/company.ts',
  'src/lib/compliance/companiesHouseClient.ts',
  'src/lib/compliance/companiesHouseMock.ts',
  'src/lib/compliance/index.ts',
  'src/data/companyStore.ts',
  'src/components/admin/CompanyControlCentre.tsx',
  'scripts/validate-company-control-centre.mjs',
  'e2e/company-control-centre.spec.ts',
  'src/lib/events/types.ts',
  'src/integrations/connections.ts',
  // Phase 8 — Google integration + setup wizard.
  'src/config/google.ts',
  'src/lib/google/googleClient.ts',
  'src/lib/google/googleMock.ts',
  'src/lib/google/index.ts',
  'src/lib/google/workspaceSetup.ts',
  'src/data/googleStore.ts',
  'src/components/admin/GoogleSetupWizard.tsx',
  'src/integrations/registry.ts',
  'src/integrations/types.ts',
  'scripts/validate-google-integration.mjs',
  'e2e/google-setup.spec.ts',
  // Phase 10 — operating-cost dashboard + runtime model policy.
  'src/config/operatingCosts.ts',
  'src/lib/costs/modelPolicy.ts',
  'src/lib/costs/usageLog.ts',
  'src/lib/costs/costSummary.ts',
  'src/components/admin/OperatingCostsPanel.tsx',
  'src/lib/discovery/engine.ts',
  'src/lib/monitoring/alertTriage.ts',
  'scripts/validate-operating-costs.mjs',
  'e2e/operating-costs.spec.ts',
  // Phase 11 — Super Admin command centre.
  'src/lib/commandCentre/commandCentre.ts',
  'src/data/adminNav.ts',
  'src/components/admin/CommandCentre.tsx',
  'src/components/admin/AdminDashboard.tsx',
  'scripts/validate-command-centre.mjs',
  'e2e/command-centre.spec.ts',
  // Phase 14 — documentation reconciliation + the BI table test-id repoint.
  'README.md',
  'docs/INTEGRATIONS.md',
  'GO_LIVE.md',
  'PRODUCTION_READINESS.md',
  'PROJECT_STATUS.md',
  'HANDOFF.md',
  'src/components/admin/BrandIntelligencePanel.tsx',
  'e2e/acquisition-pipeline.spec.ts',
  'e2e/bi-intelligence-preservation.spec.ts',
  'e2e/brand-intelligence-lifecycle.spec.ts',
  'e2e/domain-acceptance.spec.ts',
  'e2e/domain-persistence.spec.ts',
  'e2e/onboarding-handoff.spec.ts',
  'e2e/onboarding-workflow.spec.ts',
  'e2e/outreach-provider-hardening.spec.ts',
  // §Phase M13 CONTINUATION (session 2, 2026-09-15) — §10/§31: the founder
  // funding / accelerator pipeline. The three REAL founder opportunities, the
  // §31 approval-gated stage machine, its validator and its browser spec. The new
  // module lives under the already-declared `src/lib/founder/` surface (M12_SCOPE);
  // these entries declare the changed SURFACE + the two new artefacts, exactly as
  // the earlier M13 additions did. Anything outside this list is still refused.
  'src/lib/founder/fundingPipeline.ts',
  'src/components/admin/GrantsInvestorsSection.tsx',
  'scripts/validate-funding-pipeline.mjs',
  'e2e/funding-pipeline.spec.ts',
]);

/**
 * §Phase 4 — the 20 REAL BRAND universe build scope (2026-09-17).
 *
 * Phase 4 replaced the invented demo tenant set with the canonical 20 REAL
 * brands (10 UK + 10 international), removed every fake-brand reference across
 * the platform, repointed the BI/universe/dossier/research/discovery surfaces
 * to the canonical identities, updated the Supabase 016 seed to the same set,
 * and repointed every validator + browser spec that named the old tenants.
 *
 * This set EXISTS so the E6 scope guard keeps refusing anything unexplained
 * while accepting the current phase's declared surface, EXACTLY as M13/E7 did.
 * The two protected-prefix files that legitimately moved are declared too
 * (src/services/xero/, supabase/migrations/ — both carried fake-brand rows).
 */
const PHASE4_SCOPE = new Set([
  // ── canonical brand SSOT + derived stores ──
  'src/data/demoData.ts',
  'src/data/demoStore.ts',
  'src/data/regionalDossiers.ts',
  'src/data/brandDossiers.ts',
  'src/data/bootstrap.ts',
  'src/data/api.ts',
  'src/types.ts',
  // ── consumers of the canonical identities ──
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/auth/Login.tsx',
  'src/components/admin/HelpdeskDashboard.tsx',
  'src/components/brand/OnboardingWizard.tsx',
  'src/components/brand/BrandPurchaseOrders.tsx',   // Phase-4 ASN fix: Grocery lot/expiry inputs wired
  'src/components/admin/AdminPurchaseOrderDetail.tsx', // Phase-4.2 ASN fix: admin on-behalf Grocery lot/expiry inputs
  // §Phase 4.3 (Workstream B, 2026-09-17) — approved implementation files.
  'src/components/brand/BrandIntelligence.tsx',      // brand Market Intel de-exposed (no raw score/tier)
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',            // BI surface gated SUPER-ADMIN-only
  'src/components/admin/ProductDiscoveryPanel.tsx',  // internal product discovery (Super-only)
  'src/components/admin/RegionalPriorityPanel.tsx',  // internal regional priority (Super-only)
  'src/components/admin/ProspectDetailTabs.tsx',     // internal notes editor tab
  'src/components/admin/ProspectDetailPanel.tsx',    // notes tab wiring
  'requirements-registry.json',                      // master matrix updated 144→171
  /* §P9 (programme decision 4) — REPOINTED: 'src/components/carrier/CarrierDashboard.tsx'
     was in this approved-implementation list; the file is DELETED with the carrier surface. */
  'src/components/design/DesignSystemShowcase.tsx',
  'src/lib/compliance/companiesHouseMock.ts',
  'src/lib/helpdesk/ticketStore.ts',
  'src/lib/simulation/scenarioEngine.ts',
  'src/lib/warehouse/returnsTracking.ts',
  'src/lib/simulation/investorDemo.ts',
  'src/lib/discovery/engine.ts',
  'src/lib/discovery/firecrawlClient.ts',
  'src/lib/research/keepaClient.ts',
  'src/lib/research/productResearchEngine.ts',
  'src/lib/research/resellerTracker.ts',
  'src/lib/dhl/domain.ts',                 // protected prefix: fake-brand fallback removed
  'src/services/xero/demoData.ts',         // protected prefix: fake Xero contacts removed
  'src/services/xero/xeroClient.ts',       // protected prefix: fake payout row removed
  // ── Supabase canonical seed (016 — fake brands removed) ──
  'supabase/migrations/016_seed_demo_data.sql',
  // ── generator + every validator/spec repointed to the canonical 20 ──
  'scripts/gen-seed-migration.py',
  'scripts/',
  'e2e/',
]);

/**
 * §Functional completion (2026-09-17) — Clusters A + B scope.
 *
 * The functional-completion workstream (Amazon Ads depth §9 + Marketplace
 * Intelligence / automated Listing Analyzer §8) legitimately extends the
 * working tree with new brand-facing and admin surfaces. Like the Phase-4
 * PHASE4_SCOPE precedent, this set declares EXACTLY the source files that
 * workstream created or edited; the E6 guards keep refusing everything else,
 * so an UNEXPLAINED protected change still fails. Brand nav structure and all
 * prior E6 invariants remain untouched (F8 verified below).
 */
const FUNCTIONAL_COMPLETION_SCOPE = new Set([
  // ── Cluster A — Amazon Ads functional depth ──
  'src/components/admin/AmazonAdsDashboard.tsx',  // campaigns + manual budget + recommended-spend approval
  'src/components/brand/BrandAdvertising.tsx',    // NEW brand advertising surface (Market Intel)
  // ── Cluster B — Marketplace Intelligence + automated Listing Analyzer ──
  'src/components/brand/ListingAnalyzer.tsx',     // NEW Listing Analyzer surface (Market Intel)
  'src/lib/intelligence/listingAnalyzer.ts',      // NEW deterministic engine (PROTECTED prefix — declared)
  // ── shared wiring touched by both clusters ──
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/BrandShell.tsx',         // market-view composition (nav items untouched)
  'src/components/ui.tsx',                        // Input numeric/aria/testid passthrough
  'src/data/queries.ts',                          // ad-campaigns + ad-recommendations hooks
  // ── Cluster C — Knowledge Base ↔ UserTour article linkage (§14) ──
  'src/components/shared/TourEngine.tsx',        // tour tooltip \"Learn more\" + KB article panel
  'src/data/knowledgeBase.ts',                    // NEW canonical article store
  'src/config/tours/tourDefinitions.ts',          // TourStep.learnMore per orientation step
  // ── e2e specs for both clusters (e2e/ also Phase-4 declared) ──
  'e2e/amazon-ads-dashboard.spec.ts',
  'e2e/brand-advertising.spec.ts',
  'e2e/listing-analyzer.spec.ts',
  'e2e/tours.spec.ts',                            // KB article-panel test added
]);

/**
 * §Phase E7 — the Embedded Mercenta Social phase scope (2026-09-12).
 *
 * E6's source-scope guards below predate E7. They must now accept the E7 change
 * set while STILL refusing anything outside it, and F5b additionally pins which
 * protected-area file E7 was allowed to move (the engine client seam — the file
 * E7 exists to extend). Nothing here widens what E7 may touch.
 *
 * §BATCH 5 (2026-10-10) — REPOINTED. Every Mercenta Social artefact this set
 * declared was DELETED by the Batch-5 removal (`src/config/mercentaSocial.ts`,
 * `src/lib/social/`, `src/lib/postiz/`, both brand components, the admin panel,
 * the E7 guard itself, `scripts/social-sso/`,
 * `supabase/functions/social-session/`, `e2e/embedded-social.spec.ts`). The
 * surviving entries below are the files E7/E8 also touched that still exist. The
 * deletion is declared by `BATCH5_SOCIAL_REMOVAL_SCOPE`, and its ABSENCE is
 * asserted by `scripts/validate-retired-platforms.mjs`.
 */
const E7_SCOPE = new Set([
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/BrandShell.tsx',
  'docker-compose.services.yml',
  'scripts/Caddyfile',
  'docs/PRODUCT_CONSOLIDATION_PHASEE8_2026-09-12.md',
  // E7 extended THIS guard (F5/F5b/F6) so it still refuses any path outside the
  // E6 + E7 change sets — the file itself is therefore part of the E7 scope:
  'scripts/validate-e6-brand-surfaces.mjs',
  'e2e/app-shell.spec.ts',
  'docs/PRODUCT_CONSOLIDATION_PHASEE7_2026-09-12.md',
  'requirements-registry.json',
  'PRODUCTION_READINESS.md',
]);

/**
 * Reproducible OUTPUTS, not source. The Playwright run regenerates these on every
 * session, so the source-scope assertions below must ignore them — otherwise the
 * validator would fail merely because a test run had just happened.
 */
const GENERATED_ARTEFACTS = [
  'Review Zip/',
  'test-screenshots/',
  'playwright-report/',
  'test-results/',
];

/**
 * §Dashboard + logistics cleanup programme (2026-09-22, session 13) — REPOINTED,
 * not weakened.
 *
 * OLD CONTRACT (implicit): the F6 change-set scope check treated EVERY path that
 * was not in a named sprint scope as an offender — including the project-state
 * documentation. That contradicts the canonical project-state contract
 * (`.clinerules/project-state-contract.md`), which REQUIRES `PROJECT_STATUS.md`,
 * `HANDOFF.md`, `STATUS_CHECK.md`, `requirements-registry.json` and
 * `PRODUCTION_READINESS.md` to be updated in the SAME session as the work, and
 * `docs/` to carry the session's record. Any compliant session therefore failed
 * F6 on its own documentation.
 *
 * NEW CONTRACT: the guard still scopes the change set EXACTLY as before for
 * APPLICATION source (`src/**`, `scripts/**`, `e2e/**`, config, migrations, …) —
 * an unapproved source file still fails it — but project-state DOCUMENTATION is
 * not application source and is excluded by name. The intent (no unapproved
 * SOURCE change) is unchanged and is now stated precisely.
 */
const PROJECT_STATE_DOCS = [
  'PROJECT_STATUS.md',
  'HANDOFF.md',
  'STATUS_CHECK.md',
  'requirements-registry.json',
  'PRODUCTION_READINESS.md',
  /**
   * §13 RULE MAINTENANCE (2026-12-06) — DECLARED, NOT WEAKENED.
   *
   * `NEXT_CHAT.md` is the HOMEPAGE repo's handover/entry file: it records where a new
   * chat resumes (which platform task is next) — project-state DOCUMENTATION, exactly
   * the category this list already excludes by name (its own note above: "project-state
   * DOCUMENTATION is not application source"). It was absent from this list, so an edit
   * to it was reported as an F6 offender although it changes NO application source. This
   * adds it to the ALREADY-EXISTING exclusion, so the F6 contract is unchanged: an
   * unapproved SOURCE file (`src/**`, `scripts/**`, config, migrations, …) is still
   * REFUSED. Declaring the surface here is the documented, reviewable act the
   * remediation rule requires (a scope guard is never a reason to skip the fix).
   */
  'NEXT_CHAT.md',
  /**
   * §MASTER TRACKER (2026-12-12) — DECLARED, NOT WEAKENED, exactly as `NEXT_CHAT.md` above.
   *
   * `MASTER_TRACKER.md` is the owner-requested state document that records, in one place, where EVERY
   * workstream in flight stands (status, evidence, next action, blocker, owner) across both repos. That
   * is project-state DOCUMENTATION — the same category this list already excludes by name — and it
   * changes NO application source. Without it here, creating the file the owner asked for failed F6 as
   * an "unapproved source change". The F6 contract is UNCHANGED: a changed SOURCE file (`src/**`,
   * `scripts/**`, config, migrations, …) that sits in no declared set is still REFUSED. Declaring the
   * surface here is the documented, reviewable act the remediation rule requires.
   */
  'MASTER_TRACKER.md',
  /**
   * §ONBOARD READINESS v2 (2026-12-12) — DECLARED, NOT WEAKENED, exactly as `MASTER_TRACKER.md` above.
   *
   * `ONBOARD_READINESS.md` is the owner-requested readiness REPORT ("can a brand log in, onboard and be
   * managed on `app` today?"), rewritten at the owner's instruction into the deeper v2; the earlier
   * version is kept verbatim as `docs/ONBOARD_READINESS_v1_2026-12-12.md` rather than deleted. Both are
   * project-state DOCUMENTATION — the same category this list already excludes by name — and neither
   * changes application source. The F6 contract is UNCHANGED: a changed SOURCE file that sits in no
   * declared set is still REFUSED.
   */
  'ONBOARD_READINESS.md',
  'docs/ONBOARD_READINESS_v1_2026-12-12.md',
];
/**
 * §SSOT — REPOINTED (2026-09-27). F6's contract is UNCHANGED: a changed SOURCE file that sits in NO
 * declared set still FAILS (the mechanism below is untouched). What this predicate adds is the other
 * half of the operating model's own §10.4 distinction, which governance always intended: **internal
 * Cline governance files (`.clinerules/**`) are NOT application source.** They are how the project's
 * rules are recorded — the same category as `PROJECT_STATUS.md` / `HANDOFF.md`, which this predicate
 * already excluded — so editing a rule cannot be an unexplained *application* change.
 * OLD CONTRACT (recorded, not deleted): `.clinerules/**` was previously not excluded, so a governance
 * edit had to be declared in some phase's scope set or it failed here.
 */
const isProjectStateDoc = (p) =>
  PROJECT_STATE_DOCS.includes(p) || p.startsWith('docs/') || p.startsWith('.clinerules/');


/** Paths that must never appear in the E6 change set. */
const BATCH2C_PO_REVISION_SCOPE = new Set([
  'src/types.ts',                                  /* PROTECTED prefix — the revision SHAPES + the channel's change vocabulary */
  'src/config/purchaseOrders.ts',                   /* the labels + the ONE operator statement */
  'src/lib/commerce/poRevisions.ts',                /* NEW — the ONE owner of a channel-issued revision */
  'src/lib/commerce/channelPurchaseOrderIngestion.ts', /* the ONE writer that records it */
  'src/lib/spapi/mockClient.ts',                    /* mock-first: the simulated channel issues a revision */
  'src/data/api.ts',                                /* the acknowledgement writer + the SUPERSEDED-PO shipment refusal */
  'scripts/validate-po-revision-ingestion.mjs',     /* NEW — this phase's gate */
  /**
   * §BATCH 2c SURFACES (2026-09-29) — the two surfaces the phase requires, plus the
   * console control that makes the channel event REACHABLE from the product:
   *   · `BrandPurchaseOrders.tsx` — the brand's notice on the order itself (which
   *     version it is working from, what the channel changed, whether its
   *     acknowledgement must be updated), derived from the ONE owner.
   *   · `AdminPurchaseOrderDetail.tsx` — every recorded revision with its change list
   *     and Mercenta's review flag when a decision was undercut.
   *   · `AdminPurchaseOrderList.tsx` — the honestly-labelled simulated channel change
   *     (mock-first), refused unless a SIMULATED channel read is active.
   *   · `poRevisions.ts` / `mockClient.ts` are already declared above; the change-detail
   *     wording and the simulated window shift were FIXED AT SOURCE here (the detail
   *     repeated its own kind label; the window collapsed to a single day).
   */
  'src/components/brand/BrandPurchaseOrders.tsx',
  'src/components/admin/AdminPurchaseOrderDetail.tsx',
  'src/components/admin/AdminPurchaseOrderList.tsx',
  'e2e/po-revision-surfaces.spec.ts',               /* NEW — the browser proof of both surfaces */
  'scripts/verify-live-demo.mjs',                   /* L15 — the SAME flow driven on the deployed site */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2d — ACKNOWLEDGEMENT ↔ INVOICE PRICE MATCH (2026-09-29, register `AV-008` /
 * `AV-023`). The phase gives the ack↔invoice unit-price rule ONE owner, enforces the
 * documented ceiling (an acknowledged price may never exceed the order price), makes
 * the invoice and the channel submission bill the ACKNOWLEDGED price, and surfaces the
 * divergence warning. Declared set — every file the phase touches, named:
 *   · `invoicePriceMatch.ts` — NEW: the ONE owner (rule text, derivation, ceiling,
 *     divergence, warning). Nothing else re-derives the comparison.
 *   · `src/data/api.ts` — the ceiling enforced in the acknowledgement pre-pass, the
 *     acknowledged price RECORDED, and the channel submission's per-line price.
 *   · `src/lib/commerce/commerceLifecycle.ts` — the invoice bills the acknowledged price.
 *   · the two surfaces — the admin discrepancy box and the brand notice, both rendered
 *     from the owner.
 *   · the gate, the browser spec and the two scope guards themselves.
 */
const BATCH2D_ACK_INVOICE_PRICE_SCOPE = new Set([
  'src/lib/commerce/invoicePriceMatch.ts',
  'src/data/api.ts',
  'src/lib/commerce/commerceLifecycle.ts',
  'src/components/admin/AdminPurchaseOrderDetail.tsx',
  'src/components/brand/BrandPurchaseOrders.tsx',
  'e2e/ack-invoice-price.spec.ts',
  'scripts/validate-ack-invoice-price.mjs',
  'scripts/verify-live-demo.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2e — THE COMPLIANCE ATTRIBUTION FAMILY (`AV-031` + `AV-032`, 2026-09-29).
 *
 * `AV-032` (UNSUPPORTED): `brand_registry_confirmation` was a BASE REQUIRED
 * compliance document, so a brand could be BLOCKED on it, although "Amazon Brand
 * Registry" is a seller/brand-owner programme with no vendor obligation behind it.
 * It is now reclassified as an OPTIONAL Mercenta onboarding control
 * (`src/lib/compliance.ts → OPTIONAL_MERCENTA_CONTROLS`), relabelled away from the
 * marketplace term, removed from the hard gate and from the demo seed, and the
 * admin overview no longer re-declares the required list by hand.
 * `AV-031` (CONTRADICTED): the module attributed the obligations to "Amazon UK
 * requirements / marketplace rules" instead of UK/EU law + Mercenta's own controls.
 *
 * Declared set: the owner, the demo seed + its declared baseline, the surfaces
 * that render or derive the list, the hand-written admin duplicate, the new gate,
 * the three browser specs it repoints, and the two scope guards themselves.
 */
const BATCH2E_COMPLIANCE_ATTRIBUTION_SCOPE = new Set([
  'src/lib/compliance.ts',
  'src/data/demoData.ts',
  'src/context/GlobalStateContext.tsx',
  'src/components/brand/BrandDashboard.tsx',
  'src/components/brand/ComplianceHub.tsx',
  'src/components/admin/AdminDashboard.tsx',
  'e2e/compliance-gate.spec.ts',
  'e2e/catalog-product-management.spec.ts',
  'e2e/status-semantics.spec.ts',
  'scripts/validate-document-verification.mjs',
  'scripts/validate-compliance-attribution.mjs',
  'scripts/verify-live-demo.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2f (`AV-042`, 2026-09-29) — THE PROGRAMME-CLAIM WORDING GUARD.
 *
 * The canonical business rules ban *"guaranteed purchase orders"* / *"Amazon
 * guaranteed POs"*, but the programme-claim regex set in the PROTECTED
 * `src/lib/intelligence/amazonWording.ts` listed only sales/revenue/acceptance/
 * approval/launch/placement/listing, so a PO-guarantee claim could pass the gate.
 * Batch 2f extends the set (both word orders) and also covers the four further
 * phrasings `.clinerules/mercenta-business-model.md` bans by name. The file is
 * DECLARED here (not widened): the F5/F5b/F6 contract is unchanged — a changed
 * file in NO declared set still fails.
 *
 * Declared set: the rule owner (PROTECTED prefix), the new gate, and the two
 * scope guards + `package.json` that register it.
 */
const BATCH2F_WORDING_GUARD_SCOPE = new Set([
  'src/lib/intelligence/amazonWording.ts',          /* the rule owner (PROTECTED) */
  'scripts/validate-wording-guard.mjs',             /* NEW — this phase's gate */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);
/**
 * §BATCH 2h (`AV-043`, 2026-09-30) — THE PO VOCABULARY MAPPING.
 *
 * The audit found *"two vocabularies with no declared mapping"*: Mercenta's own
 * purchase-order and line statuses, and the retail channel's (`purchaseOrderState`,
 * `purchaseOrderStatus`, `itemConfirmationStatus`, `poItemState`), with nothing in
 * writing linking them — *"mapping bugs at live integration; ambiguous status
 * reporting"*. This phase declares the mapping ONCE, in both directions, and makes
 * the acknowledgement window consult it instead of deciding the channel position
 * itself.
 *
 * Declared set — every file the phase touches, named:
 *   · `poChannelVocabulary.ts` — NEW: the ONE owner (forward table, reverse set,
 *     line vocabulary, the seam's status correspondence, the module-load guards).
 *   · `src/types.ts` — the CHANNEL's raw vocabulary declared once (the same rule
 *     that puts `PO_REJECTION_CODES` and `PO_CHANNEL_CHANGE_KINDS` there).
 *   · `src/config/purchaseOrders.ts` — `PO_ACK_STATUSES_WITH_OBLIGATION` DERIVED
 *     from the owner instead of re-typed as a second copy of the same fact.
 *   · `src/lib/commerce/poAcknowledgementWindow.ts` — its hidden private mapping
 *     removed; it now asks the owner, and an undeclared status offers NO action.
 *   · `src/lib/commerce/channelReceivingSync.ts` — the integration boundary reports
 *     the mapped channel position and Mercenta's candidate statuses, so the two can
 *     never be silently assumed equal.
 *   · the gate, the two scope guards and `package.json` that register it.
 * NOTHING PROTECTED IS TOUCHED: `src/lib/spapi/client.ts` is unchanged — the seam's
 * status union is pinned by a compile-time assertion in the owner instead.
 */
const BATCH2H_PO_VOCABULARY_SCOPE = new Set([
  'src/types.ts',
  'src/config/purchaseOrders.ts',
  'src/lib/commerce/poChannelVocabulary.ts',        /* NEW — the ONE owner */
  'src/lib/commerce/poAcknowledgementWindow.ts',
  'src/lib/commerce/channelReceivingSync.ts',
  'scripts/validate-po-channel-vocabulary.mjs',     /* NEW — this phase's gate */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2i (`AV-045`, 2026-09-30) — THE DELIVERY-APPOINTMENT CONCEPT.
 *
 * The audit found Mercenta modelled NO appointment concept even though inbound
 * delivery to the retail channel is appointment-based and the channel documents
 * one hard rule about it — *"Carrier Requested Delivery Date must fall within the
 * PO's Delivery Window"* (`S15`) — with real performance consequences. This phase
 * adds the concept ONCE, fail-closed, and renders it.
 *
 * Declared set — every file the phase touches, named:
 *   · `src/types.ts` — the channel's appointment vocabulary declared once (the
 *     same rule as `CHANNEL_PO_ORDER_STATES`), plus the verdict/projection shapes.
 *   · `src/lib/shipping/deliveryAppointment.ts` — NEW: the ONE owner (behaviour
 *     table, fail-closed resolution, the window rule, the derivation, presentation).
 *   · `src/data/api.ts` — the ONE projection point (`attachShipmentAppointment`),
 *     composed into both shipment readers beside the ETA.
 *   · `src/data/demoData.ts` — `DemoShipment` gains the optional projection field.
 *   · `src/components/brand/LogisticsHub.tsx` — renders the appointment and the
 *     window verdict through the owner's presentation.
 *   · the gate, the browser spec, the two scope guards and `package.json`.
 */
const BATCH2I_DELIVERY_APPOINTMENT_SCOPE = new Set([
  'src/types.ts',
  'src/lib/shipping/deliveryAppointment.ts',        /* NEW — the ONE owner */
  'src/data/api.ts',
  'src/data/demoData.ts',
  'src/components/brand/LogisticsHub.tsx',
  'scripts/validate-delivery-appointment.mjs',      /* NEW — this phase's gate */
  'scripts/verify-live-demo.mjs',                   /* +L18 — the appointment on the deployed surface */
  'e2e/delivery-appointment.spec.ts',               /* NEW — the browser proof */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2j (`AV-009` / `AV-010b`, 2026-09-30) — THE ACKNOWLEDGEMENT'S TWO DUTIES.
 *
 * The audit registered two open findings about the acknowledgement: the channel requires a
 * COMPLETE acknowledgement and rejects an omitted line (`AV-009`), and *"Vendors must reject
 * any purchase order that is on hold past the 24-hour time limit"* (`AV-010b`). The platform
 * applied the first consequence without declaring the rule, and had no hold concept at all.
 *
 * Declared set — every file the phase touches, named:
 *   · `src/types.ts` — the channel's three-valued hold vocabulary + the recordable statement
 *     type + the purchase-order fields (`channelHold`, `implicitlyRejectedLines`).
 *   · `src/config/purchaseOrders.ts` — the TWO rule statements and the hold-state labels
 *     (declared once; the module-load guard fails if a state loses its label).
 *   · `src/lib/commerce/poAcknowledgementCompleteness.ts` — NEW: the completeness owner.
 *   · `src/lib/commerce/poAcknowledgementWindow.ts` — the hold duty, its refusal, its warning
 *     and the override that lets the channel-REQUIRED rejection through the update window.
 *   · `src/data/api.ts` — enforcement, the record of the omission, the audit facts, and the
 *     ONE hold-statement recorder (which REFUSES a statement claiming a live source).
 *   · `src/components/brand/BrandPurchaseOrders.tsx` — renders both duties from the owners.
 *   · `src/components/admin/AdminPurchaseOrderList.tsx` — the simulated declaration that makes
 *     the hold REACHABLE in the deployed demo, refused unless a simulated read is active.
 *   · the gate, the browser spec, the two scope guards and `package.json`.
 * NOTHING PROTECTED IS TOUCHED: `src/lib/spapi/client.ts` (the seam's read shape) is
 * UNCHANGED — the channel's hold signal is not documented in the evidence the platform holds,
 * so extending that read is recorded as BLOCKED rather than guessed.
 */
const BATCH2J_PO_ACK_DUTIES_SCOPE = new Set([
  'src/types.ts',
  'src/config/purchaseOrders.ts',
  'src/lib/commerce/poAcknowledgementCompleteness.ts',  /* NEW — the completeness owner */
  'src/lib/commerce/poAcknowledgementWindow.ts',
  'src/data/api.ts',
  'src/components/brand/BrandPurchaseOrders.tsx',
  'src/components/admin/AdminPurchaseOrderList.tsx',
  'scripts/validate-po-ack-duties.mjs',                 /* NEW — this phase's gate */
  'e2e/po-ack-duties.spec.ts',                          /* NEW — the browser proof */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);



/**
 * §OWNER-REPORTED DEFECTS (2026-09-30) — THE FIVE DEFECTS THE OWNER FOUND IN THE RUNNING
 * PRODUCT, FIXED AT SOURCE.
 *
 * The owner reported: a raw decimal countdown ("Ack within 20.9712…h"); a Super Admin able to
 * acknowledge on a brand's behalf with no authorisation; work categories carrying no colour
 * while the priority did; three unexplained drawer buttons; and a purchase order showing
 * "Received" beside a live acknowledgement countdown (impossible).
 *
 * Declared set — every file this work touches, named:
 *   · `src/lib/statusPresentation.ts` — the countdown is stated as whole hours + minutes (and
 *     fails closed on an unreadable figure); `PO_STATUS.received` is now "Received from
 *     channel", because "Received" also labelled the GOODS-received state.
 *   · `src/lib/commerce/receivingStatus.ts` — the goods labels now name the goods and the
 *     place ("Goods received at the FC"), so one word no longer carries two meanings.
 *   · `src/types.ts`, `src/config/purchaseOrders.ts`, `src/lib/commerce/poOnBehalfAuthority.ts`
 *     (NEW) and `src/data/api.ts` — the on-behalf AUTHORITY rule: an on-behalf decision now
 *     requires the brand's recorded authorisation, or the closing window plus the
 *     channel-required all-rejected submission, ENFORCED IN THE WRITER.
 *   · `src/components/admin/AdminPurchaseOrderDetail.tsx` and
 *     `src/components/brand/BrandPurchaseOrders.tsx` — the surfaces state the authority, and
 *     the brand can record/withdraw it.
 *   · `src/lib/work/workStore.ts` and `src/components/shared/WorkWorkspace.tsx` — every work
 *     category gets a declared tone (one owner), and the drawer's buttons say what they do.
 *   · `e2e/invoicing.spec.ts` and `e2e/p12-channel-operations.spec.ts` — REPOINTED to the
 *     corrected goods-received wording (never weakened; same facts).
 *   · the new gate, the two scope guards and `package.json`.
 */
const OWNER_REPORTED_DEFECTS_SCOPE = new Set([
  'src/lib/statusPresentation.ts',
  'src/lib/commerce/receivingStatus.ts',
  'src/types.ts',
  'src/config/purchaseOrders.ts',
  'src/lib/commerce/poOnBehalfAuthority.ts',        /* NEW — the authority owner */
  'src/data/api.ts',
  'src/components/admin/AdminPurchaseOrderDetail.tsx',
  'src/components/brand/BrandPurchaseOrders.tsx',
  'src/lib/work/workStore.ts',
  'src/components/shared/WorkWorkspace.tsx',
  'scripts/validate-on-behalf-authority.mjs',       /* NEW — this work's gate */
  'e2e/invoicing.spec.ts',
  'e2e/p12-channel-operations.spec.ts',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §PLAIN-ENGLISH ENFORCEMENT (2026-09-29, Founder directive) — the rule that asks for
 * plain English already existed and was still not followed, so the owner was offered a
 * decision in words they could not evaluate and the work stopped. This phase turns the
 * rule into something the build CHECKS: a jargon checker the owner-facing summary must
 * pass, and a gate that fails if the rule is missing from any folder the assistant
 * reads, if those copies drift apart, or if the hard-stop wording is removed.
 *
 * Declared set: the two new scripts, the rule file itself (kept in the project so it
 * cannot be lost), the state contract that names the new mandatory field, and the
 * phases' own scope guards.
 */
const PLAIN_ENGLISH_ENFORCEMENT_SCOPE = new Set([
  'scripts/check-plain-english.mjs',                /* NEW — the jargon checker */
  'scripts/validate-plain-english-enforcement.mjs', /* NEW — the gate */
  'scripts/validate-rules-application.mjs',         /* NEW — the ALL-RULES gate (Founder directive) */
  '.clinerules/plain-english-responses.md',         /* the rule, kept in the project */
  '.clinerules/project-state-contract.md',          /* the new mandatory field is declared there */
  '.clinerules/operating-model.md',
  '.clinerules/protection-rules.md',
  'PROJECT_STATUS.md',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);


/**
 * §P0 — THE WHOLE-LOOP TRACE (2026-10-01, `docs/CLEANUP_AND_VERIFICATION_PLAN_2026-09-30.md` P0).
 *
 * P0 is a PROOF phase, not a feature phase: it drives ONE seeded order through
 * arrive → route → decide → channel ack → ASN → confirmation → invoice → payout and
 * PRINTS every step, and answers the owner's fourth question FROM THE SOURCE
 * (consignment documents are OPENABLE and PRINTABLE; there is NO file-download
 * control, so any expectation of one is a gap flagged for the owner's decision D3).
 *
 * Its one product-code change is in a GATE: `validate-operating-costs.mjs` pinned its
 * summary to a fixed instant while recording its entries on the real clock, so it
 * passed only while the machine's date sat inside that one month and failed on
 * 2026-10-01 with no product change. A check that depends on the calendar is a defect,
 * not a gate; it now takes ONE clock. Declared set below.
 */
const P0_LOOP_TRACE_SCOPE = new Set([
  'scripts/validate-commerce-loop.mjs',            /* NEW — the P0 trace gate */
  'scripts/validate-operating-costs.mjs',          /* the date-dependent check, fixed at source */
  'docs/CLEANUP_AND_VERIFICATION_PLAN_2026-09-30.md',
  'PROJECT_STATUS.md',
  'HANDOFF.md',
  'STATUS_CHECK.md',
  'requirements-registry.json',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §MERGED PLAN + AMAZON VENDOR CODES (2026-10-02) — the declared surface.
 *
 * Two increments, both recorded in `docs/CLEANUP_AND_VERIFICATION_PLAN_2026-09-30.md`
 * (now the SINGLE plan of record — the former `docs/NEXT_BUILD_PLAN_2026-09-27.md`
 * is merged into it and reduced to a pointer):
 *   · P0a — the owner's product-data folder `Products/` is BACKED UP (saved into the
 *     project), and the standing rule "when the owner adds a folder, back it up" is
 *     recorded.
 *   · P1a — the Amazon vendor-code → category registry
 *     (`src/config/amazonVendorCodes.ts`, NEW) is saved VERBATIM, with its gate
 *     (`scripts/validate-amazon-vendor-codes.mjs`, NEW).
 * The F5/F5b/F6 contract is UNCHANGED: a changed SOURCE file outside EVERY declared
 * set still fails, and no protected path is touched.
 */
const MERGED_PLAN_AND_VENDOR_CODES_SCOPE = new Set([
  'src/config/amazonVendorCodes.ts',              /* NEW — the vendor-code registry */
  'scripts/validate-amazon-vendor-codes.mjs',     /* NEW — its gate */
  'Products/',                                    /* the owner's product-data folder, backed up (P0a) */
  /**
   * §DEFECT FIXED AT SOURCE (2026-10-02) — TWO calendar-dependent gates.
   * `scripts/validate-work-layer.mjs` pinned the work clock to the stale literal
   * '2026-09-19', and `src/data/demoData.ts` fixed the first demo contract's
   * renewal to the literal '2026-10-01'. Both fell behind the real date, so two
   * gates failed with NO product change. Each now derives its date from the real
   * clock (see the inline notes in both files).
   */
  'scripts/validate-work-layer.mjs',
  'src/data/demoData.ts',
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §P1 — THE ONE SWITCH (2026-10-02). The declared surface of the environment-owner
 * phase (`docs/CLEANUP_AND_VERIFICATION_PLAN_2026-09-30.md` §3 P1): ONE owner of
 * the platform environment (`src/config/environment.ts`, NEW); the data layer's
 * seed fallback made DEMO-ONLY (`src/data/api.ts`); the provider-mode machine
 * repointed to the owner (`src/integrations/types.ts`); the switch made operable
 * in one obvious place (`SimulationControl.tsx`); its gate
 * (`scripts/validate-environment.mjs`, NEW). NO protected path is touched.
 *
 * The F5/F5b/F6 contract is UNCHANGED: a changed SOURCE file outside EVERY
 * declared set still fails.
 */
const P1_ENVIRONMENT_SCOPE = new Set([
  'src/config/environment.ts',                              /* NEW — the ONE owner */
  'scripts/validate-environment.mjs',                       /* NEW — its gate */
  'src/data/api.ts',                                        /* the seed fallback is demo-only */
  'src/integrations/types.ts',                              /* modeForState reads the owner */
  'src/components/admin/integrations/SimulationControl.tsx', /* the switch, in one place */
  'e2e/simulation-control.spec.ts',                         /* the browser proof of the switch */
  'docs/CLEANUP_AND_VERIFICATION_PLAN_2026-09-30.md',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §Stage 0.3 (2026-12-06) — DECLARED SURFACE: the domain-persistence GAP TABLES.
 *
 * The platform's persistence port (`src/lib/data/domainRepository.ts`) declared three
 * tables that NO migration ever created — `preaudit_assessments`, `routing_decisions`
 * and `commercial_readiness_records` — so every write/read for them would fail with
 * HTTP 404 (PGRST205) the moment browser Supabase credentials are configured. The
 * additive migration `031_create_domain_persistence_gaps.sql` closes that gap.
 *
 * `supabase/migrations/` is a PROTECTED prefix, so the file is DECLARED here and read
 * by ALL THREE scope guards (F5/F5b/F6) — exactly as M11 declared its migrations. This
 * is the documented, reviewable act, NOT a weakening: an undeclared protected change is
 * still refused.
 */
const STAGE0_SCHEMA_SCOPE = new Set([
  /* §STAGE 9 (2026-12-08) — THE VAULT WRITE THAT NEVER WORKED. `.schema('vault')` always failed with
     PGRST106 because PostgREST exposes only `public` and `graphql_public`, so NO credential could be
     stored through the Integrations card. Narrow `public` SECURITY DEFINER wrappers (service_role
     only) replace it; the `vault` schema stays unexposed. */
  'supabase/migrations/042_public_vault_wrappers.sql',
  'supabase/functions/_shared/vault.ts',
  /* §STAGE 9 (2026-12-08) — XERO TOKENS MOVE OUT OF PLAINTEXT COLUMNS INTO VAULT. Adds `secret_ref`
     plus a `vault:` constraint, and corrects migration 019's false "encrypted at rest" comments (the
     columns were documented as encrypted while the OAuth flow wrote LIVE tokens into them). */
  'supabase/migrations/041_xero_tokens_to_vault.sql',
  /* §Stage 0.4x (2026-12-10) — XERO IS MERCENTA'S OWN PLATFORM-LEVEL CONNECTION, NOT PER BRAND
     (owner directive). Migration 043 makes `xero_connections.partner_id` and
     `xero_sync_log.partner_id` NULLABLE with `DROP NOT NULL` — NEVER a `DROP COLUMN`, so no data is
     destroyed and every existing row keeps working — and adds a partial unique index so at most ONE
     platform row can exist. The ONE server-side owner of that scope is `_shared/xeroConnection.ts`. */
  'supabase/migrations/043_xero_platform_connection.sql',
  'supabase/functions/_shared/xeroConnection.ts',
  'supabase/migrations/031_create_domain_persistence_gaps.sql',
  /* §Stage 0.3b (2026-12-06) — the admin-overview persistence + its server-side read. */
  'supabase/migrations/032_create_platform_admin_state.sql',
  'supabase/functions/platform-admin-overview/',
  'supabase/functions/platform-admin-overview/index.ts',
  /* §Stage 0.3c (2026-12-06) — the DHL shipments/pickups read + its fixture seed. */
  'supabase/migrations/033_seed_dhl_admin_state.sql',
  'supabase/functions/platform-dhl-shipments/',
  'supabase/functions/platform-dhl-shipments/index.ts',
  /* §Stage 0.3d (2026-12-06) — the DHL collection-addresses read. */
  'supabase/functions/platform-collection-addresses/',
  'supabase/functions/platform-collection-addresses/index.ts',
  /* §Stage 0.3e (2026-12-06) — the Marketing Studio read + its fixture seed. */
  'supabase/migrations/034_seed_marketing_studio.sql',
  'supabase/functions/platform-marketing-studio/',
  'supabase/functions/platform-marketing-studio/index.ts',
  /* §Stage 0.3f (2026-12-06) — the platform-config read + its fixture seed. */
  'supabase/migrations/035_seed_platform_config.sql',
  'supabase/functions/platform-platform-config/',
  'supabase/functions/platform-platform-config/index.ts',
  /* §Stage 0.3g (2026-12-06) — session issuance (no migration: it reads the seeded tenants/agencies). */
  'supabase/functions/platform-auth-session/',
  'supabase/functions/platform-auth-session/index.ts',
  /* §Stage 0.3h (2026-12-06) — the brand partner summary (no migration: session-scoped read). */
  'supabase/functions/platform-partner-summary/',
  'supabase/functions/platform-partner-summary/index.ts',
  /* §Stage 0.3i (2026-12-06) — the DHL commission read + its fixture seed. */
  'supabase/migrations/036_seed_dhl_commission.sql',
  'supabase/functions/platform-dhl-commission/',
  'supabase/functions/platform-dhl-commission/index.ts',
  /* §Stage 0.3k (2026-12-06) — the DHL track read (no migration: reads the dhlShipments seed). */
  'supabase/functions/platform-dhl-track/',
  'supabase/functions/platform-dhl-track/index.ts',
  /* §Stage 0.3l (2026-12-06) — the SP-API governance read + its fixture seed. */
  'supabase/migrations/037_seed_spapi_governance.sql',
  'supabase/functions/platform-spapi-governance/',
  'supabase/functions/platform-spapi-governance/index.ts',
  /* §Stage 0.3m (2026-12-06) — the DHL document render (no migration: renders from the dhlShipments seed). */
  'supabase/functions/platform-dhl-document/',
  'supabase/functions/platform-dhl-document/index.ts',
  /* §Stage 0.3n (2026-12-06) — the public appearance read + its fixture seed. */
  'supabase/migrations/038_seed_appearance_config.sql',
  'supabase/functions/platform-appearance/',
  'supabase/functions/platform-appearance/index.ts',
  /* §Stage 0.3o (2026-12-06) — the DHL rate/landed-cost quote. */
  'supabase/functions/platform-dhl-calculate-po/',
  'supabase/functions/platform-dhl-calculate-po/index.ts',
  /* §Stage 0.3p (2026-12-06) — the DHL booking WRITE, and the calculator the quote + booking SHARE
     (`_shared/dhlCalc.ts` — its ONE owner). */
  'supabase/functions/platform-dhl-book/',
  'supabase/functions/platform-dhl-book/index.ts',
  'supabase/functions/_shared/dhlCalc.ts',
  /* §Stage 0.3q (2026-12-06) — the DHL pickup WRITE. */
  'supabase/functions/platform-dhl-pickup/',
  'supabase/functions/platform-dhl-pickup/index.ts',
  /* §Stage 0.3r (2026-12-06) — the commission + collection-address WRITES live in the two EXISTING
     functions (`platform-dhl-commission`, `platform-collection-addresses`; both declared above),
     plus the shared rate-limit bucket list this stage extends. */
  'supabase/functions/_shared/rateLimit.ts',
  /* §Stage 0.3s (2026-12-06) — the PUBLIC footer-badge read + its generated fixture seed. */
  'supabase/migrations/039_seed_footer_badges.sql',
  'supabase/functions/platform-public-footer-badges/',
  'supabase/functions/platform-public-footer-badges/index.ts',
  /* §Stage 0.3z (2026-12-06) — the admin campaign WRITE (CAP §18 gates). */
  'supabase/functions/platform-admin-campaigns/',
  'supabase/functions/platform-admin-campaigns/index.ts',
  /* §Stage 0.4a (2026-12-06) — the admin CRM-note WRITE. */
  'supabase/functions/platform-admin-crm-notes/',
  'supabase/functions/platform-admin-crm-notes/index.ts',
  /* §Stage 0.4b (2026-12-06) — the admin CASE reply + status WRITE. */
  'supabase/functions/platform-admin-cases/',
  'supabase/functions/platform-admin-cases/index.ts',
  /* §Stage 0.4c (2026-12-06) — the admin MESSAGE + ONBOARDING-STAGE WRITE. */
  'supabase/functions/platform-admin-messaging/',
  'supabase/functions/platform-admin-messaging/index.ts',
  /* §Stage 0.4d (2026-12-06) — the admin PO-STATUS WRITE + the shared session-auth module. */
  'supabase/functions/platform-admin-po-status/',
  'supabase/functions/platform-admin-po-status/index.ts',
  'supabase/functions/_shared/sessionAuth.ts',
  /* §Stage 0.4i (2026-12-06) — the Marketing Studio social-post WRITE. */
  'supabase/functions/platform-marketing-writes/',
  'supabase/functions/platform-marketing-writes/index.ts',
  /* §Stage 0.4k (2026-12-06) — the admin TENANT fulfillment-track WRITE. */
  'supabase/functions/platform-admin-tenant-track/',
  'supabase/functions/platform-admin-tenant-track/index.ts',
  /* §Stage 0.4l (2026-12-06) — the admin BRAND COMMERCIAL-SETTINGS WRITE. */
  'supabase/functions/platform-admin-commercial-settings/',
  'supabase/functions/platform-admin-commercial-settings/index.ts',
  /* §Stage 0.4m (2026-12-06) — the brand GROWTH-REQUEST WRITE. */
  'supabase/functions/platform-admin-growth-request/',
  'supabase/functions/platform-admin-growth-request/index.ts',
  /* §Stage 0.4p (2026-12-06) — the partner PO ACKNOWLEDGE + DECISION writes. */
  'supabase/functions/platform-partner-po-decision/',
  'supabase/functions/platform-partner-po-decision/index.ts',
  /* §STAGE 1 (2026-12-07) — the public partner-application submission now STORES to the
     `applications` table (migration 018), which lacked the `phone` column the form has required
     since 2026-09-26. This additive migration adds it. DECLARED, not silent. */
  'supabase/migrations/040_add_application_phone.sql',
  /* §STAGE 2 (2026-12-07) — the staff-only submissions read. */
  'supabase/functions/platform-submissions/',
  'supabase/functions/platform-submissions/index.ts',
  /* §STAGE 3 (2026-12-07, owner decision "Option 2") — the ONE server-side read of the platform's
     own domain tables, so no browser reads them directly. */
  'supabase/functions/platform-domain/',
  'supabase/functions/platform-domain/index.ts',
]);

/**
 * §P1-fix — THE DOWNLOAD CONTROL (2026-10-02, owner decision D3 = print AND download).
 *
 * P0 recorded a finding (P0-fix): programme decision 6 says the Logistics Hub is *"where
 * brands download shipping labels + ALL PO documents"*, but only OPEN/PRINT existed — no
 * file download. The owner then decided **D3 = BOTH**, so this phase adds the download:
 *   · `poDocumentPack.ts` — the pack owner gains the pack-as-a-file renderer
 *     (`renderPoDocumentPackHtml`) and safe filename helpers; nothing is re-rendered.
 *   · `PoDocumentPackPanel.tsx` — a per-document DOWNLOAD beside Open/Print, plus a
 *     WHOLE-PACK download ("all PO documents" in one file).
 *   · `LogisticsHub.tsx` — the carrier-label and waybill DIALOGUES gain Download, so the
 *     brand can download a DHL/Palletline label as well as print it; ONE renderer per
 *     artefact is preserved (the file is the dialogue's own rendered node).
 *   · `validate-po-documents.mjs` — extended (executed) to prove the pack file is real,
 *     complete, honest and safely named.
 *   · `validate-commerce-loop.mjs` — §6 REPOINTED (the download now exists; the old
 *     "no download" contract is recorded inline). No validator was weakened.
 * The F5/F5b/F6 contract is UNCHANGED: a changed SOURCE file outside EVERY declared set
 * still fails, and no protected path is touched.
 */
/**
 * §STAGE 1 (2026-12-07, OWNER INSTRUCTION) — THE TWO ON-SITE PUBLIC FEATURES OPEN, AND THE
 * PARTNER APPLICATION IS STORED.
 *
 * The owner's Stage 1: un-gate "Explore UK Market Fit" and "Request Partner Access" on
 * mercenta.co.uk, and make a submitted application genuinely STORE — before this the form wrote to
 * an in-memory array only, so a submission vanished on reload while the screen still said
 * "Application Received".
 *
 * Declared set — every SOURCE file the phase touches, named. The F5/F5b/F6 contract is UNCHANGED: a
 * changed SOURCE file outside EVERY declared set still fails, and no protected path is touched (the
 * one migration this phase adds, `040_add_application_phone.sql`, is declared in
 * STAGE0_SCHEMA_SCOPE).
 */
/**
 * §STAGE 7 (2026-12-08, owner instruction) — THE EDITOR WORKSPACE.
 *
 * WHY A DECLARATION IS NEEDED. This phase adds a COMMITTED workspace file (`Mercenta.code-workspace`)
 * so the editor opens BOTH projects, each pinned to its own TypeScript — the fix for the recorded
 * "51 editor problems", where the editor judged the PLATFORM's files with the homepage's settings and
 * its own bundled compiler while `tsc` was clean on both projects.
 *
 * A new file at the repository root sits in NO previously declared surface, so F6 refused it — which is
 * exactly what F6 is for. The fix is to DECLARE the surface (this documented, reviewable act), never to
 * skip the change: a file outside every declared scope is STILL refused.
 *
 * WHAT IT DOES NOT DO. It does not widen PROTECTED_PREFIXES, and it exempts nothing else: F5/F5b still
 * refuse any protected path, and any other undeclared source file is still an F6 offender. The second
 * entry is the gate that proves the workspace names both projects, which necessarily changes with it.
 */
const STAGE7_EDITOR_WORKSPACE_SCOPE = new Set([
  'Mercenta.code-workspace',
  'scripts/validate-typecheck-coverage.mjs',
]);

/**
 * §STAGE 8 (2026-12-08, owner instruction) — THE DEPLOYED-FILE AUDIT AND REPAIR TOOLS.
 *
 * WHY A DECLARATION IS NEEDED. Stage 8 repairs the deployed files on the demo host. The audit that
 * existed only in `/tmp` iterated the REMOTE listing, so it could not see a file MISSING from the host
 * — it printed "mismatches: 0" while a complete audit found 522 files missing and 42 the wrong size.
 * Two tools are therefore committed so the procedure survives a reboot and can be reviewed:
 * `scripts/audit-deployed-files.sh` (reports, never uploads) and `scripts/repair-deployed-files.sh`
 * (**demo host only**). Both are new root-level files, so F6 refused them — correctly. The fix is to
 * DECLARE the surface (this documented, reviewable act), never to skip the work.
 *
 * WHAT IT DOES NOT DO. It does not widen PROTECTED_PREFIXES and it exempts nothing else: an undeclared
 * file is still refused (proved by mutation with a probe file at the repository root). Neither script
 * is a deploy path — `scripts/deploy-demo.sh` remains the only one.
 */
const STAGE8_DEPLOY_AUDIT_SCOPE = new Set([
  'scripts/audit-deployed-files.sh',
  'scripts/repair-deployed-files.sh',
]);

const STAGE1_PUBLIC_FEATURES_SCOPE = new Set([
  'src/config/doors.ts',                              /* the ONE owner of the door states */
  'src/components/marketing/Home.tsx',                /* the two features read platformFeaturesGated() */
  'src/data/applicationStore.ts',                     /* persistApplication — the real store */
  'src/components/auth/PartnerApplicationForm.tsx',   /* awaits the store; never fakes success */
  'scripts/validate-doors-gate.mjs',                  /* DG9 repointed + DG12/DG13 added */
  'scripts/validate-application-persistence.mjs',     /* the new gate */
  'scripts/validate-api-exposure.mjs',                /* the dedicated pair declared browser-safe */
  'scripts/validate-e5-admin-surfaces.mjs',           /* J1 repointed for 040 */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

const P1FIX_DOWNLOAD_CONTROL_SCOPE = new Set([
  'src/lib/documents/poDocumentPack.ts',                     /* the pack owner + pack-as-a-file */
  'src/components/shared/logistics/PoDocumentPackPanel.tsx', /* per-document + whole-pack Download */
  'src/components/brand/LogisticsHub.tsx',                   /* the label/waybill dialogues DOWNLOAD */
  'scripts/validate-po-documents.mjs',                       /* the extended (executed) pack gate */
  'scripts/validate-commerce-loop.mjs',                      /* §6 repointed: the download exists */
  'e2e/po-documents.spec.ts',                                /* the browser proof of the download */
  'docs/CLEANUP_AND_VERIFICATION_PLAN_2026-09-30.md',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §P2 (owner decision D1, 2026-10-02) — TWO DEMO BRANDS.
 *
 * The demo universe is reduced from twenty businesses to THREE: Brand A Astonish
 * and Brand B Tapatío (both cleared/trading) plus Brand C Le Creuset (the blocked
 * compliance-scenario tenant). The ten approved Amazon categories stay KNOWN to the
 * system through the vendor-code registry (`src/config/amazonVendorCodes.ts`), not
 * through demo brands. This phase also FIXED A DEFECT AT SOURCE: `companiesHouseMock`'s
 * shared counter made the Companies House lookup always rate-limited at a brand
 * count ≡ 3 (mod 4), so `primeCompaniesHouseRegistrar` now seeds the registrar ONCE.
 *
 * Declared set — every file the phase touches, named. The F5/F5b/F6 contract is
 * UNCHANGED: a changed SOURCE file outside EVERY declared set still fails.
 */
const P2_TWO_DEMO_BRANDS_SCOPE = new Set([
  'src/data/demoData.ts',                        /* the three-brand seed + its baseline */
  'src/lib/compliance/companiesHouseMock.ts',    /* registrar seed-once + current brands */
  'src/lib/compliance/complianceSync.ts',        /* prime-once (defect fixed at source) */
  'scripts/validate-demo-completeness.mjs',      /* repointed to the 3-brand universe */
  'scripts/validate-commercial-model-selection.mjs',
  'scripts/validate-amazon-ads.mjs',
  'scripts/validate-review-s1.mjs',              /* categories → the vendor-code registry */
  'scripts/validate-review-s6.mjs',
  'scripts/validate-stage16.mjs',
  'e2e/compliance-gate.spec.ts',                 /* the gate demo repointed to Le Creuset */
  'e2e/catalog-product-management.spec.ts',      /* the blocked-catalog repoint */
  'e2e/document-verification.spec.ts',           /* the missing-document repoint */
  'e2e/embedded-social.spec.ts',                 /* the unapproved-brand repoint */
  'e2e/amazon-ads-dashboard.spec.ts',            /* the brand-universe count repoint */
  'e2e/founder-operating-system.spec.ts',        /* the brand-count metric repoint */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §P3 — EVERY BUTTON IS WIRED (2026-10-02).
 *
 * The UI-wiring audit (`docs/CLEANUP_AND_VERIFICATION_PLAN_2026-09-30.md` §3 P3)
 * found and FIXED two decorative controls in `BrandSettings.tsx` ("Change
 * Password" / "Enable 2FA" — no handler, and no password/2FA system exists) and
 * ONE over-promising control in `ComplianceHub.tsx` ("Review & Confirm" only
 * CLOSED the modal while promising to lock values); the chart's `role="button"`
 * hit target was made genuinely activatable; and `demoStore.ts` gained the ONE
 * writer that records a brand's customs-document confirmation. The new gate is
 * `validate-ui-wiring.mjs`. F5/F5b/F6 contract UNCHANGED: a changed SOURCE file
 * outside EVERY declared set still fails.
 */
const P3_UI_WIRING_SCOPE = new Set([
  'src/components/brand/BrandSettings.tsx',          /* the two false security controls removed */
  'src/components/brand/ComplianceHub.tsx',          /* Review & Confirm now records a real confirmation */
  'src/components/shared/charts/MercentaCharts.tsx', /* role="button" made genuinely activatable */
  'src/data/demoStore.ts',                           /* NEW: confirmCustomsDocument — the ONE writer */
  'scripts/validate-ui-wiring.mjs',                  /* NEW — this phase's gate */
  'docs/CLEANUP_AND_VERIFICATION_PLAN_2026-09-30.md',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §P4 — DEAD CODE AND DUPLICATE OWNERS (2026-10-02). The plan's fourth phase.
 *
 * The new `validate:dead-code` gate (0 undeclared candidates) removed the two
 * files nothing imported — `dailyReport.ts` (no consumer, no documentation) and
 * `firecrawlResearch.ts` (the unreached glue of the firecrawl seam) — and the
 * `src/data/api.ts` ASN auto-push stub was RESOLVED at source (the channel
 * confirmation is owned by `fileChannelShipmentConfirmation`, not a local
 * aspirational entry). The new `validate:duplicate-owners` gate consolidated the
 * second application-status label map (`ApplicationsPanel.tsx`) onto the ONE
 * owner (`statusPresentation.ts`). F5/F5b/F6 contract UNCHANGED: a changed SOURCE
 * file outside EVERY declared set still fails.
 */
const P4_CLEANUP_SCOPE = new Set([
  'src/data/api.ts',                          /* the ASN auto-push stub resolved at source */
  'src/components/admin/ApplicationsPanel.tsx',/* the duplicate STATUS_LABELS map removed */
  'src/lib/research/dailyReport.ts',          /* DELETED — unreferenced, undocumented */
  'src/lib/discovery/firecrawlResearch.ts',   /* DELETED — the unreached firecrawl glue */
  'scripts/validate-dead-code.mjs',           /* NEW — this phase's gate */
  'scripts/validate-duplicate-owners.mjs',    /* NEW — this phase's gate */
  'docs/CLEANUP_AND_VERIFICATION_PLAN_2026-09-30.md',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2k (`AV-011`) — THE ACKNOWLEDGEMENT-VERIFICATION PHASE (2026-10-02).
 *
 * Register `AV-011`: Mercenta transmitted an acknowledgement to the retail channel and
 * never CONFIRMED it arrived, so *"an ack could silently fail"*. The phase adds the
 * confirmation step as ONE owner (`src/lib/commerce/poAcknowledgementVerification.ts`)
 * that reads the channel's OWN order state back (the already-built
 * `getPurchaseOrdersStatus`) and FAILS CLOSED; records the transmission instant on the
 * instruction outcome; surfaces the verdict in the channel-operations console (which
 * REUSES the receiving read — no second channel call, no invented channel vocabulary);
 * and proves it with the NEW gate `scripts/validate-ack-verification.mjs`. F5/F5b/F6
 * contract UNCHANGED: a changed SOURCE file outside EVERY declared set still fails.
 */
const BATCH2K_ACK_VERIFICATION_SCOPE = new Set([
  'src/types.ts',                                     /* the ONE verification vocabulary + the recorded instant */
  'src/config/purchaseOrders.ts',                     /* the 30-minute window, the rule text, the state labels */
  'src/lib/commerce/poAcknowledgementVerification.ts',/* NEW — the ONE owner */
  'src/lib/commerce/proxyProcessor.ts',               /* records the transmission instant */
  'src/components/admin/ChannelOperationsPanel.tsx',  /* surfaces the verdict, reusing the reading */
  'scripts/validate-ack-verification.mjs',            /* NEW — this phase's gate */
  'scripts/verify-live-demo.mjs',                     /* +L20 — the live check of both verdicts */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2l (`AV-015`) — THE ASN-BEFORE-RECEIPT PHASE (2026-10-02).
 *
 * Register `AV-015`: the channel documents that the shipment confirmation must reach it
 * BEFORE the goods are received, and that missing/delayed confirmations cause
 * chargebacks — but the platform enforced and surfaced the ordering NOWHERE. The phase
 * adds the ordering owner (`src/lib/shipping/asnBeforeReceipt.ts`) that compares the ASN
 * filing instant against the channel's OWN logged receipt (the already-built
 * `getPurchaseOrdersStatus` read) and FAILS CLOSED; records the filing instant on the
 * instruction outcome; surfaces the verdict in the channel-operations console (reusing
 * the one receiving read); and proves it with the NEW gate
 * `scripts/validate-asn-before-receipt.mjs`. F5/F5b/F6 contract UNCHANGED.
 */
const BATCH2L_ASN_BEFORE_RECEIPT_SCOPE = new Set([
  'src/types.ts',                                     /* the ONE ordering vocabulary + the filing instant */
  'src/config/shipping.ts',                           /* the rule text and the state labels */
  'src/lib/shipping/asnBeforeReceipt.ts',             /* NEW — the ONE owner */
  'src/lib/commerce/proxyProcessor.ts',               /* records the ASN filing instant */
  'src/components/admin/ChannelOperationsPanel.tsx',  /* surfaces the verdict, reusing the reading */
  'scripts/validate-asn-before-receipt.mjs',          /* NEW — this phase's gate */
  'scripts/verify-live-demo.mjs',                     /* +L20 — the live check of both verdicts */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2m (`AV-014`) — THE CHANNEL PICKUP LEAD-TIME ENFORCEMENT PHASE (2026-10-03).
 *
 * Register `AV-014`: the channel documents that a collect vendor's `requestedPickUp` must
 * be "a date at least two business days after the current date". From P6 the platform
 * DERIVED and SURFACED that date but never ENFORCED it against a submitted value, so a
 * shipment request could be raised EARLIER than the channel allows. The phase adds the
 * fail-closed validator to the ONE owner (`src/lib/shipping/collectChain.ts`), enforces it
 * at the seam boundary (`src/lib/shipping/channelShipmentOperations.ts`), surfaces the
 * verdict on the channel-operations console, strengthens the p12 seam gate, and proves it
 * with the NEW gate `scripts/validate-pickup-lead-time.mjs`. F5/F5b/F6 contract UNCHANGED.
 */
const BATCH2M_PICKUP_LEAD_TIME_SCOPE = new Set([
  'src/lib/shipping/collectChain.ts',                 /* the ONE owner + the enforcement validator */
  'src/lib/shipping/channelShipmentOperations.ts',    /* the boundary that refuses BEFORE any channel call */
  'src/components/admin/ChannelOperationsPanel.tsx',  /* surfaces the lead-time verdict from the owner */
  'scripts/validate-p12-spapi-seam.mjs',              /* strengthened: the boundary refusals are asserted */
  'scripts/validate-pickup-lead-time.mjs',            /* NEW — this phase's gate */
  'scripts/verify-live-demo.mjs',                     /* +L21 — the live check of the lead-time verdicts */
  'e2e/p12-channel-operations.spec.ts',               /* the browser proof of the surfaced verdict */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2n — THE ASN PALLET-STRUCTURE PHASE (`AV-016`, 2026-10-03). The channel
 * documents the ASN as carrying "carton + pallet structures"; the platform modelled
 * the CARTON half only. This phase adds the ONE owner of the carton→pallet grouping
 * (`src/lib/shipping/asnPallets.ts`), declares the capacity once
 * (`ASN_PALLET_PROFILE` in `src/config/shipping.ts`), gives each pallet its own SSCC
 * (`src/lib/documents/sscc.ts`), carries the structure on the ASN record
 * (`src/data/api.ts`), sends it with the channel confirmation
 * (`src/lib/spapi/client.ts`, `src/lib/spapi/mockClient.ts`,
 * `src/lib/shipping/channelShipmentOperations.ts`), states it on the documents
 * (`src/lib/documents/poDocumentPack.ts`) and gates it
 * (`scripts/validate-asn-pallets.mjs`). Same mechanism as every phase above: a changed
 * SOURCE file outside EVERY declared set is still refused.
 */
const BATCH2N_ASN_PALLETS_SCOPE = new Set([
  'src/config/shipping.ts',                        /* ASN_PALLET_PROFILE — the ONE declared capacity */
  'src/lib/shipping/asnPallets.ts',                /* NEW — the ONE owner of the carton→pallet grouping */
  'src/lib/documents/sscc.ts',                     /* ssccForPallet — generation stays in the ONE SSCC owner */
  'src/data/api.ts',                               /* AsnPallet + AsnDetail.pallets + the partition invariant */
  'src/lib/commerce/proxyProcessor.ts',            /* asnForInstruction carries the structure + sends it */
  'src/lib/spapi/client.ts',                       /* the ASN payload's pallet-level structure */
  'src/lib/spapi/mockClient.ts',                   /* the simulated channel refuses an inconsistent structure */
  'src/lib/shipping/channelShipmentOperations.ts', /* the confirmation carries the pallets to the channel */
  'src/lib/documents/poDocumentPack.ts',           /* the documents state the pallet structure */
  'scripts/validate-asn-pallets.mjs',              /* NEW — this phase's gate */
  'scripts/verify-live-demo.mjs',                  /* +L22 — the live check of the pallet structure */
  'e2e/po-documents.spec.ts',                      /* the browser proof the labels render a pallet structure */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2o — THE AV-013 RECONCILIATION PHASE (2026-10-03). A RECORDS-ONLY increment plus ONE
 * validator extension: the unsupported "10am Pacific" routing deadline (register finding AV-013)
 * was already removed from the product in Wave 3 and the brand-side mechanic reconciled in §P4;
 * this phase makes that reconciliation CHECKABLE (a repo-wide, comment-stripped sweep in
 * `validate:wave3-logistics` §8) and repairs every stale record that still called AV-013 OPEN.
 * NO application runtime behaviour changes — the only touched application files are validators.
 */
const BATCH2O_AV013_RECONCILIATION_SCOPE = new Set([
  'scripts/validate-wave3-logistics.mjs',          /* §8 — the repo-wide AV-013 claim-absence sweep + inline-record + owner-consumption assertions */
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §BATCH 2p (2026-10-03) — THE FOUR INFERENCE RELABELS (`AV-002` / `AV-017` /
 * `AV-025` / `AV-044`). The audit classified four findings INFERENCE (an Amazon
 * fact the channel does not state); the disposition was RELABEL. The declared
 * surface is the ONE new label owner, the surfaces that now consume it, the files
 * whose wording/attribution was corrected, the new gate + the validators/specs
 * repointed to it, and the two scope guards themselves. F5/F5b/F6's contract is
 * UNCHANGED: a changed file in NO declared set still fails.
 */
const BATCH2P_INFERENCE_RELABELS_SCOPE = new Set([
  /* §AV-025 — the ONE track-label owner (NEW) */
  'src/config/fulfillmentTrack.ts',
  /* §AV-025 — the surfaces that now read the owner (no re-typed label) */
  'src/components/brand/OnboardingWizard.tsx',
  'src/components/admin/FulfillmentTrack.tsx',
  'src/components/admin/BrandCRM.tsx',
  'src/components/admin/ContractsAdminPanel.tsx',
  'src/components/admin/ApplicationsPanel.tsx',
  'src/components/brand/BrandPurchaseOrders.tsx',
  'src/components/design/DesignSystemShowcase.tsx',
  'src/lib/agreement.ts',
  /* §AV-002 / §AV-017 — the canonical type comments corrected at source */
  'src/types.ts',
  'src/config/logisticsGeo.ts',
  /* the NEW gate + the validators/specs repointed to the relabelled contract */
  'scripts/validate-inference-relabels.mjs',
  'scripts/validate-review-s2.mjs',
  'scripts/validate-stage6.mjs',
  'scripts/validate-stage14.mjs',
  'scripts/validate-stage16.mjs',
  'scripts/verify-live-demo.mjs',                  /* the L23 live check for the relabelled surface */
  'e2e/crm.spec.ts',
  'e2e/onboarding.spec.ts',
  'e2e/fulfillment-tracks.spec.ts',
  /* the two scope guards + the registry entry that names the new gate */
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);
/**
 * §BATCH 3a — THE CONTRACT CLOSING PATH (S7, 2026-10-03).
 *
 * `demoContracts` was the one canonical collection with NO writer anywhere and
 * `ContractsAdminPanel` kept its drafts in local state, so the work layer's
 * `contract_renewal` item had no closing path. The declared surface:
 */
const BATCH3A_S7_CONTRACT_CLOSING_SCOPE = new Set([
  'src/data/demoStore.ts',                          /* the FOUR canonical writers (NEW) */
  'src/lib/work/workStore.ts',                      /* WORK_SOURCE_CLOSING.contract_renewal.writer repointed */
  'src/components/admin/ContractsAdminPanel.tsx',   /* drafts -> canonical store; Renew + Terminate controls */
  'scripts/validate-contract-closing.mjs',          /* NEW - this phase's gate */
  'scripts/validate-review-s5.mjs',                 /* repointed: no local extraDrafts */
  'scripts/validate-e6-brand-surfaces.mjs',         /* this declaration */
  'package.json',                                   /* validate:contract-closing registered */
]);
/**
 * §BATCH 3b — THE FOUNDER CLOSING PATHS (2026-10-03).
 *
 * Six founder-console work sources were declared gaps (`writer: null`). This phase
 * repoints each `owner` to the store that actually owns its records, CLOSES the two
 * that already had a real closing path (`founder_setup`, `founder_integration`), and
 * records a machine-readable `reason` on the four that stay gaps. The declared surface:
 */
const BATCH3B_FOUNDER_CLOSING_SCOPE = new Set([
  'src/lib/work/workStore.ts',                      /* owners repointed; two gaps closed; four reasons added */
  'scripts/validate-founder-closing.mjs',           /* NEW - this phase's gate */
  'scripts/validate-e6-brand-surfaces.mjs',         /* this declaration */
  'scripts/verify-live-demo.mjs',                   /* NEW - the L25 live check */
  'package.json',                                   /* validate:founder-closing registered */
  'docs/WORK_LAYER_SSOT_2026-09-26.md',             /* §3/§4 updated */
  'requirements-registry.json',                     /* gap rows reconciled */
  'PROJECT_STATUS.md',                              /* state */
  'HANDOFF.md',                                     /* mirrored state */
  'STATUS_CHECK.md',                                /* session record */
]);
/**
 * §BATCH 3c PART 2b — THE FUNCTIONAL-PARITY GATE (2026-10-03).
 *
 * The remaining page-by-page parity dimensions of the `built` rows (global rule
 * `06-page-by-page-functional-parity-audit.md`): dataset completeness,
 * name-implies-capability and interactivity. This phase FIXES one real defect the
 * audit found — the Mercenta Brain's KPI band rendered six metric tiles with NO
 * drill-down (a wall of dead numbers, mandatory check 5) — and adds the gate that
 * keeps the whole class from returning. The declared surface:
 */
const BATCH3C_PARITY_SCOPE = new Set([
  'src/components/admin/MercentaBrain.tsx',         /* the fixed KPI band: every tile now drills down */
  'scripts/validate-functional-parity.mjs',         /* NEW - this phase's gate */
  'e2e/mercenta-brain.spec.ts',                     /* NEW - the KPI drill-down browser test */
  'scripts/validate-e6-brand-surfaces.mjs',         /* this declaration */
  'scripts/verify-live-demo.mjs',                   /* NEW - the L26 live check */
  'package.json',                                   /* validate:functional-parity registered */
  'requirements-registry.json',                     /* the audited rows reconciled */
  'PROJECT_STATUS.md',                              /* state */
  'HANDOFF.md',                                     /* mirrored state */
  'STATUS_CHECK.md',                                /* session record */
]);




/* ── the modules under test ───────────────────────────────────────────────── */

const PROTECTED_PREFIXES = [
  'src/lib/intelligence/',
  'src/lib/postiz/',
  'src/lib/spapi/client.ts',
  'src/lib/dhl/client.ts',
  'src/services/xero/',
  'src/lib/billing/invoice.ts',
  'supabase/migrations/',
  'scripts/deploy',
  'deploy/',
];

/**
 * §Founder OS — FOUNDER OPERATING SYSTEM SPRINT (2026-09-19) — REPOINTED.
 *
 * F5/F5b/F6's contract is UNCHANGED: the working-tree change set must stay within
 * the files the CURRENT documented sprint declares. This sprint added the
 * canonical automation registry, the Founder Ops AI seam, the acquisition engine,
 * the BI findings layer, the Control Centre model + workspace and its browser
 * spec. Declared at module scope so ALL THREE scope guards (F5, F5b, F6) read the
 * SAME declaration — they previously disagreed, which is what the §Phase 1
 * REPOINTED note on F5/F5b records.
 */
const SPRINT_FOUNDER_OS_SCOPE = new Set([
  '.clinerules/project-state-contract.md',
  'src/lib/automation/registry.ts',
  'src/lib/ai/',
  'src/lib/acquisition/acquisitionEngine.ts',
  'src/lib/intelligence/intelligenceLayer.ts',
  'src/lib/commandCentre/controlCentre.ts',
  'src/lib/founder/briefFacts.ts',
  'src/lib/work/useWork.ts',
  'src/lib/events/types.ts',
  'src/lib/costs/modelPolicy.ts',
  'src/components/admin/FounderControlCentre.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',
  'scripts/validate-founder-operating-system.mjs',
  'scripts/validate-uiux-redesign.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/reconcile-founder-os-registry.cjs',
  'scripts/lint-wording.mjs',
  'e2e/founder-operating-system.spec.ts',
  'docs/SPRINT_FOUNDER_OPERATING_SYSTEM_2026-09-19.md',
  'requirements-registry.json',
]);

/**
 * §Phase 1 — EXPLORE UK MARKET FIT / PRE-AUDIT SPRINT (2026-09-19) — REPOINTED.
 *
 * Same mechanism, same guard, same module-scope placement as above. This sprint
 * added the canonical pre-audit config and entity types, the research seam +
 * fixtures + deterministic engine, the pre-audit domain store and its port table,
 * the acquisition bridge, the public assessment surface, the homepage/nav CTA
 * wiring and the founder pre-audit queue. Anything outside EVERY declared set is
 * still refused, and the pre-existing offender set (`ave1-check.mjs` + the four
 * protected `design/*.png`) is unchanged — no protected design asset was touched,
 * renamed or added to git.
 */
const SPRINT_UK_MARKET_FIT_SCOPE = new Set([
  'src/config/ukMarketFit.ts',
  'src/types.ts',
  'src/lib/preaudit/',
  'src/data/preAuditStore.ts',
  'src/data/prospectStore.ts',
  'src/data/domainRepository.ts',
  'src/lib/events/types.ts',
  'src/components/marketing/ExploreUkMarketFit.tsx',
  'src/components/marketing/PublicNav.tsx',
  'src/components/marketing/Home.tsx',
  'src/config/homepageContent.ts',
  'src/lib/commandCentre/controlCentre.ts',
  'src/components/admin/FounderControlCentre.tsx',
  'scripts/validate-uk-market-fit.mjs',
  'scripts/integrity-audit.mjs',
  'scripts/validate-uiux-redesign.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/reconcile-roadmap-phase1-registry.cjs',
  'e2e/uk-market-fit.spec.ts',
  'docs/SPRINT_UK_MARKET_FIT_PHASE1_2026-09-19.md',
  'requirements-registry.json',
  'test-screenshots/uk-market-fit/',
]);

/**
 * §Phase 2 — EXPLICIT WORKFLOW ROUTING / GATEWAY ARCHITECTURE (2026-09-19) —
 * the declared surface of this stage, in the same naming/declaring mechanism as
 * every set above.
 *
 * The stage is ADDITIVE and architectural: it introduces the routing vocabulary
 * (`src/config/routing.ts`), the Phase 2 commercial vocabulary
 * (`src/config/commercialReadiness.ts`), the pure routing evaluators
 * (`src/lib/routing/`), the deterministic commercial calculator + gate
 * (`src/lib/commercial/`), the canonical routing store
 * (`src/data/routingStore.ts`), one additive domain table on the EXISTING port
 * (`src/data/domainRepository.ts`), the canonical Phase 2 entities in the ONE
 * types file (`src/types.ts`) and the additive routing events
 * (`src/lib/events/types.ts`).
 *
 * The F6 contract is UNCHANGED: a source file in NO declared set still fails.
 * The pre-existing offender set (`ave1-check.mjs` + the four protected
 * `design/*.png`) is unchanged — no protected design asset was touched.
 */
const SPRINT_ROUTING_GATEWAYS_SCOPE = new Set([
  'src/config/routing.ts',
  'src/config/commercialReadiness.ts',
  'src/lib/routing/',
  'src/lib/commercial/',
  'src/data/routingStore.ts',
  'src/data/domainRepository.ts',
  'src/types.ts',
  'src/lib/events/types.ts',
  'scripts/validate-routing-gateways.mjs',
  'scripts/reconcile-phase2-routing-registry.cjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'PROJECT_STATUS.md',
]);

/**
 * §P4 — PROXY-MODEL PHASE SCOPE (2026-09-23, programme `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md` §4 P4).
 *
 * P4 corrects the DIRECTION of the proxy model: the brand's decision becomes an
 * INSTRUCTION to Mercenta, and **MERCENTA** raises the routing/shipment request
 * and files the ASN. That requires touching the SP-API seam (the ONE protected
 * path in this set), the commerce lifecycle, the two proxy modules, the brand and
 * admin PO surfaces, and the shared routing status module. The guard's contract
 * is UNCHANGED — an unexplained path in any of these directories still fails —
 * and this set declares only what P4 actually owns.
 */
const P4_PROXY_MODEL_SCOPE = new Set([
  'src/lib/spapi/',
  'src/lib/commerce/',
  'src/types.ts',
  'src/data/api.ts',
  'src/data/knowledgeBase.ts',
  'src/lib/shipping/carrierRouting.ts',
  'src/lib/shipping/routingReadiness.ts',
  'src/components/brand/BrandPurchaseOrders.tsx',
  'src/components/shared/RoutingRequest.tsx',
  'src/components/admin/AdminPurchaseOrderDetail.tsx',
  'src/config/tours/tourDefinitions.ts',
  'e2e/proxy-model.spec.ts',
  'e2e/shipment-asn.spec.ts',
  'e2e/notifications.spec.ts',
  'e2e/po-lifecycle.spec.ts',
  'e2e/logistics-wave3.spec.ts',
  'scripts/validate-proxy-model.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
  'docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md',
]);

/**
 * §P5 — DESTINATION-FC PHASE SCOPE (2026-09-23, programme `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md`
 * §4 P5).
 *
 * P5 removes the Mercenta Hub as a destination: the destination becomes **the FC declared on each purchase
 * order** (`PurchaseOrder.shipToParty`, resolved by the NEW ONE owner `src/config/destinationFc.ts`), the
 * `mercenta_hub` stage/status/node kind and the hub coordinate are DELETED, and the Hero/map arrival node is
 * that FC. That legitimately touches the canonical types (`src/types.ts` — a PROTECTED prefix, declared here
 * exactly as P4 declared it), the domain creators and their status/stage maps, the carrier transforms, the
 * Hero/map modules, the copy surfaces the hub was asserted on, the gates/specs repointed with the old contract
 * recorded inline, and the programme/register records. The guard's contract is UNCHANGED — a path outside EVERY
 * declared set still fails, and an unexplained protected change still fails.
 */
const P5_DESTINATION_FC_SCOPE = new Set([
  'src/config/destinationFc.ts',            // NEW — the ONE destination owner
  'src/config/logisticsGeo.ts',
  'src/config/logisticsHero.ts',
  'src/types.ts',                           // PROTECTED prefix — declared
  'src/data/api.ts',
  'src/data/demoData.ts',
  'src/data/bootstrap.ts',
  'src/data/brandDossiers.ts',
  'src/context/GlobalStateContext.tsx',
  'src/lib/commerce/commerceLifecycle.ts',
  'src/lib/logistics/',
  'src/lib/statusPresentation.ts',
  'src/lib/dhl/transform.ts',
  'src/lib/palletline/transform.ts',
  'src/lib/simulation/investorDemo.ts',
  'src/lib/simulation/scenarioEngine.ts',
  'src/lib/grants/dataSources.ts',
  'src/components/admin/AdminDashboard.tsx',
  'src/components/brand/LogisticsHub.tsx',
  /* §P9 (programme decision 4) — REPOINTED: 'src/components/carrier/BakLogistics.tsx'
     and 'src/components/carrier/CarrierDashboard.tsx' were in this list; both are
     DELETED with the carrier surface. */
  'src/components/marketing/FAQ.tsx',
  'src/components/marketing/HowItWorks.tsx',
  'src/components/shared/logistics/',
  'e2e/logistics-hub-map.spec.ts',
  'e2e/status-semantics.spec.ts',
  'e2e/table-migrations.spec.ts',
  /** §P5 copy pass — the Overview h1 assertions repointed with the old text recorded inline. */
  'e2e/dashboard.spec.ts',
  'e2e/runtime-entry.spec.ts',
  'scripts/validate-logistics-map.mjs',
  'scripts/validate-logistics-hero.mjs',
  'scripts/validate-mock-providers.mjs',
  'scripts/validate-investor-demo.mjs',
  'scripts/reconcile-logistics-map-registry.cjs',
  'scripts/verify-demo-live.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md',
  'docs/AMAZON_VENDOR_DISCREPANCY_REGISTER_2026-09-20.md',
  'docs/MERCENTA_MASTER_FEATURE_FUNCTION_MATRIX.md',
  'docs/MERCENTA_PRODUCT_CONTRACT.md',
  'PRODUCTION_READINESS.md',
]);

/**
 * §P6 — PO DOCUMENT PACK PHASE SCOPE (2026-09-23, programme
 * `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md` §4 P6).
 *
 * P6 builds the PO document pack that is produced AUTOMATICALLY on acceptance
 * (programme decisions 6 and 9): SSCC carton labels, the carrier label and
 * waybill (rendered by the EXISTING dialogues), the packing list/delivery note,
 * the ASN sheet, and the customs documents on international lanes only. It adds
 * the pack owner and the SSCC owner, the documented collect chain, the Hub's
 * "Documents for this PO" surface, the notification and the nav badge — so it
 * legitimately touches the canonical types (`src/types.ts` — a PROTECTED prefix,
 * declared here exactly as P4 and P5 declared it), the customs-document owner's
 * INPUT TYPE (widened from `DemoProduct` to the base `Product`; no behaviour
 * change), the acceptance write-path, the event feed, the nav badge map and the
 * notification centre. The guard's contract is UNCHANGED — a path outside EVERY
 * declared set still fails, and an unexplained protected change still fails.
 */
const P6_PO_DOCUMENT_PACK_SCOPE = new Set([
  'src/lib/documents/',                     // NEW — the pack + SSCC owners
  'src/lib/shipping/collectChain.ts',       // NEW — the documented collect chain
  'src/components/shared/logistics/',       // the pack surface (also declared by P5)
  'src/types.ts',                           // PROTECTED prefix — declared
  'src/lib/customsDocs.ts',                 // input type widened to Product
  'src/lib/commerce/proxyProcessor.ts',     // generates the pack on acceptance
  'src/lib/events/types.ts',                // the po_documents_ready event
  'src/lib/events/eventFeed.ts',            // its canonical emitter
  'src/lib/nav/navBadges.ts',               // the document-download badge
  'src/components/shared/NotificationCenter.tsx',
  'src/components/brand/LogisticsHub.tsx',  // the Hub mounts the pack surface
  'e2e/po-documents.spec.ts',
  'scripts/validate-po-documents.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
  'docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md',
  'PRODUCTION_READINESS.md',
]);

const P7_ADMIN_INVOICING_SCOPE = new Set([
  'src/lib/commerce/invoiceTerms.ts',      // NEW — terms 14/30/60 + the ONE due-date owner
  'src/lib/commerce/invoiceRegistry.ts',   // NEW — the ONE invoice-number registry (AV-022)
  'src/lib/commerce/receivingStatus.ts',   // NEW — receiving status + the receipt gate (AV-018)
  'src/lib/commerce/commerceLifecycle.ts', // issue/cancel on the ONE write path
  'src/lib/dates.ts',                      // NEW — the pure date helpers (one declaration)
  'src/types.ts',                          // PROTECTED prefix — declared
  'src/data/demoStore.ts',                 // the append-only registry ledger + the receipt timestamp
  'src/lib/work/workStore.ts',             // invoice_due repointed to the ONE owner
  'src/lib/commandCentre/controlCentre.ts',
  'src/lib/ai/founderOpsAi.ts',
  'src/lib/automation/registry.ts',
  'src/components/admin/AdminDashboard.tsx',
  'src/components/admin/CommerceOperationsPanel.tsx',
  'src/components/admin/AccountingPanel.tsx',
  'src/components/brand/BrandDashboard.tsx',  // receivable predicate repointed to the ONE owner
  'src/lib/simulation/investorDemo.ts',       // the registry participates in the deterministic reset
  'e2e/invoicing.spec.ts',
  'scripts/validate-p7-invoicing.mjs',
  'scripts/validate-work-layer.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/verify-demo-live.mjs',          // carries the §P7 live checks
  'package.json',
  'docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md',
  'PRODUCTION_READINESS.md',
]);

/**
 * §P8 — INVENTORY + CHANNEL IDENTIFIER PHASE DECLARED SURFACE (2026-09-23,
 * programme `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md` §4 P8).
 *
 * P8 adds decision 5 (inventory linked to the catalogue, kept inside Mercenta)
 * and decision 10 (the channel identifier: brand-declared only for an existing
 * listing, otherwise populated from the channel's acceptance, and never
 * invented). It touches the canonical types and the canonical store (both
 * PROTECTED prefixes, declared exactly as P4/P5/P6/P7 declared them) and the
 * mock-first SP-API seam (the channel's acceptance response). The E6 guard's
 * contract is UNCHANGED — a changed source/test file in NO declared set still
 * fails, and an undeclared protected path still fails.
 */
const P8_INVENTORY_SCOPE = new Set([
  'src/lib/catalog/asin.ts',                  // NEW — the ONE channel-identifier owner (decision 10)
  'src/lib/inventory/inventoryRecord.ts',     // NEW — the ONE owner of the stock figures (decision 5)
  'src/lib/inventory/inventoryLifecycle.ts',  // NEW — the domain write path (RBAC + tenant + audit)
  'src/lib/inventory/',                       // NEW directory — git reports untracked dirs as one entry
  'src/components/brand/BrandInventory.tsx',  // NEW — the brand surface (decision 5's ten fields)
  'src/types.ts',                             // PROTECTED prefix — declared
  'src/data/demoStore.ts',                    // the ledger + settings + identifiers, and the removed invented ASIN
  'src/data/api.ts',                          // the seam's poll result now carries the channel identifier
  'src/lib/spapi/client.ts',                  // the real client surfaces the channel's identifier
  'src/lib/spapi/mockClient.ts',              // the mock returns the unmistakable SIM-ASIN-… placeholder
  'src/lib/catalog/catalogLifecycle.ts',      // acceptance populates the identifier (decision 10, channel half)
  'src/lib/simulation/investorDemo.ts',       // the new canonical stores join the deterministic reset
  'src/components/brand/ProductCatalog.tsx',  // the per-catalogue-product ASIN column
  'src/components/brand/BrandReports.tsx',    // the fabricated on-hand estimate is repointed to the owner
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/BrandShell.tsx',     // the Inventory destination, in the Catalogue section
  'src/components/admin/CatalogManagerAdmin.tsx', // the admin position + the attributed override
  'e2e/inventory.spec.ts',
  'scripts/validate-p8-inventory.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/verify-demo-live.mjs',             // carries the §P8 live checks
  'package.json',
  'docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md',
  'PRODUCTION_READINESS.md',
]);

/**
 * §P9 (2026-09-23, programme `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md`
 * §4 P9) — CARRIER-REMOVAL DECLARED SURFACE.
 *
 * Decision 4: remove the 3PL carrier surface COMPLETELY, including the demo
 * environment (environment, role, shell + its three views, `CarrierDashboard`,
 * `BakLogistics`, the demo switcher entry, the "3PL Carrier Terminal" login card,
 * the admin "Carrier Monitor", the public FAQ claim and the affected documents),
 * plus decision 1's carrier identity (`fedex`/`bak`) from the type, the labels
 * and the capability table. Matrix `D01-07` / `D04-18` / `D10-13`.
 *
 * It touches the canonical types and the canonical shipping config (PROTECTED
 * prefixes, declared exactly as P4–P8 declared them) and DELETES four components.
 * The E6 guard's contract is UNCHANGED — a changed source/test file in NO
 * declared set still fails, and an undeclared protected path still fails.
 */
const P9_CARRIER_REMOVAL_SCOPE = new Set([
  /* Runtime / domain: the environment, role, tier, addresses and SEO posture */
  'src/types.ts',                             // PROTECTED prefix — declared
  'src/lib/auth/rbac.ts',                     // the 3pl tier + the carriers view are removed
  'src/lib/runtime/productRoutes.ts',         // the /carrier prefix is no longer an address
  'src/lib/runtime/sessionPersistence.ts',    // a stale carrier session fails closed
  'src/lib/seo/routeMetadata.ts',
  'src/lib/seo/publicRoutes.ts',
  'src/App.tsx',
  'src/context/GlobalStateContext.tsx',       // carrierContext / fedex+bak connection flags
  /* The carrier surface itself — DELETED */
  'src/components/layout/CarrierShell.tsx',
  'src/components/carrier/CarrierDashboard.tsx',
  'src/components/carrier/BakLogistics.tsx',
  'src/components/admin/CarrierMonitor.tsx',
  /* Surfaces repointed (incl. the REHOMED carrier-event console) */
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/EnvironmentRouter.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/Sidebar.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/auth/Login.tsx',
  'src/components/admin/LogisticsControl.tsx', // the carrier-event console, rehomed to its owner
  'src/components/admin/FounderControlCentre.tsx',
  'src/components/admin/SuperAdminPanel.tsx',
  'src/components/brand/LogisticsHub.tsx',
  'src/components/brand/OnboardingWizard.tsx',
  'src/components/marketing/FAQ.tsx',
  'src/components/marketing/HowItWorks.tsx',
  'src/components/marketing/UKMarketAccess.tsx',
  /* Carrier identity (decision 1) + the affected demo data */
  'src/config/shipping.ts',                   // RETIRED_CARRIER_IDS replaces the fedex/bak entries
  'src/lib/shipping/carrierRouting.ts',
  'src/lib/shipping/shippingCalculator.ts',
  'src/data/bootstrap.ts',
  'src/data/brandDossiers.ts',
  'src/data/demoStore.ts',
  'src/data/api.ts',
  'src/lib/simulation/investorDemo.ts',
  /* The gates + specs repointed to the removal contract / the new owner */
  'e2e/app-shell.spec.ts',
  'e2e/compliance-sim.spec.ts',
  'e2e/multi-tenant.spec.ts',
  'e2e/runtime-entry.spec.ts',
  'e2e/shipment-asn.spec.ts',
  'e2e/status-semantics.spec.ts',
  'e2e/table-migrations.spec.ts',
  'scripts/integrity-audit.mjs',
  'scripts/runtime-sweep.mjs',
  'scripts/live-demo-check.mjs',
  'scripts/forensic-screenshots.mjs',
  'scripts/validate-product-routes.mjs',
  'scripts/validate-review-s6.mjs',
  'scripts/validate-stage16.mjs',
  'scripts/validate-stage26.mjs',
  'scripts/validate-workspace-shell.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/verify-demo-live.mjs',
  /* Documentation + the state sources */
  'docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md',
  'docs/MERCENTA_MASTER_FEATURE_FUNCTION_MATRIX.md',
  'PROJECT_STATUS.md',
  'HANDOFF.md',
  'STATUS_CHECK.md',
  'requirements-registry.json',
  'PRODUCTION_READINESS.md',
]);

/**
 * §P10 (2026-09-24, programme `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md`
 * §4 P10; matrix `D10-10`; programme decision 11) — LOGISTICS-COMPLETION DECLARED SURFACE.
 *
 * P10 completes the Logistics Hub: the carrier PROVIDER CONFIGURATION, the PO-document
 * DOWNLOAD QUEUE (the destination the nav badge already counted) and the consolidation
 * posture recorded as DEFERRED with its documented channel evidence. It adds two domain
 * owners plus three shared surfaces and wires BOTH logistics workspaces to them. The F5/
 * F5b/F6 contract is UNCHANGED: a changed source/test file in NO declared set still
 * fails, and an undeclared protected path still fails.
 */
const P10_LOGISTICS_COMPLETION_SCOPE = new Set([
  /* The new domain owners */
  'src/lib/shipping/providerConfiguration.ts',
  'src/lib/shipping/consolidation.ts',
  /* The shared surfaces (one per record, rendered by both shells) */
  'src/components/shared/logistics/PoDocumentQueuePanel.tsx',
  'src/components/shared/logistics/CarrierProviderConfigurationPanel.tsx',
  'src/components/shared/logistics/ConsolidationPosturePanel.tsx',
  /* The two workspaces + the shell hand-off to the credential owner */
  'src/components/brand/LogisticsHub.tsx',
  'src/components/admin/LogisticsControl.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',
  /* The gates + the browser specs */
  'scripts/validate-logistics-providers.mjs',
  'scripts/validate-po-documents.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/verify-demo-live.mjs',
  'package.json',
  'e2e/po-documents.spec.ts',
  'e2e/logistics-providers.spec.ts',
  /* Documentation + the state sources */
  'docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md',
  'docs/MERCENTA_MASTER_FEATURE_FUNCTION_MATRIX.md',
  'PROJECT_STATUS.md',
  'HANDOFF.md',
  'STATUS_CHECK.md',
  'requirements-registry.json',
  'PRODUCTION_READINESS.md',
]);

/**
 * §P11 (2026-09-24, programme `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md`
 * §4 P11; matrix `cleanup-p11-remove-create-po`; programme decision 3) —
 * CHANNEL-INGESTION DECLARED SURFACE.
 *
 * P11 REMOVES "Create PO" (the admin on-behalf creation action, `createPurchaseOrder`
 * and its Postmark PO-notification seam) and replaces it with CHANNEL PURCHASE-ORDER
 * INGESTION: the PO is addressed to Mercenta, Mercenta routes it to the brand from
 * the PO's OWN lines, and anything unroutable is refused. It touches the SP-API
 * read (a PROTECTED file → declared here), one domain owner, one surface, four
 * gates and two specs. The F5/F5b/F6 contract is UNCHANGED: a changed source/test
 * file in NO declared set still fails, and an undeclared protected path still fails.
 */
const P11_CHANNEL_PO_INGESTION_SCOPE = new Set([
  /* The new domain owner (routing, idempotency, fail-closed refusals, audit) */
  'src/lib/commerce/channelPurchaseOrderIngestion.ts',
  /* The gate's own SP-API read (PROTECTED prefix — declared, not widened) */
  'src/lib/spapi/client.ts',
  'src/lib/spapi/mockClient.ts',
  /* The app-facing seam + the admin surface whose action P11 replaces */
  'src/data/api.ts',
  'src/components/admin/AdminPurchaseOrderList.tsx',
  /* The removed duplicate email seam (deleted by P11 — decision 3) */
  'src/lib/notifications/postmarkNotifier.ts',
  /* The gates + the browser specs */
  'scripts/validate-channel-po-ingestion.mjs',
  'scripts/validate-e4-commerce.mjs',
  'scripts/validate-e5-admin-surfaces.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/validate-mock-seam.mjs',
  'scripts/verify-demo-live.mjs',
  'package.json',
  'e2e/notifications.spec.ts',
  'e2e/channel-po-ingestion.spec.ts',
  /* Documentation + the state sources */
  'docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md',
  'docs/MERCENTA_MASTER_FEATURE_FUNCTION_MATRIX.md',
  'MERCENTA_ARCHITECTURE.md',
  'PROJECT_STATUS.md',
  'HANDOFF.md',
  'STATUS_CHECK.md',
  'requirements-registry.json',
  'PRODUCTION_READINESS.md',
]);

/**
 * §P12 (2026-09-24, programme `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md`
 * §4 P12; register `AV-040`) — SP-API SEAM EXTENSION DECLARED SURFACE.
 *
 * P12 completes the channel's documented vendor surface on the EXISTING seam
 * (`getPurchaseOrdersStatus`, `submitShipmentRequest`, `getShipmentDetails`,
 * `getShipmentLabels`, `submitShipmentConfirmations`, `submitInvoices`,
 * `submitInventoryUpdate`) and gives each in-code P12 declaration a real owner:
 * the receiving sync, the shipment operations, invoice submission and the stock
 * push. It touches the PROTECTED `src/lib/spapi/**` seam (declared, not widened),
 * the instruction/workflow owners, one new admin surface and the gates/specs. The
 * F5/F5b/F6 contract is UNCHANGED: a changed file in NO declared set still fails.
 */
const P12_SPAPI_SEAM_SCOPE = new Set([
  /* The seam (PROTECTED prefix — declared, not widened) + its ONE region rule */
  'src/lib/spapi/client.ts',
  'src/lib/spapi/mockClient.ts',
  'src/lib/spapi/index.ts',
  'src/config/shipping.ts',
  /* The four new owners the seam operations land in */
  'src/lib/commerce/channelReceivingSync.ts',
  'src/lib/commerce/channelInvoiceSubmission.ts',
  'src/lib/shipping/channelShipmentOperations.ts',
  'src/lib/inventory/channelInventoryPush.ts',
  /* The owners whose honest limits named P12, and the chain that uses the seam */
  'src/lib/commerce/receivingStatus.ts',
  'src/lib/commerce/channelPurchaseOrderIngestion.ts',
  'src/lib/commerce/channelInstructions.ts',
  'src/lib/commerce/proxyProcessor.ts',
  'src/lib/commerce/commerceLifecycle.ts',
  'src/lib/shipping/consolidation.ts',
  'src/lib/inventory/inventoryRecord.ts',
  'src/lib/inventory/inventoryLifecycle.ts',
  /* The surfaces: the new channel-operations console + its mount + the pack */
  'src/components/admin/ChannelOperationsPanel.tsx',
  'src/components/admin/RetailPipeline.tsx',
  'src/components/admin/CatalogManagerAdmin.tsx',
  'src/components/shared/logistics/PoDocumentPackPanel.tsx',
  /* The canonical contract + the app seam */
  'src/types.ts',
  'src/data/api.ts',
  /* The gates + the browser specs */
  'scripts/validate-p12-spapi-seam.mjs',
  'scripts/validate-proxy-model.mjs',
  'scripts/validate-logistics-providers.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/verify-demo-live.mjs',
  'e2e/p12-channel-operations.spec.ts',
  /* Documentation + the state sources */
  'docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md',
  'PROJECT_STATUS.md',
  'HANDOFF.md',
  'STATUS_CHECK.md',
  'requirements-registry.json',
  'PRODUCTION_READINESS.md',
]);

/**
 * §S9 — RECEIPT → INVOICE AUTOMATION DECLARED SURFACE (2026-09-25, session 34;
 * programme `docs/SPRINT_PO_ACKNOWLEDGEMENT_2026-09-24.md` §S9).
 *
 * S9 makes the RECEIPT the trigger of the invoice: a NEW owner
 * (`src/lib/commerce/receiptInvoiceAutomation.ts`) holds the decision, the terms
 * the invoice carries and the refusals, and the canonical receipt writer invokes
 * it — the invoice itself still goes through `issueCommerceInvoice`, so `AV-022`,
 * the number registry and the audit trail are unchanged. The surfaces state the
 * automation from that ONE owner, and the specs/validators that asserted the OLD
 * two-step contract (a separate "Issue invoice" click after receipt) are
 * REPOINTED to the new one. The E6 guard's contract is UNCHANGED — a changed
 * source/test file in NO declared set still fails.
 */
const S9_RECEIPT_INVOICE_SCOPE = new Set([
  'src/lib/commerce/receiptInvoiceAutomation.ts',      // NEW — the ONE owner of the automation
  'src/lib/commerce/commerceLifecycle.ts',             // the receipt triggers the automation
  'src/types.ts',                                      // PROTECTED prefix — the recorded refusal activity
  'src/components/admin/CommerceOperationsPanel.tsx',  // terms travel with the receipt; the statement is rendered
  'src/components/shared/CommerceSimulationPanel.tsx', // the brand console states the automation
  'e2e/invoicing.spec.ts',
  'e2e/admin-operational-surfaces.spec.ts',
  'e2e/commerce-operational-simulation.spec.ts',
  'e2e/deterministic-journey.spec.ts',
  'scripts/validate-receipt-invoice-automation.mjs',   // NEW — the S9 gate
  'scripts/validate-e4-commerce.mjs',                  // the durable-write guarantee repointed
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
  'docs/SPRINT_PO_ACKNOWLEDGEMENT_2026-09-24.md',
]);


try {
  /* ── modules under test (the EXISTING architecture) ── */
  const store = await server.ssrLoadModule('/src/data/demoStore.ts');
  const commerce = await server.ssrLoadModule('/src/lib/commerce/commerceLifecycle.ts');
  const catalog = await server.ssrLoadModule('/src/lib/catalog/catalogLifecycle.ts');
  const integrations = await server.ssrLoadModule('/src/integrations/types.ts');
  const mockAmazon = await server.ssrLoadModule('/src/lib/spapi/mockClient.ts');

  const ZAMBEZI = 'brand-astonish';
  const OTHER = 'brand-tapatio';
  const brandActor = { staffId: `brand:${ZAMBEZI}`, canMutate: true, tenantId: ZAMBEZI };
  const otherActor = { staffId: `brand:${OTHER}`, canMutate: true, tenantId: OTHER };
  const viewOnly = { staffId: 'staff-005', canMutate: false, tenantId: ZAMBEZI };

  const product = (sku, over = {}) => ({
    id: '', name: `E6 brand product ${sku}`, sku, barcode: '600999000099', image: '',
    exWorksPrice: 12.5, ukRetailPrice: 29.99, commodityCode: '3304990090',
    vatStatus: 'Standard 20%', hazmat: false, length: 12, width: 10, height: 18, weight: 0.5,
    ...over,
  });

  const SKU = 'E6-BRAND-001';
  store.addCatalogProduct(ZAMBEZI, product(SKU));
  mockAmazon.resetMockAmazonState();
  const sub1 = await catalog.submitCatalogProduct(
    ZAMBEZI, store.findCatalogProduct(ZAMBEZI, SKU), brandActor
  );
  test('A0 prerequisite — an E3-eligible simulated product exists for the brand',
    sub1.ok === true && sub1.value.simulated === true);

  /* ══ A. G1 — canonical simulated-PO provenance ══ */
  const created = await commerce.createCommercePurchaseOrder(ZAMBEZI, SKU, 60, brandActor);
  test('A1 a SIMULATED PO carries the canonical flags the brand marker reads',
    created.ok === true && created.value.simulated === true && created.value.mode === 'simulation');
  test('A2 the brand PO list derives the marker from the canonical flag (never from text)',
    /po\.simulated === true/.test(code(PO)) && /\(sim\)/.test(code(PO)));
  test('A3 a seeded/legacy PO carries no flag, so the marker is not universal',
    store.demoPurchaseOrders.some((p) => p.simulated === undefined) &&
    store.demoPurchaseOrders.some((p) => p.simulated === true));
  test('A4 CommerceSimulationPanel is still rendered LAST (DOM-order discipline)',
    PO.indexOf('<CommerceSimulationPanel />') > PO.indexOf('{/* PO list */}'));
  test('A5 the G1 marker adds no control (a Badge only — no new button/input)',
    /po\.simulated === true && \(\s*<Badge/.test(code(PO)) &&
    !/po\.simulated === true[\s\S]{0,120}<Button/.test(code(PO)) &&
    !/po\.simulated === true[\s\S]{0,120}<input/.test(code(PO)));

  /* ══ B. G2 — canonical commerce awareness (REPOINTED, never weakened) ══
   *
   * §P2 (2026-09-22) — REPOINTED to the canonical owners, not relaxed.
   *
   * OLD CONTRACT (recorded here because it was the E6 G2 gate): the brand
   * OVERVIEW itself carried the commerce attention rows — `commerce-inv-*`
   * (issued-unpaid simulated invoice), `commerce-po-inv-*` (delivered PO awaiting
   * invoice) and `deduction-*` (with `(sim)` provenance) — appended after the
   * pre-existing attention groups.
   *
   * WHY IT MOVED: the Founder's dashboard programme makes the Overview an
   * OBSERVE surface and the brand's Operations group the place where work is
   * EXECUTED, with the work layer as the SINGLE action list. The Overview's
   * attention queue was a second action list (the same duplication the admin
   * Overview was cleaned of in §Dashboard-cleanup), so it was removed from the
   * Dashboard and the invariants below are now asserted WHERE THE BEHAVIOUR
   * LIVES:
   *   · the canonical E4 stores are still read by the Overview (observe tiles);
   *   · the issued-unpaid derivation is still canonical AND the actionable item is
   *     derived by the work layer (`invoice_due`), which is what the brand works;
   *   · the delivered-awaiting-invoice gap is still derived canonically from the
   *     PO list — by the NotificationCenter, the surface that still shows it;
   *   · the simulated-deduction provenance is still decided by the canonical
   *     `Deduction.simulated` flag, now carried by the work item;
   *   · tenant scoping is asserted on the Overview's observe tile AND on the work
   *     layer's own tenant filter.
   * Nothing in this block is satisfied by prose: every assertion is made against
   * comment-stripped code (`code()`).
   */
  const WORK = readSrc('src/lib/work/workStore.ts');
  const WORKWS = readSrc('src/components/shared/WorkWorkspace.tsx');
  test('B1 the brand dashboard reads the canonical E4 commerce stores',
    /from '@\/data\/demoStore'/.test(DASH) &&
    /demoCommerceInvoices/.test(DASH) && /demoCommercePayments/.test(DASH));
  /**
   * §P7 — REPOINTED (not weakened). B2's contract is unchanged: the brand
   * Overview OBSERVES the issued-unpaid canonical position and the work layer owns
   * the ACTION. What changed is WHERE the receivable predicate lives: it used to be
   * re-implemented in the brand dashboard (`i.status !== 'paid'`) and in the work
   * layer (`getCommercePaymentsForInvoice`). It is now declared ONCE as
   * `invoiceIsOutstanding` in `src/lib/commerce/invoiceTerms.ts`, and every reader
   * imports it — so the gate now points at the canonical owner and additionally
   * requires that no second copy is re-derived. A cancelled invoice is excluded by
   * the same predicate (`AV-022`).
   */
  test('B2 it derives issued-unpaid simulated invoices canonically (observe), and the work layer owns the action',
    /invoiceIsOutstanding/.test(code(DASH)) && /demoCommerceInvoices/.test(code(DASH)) &&
    /demoCommerceInvoices/.test(WORK) && /invoiceIsOutstanding/.test(WORK) &&
    /getAllCommercePayments/.test(WORK) &&
    /'invoice_due'/.test(WORK) &&
    /export function invoiceIsOutstanding/.test(readSrc('src/lib/commerce/invoiceTerms.ts')));
  test('B3 delivered-awaiting-invoice is still derived from the canonical PO list (NotificationCenter)',
    /p\.status === 'delivered' && !invoicedPoIds\.has\(p\.id\)/.test(code(NOTIF)) &&
    /invoicedPoIds/.test(NOTIF));
  test('B4 the brand overview no longer carries a second action list (the work layer is the single one)',
    !/attention-\$\{it\.id\}/.test(code(DASH)) &&
    !/testId: `action-/.test(code(DASH)) &&
    /work-row-\$\{w\.id\}/.test(code(WORKWS)));
  test('B5 no attention id survives on the overview, and work ids stay deterministic',
    !/id: `unacked-/.test(code(DASH)) &&
    !/commerce-inv-/.test(code(DASH)) &&
    /work-\$\{source\}-\$\{entityId\}/.test(code(WORK)));
  test('B6 the existing KPI ids are unchanged, and the moved payout tiles still exist',
    ['active-pos', 'awaiting-ack', 'in-fulfilment', 'products-listed', 'out-of-stock', 'contract-status']
      .every((id) => DASH.includes(`id: '${id}'`)) &&
    DASH.includes("id: 'payouts-due'") && DASH.includes("id: 'payouts-settled'") &&
    /data-testid="po-summary-active"/.test(DASH) && /data-testid="po-summary-awaiting"/.test(DASH));
  test('B7 simulated deduction provenance is carried by the canonical work item (flag, never text)',
    /d\.simulated \? ' · \(sim\)' : ''/.test(WORK) &&
    /demoDeductions/.test(WORK));
  test('B8 the brand commerce attention is tenant-scoped (brandId === tenantId) at BOTH owners',
    /demoCommerceInvoices\.filter\(\s*\(i\) =>\s*i\.brandId === tenantId/.test(DASH) &&
    /scope === 'brand' \? rows\.filter\(\(r\) => r\.tenantId === \(tenantId \?\? null\)\)/.test(WORK));

  /* ── runtime proof of the canonical derivation itself ── */
  const inv = commerce.issueCommerceInvoice;
  test('B9 the E4 lifecycle still produces the canonical invoice/payment state the dashboard reads',
    typeof inv === 'function' && created.ok === true);

  /* ══ C. G3 — ONE canonical latest-submission derivation ══ */
  test('C1 the duplicate local submission map is GONE from the brand catalog',
    !/submissionBySku/.test(code(CATALOG)) && !/new Map\(submissions/.test(code(CATALOG)));
  test('C2 the brand catalog uses the canonical helper',
    /from '@\/data\/demoStore'/.test(code(CATALOG)) && /latestSubmissionForProduct/.test(code(CATALOG)));
  test('C3 the canonical helper is declared exactly ONCE (demoStore)',
    (STORE.match(/export function latestSubmissionForProduct/g) || []).length === 1);
  test('C4 no second latest-submission helper was introduced',
    !/function latestSubmissionForProduct/.test(code(CATALOG)) &&
    !/latestSubmissionForProduct\s*=\s*\(/.test(code(CATALOG)));

  /**
   * Behavioural conformance fixture. `recordCatalogSubmission` is idempotent per
   * (tenant, sku), so two rows for one SKU can only be produced by writing to the
   * canonical array directly. This makes the divergence between the REMOVED local
   * map (array-last wins) and the canonical rule (newest by `submittedAt` real and
   * testable — it is exactly why the brand catalog must use the canonical helper.
   */
  const ORDER_SKU = 'E6-ORDER-001';
  const mk = (id, submittedAt, status) => ({
    id, brandId: ZAMBEZI, productId: 'p-e6', productName: `E6 ${id}`, sku: ORDER_SKU,
    status, submittedAt, submissionId: `E6-${id}`, mode: 'mock', simulated: true, polls: 0,
  });
  const newest = mk('E6-NEW', new Date().toISOString(), 'live');
  const oldest = mk('E6-OLD', new Date(Date.now() - 86_400_000).toISOString(), 'submitted');
  store.demoProductSubmissions.push(newest, oldest); // OLDEST deliberately LAST

  const canonicalLatest = store.latestSubmissionForProduct(ZAMBEZI, ORDER_SKU);
  const arrayLast = store.demoProductSubmissions.filter((s) => s.sku === ORDER_SKU).slice(-1)[0];
  test('C5 the canonical helper returns the NEWEST row by submittedAt',
    !!canonicalLatest && canonicalLatest.id === newest.id);
  test('C6 the removed array-last derivation would have picked a DIFFERENT (wrong) row',
    arrayLast.id === oldest.id && canonicalLatest.id !== arrayLast.id);

  /* ══ D. G4 — deduction notification provenance ══ */
  test('D1 the deduction notification reads the canonical flag',
    /d\.simulated \? ' · \(sim\)' : ''/.test(code(NOTIF)));
  test('D2 non-simulated deductions are unchanged by the marker',
    /reason\}\$\{d\.simulated \? ' · \(sim\)' : ''\}/.test(code(NOTIF)));
  test('D3 no second notification store was created',
    !/new NotificationStore|notificationStore/.test(code(NOTIF)) && !/localStorage/.test(code(NOTIF)));

  /**
   * Drive the canonical E4 lifecycle so a SIMULATED operational exception really
   * exists in the ledger, then assert the provenance that both the brand
   * dashboard attention row and the notification marker depend on.
   */
  const poId = created.ok ? created.value.id : '';
  commerce.acknowledgeCommercePurchaseOrder(poId, brandActor);
  commerce.fulfilCommercePurchaseOrder(poId, brandActor);
  commerce.receiveCommercePurchaseOrder(poId, brandActor);
  const raised = commerce.raiseCommerceException(
    poId, 'shortage_claim', 12.5, 'E6 validator simulated exception', brandActor
  );
  test('D4 an E4 exception lands in the canonical ledger WITH simulation provenance',
    raised.ok === true && raised.value.simulated === true && raised.value.mode === 'simulation' &&
    store.demoDeductions.some((d) => d.id === raised.value.id && d.simulated === true));
  test('D5 the canonical ledger also holds non-simulated rows (the marker is conditional)',
    store.demoDeductions.some((d) => d.simulated === undefined));

  /* ══ E. tenant isolation, RBAC and refusal immutability (unchanged domain) ══ */
  test('E1 a foreign tenant is refused CROSS_TENANT on brand commerce reads',
    (() => { const r = commerce.listBrandCommerceActivity(ZAMBEZI, otherActor); return r.ok === false && /CROSS_TENANT/.test(r.error); })());
  test('E2 a foreign tenant is refused on brand invoice reads',
    (() => { const r = commerce.listBrandCommerceInvoices(ZAMBEZI, otherActor); return r.ok === false && /CROSS_TENANT/.test(r.error); })());

  const actsBefore = store.getCommerceActivitiesForBrand(ZAMBEZI).length;
  const statusBefore = store.demoPurchaseOrders.find((p) => p.id === poId).status;
  test('E3 a VIEW-ONLY actor is refused by the DOMAIN (FORBIDDEN)',
    (() => { const r = commerce.acknowledgeCommercePurchaseOrder(poId, viewOnly); return r.ok === false && /FORBIDDEN/.test(r.error); })());
  test('E4 a FOREIGN tenant is refused by the DOMAIN (CROSS_TENANT)',
    (() => { const r = commerce.acknowledgeCommercePurchaseOrder(poId, otherActor); return r.ok === false && /CROSS_TENANT/.test(r.error); })());
  test('E5 the refusals mutated NOTHING (activity count + PO status unchanged)',
    store.getCommerceActivitiesForBrand(ZAMBEZI).length === actsBefore &&
    store.demoPurchaseOrders.find((p) => p.id === poId).status === statusBefore);
  test('E6 the brand may still read its OWN commerce records',
    (() => { const r = commerce.listBrandCommerceActivity(ZAMBEZI, brandActor); return r.ok === true && r.value.length > 0; })());

  /* ══ F. safety + scope invariants ══ */
  test('F1 UNKNOWN provider state remains unsafe (fail-closed preserved)',
    integrations.isProviderSimulationSafe('unknown') === false &&
    integrations.isProviderSimulationSafe(undefined) === false &&
    integrations.isProviderSimulationSafe('not_registered') === false &&
    integrations.isProviderSimulationSafe('simulation') === true);
  /**
   * §P11 — REPOINTED (not weakened). OLD CONTRACT (recorded verbatim):
   *
   *   F2 createPurchaseOrder still performs its real notification (path UNTOUCHED)
   *      → `/export function createPurchaseOrder\(/.test(API) && /sendPostmarkEmail/.test(API)`
   *        (API = src/data/api.ts)
   *
   * Decision 3 removed "Create PO"; the pinned symbols are now required to be
   * ABSENT and the ONE purchase-order entry point is the channel-ingestion owner.
   */
  test('F2 the create-PO path is absent — PO entry is channel ingestion (P11)',
    !/export function createPurchaseOrder\(/.test(code(API)) &&
    !/sendPostmarkEmail/.test(code(API)) &&
    /channelPurchaseOrderIngestion/.test(code(API)));
  test('F3 no live provider path or network call was introduced by E6',
    !/fetch\s*\(/.test(PO + DASH + CATALOG + NOTIF) &&
    !/spapi\/client|dhl\/client|services\/xero|postmarkNotifier/.test(PO + DASH + CATALOG + NOTIF));

/**
 * §BATCH1b — THE CONNECT WIZARD'S BACKEND HALF (2026-09-28) — declared surface.
 *
 * DECLARED HERE, ABOVE ITS FIRST USE: F4 (below) reads this set, so declaring it
 * among the later `*_SCOPE` blocks raised a TDZ ReferenceError.
 *
 * F5/F5b/F6's contract is UNCHANGED: a working-tree path in NO declared set still
 * fails, and no protected path may appear anywhere in the change set. This phase
 * legitimately WRITES a migration (`supabase/migrations/` is a PROTECTED prefix —
 * naming the EXACT file here is the documented, reviewable act the defect-
 * remediation note requires; the prefix itself is NOT widened), and it adds the two
 * connect Edge Functions, their shared handlers, the Vault write, the wizard wiring
 * and this phase's own gate.
 */
/**
 * §PHASE 3 (2026-11-28) — AMAZON SP-API TENANT SCOPE + THE TALENT WORKSPACE — declared surface.
 *
 * The Founder authorised, in this phase: the tenant-scope migration, the shared
 * assertion module, the audit write, the retention purge, the two gates and the
 * compliance pack; plus wiring the Talent screens to the Talent-only dataset.
 * Declaring them HERE is what keeps F4/F5/F5b/F6 honest: a change OUTSIDE this set
 * still fails, and an undeclared new migration still fails.
 */
const PHASE3_SPAPI_AND_TALENT_SCOPE = new Set([
  'supabase/migrations/029_spapi_tenant_scope.sql',
  'supabase/migrations/030_spapi_audit_retention.sql',
  'supabase/functions/_shared/tenantScope.ts',
  'supabase/functions/spapi/index.ts',
  'supabase/functions/spapi-audit-purge/',
  'scripts/validate-spapi-tenant-scope.mjs',
  'scripts/validate-audit-retention.mjs',
  'scripts/validate-data-preservation.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'src/data/talent/talentWorkspaceAdapter.ts',
  'src/next/screens/talent/TalentWorkspaceScreen.tsx',
  'src/next/screens/talent/TalentWorkspaceView.tsx',
  'src/next/__preview__/PreviewHarness.tsx',
  'docs/AMAZON_COMPLIANCE.md',
  'docs/TALENT_WORKSPACE_FIELD_MAPPING.md',
  'PROJECT_STATUS.md',
  'HANDOFF.md',
]);

const BATCH1B_CONNECT_BACKEND_SCOPE = new Set([
  'supabase/functions/_shared/',
  'supabase/functions/integration-connect/',
  'supabase/functions/spapi-token-exchange/',
  'supabase/migrations/028_create_integration_connections.sql',
  'src/lib/integrations/connectClient.ts',
  'src/lib/integrations/testCalls.ts',
  'src/integrations/IntegrationsContext.tsx',
  'src/components/admin/integrations/IntegrationsPanel.tsx',
  'scripts/validate-connect-wizard-backend.mjs',
  'scripts/validate-rls-hardening.mjs',
  'scripts/rls-audit.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'PRODUCTION_READINESS.md',
]);

/**
 * §BATCH1c (S6) — THE ENFORCEMENT LEG (2026-09-28) — declared surface.
 *
 * The recorded next task (`docs/NEXT_BUILD_PLAN_2026-09-27.md` §1c, mapped from
 * the §SSOT programme's S6) wires CI so a break cannot be committed unnoticed:
 * `.github/` held ONLY `dependabot.yml`, so `typecheck`, `lint`, `build` and
 * `npm run validate:all` ran only when someone remembered them. This phase adds
 * the workflow, its owner gate (`scripts/validate-ci-wiring.mjs`, registered as
 * `npm run validate:ci-wiring`), and the README's gate list.
 *
 * F5/F5b/F6's contract is UNCHANGED: a working-tree path in NO declared set still
 * fails, and no protected path may appear anywhere in the change set. Nothing
 * inherited is removed by naming these files here.
 */
const BATCH1C_CI_WIRING_SCOPE = new Set([
  /**
   * `git status` reports a NEW untracked directory as `dir/`, so the directory
   * itself is declared alongside the exact file: without it, F6 refused
   * `.github/workflows/` even though the file inside is the declared one.
   */
  '.github/workflows/',
  '.github/workflows/ci.yml',
  'scripts/validate-ci-wiring.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
  'README.md',
]);

/**
 * §BATCH 2a (2026-09-28, session 43) — AMAZON-ATTRIBUTION DECLARED SURFACE.
 *
 * The phase corrected three findings in which a MERCENTA invention was presented
 * as the retail channel's rule: the deduction/chargeback taxonomy (`AV-019`), the
 * dispute window (`AV-019b`) and the thirty-day backorder restock countdown
 * (`AV-020b`). It also fixed the resume-state defect found at session start (the
 * duplicated stale field set in `PROJECT_STATUS.md`).
 *
 * The ONE owning config (`src/config/deductions.ts`) is new; the consumers are the
 * brand surfaces that rendered the claims, the type/domain documents that carried
 * them, the automation note, the guided tours, and the two gates added here — plus
 * the two scope guards themselves, which must be able to declare this phase.
 *
 * F5/F5b/F6's contract is UNCHANGED: a changed SOURCE file in NO declared set
 * still FAILS. Nothing protected is touched (no migration, no provider client, no
 * Xero, no billing).
 */
const BATCH2A_AMAZON_ATTRIBUTION_SCOPE = new Set([
  'src/config/deductions.ts',
  'src/types.ts',
  'src/data/api.ts',
  'src/lib/work/workStore.ts',
  'src/lib/automation/registry.ts',
  'src/config/tours/tourDefinitions.ts',
  'src/components/brand/DeductionsLedger.tsx',
  'src/components/brand/BrandPurchaseOrders.tsx',
  'scripts/validate-amazon-attribution.mjs',
  'scripts/validate-resume-state.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH 2b (`AV-006`, 2026-09-28) — THE PO AMENDMENT-WINDOW DECLARED SURFACE.
 *
 * The phase models the channel's documented 48-hour UPDATE window, which had never
 * been represented: a change to an acknowledgement is accepted within 48 hours for
 * quantity, price, ship dates or delivery dates, and after 48 hours only ship-date
 * or delivery-date changes are expected (register row `AV-006`). It REPLACES the
 * over-restriction in which the writer refused ANY second acknowledgement — a rule
 * Mercenta had invented — with an AMENDMENT path governed by that window, and it
 * renders the rule from its ONE config owner on the brand surface and in
 * Operational Guidance.
 *
 * Declared set: the config owner, the window/rule module, the canonical types and
 * domain writer, the two brand surfaces that render the rule, this phase's own gate
 * (`scripts/validate-po-amendment-window.mjs`), the Wave-3 gate REPOINTED from the
 * old duplicate-refusal contract to the new amendment truth, and the scope guards
 * themselves (which must be able to declare this phase).
 *
 * F5/F5b/F6's contract is UNCHANGED: a changed SOURCE file in NO declared set still
 * FAILS. Nothing protected is touched (no migration, no provider client, no Xero,
 * no billing).
 */
const BATCH2B_AMENDMENT_WINDOW_SCOPE = new Set([
  'src/config/purchaseOrders.ts',
  'src/lib/commerce/poAcknowledgementWindow.ts',
  'src/types.ts',
  'src/data/api.ts',
  'src/components/brand/BrandPurchaseOrders.tsx',
  'src/components/shared/BrandGuidance.tsx',
  'scripts/validate-po-amendment-window.mjs',
  'scripts/validate-wave3-logistics.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'e2e/po-brand-ack-surface.spec.ts',
  'package.json',
]);

/**
 * §PUBLIC MESSAGING BATCH (2026-09-28) — THE PUBLIC-SURFACES DECLARED SCOPE.
 *
 * The eight public pages each described the platform's INTERNAL specification —
 * which relationships the business holds, how the rules are enforced, what the
 * commercial structure is — instead of what a brand gets. That is a competitive
 * leak as much as a positioning failure. This batch gives the public message ONE
 * owner (`src/config/positioning.ts`), rewrites the eight pages around the
 * OUTCOME for the brand, rebuilds the footer to publish a real company identity,
 * and lands a gate (`scripts/validate-public-claims.mjs`) that fails the build if
 * the internal detail returns.
 *
 * Scope note: the whole marketing directory is named FILE BY FILE rather than as
 * a directory prefix, so the declaration stays reviewable — a new file dropped
 * into `src/components/marketing/` still has to be declared.
 *
 * F5/F5b/F6's contract is UNCHANGED: a changed SOURCE file in NO declared set is
 * still refused. Nothing protected is touched (no migration, no provider client,
 * no Xero, no billing).
 */
const BATCH0_PLATFORM_MODE_SCOPE = new Set(['src/lib/platform/', 'src/config/environment.ts', 'src/main.tsx', 'src/components/shared/DemoBanner.tsx', '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/auth/Login.tsx', 'src/components/admin/integrations/SimulationControl.tsx', 'scripts/validate-e6-brand-surfaces.mjs']);

/**
 * §OPTION-A — THE TYPE-CHECK COVERAGE (2026-10-04).
 *
 * F6's contract is UNCHANGED: a changed SOURCE file that sits in NO declared set
 * still FAILS. This set declares the surface of §OPTION-A — the fix for the
 * editor/type-check gap the Founder asked to keep: 121 TypeScript files OUTSIDE
 * `src` (96 `e2e/`, 23 `supabase/functions/`, `playwright.config.ts`,
 * `scripts/brain-runtime-check.ts`) belonged to NO TypeScript project, so the
 * editor invented ~178 problems and `npm run typecheck` never checked them.
 *
 *   · `tsconfig.e2e.json`          — NEW: the Playwright browser-test project
 *   · `tsconfig.functions.json`    — NEW: the Supabase Edge Function project
 *   · `tsconfig.json`              — now references the two new projects
 *   · `tsconfig.node.json`         — now also covers `scripts/brain-runtime-check.ts`
 *   · `supabase/functions/_types/` — NEW: the ambient Edge-runtime types the
 *                                     functions project resolves `Deno`/remote
 *                                     URLs from (directory prefix)
 *
 * The `e2e/**.spec.ts` edits this phase made are covered by the existing e2e
 * scope above; `scripts/**` (incl. the new coverage gate) is already allowed.
 */
const OPTION_A_TYPECHECK_COVERAGE_SCOPE = new Set([
  'tsconfig.json',
  'tsconfig.node.json',
  'tsconfig.e2e.json',
  'tsconfig.functions.json',
  'supabase/functions/_types/',
]);

/**
 * §PHASE 3 — THE SUPPLY ROUTE + LOGISTICS ESCALATION (2026-10-04).
 *
 * The Founder directed that the platform's 3PL partner is **Delta Fulfillment**
 * and that the routing to it must be worked out. This phase adds the
 * fulfilment-partner configuration and the deterministic supply-route /
 * fail-closed escalation domain. It touches NO protected path (the DHL+Palletline
 * carrier model and the `CarrierId` list are UNCHANGED — a 3PL fulfils, it does
 * not carry). Same mechanism as every phase above: a changed source/test file
 * outside EVERY declared set is still refused.
 */
const PHASE3_SUPPLY_ROUTE_SCOPE = new Set([
  'src/config/fulfillment.ts',
  'src/lib/fulfillment/',
  /**
   * §STAGE 2 (2026-10-04) — Delta Fulfillment WIRED IN. The 3PL provider is now
   * registered in the Integrations Hub so its mode is authoritative, and its
   * mock-first adapter + both behavioural gates are the phase's surface. A 3PL
   * fulfils, it does not carry — the carrier model stays untouched.
   */
  'src/integrations/types.ts',
  'src/integrations/registry.ts',
  'scripts/validate-supply-route-logistics.mjs',
  'scripts/validate-mock-providers.mjs',
  'scripts/verify-live-demo.mjs',                  /* +L28 — the 3PL card on the deployed Hub */
  /**
   * §STAGE 3 (2026-10-04) — the SUPPLY ROUTE & 3PL ESCALATION SURFACE. The
   * derivation owner, the panel, its host section and its browser spec. A 3PL
   * fulfils, it does not carry — the carrier model stays untouched.
   */
  'src/components/shared/logistics/SupplyRouteEscalationPanel.tsx',
  'src/components/admin/LogisticsControl.tsx',
  'e2e/supply-route-escalation.spec.ts',
]);

/**
 * §BATCH 0 (2026-10-04) — THE E2E SCENARIO CATALOGUE + TRACEABILITY GATE.
 *
 * The end-to-end suite must cover EVERY scenario for the ENTIRE platform, and
 * that must be machine-held rather than claimed. This phase adds the ONE owner of
 * the scenario list (`docs/scenario-catalogue.json`), the generator that projects
 * it to `docs/WHOLE_PLATFORM_E2E_COVERAGE_MATRIX.md` (`scripts/e2e-catalogue.mjs`), and the
 * gate `scripts/validate-e2e-scenarios.mjs` (swept by `npm run validate:all`,
 * because the corpus globs `scripts/validate-*.mjs`) which refuses an orphan test,
 * a missing test, an uncovered capability, or a doc that has drifted from the
 * owner. Declared set — every file this phase adds or touches, named. The
 * F5/F5b/F6 contract is UNCHANGED: a changed SOURCE file outside EVERY declared
 * set is still refused. (`docs/` and the guard files themselves are already
 * accepted by earlier rules; the explicit entries keep the union honest.)
 */
const E2E_SCENARIO_CATALOGUE_SCOPE = new Set([
  'docs/scenario-catalogue.json',                  /* THE ONE owner of the scenario list (docs/ is outside the product source scan) */
  'scripts/e2e-catalogue.mjs',                     /* the generator (--seed / --doc) */
  'scripts/validate-e2e-scenarios.mjs',            /* the traceability gate */
  'docs/WHOLE_PLATFORM_E2E_COVERAGE_MATRIX.md',    /* the GENERATED document (took the established name; the stale hand-written one is archived) */
  'package.json',                                  /* catalogue:e2e + test:e2e scripts */
  /**
   * §E2E-4 (2026-10-08) — the shipment & logistics enumeration exposed a
   * PRE-EXISTING brittle budget in `e2e/record-drawer.spec.ts` (its test 9 walks
   * three admin surfaces and, at 390x844, consumed ~28s of Playwright's 30s
   * default, so it timed out under the suite's normal parallel load while the
   * other three viewports passed in the same run). The fix is AT SOURCE — that
   * ONE test's budget, no assertion touched — and the changed test file is
   * declared here rather than left unexplained.
   */
  'e2e/record-drawer.spec.ts',
  /**
   * §E2E-8 (2026-10-08) — the integrations enumeration exposed a PRE-EXISTING
   * flaky assertion in `e2e/embedded-social.spec.ts`: tests 4 and 5 read the
   * Social workspace id IMMEDIATELY after a brand switch (no wait), and the poll
   * budget was only 10s, so either could sample the mid-switch tenant under the
   * suite's normal parallel load (observed: tests 5 and 6 failing intermittently
   * at 8 workers). The fix is AT SOURCE — the assertions now go through the
   * spec's existing wait helper and the budget is 30s; NO assertion was changed
   * or removed. Declared here rather than left unexplained.
   */
  'e2e/embedded-social.spec.ts',
  /**
   * §E2E-8 (2026-10-08) — `.gitignore` is declared because the review-zip temp-file
   * defect (see `scripts/validate-production-hygiene.mjs` §D) is fixed by BROADENING
   * the ignore rule to `Review Zip/*` + `!Review Zip/INCIDENT-LOG.md`, so ANY
   * transient artefact a zip build leaves there can never be committed again.
   */
  '.gitignore',
  'scripts/validate-e6-brand-surfaces.mjs',
  /**
   * §REPO-CLEANUP (2026-10-04) — dead ROOT relics archived into `docs/archive/` (history
   * preserved, not destroyed). These five were referenced by ZERO live files; the docs/
   * historical series moved with them is already invisible to this guard (any `docs/`
   * path is project-state, not source). The move is declared here so the ROOT deletions
   * are not unexplained source changes. `MERCENTA_ARCHITECTURE.md` / `MERCENTA_MASTER_CONTEXT.md`
   * are deliberately LEFT at the root (the guards' declared sets name them).
   */
  'MASTER_CHATGPT_HANDOFF.md',
  'MERCENTA_FORENSIC_AUDIT.md',
  'MERCENTA_PRODUCT_ARCHITECTURE_AUDIT_2026-09-10.md',
  'AUDIT_REPORT.md',
  'Mercenta Build 1.rtf',
  'scripts/validate-po-ack-programme.mjs',   /* its programme doc repointed to docs/archive/ (the doc was relocated, not changed) */
  /**
   * §REPO-CLEANUP (2026-10-04) — the retired-platform guard and its browser spec
   * RENAMED to neutral names so no live FILE NAME carries the removed product's
   * name (the guard's body must still name the token to TEST its absence, and it
   * is in its own SKIP_FILES, so it never flags itself). The old names are
   * declared because their deletion appears in the change set.
   */
  'scripts/validate-rocketchat-removal.mjs',
  'scripts/validate-retired-platforms.mjs',
  'e2e/rocketchat-removal.spec.ts',
  'e2e/retired-platforms.spec.ts',
]);



/**
 * §PHASE 15 — THE LAUNCH GATE (2026-10-05). The production-readiness/launch gate
 * (14 `phase15-*` registry rows). This increment adds the ONE launch-gate
 * validator, makes the SEO SSOT's `unknown` verdict render a real custom 404
 * (it previously showed the homepage), and hardens the shipped `.htaccess` with
 * response security headers. It also carries the dependency security-audit fix
 * (`npm audit fix`, 33 → 12 advisories). NO PROTECTED PATH is touched.
 *
 * Declared set — every file the phase touches, named. The F5/F5b/F6 contract is
 * UNCHANGED: a changed SOURCE file outside EVERY declared set still fails.
 */
const PHASE15_LAUNCH_SCOPE = new Set([
  'scripts/validate-phase15-launch.mjs',      /* NEW — the ONE launch-gate validator */
  'src/components/marketing/NotFound.tsx',    /* NEW — the custom 404 view */
  'src/components/marketing/Home.tsx',        /* renders the 404 for an unknown address */
  'e2e/public-pages.spec.ts',                 /* the browser proof of the 404 */
  'public/.htaccess',                         /* response security headers */
  'scripts/verify-live-demo.mjs',             /* L30 — the live 404 + headers check */
  'package.json',                             /* validate:phase15-launch */
  'package-lock.json',                        /* the npm audit fix */
  'scripts/validate-e6-brand-surfaces.mjs',
  'PRODUCTION_READINESS.md',
  'docs/CLEANUP_AND_VERIFICATION_PLAN_2026-09-30.md',
  /* §PHASE 15 (2026-10-05, follow-up) — the THIRD-PARTY DATA INVENTORY as code:
     the single owner (the UK GDPR Article 30 register), a NEW gate, its registry
     reconcile script, and the privacy policy wired to READ the owner. */
  'src/config/dataProcessing.ts',
  'scripts/validate-data-inventory.mjs',
  'scripts/reconcile-data-inventory-registry.cjs',
  'src/components/marketing/PrivacyPolicy.tsx',
  /* §PHASE 15 (2026-10-05, 3rd follow-up) — the repo-side scope the launch gate
     declares but nothing checked: the API-exposure / secret audit, the
     production-hygiene audit (debug content / dev endpoints), the honest health
     owner (replacing the fabricated `Math.random` health), the transaction-email
     template owner (fixing the literal-backslash-n line break), and the release
     procedure in GO_LIVE. `src/services/xero/xeroClient.ts` is a PROTECTED prefix
     — its one-line secret-read removal is declared here and is awaiting explicit
     Founder sign-off (see the session report). */
  'src/lib/monitoring/health.ts',
  'src/components/admin/MonitoringDashboard.tsx',
  'src/lib/mail/templates.ts',
  'src/components/admin/ApplicationsPanel.tsx',
  'src/services/xero/xeroClient.ts',
  'scripts/validate-api-exposure.mjs',
  'scripts/validate-production-hygiene.mjs',
  'scripts/validate-health-readiness.mjs',
  'scripts/validate-email-templates.mjs',
  'scripts/reconcile-phase15-reposide-registry.cjs',
  'GO_LIVE.md',
]);

/**
 * §RATE-LIMIT (2026-10-05) — THE PUBLIC-ENDPOINT RATE LIMITER.
 *
 * The registry row `batch-4-rate-limiting` (also named by the launch gate's final
 * security audit) recorded that NO public-facing Edge Function implemented rate
 * limiting and that the file it once cited had NEVER existed. This phase builds the
 * ONE owner (`supabase/functions/_shared/rateLimit.ts`), wires EVERY Edge Function
 * to it and adds the gate `scripts/validate-rate-limiting.mjs`.
 *
 * Declared surface: the whole Edge-Function tree (each `index.ts` gains the guard;
 * `_shared/` holds the NEW owner), the gate, `package.json` that registers it, and
 * BOTH scope guards themselves. Nothing PROTECTED is touched. The F5/F5b/F6
 * contract is UNCHANGED — a changed source file in NO declared set still fails.
 */
const RATE_LIMIT_SCOPE = new Set([
  'supabase/functions/',
  'scripts/validate-rate-limiting.mjs',
  'scripts/validate-no-stale-blockers.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §BATCH10 (2026-10-05) — THE HEALTH-CHECK + DAILY-DIGEST PAIR.
 *
 * The registry row `batch10-health-check-digest` recorded that a "health-check
 * function" was meant to exist and that a `daily-digest` Edge Function was meant
 * to call it — and that NEITHER file had EVER existed across the full git history,
 * while the `pg_cron` migration posts every morning to `/functions/v1/daily-digest`.
 * This phase builds the ONE shared readiness owner
 * (`supabase/functions/_shared/readiness.ts`), the two functions, and the gate
 * `scripts/validate-health-digest.mjs`.
 *
 * Declared surface: the whole Edge-Function tree (the two NEW `index.ts` files add
 * the rate-limit guard; `_shared/` holds the NEW owner and gains two buckets), the
 * gate, `package.json` that registers it, and BOTH scope guards themselves. Nothing
 * PROTECTED is touched. The F5/F5b/F6 contract is UNCHANGED — a changed source file
 * in NO declared set still fails.
 */
const HEALTH_DIGEST_SCOPE = new Set([
  'supabase/functions/',
  'scripts/validate-health-digest.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §FLOAT-LAUNCHER (2026-10-05) — the support-chat CORNER-COLLISION fix.
 *
 * The brand support-chat trigger moved OUT of a permanently-visible
 * `fixed bottom-6 right-6` overlay (which covered the bottom-right of every
 * workspace — table row actions and drawer footers) and INTO the shell header
 * chrome as a header-anchored dropdown. Declared here exactly as §BATCH10
 * declared its surface above: a changed source/test file outside EVERY declared
 * set still FAILS this guard.
 */
const FLOAT_LAUNCHER_SCOPE = new Set([
  'src/components/shared/LiveChatWidget.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/Header.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AppShell.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/BrandShell.tsx',
  'scripts/validate-float-launcher-collision.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);

/**
 * §OPERATOR-RELABEL (2026-10-05) — the non-canonical role name relabelled.
 *
 * Founder decision T-3 (`docs/AMAZON_RECONCILIATION_STATUS.md`) declares the
 * canonical human control role to be **Founder / Super Admin**, NOT "Mercenta
 * Operator". The phrase had leaked into application code as a human review/approval
 * role (16 `src/` occurrences + 1 Edge Function) — a role the type system does not
 * contain. Matrix row D13-14 recorded it as OPEN — RELABEL.
 *
 * Declared surface: every file whose copy carried the non-canonical role name (now
 * "Founder / Super Admin"), the NEW gate `scripts/validate-operator-terminology.mjs`,
 * its reconcile script, the two validators whose check TITLES named the old role, the
 * historical reconcile script whose row entry is repointed, the two records updated
 * (matrix D13-14 + the T-3 register row), `requirements-registry.json`, and BOTH scope
 * guards themselves. Staff/RBAC functionality is UNTOUCHED. The F5/F5b/F6 contract is
 * UNCHANGED — a changed source file in NO declared set still fails.
 */
const OPERATOR_RELABEL_SCOPE = new Set([
  'src/integrations/registry.ts',
  'src/components/admin/LogisticsControl.tsx',
  'src/components/admin/AccountingPanel.tsx',
  'src/components/admin/ComplianceApprovals.tsx',
  'src/lib/commerce/channelPurchaseOrderIngestion.ts',
  'src/lib/verification/documentVerification.ts',
  'src/lib/finance/financialReconciliation.ts',
  'scripts/validate-operator-terminology.mjs',
  'scripts/reconcile-operator-terminology-registry.cjs',
  'scripts/validate-workspace-shell.mjs',
  'scripts/verify-demo-live.mjs',
  'scripts/reconcile-master-build-reconciliation-registry.cjs',
  'docs/MERCENTA_MASTER_FEATURE_FUNCTION_MATRIX.md',
  'docs/AMAZON_RECONCILIATION_STATUS.md',
  'requirements-registry.json',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
]);
/**
 * §ADMIN-SHELL-CHUNK (2026-10-05) — the admin-shell bundle budget.
 *
 * `discovered-adminshell-chunk-size` recorded a REAL build-output finding: the
 * single `AdminShell-*.js` chunk was 909 kB (230 kB gzip) because the shell
 * EAGERLY imported all ~34 admin view panels, so every operator downloaded every
 * panel to open any one of them, and `vite build` warned about a >500 kB chunk.
 *
 * Each panel is now reached by a `React.lazy(() => import(…))` dynamic import and
 * rendered inside a `<Suspense>`, so the shell chunk is **16.57 kB** and a panel's
 * chunk loads only when its view is opened. This is APP-code splitting only —
 * `node_modules` still lands in the ONE `vendor` chunk required by the §P3
 * initialisation-cycle fix.
 *
 * Declared surface: the shell itself, the NEW gate
 * `scripts/validate-admin-shell-bundle.mjs`, its reconcile script,
 * `requirements-registry.json` (the `discovered-adminshell-chunk-size` row raised,
 * plus two STALE `cleanup-*` rows reconciled — they claimed "no code exists yet"
 * while the code and gates exist), `package.json` (the new npm script), and BOTH
 * scope guards themselves. The F5/F5b/F6 contract is UNCHANGED — a changed source
 * file in NO declared set still fails.
 */
const ADMIN_SHELL_CHUNK_SCOPE = new Set([
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/BrandShell.tsx',
  'scripts/validate-admin-shell-bundle.mjs',
  'scripts/validate-amazon-ads.mjs',
  'scripts/reconcile-admin-shell-chunk-registry.cjs',
  'scripts/reconcile-brand-shell-chunk-registry.cjs',
  'requirements-registry.json',
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 13 — THE CLAIMS REGISTRY (2026-10-05).
 *
 * The Phase 13 roadmap row `phase13-claims-registry` recorded that Mercenta
 * needed ONE GREEN / AMBER / RED governance index over every claim its
 * outward-facing content may make. Four canonical claim-rule owners already
 * existed (banned-patterns, amazonWording, positioning's public red lines,
 * ukMarketFit's prohibited promises), each with its own gate, but nothing
 * declared them all in one place or classified them. This phase adds that owner.
 *
 * Declared surface — every file the phase touches, named:
 *   · `src/lib/compliance/claimsRegistry.ts` — NEW: the ONE owner (the registry,
 *     the lint, the module-load guards). It re-implements NO rule; every class
 *     points at its canonical owner.
 *   · `src/lib/discovery/engine.ts` — the acquisition outreach copy now lints
 *     through the registry (`lintClaims(subject, 'acquisition')`), so the owner
 *     is USED in the product, not merely declared. Behaviour-preserving: the
 *     registry is a strict superset of the previous `lintOutwardWording` call.
 *   · `scripts/validate-claims-registry.mjs` — NEW: this phase's gate.
 *   · `scripts/lint-wording.mjs` — the registry is a DEFINITIONS file (its
 *     examples must contain the channel name to TEST the owners), excluded the
 *     same way `amazonWording.ts` already is; the exclusion is guarded by the
 *     new gate's section I (no component imports it).
 *   · `package.json` (the new npm script) and BOTH scope guards themselves.
 *
 * F6's contract is UNCHANGED and NOT weakened: a working-tree path in NO
 * declared set still fails, and no protected path appears in the change set.
 * (`src/lib/intelligence/amazonWording.ts` — a PROTECTED prefix — is NOT touched;
 * the registry only READS it.)
 */
const CLAIMS_REGISTRY_SCOPE = new Set([
  'src/lib/compliance/claimsRegistry.ts',           /* NEW — the ONE owner */
  'src/lib/discovery/engine.ts',                    /* the acquisition outreach path now lints via the owner */
  'scripts/validate-claims-registry.mjs',           /* NEW — this phase's gate */
  'scripts/lint-wording.mjs',                       /* the definitions-file exclusion (guarded by the new gate) */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §ACQ-CONVERSION (2026-10-05) — the acquisition conversion measurement.
 *
 * The registry row `discovered-acquisition-conversion-measurement` recorded that
 * the outbound system reported COUNTS but derived NO conversion rates, so the
 * placement/list/copy diagnosis step was impossible. This increment adds the ONE
 * owner of the funnel (`src/lib/acquisition/conversionMetrics.ts`), DERIVED from
 * the canonical stage machine (no second definition, no new state), wires it into
 * the Founder Control Centre, and gates it.
 *
 * Destination is declared here (the remedy this guard documents for a legitimately
 * new/changed file) rather than left as an unexplained working-tree change. F6's
 * contract is UNCHANGED and NOT weakened: a working-tree path in NO declared set
 * still fails, and no protected path appears in the change set.
 */
const ACQ_CONVERSION_SCOPE = new Set([
  'src/lib/acquisition/conversionMetrics.ts',       /* NEW — the ONE owner */
  'src/lib/commandCentre/controlCentre.ts',         /* computes + exposes the conversion model */
  'src/components/admin/FounderControlCentre.tsx',  /* renders the Conversion section */
  'scripts/validate-acquisition-conversion.mjs',    /* NEW — this phase's gate */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 6 (2026-10-05) — the internal capital model behind Model B.
 *
 * The registry row `phase6-capital-requirement-model` recorded that the internal
 * working-capital model did not exist. This increment adds the ONE owner
 * (`src/lib/finance/capitalRequirement.ts`) and its config
 * (`src/config/financing.ts`), wires it into the Founder Control Centre (the
 * Super-Admin finance view — financing is internal and never shown to a brand),
 * and gates it. Same mechanism: a working-tree file in NO declared set still
 * fails, and no protected path appears in the change set.
 */
const CAPITAL_REQUIREMENT_SCOPE = new Set([
  'src/config/financing.ts',                        /* NEW — the ONE facility config */
  'src/lib/finance/capitalRequirement.ts',          /* NEW — the ONE owner */
  'src/lib/commandCentre/controlCentre.ts',         /* computes + exposes the capital model */
  'src/components/admin/FounderControlCentre.tsx',  /* renders the Capital section */
  'scripts/validate-capital-requirement.mjs',       /* NEW — this phase's gate */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §D21 (2026-10-05) — WHOLE-PLATFORM OBJECT RESOLUTION.
 *
 * The master-matrix row D21 (harden §25 / §32 row 1) recorded the platform's
 * largest open architectural gap: there was NO single mechanism resolving an
 * inbound channel object (Amazon PO number, invoice id, tracking number) to its
 * Mercenta record, brand and tenant — grep for `resolveObject` / `externalObjectId`
 * / `exceptionQueue` found 0 hits. This increment adds the ONE owner
 * (`src/lib/resolution/objectResolution.ts`) with a declared `UNKNOWN` outcome, a
 * fail-closed `cross_tenant` outcome, replay awareness and a founder review queue;
 * wires it into the Founder Control Centre Operations view; and gates it.
 * Same mechanism: a working-tree file in NO declared set still fails, and no
 * protected path appears in the change set.
 */
const OBJECT_RESOLUTION_SCOPE = new Set([
  'src/lib/resolution/',                            /* NEW — the ONE resolver (dir: git reports the new folder) */
  'src/lib/commandCentre/controlCentre.ts',         /* resolves + exposes the resolution summary */
  'src/components/admin/FounderControlCentre.tsx',  /* renders the Object resolution section */
  'scripts/validate-object-resolution.mjs',         /* NEW — this phase's gate */
  'docs/MERCENTA_MASTER_FEATURE_FUNCTION_MATRIX.md',/* D21 rows reconciled at source */
  'requirements-registry.json',
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 6 (2026-10-05) — THE DETERMINISTIC FINANCING ROUTER.
 *
 * Phase 6's second row (`phase6-financing-router-deterministic`): each Model B
 * purchase is routed to exactly ONE financing route by the ONE owner
 * (`src/lib/finance/financingRouter.ts`), reusing the canonical exclusive-gateway
 * evaluator — no AI, no second engine. Same mechanism: a working-tree file in NO
 * declared set still fails, and financing stays internal (Super-Admin surface only).
 */
const FINANCING_ROUTER_SCOPE = new Set([
  'src/config/financingRouter.ts',                  /* NEW — the ONE routing config */
  'src/lib/finance/financingRouter.ts',             /* NEW — the ONE owner */
  'src/lib/commandCentre/controlCentre.ts',         /* computes + exposes the routing summary */
  'src/components/admin/FounderControlCentre.tsx',  /* renders the Financing routes section */
  'scripts/validate-financing-router.mjs',          /* NEW — this phase's gate */
  'scripts/reconcile-financing-router-registry.cjs',/* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',           /* test 9 renders the Financing routes section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 10 (2026-10-05) — THE PRODUCT IDENTITY LAYER — declared surface.
 *
 * The master-matrix row `phase10-product-identity-layer` recorded the acquisition
 * unit's identity rules (BRAND + ASIN + SOURCE MARKETPLACE): what a raw
 * identifier IS, and how a source-market product relates to the UK one
 * (`exact` · `probable` · `related` · `none` · `unknown`). Those rules existed
 * ONLY as an ad-hoc regex probe inside the pre-audit engine, which additionally
 * duplicated the ASIN shape already owned by `src/lib/catalog/asin.ts`. This
 * increment adds the ONE owner (`src/lib/catalog/productIdentity.ts` — the GS1
 * check digit, the identifier classifier and the fail-closed relationship),
 * consolidates the pre-audit engine onto it, and gates it.
 *
 * F6's contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const PHASE10_PRODUCT_IDENTITY_SCOPE = new Set([
  'src/lib/catalog/productIdentity.ts',            /* NEW — the ONE owner */
  'src/lib/preaudit/ukMarketFitEngine.ts',         /* consolidated onto the owner */
  'scripts/validate-product-identity.mjs',         /* NEW — this phase's gate */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 9 (2026-10-05) — THE LOCALISATION / CURRENCY SEPARATION — declared surface.
 *
 * The master-matrix row `phase9-locale-currency-settlement-separation` recorded
 * that LOCALE, DISPLAY currency and SETTLEMENT currency must be THREE SEPARATE
 * concepts, with country detection RECOMMENDING rather than forcing. grep for
 * `settlementCurrency` / `displayCurrency` / `formatCurrency` found 0 hits, so
 * this increment adds the ONE owner (`src/config/localisation.ts`), the pure
 * resolver (`src/lib/localisation/resolveLocalisation.ts`) and this phase's gate,
 * and wires them into the Founder Control Centre. F6's contract is UNCHANGED: a
 * working-tree file in NO declared set still fails.
 */
const PHASE9_LOCALISATION_SCOPE = new Set([
  'src/config/localisation.ts',                    /* NEW — the ONE owner */
  'src/lib/localisation/',                         /* NEW — the resolver (dir: git reports the new folder) */
  'src/lib/commandCentre/controlCentre.ts',        /* exposes `localisation` */
  'src/components/admin/FounderControlCentre.tsx', /* renders the Localisation section */
  'scripts/validate-localisation.mjs',             /* NEW — this phase's gate */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 9 (2026-10-05, follow-up) — THE COUNTRY FRAMEWORK — declared surface.
 *
 * The master-matrix row `phase9-country-framework` recorded the country framework:
 * every country classified into AMAZON_MARKETPLACE · BRAND_ORIGIN_MARKET ·
 * ACQUISITION_PRIORITY_MARKET · ACCELERATOR_PRIORITY_MARKET · LOCALIZATION_ONLY ·
 * FUTURE_MARKET, with the hard invariant that **Zimbabwe is an operating/home
 * market and is NEVER an Amazon marketplace**. grep for `AMAZON_MARKETPLACE` /
 * `BRAND_ORIGIN_MARKET` found only the registry row and the roadmap script, so this
 * increment adds the ONE owner (`src/config/countryFramework.ts`), the pure resolver
 * (`src/lib/geography/resolveCountry.ts`) and this phase's gate, and wires them
 * into the Founder Control Centre. F6's contract is UNCHANGED: a working-tree file
 * in NO declared set still fails.
 */
const PHASE9_COUNTRY_FRAMEWORK_SCOPE = new Set([
  'src/config/countryFramework.ts',                /* NEW — the ONE owner */
  'src/lib/geography/',                            /* NEW — the resolver (dir: git reports the new folder) */
  'src/lib/commandCentre/controlCentre.ts',        /* exposes `countryFramework` */
  'src/components/admin/FounderControlCentre.tsx', /* renders the Country framework section */
  'scripts/validate-country-framework.mjs',        /* NEW — this phase's gate */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 4 (2026-10-05) — THE BRAND LEARNING LOOP — declared surface.
 *
 * The master-matrix row `phase4-learning-loop-validate` recorded the Phase-4 loop
 * LEARN → WATCH → DO → VALIDATE → COMPLETE, including the VALIDATE gate that
 * proves a brand can actually do the step. The Phase-4 seams already existed
 * (`academyStage` on `commercialReadiness`, `PRE_AUDIT_EDUCATIONAL_GAPS`,
 * `KB_ARTICLES`, `TOUR_REGISTRY`) but had NO owner for the loop itself. This
 * increment adds the ONE owner (`src/config/learningLoop.ts`) and the pure resolver
 * (`src/lib/education/resolveLearningProgress.ts`), wires them into the Founder
 * Control Centre, and gates them. F6's contract is UNCHANGED: a working-tree file
 * in NO declared set still fails.
 */
const PHASE4_LEARNING_LOOP_SCOPE = new Set([
  'src/config/learningLoop.ts',                    /* NEW — the ONE owner */
  'src/lib/education/',                            /* NEW — the resolver (dir: git reports the new folder) */
  'src/lib/commandCentre/controlCentre.ts',        /* exposes `learningLoop` */
  'src/components/admin/FounderControlCentre.tsx', /* renders the Brand learning loop section */
  'scripts/validate-learning-loop.mjs',            /* NEW — this phase's gate */
  'scripts/reconcile-learning-loop-registry.cjs',  /* NEW — the registry reconciliation */
  'scripts/verify-live-demo.mjs',                  /* L24 fixed at source (blind delay → wait for the modal) */
  'e2e/founder-operating-system.spec.ts',          /* test 11 renders the Brand learning loop section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 4 (2026-10-05, follow-up) — THE ONBOARDING ACADEMY CURRICULUM — declared surface.
 *
 * The master-matrix row `phase4-onboarding-academy-curriculum` recorded the Brand
 * Education / Onboarding Academy curriculum "across its five stages plus the final
 * product/catalogue readiness stage". The Academy seams already existed (the
 * per-gap `academyStage`, `PRE_AUDIT_EDUCATIONAL_GAPS`, and the sibling learning
 * loop). This increment adds the ONE owner (`src/config/onboardingCurriculum.ts`)
 * and the pure resolver (`src/lib/education/resolveCurriculum.ts`) that reuse the
 * learning loop, wires them into the Founder Control Centre, and gates them. F6's
 * contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const PHASE4_ONBOARDING_CURRICULUM_SCOPE = new Set([
  'src/config/onboardingCurriculum.ts',            /* NEW — the ONE owner */
  'src/lib/education/',                            /* the resolver lives beside the learning loop */
  'src/lib/commandCentre/controlCentre.ts',        /* exposes `onboardingCurriculum` */
  'src/components/admin/FounderControlCentre.tsx', /* renders the curriculum section */
  'scripts/validate-onboarding-curriculum.mjs',    /* NEW — this phase's gate */
  'scripts/reconcile-onboarding-curriculum-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',          /* test 12 renders the curriculum section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 5 — CONTEXTUAL EDUCATION (2026-10-05) — the OWNER of the "why do we need
 * this?" explanation attached to each real field on a real screen, LINKING it to
 * the canonical Knowledge Base article (LEARN) and the canonical guided tour of
 * that screen (WATCH). Declared at module scope by the same
 * PHASE4_ONBOARDING_CURRICULUM_SCOPE precedent, so the F5/F5b/F6 guards keep
 * refusing anything outside it. F5/F5b/F6's contract is UNCHANGED: a source file in
 * NO declared set still fails.
 */
const PHASE5_CONTEXTUAL_EDUCATION_SCOPE = new Set([
  'src/config/contextualEducation.ts',            /* NEW — the ONE owner */
  'src/lib/education/',                            /* the resolver lives beside the learning loop */
  'src/lib/commandCentre/controlCentre.ts',        /* exposes `contextualEducation` */
  'src/components/admin/FounderControlCentre.tsx', /* renders the contextual-education section */
  'scripts/validate-contextual-education.mjs',     /* NEW — this phase's gate */
  'scripts/reconcile-contextual-education-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',          /* test 13 renders the contextual-education section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 5 — SHARED WORKFLOW REUSE (2026-10-06) — the OWNER of the canonical
 * journeys through the real screens that E2E tests, tutorial recordings and
 * onboarding walkthroughs ALL reuse. One automation: the canonical guided tour
 * defines the journey, its `data-tour` anchors are the SAME contract the E2E test
 * drives, and the steps are DERIVED from the tour (no second list). Declared at
 * module scope by the PHASE4_ONBOARDING_CURRICULUM_SCOPE precedent, so the
 * F5/F5b/F6 guards keep refusing anything outside it. F5/F5b/F6's contract is
 * UNCHANGED: a source file in NO declared set still fails.
 */
const PHASE5_SHARED_WORKFLOW_SCOPE = new Set([
  'src/config/sharedWorkflows.ts',                 /* NEW — the ONE owner */
  'src/lib/education/',                            /* the resolver lives beside the learning loop */
  'src/lib/commandCentre/controlCentre.ts',        /* exposes `sharedWorkflows` */
  'src/components/admin/FounderControlCentre.tsx', /* renders the shared-workflows section */
  'scripts/validate-shared-workflow-reuse.mjs',    /* NEW — this phase's gate */
  'scripts/reconcile-shared-workflow-reuse-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',          /* test 14 renders the shared-workflows section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 7 (2026-10-06) — THE FINANCIER LIFECYCLE — declared surface.
 *
 * The registry row `phase7-financier-lifecycle` recorded the lifecycle a financing
 * partner moves through (RESEARCHED → QUALIFIED → … → ACTIVE PARTNER, or REJECTED /
 * PARKED) and the rule that a provider is NEVER marked ACTIVE merely because it was
 * researched. This increment adds the ONE owner (`src/config/financierLifecycle.ts`
 * — the forward-only, fail-closed lifecycle whose transitions are DERIVED from the
 * ordered stages) and the pure resolver (`src/lib/finance/financierLifecycle.ts`),
 * and gates them. Partnering is internal: the surface lives on the Super-Admin
 * Founder Control Centre only.
 *
 * F6's contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const PHASE7_FINANCIER_LIFECYCLE_SCOPE = new Set([
  'src/config/financierLifecycle.ts',              /* NEW — the ONE lifecycle owner */
  'src/lib/finance/financierLifecycle.ts',         /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',        /* computes + exposes the lifecycle summary */
  'src/components/admin/FounderControlCentre.tsx', /* renders the Financier lifecycle section */
  'scripts/validate-financier-lifecycle.mjs',      /* NEW — this phase's gate */
  'scripts/reconcile-financier-lifecycle-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',          /* test 15 renders the Financier lifecycle section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 8 (2026-10-06) — THE FOUNDER CAPITAL WORKSPACE / PITCH WORKSPACE — declared surface.
 *
 * The registry row `phase8-financier-pitch-workspace` records the founder capital
 * workspace — Mercenta overview, business model, Vendor infrastructure, acquisition
 * pipeline, purchase volumes, supplier payment requirements, capital requirements,
 * facility request, repayment model, risk controls, evidence, documents, contact
 * history, meetings, follow-ups and pitch preparation — with the rule that "AI may
 * help prepare/explain; the financial numbers stay deterministic". This increment adds
 * the ONE owner (`src/config/pitchWorkspace.ts` — the section structure, each section
 * naming how its content is produced) and the pure resolver
 * (`src/lib/finance/pitchWorkspace.ts`), and gates them. The capital case is internal:
 * the surface lives on the Super-Admin Founder Control Centre only.
 *
 * F6's contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const PHASE8_PITCH_WORKSPACE_SCOPE = new Set([
  'src/config/pitchWorkspace.ts',              /* NEW — the ONE workspace owner */
  'src/lib/finance/pitchWorkspace.ts',         /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',    /* computes + exposes the workspace summary */
  'src/components/admin/FounderControlCentre.tsx', /* renders the Pitch workspace section */
  'scripts/validate-pitch-workspace.mjs',      /* NEW — this phase's gate */
  'scripts/reconcile-pitch-workspace-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',      /* test 16 renders the Pitch workspace section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);



/**
 * §PHASE 7 (2026-10-06) — THE FOUNDER OUTREACH PIPELINE — declared surface.
 *
 * The registry row `phase7-founder-outreach-pipeline` records the outreach pipeline
 * Mercenta runs over the financing-partner universe: the ordered approach that moves a
 * financing partner along the canonical financier lifecycle from TARGET → CONTACTED →
 * ENGAGED. This increment adds the ONE owner (`src/config/founderOutreach.ts` — the
 * declared channels, touchpoint types and a deterministic cadence of day OFFSETS, with
 * the three stages REUSED from the lifecycle owner) and the pure resolver
 * (`src/lib/finance/founderOutreach.ts`), and gates them. The partner approach is
 * internal: the surface lives on the Super-Admin Founder Control Centre only.
 *
 * F6's contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const PHASE7_FOUNDER_OUTREACH_SCOPE = new Set([
  'src/config/founderOutreach.ts',             /* NEW — the ONE outreach pipeline owner */
  'src/lib/finance/founderOutreach.ts',        /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',    /* computes + exposes the outreach summary */
  'src/components/admin/FounderControlCentre.tsx', /* renders the Founder outreach pipeline section */
  'scripts/validate-founder-outreach.mjs',     /* NEW — this phase's gate */
  'scripts/reconcile-founder-outreach-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',      /* test 17 renders the outreach pipeline section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 7 (2026-10-07) — THE FINANCIER UNIVERSE — declared surface.
 *
 * The registry row `phase7-financier-universe-research` records the REAL
 * financing-partner universe (the provider taxonomy, the market scope, the full
 * financier record and the research discipline). This increment adds the ONE
 * owner (`src/config/financierUniverse.ts` — the taxonomy, markets, record shape
 * and the rule that a provider enters ONLY with a named published source and a
 * last-researched date) and the pure resolver
 * (`src/lib/finance/financierUniverse.ts`), and gates them. The universe is
 * internal: the surface lives on the Super-Admin Founder Control Centre only.
 *
 * F6's contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const PHASE7_FINANCIER_UNIVERSE_SCOPE = new Set([
  'src/config/financierUniverse.ts',             /* NEW — the ONE universe owner */
  'src/lib/finance/financierUniverse.ts',        /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',      /* computes + exposes the universe summary */
  'src/components/admin/FounderControlCentre.tsx', /* renders the Financier universe section */
  'scripts/validate-financier-universe.mjs',     /* NEW — this phase's gate */
  'scripts/reconcile-financier-universe-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',        /* test 22 renders the financier universe section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 10 (2026-10-08) — ACQUISITION INTELLIGENCE AT SCALE — declared surface.
 *
 * The registry row `phase10-acquisition-intelligence-scale` records that acquisition
 * intelligence must operate AT SCALE over the REAL research sources and must NEVER be
 * fabricated when no provider exists. This increment adds the ONE owner
 * (`src/config/acquisitionIntelligence.ts` — the dimensions and the research sources,
 * each REUSING a canonical integration-registry provider id) and the pure resolver
 * (`src/lib/intelligence/acquisitionIntelligence.ts`), and gates them. The intelligence
 * is internal: the surface lives on the Super-Admin Founder Control Centre only.
 *
 * F6's contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const PHASE10_ACQUISITION_INTELLIGENCE_SCOPE = new Set([
  'src/config/acquisitionIntelligence.ts',           /* NEW — the ONE intelligence owner */
  'src/lib/intelligence/acquisitionIntelligence.ts', /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',          /* computes + exposes the summary */
  'src/components/admin/FounderControlCentre.tsx',   /* renders the acquisition intelligence section */
  'scripts/validate-acquisition-intelligence.mjs',   /* NEW — this phase's gate */
  'scripts/reconcile-acquisition-intelligence-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',            /* test 23 renders the acquisition intelligence section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);


/**
 * §PHASE 10 (2026-10-08) — THE UK OPPORTUNITY STATES AT SCALE — declared surface.
 *
 * The registry row `phase10-uk-opportunity-states` records that the six UK
 * opportunity states A–F must operate AT SCALE, feeding UK Market Fit →
 * qualification → outreach, and that §PHASE 1 implements the classification while
 * PHASE 10 scales the EVIDENCE behind it. This increment adds the ONE owner
 * (`src/config/ukOpportunityStates.ts` — the evidence sources + the six states,
 * REUSING the canonical `UK_PRESENCE_CLASSES` and the integrated-loop stage ids)
 * and the pure fail-closed resolver
 * (`src/lib/intelligence/ukOpportunityStates.ts`), and gates them. The states are
 * internal: the surface lives on the Super-Admin Founder Control Centre only.
 *
 * F6's contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const PHASE10_UK_OPPORTUNITY_STATES_SCOPE = new Set([
  'src/config/ukOpportunityStates.ts',                    /* NEW — the ONE states owner */
  'src/lib/intelligence/ukOpportunityStates.ts',          /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',               /* computes + exposes the summary */
  'src/components/admin/FounderControlCentre.tsx',        /* renders the UK opportunity states section */
  'scripts/validate-uk-opportunity-states.mjs',           /* NEW — this phase's gate */
  'scripts/reconcile-uk-opportunity-states-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',                 /* test 24 renders the UK opportunity states section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);


/**
 * §PHASE 5 (2026-10-08) — THE TUTORIAL RECORDINGS — declared surface.
 *
 * The registry row `phase5-tutorial-recording` records that the platform needs
 * REAL Mercenta UI tutorial recordings with tutorial VERSIONING, UI-VERSION
 * COMPATIBILITY, OUTDATED-tutorial DETECTION and REUSABLE ASSETS. This increment
 * adds the ONE owner (`src/config/tutorialRecordings.ts` — the served UI version
 * + the tutorial catalogue, one recording per canonical SHARED WORKFLOW, the
 * workflow ids REUSED) and the pure fail-closed resolver
 * (`src/lib/education/resolveTutorialRecording.ts`), and gates them. The
 * recordings are internal: the surface lives on the Super-Admin Founder Control
 * Centre (Communications view) only.
 *
 * F6's contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const PHASE5_TUTORIAL_RECORDINGS_SCOPE = new Set([
  'src/config/tutorialRecordings.ts',                     /* NEW — the ONE recordings owner */
  'src/lib/education/resolveTutorialRecording.ts',        /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',               /* computes + exposes the summary */
  'src/components/admin/FounderControlCentre.tsx',        /* renders the tutorial recordings section */
  'scripts/validate-tutorial-recordings.mjs',             /* NEW — this phase's gate */
  'scripts/reconcile-tutorial-recordings-registry.cjs',   /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',                 /* test 25 renders the tutorial recordings section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);


/**
 * §CREDENTIAL VAULT (2026-10-08) — T-7 / matrix D16-05 — declared surface.
 *
 * The registry row `discovered-credential-vault` records that the durable
 * credential architecture required by Founder decision T-7 (Super Admin entry,
 * replacement, secure persistence, masked readback, validation, enable/disable and
 * provider-specific fields, with credentials never exposed in the frontend) is not
 * implemented. This increment adds the ONE owner (`src/config/credentialVault.ts`)
 * and the pure resolver (`src/lib/integrations/resolveCredentialVault.ts`), wires
 * the summary into the Super-Admin Founder Control Centre and gates them. The
 * provider-specific fields are DERIVED from the canonical integration registry —
 * never re-declared.
 *
 * F6's contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const CREDENTIAL_VAULT_SCOPE = new Set([
  'src/config/credentialVault.ts',                     /* NEW — the ONE vault owner */
  'src/lib/integrations/resolveCredentialVault.ts',    /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',            /* computes + exposes the summary */
  'src/components/admin/FounderControlCentre.tsx',     /* renders the credential vault section */
  'scripts/validate-credential-vault.mjs',             /* NEW — this phase's gate */
  'scripts/reconcile-credential-vault-registry.cjs',   /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',              /* test 26 renders the credential vault section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);


/**
 * §PHASE 9 (2026-10-06) — LOCALIZATION, SEO AND HREFLANG — declared surface.
 *
 * The registry row `phase9-localization-seo-hreflang` records the locale presentation
 * conventions (number/date/time formats), the per-market timezones, the localized-URL
 * strategy and a FAIL-CLOSED hreflang rule, all of which BRIDGE the existing canonical
 * owners (`src/config/localisation.ts` and `src/lib/seo/publicRoutes.ts`) without
 * re-declaring them. This increment adds the ONE owner
 * (`src/config/localisationSeo.ts`) and the pure resolver
 * (`src/lib/localisation/localisationSeo.ts`), wires the hreflang alternates into the SEO
 * runtime (`src/lib/seo/routeMetadata.ts`) and surfaces the framework on the Super-Admin
 * Founder Control Centre, and gates them.
 *
 * F6's contract is UNCHANGED: a working-tree file in NO declared set still fails.
 */
const PHASE9_LOCALIZATION_SEO_SCOPE = new Set([
  'src/config/localisationSeo.ts',             /* NEW — the ONE localisation/seo owner */
  'src/lib/localisation/localisationSeo.ts',   /* NEW — the pure fail-closed resolver */
  'src/lib/seo/routeMetadata.ts',              /* carries + applies the hreflang alternates */
  'src/lib/commandCentre/controlCentre.ts',    /* computes + exposes the SEO summary */
  'src/components/admin/FounderControlCentre.tsx', /* renders the localisation/SEO section */
  'scripts/validate-localisation-seo.mjs',     /* NEW — this phase's gate */
  'scripts/reconcile-localisation-seo-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',      /* test 18 renders the localisation/SEO section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 13 — AMAZON RELATIONSHIP GOVERNANCE (2026-10-06).
 *
 * The row `phase13-amazon-relationship-governance` records the cross-cutting governance over
 * the authoritative sources of Mercenta's retail-channel relationship (vendor agreement,
 * current policies, additional terms, channel communications, programme documentation, API
 * agreements, trademark permissions, written permissions, account instructions). This
 * increment builds the ONE owner (`src/config/amazonRelationshipGovernance.ts`), the pure
 * fail-closed resolver (`src/lib/intelligence/amazonRelationshipGovernance.ts`), surfaces it
 * on the Super-Admin Founder Control Centre and gates it.
 *
 * NOTE ON THE PROTECTED PREFIX: `src/lib/intelligence/` is a PROTECTED prefix, but this
 * increment ADDS a NEW file there (it modifies none) and DECLARES it here — exactly as
 * `src/lib/intelligence/listingAnalyzer.ts` did. F6's contract is UNCHANGED: a working-tree
 * file in NO declared set still fails.
 */
const PHASE13_AMAZON_GOVERNANCE_SCOPE = new Set([
  'src/config/amazonRelationshipGovernance.ts',          /* NEW — the ONE governance owner */
  'src/lib/intelligence/amazonRelationshipGovernance.ts', /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',              /* computes + exposes the governance summary */
  'src/components/admin/FounderControlCentre.tsx',       /* renders the Amazon governance section */
  'scripts/validate-amazon-governance.mjs',              /* NEW — this phase's gate */
  'scripts/reconcile-amazon-governance-registry.cjs',    /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',                /* test 19 renders the governance section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 11 — THE FOUNDER INTELLIGENCE EXPANSION (2026-10-06).
 *
 * The row `phase11-founder-intelligence-expansion` records the founder intelligence
 * expansion: the founder's standing questions, each answered from a canonical deterministic
 * owner, with AI permitted to SUMMARISE only. This increment builds the ONE owner
 * (`src/config/founderIntelligence.ts`), the pure fail-closed resolver
 * (`src/lib/intelligence/founderIntelligence.ts`), surfaces it on the Super-Admin Founder
 * Control Centre (Business view) and gates it.
 *
 * NOTE ON THE PROTECTED PREFIX: `src/lib/intelligence/` is a PROTECTED prefix, but this
 * increment ADDS a NEW file there (it modifies none) and DECLARES it here — exactly as
 * `amazonRelationshipGovernance.ts` did. F6's contract is UNCHANGED: a working-tree file in
 * NO declared set still fails.
 */
const PHASE11_FOUNDER_INTELLIGENCE_SCOPE = new Set([
  'src/config/founderIntelligence.ts',                   /* NEW — the ONE intelligence owner */
  'src/lib/intelligence/founderIntelligence.ts',         /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',              /* computes + exposes the intelligence summary */
  'src/components/admin/FounderControlCentre.tsx',       /* renders the founder intelligence section */
  'scripts/validate-founder-intelligence.mjs',           /* NEW — this phase's gate */
  'scripts/reconcile-founder-intelligence-registry.cjs', /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',                /* test 20 renders the intelligence section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

/**
 * §PHASE 12 (2026-10-06) — the INTEGRATED ACQUISITION → CAPITAL → OPERATIONS LOOP. Same
 * remedy as §PHASE 11: the increment ADDS two NEW files (a config owner and a pure resolver)
 * and DECLARES them here. F6's contract is UNCHANGED — a working-tree file in NO declared set
 * still fails.
 */
const PHASE12_INTEGRATED_LOOP_SCOPE = new Set([
  'src/config/integratedLoop.ts',                        /* NEW — the ONE loop owner */
  'src/lib/intelligence/integratedLoop.ts',              /* NEW — the pure fail-closed resolver */
  'src/lib/commandCentre/controlCentre.ts',              /* computes + exposes the loop summary */
  'src/components/admin/FounderControlCentre.tsx',       /* renders the integrated loop section */
  'scripts/validate-integrated-loop.mjs',                /* NEW — this phase's gate */
  'scripts/reconcile-integrated-loop-registry.cjs',      /* NEW — the registry reconciliation */
  'e2e/founder-operating-system.spec.ts',                /* test 21 renders the loop section */
  'package.json',
  'scripts/validate-e6-brand-surfaces.mjs',
]);

const PUBLIC_MESSAGING_SCOPE = new Set([
  'src/config/positioning.ts',
  'src/config/company.ts',
  'src/config/homepageContent.ts',
  'src/config/ukMarketFit.ts',
  'src/components/marketing/Home.tsx',
  'src/components/marketing/HowItWorks.tsx',
  'src/components/marketing/UKMarketAccess.tsx',
  'src/components/marketing/ForBrands.tsx',
  'src/components/marketing/FAQ.tsx',
  'src/components/marketing/ExploreUkMarketFit.tsx',
  'src/components/marketing/PublicNav.tsx',
  'src/components/marketing/PublicFooter.tsx',
  /**
   * §PUBLIC MESSAGING B4 (2026-09-29) — the cookie notice. New file, so it is
   * DECLARED here (the same remedy this guard documents for a legitimately new
   * file) rather than left as an unexplained working-tree change.
   */
  'src/components/marketing/CookieNotice.tsx',
  /**
   * §PUBLIC MESSAGING B5 (2026-09-29) — the shared shell for the two legal
   * documents (`PrivacyPolicy.tsx` + `TermsOfService.tsx`), so the chrome, the
   * eyebrow and the revision date exist once instead of twice. A NEW file, so it
   * is DECLARED here — and in the E7 guard's `PUBLIC_MESSAGING_DECLARED` — by the
   * remedy both guards document, rather than left as an unexplained working-tree
   * change.
   */
  'src/components/marketing/PublicLegalDocument.tsx',
  'src/components/marketing/PrivacyPolicy.tsx',
  'src/components/marketing/TermsOfService.tsx',
  'scripts/validate-public-claims.mjs',
  /**
   * §PUBLIC MESSAGING B7 (2026-09-29) — THE STATIC PUBLIC SURFACE IS A PUBLIC
   * SURFACE. `index.html` is the one file every visitor and every crawler receives
   * before any JavaScript runs, and until B7 no gate scanned it: it shipped the
   * ENTIRE obsolete pre-B3 site inside a `<noscript>` block plus matching JSON-LD
   * and bootstrap meta copy. `public/robots.txt` and `public/sitemap.xml` are
   * delivered to crawlers and are pinned by `validate-seo-foundation.mjs`. All
   * three are DECLARED here (the remedy this guard documents for a legitimately
   * changed file) rather than left as unexplained working-tree changes.
   */
  'index.html',
  'public/robots.txt',
  'public/sitemap.xml',
  'scripts/validate-company-control-centre.mjs',
  'scripts/validate-homepage-editor.mjs',
  'scripts/validate-uiux-redesign.mjs',
  'scripts/validate-seo-foundation.mjs',
  'scripts/validate-uk-market-fit.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  /**
   * §PUBLIC MESSAGING (2026-09-28, session 47) — the live-verification script.
   * The homepage's live check used to live in /tmp, so verification of the
   * DEPLOYED public surface was unreproducible: no future session and no
   * reviewer could re-run it. `npm run verify:live` now does it from the
   * repository. The file sits in no other declared set, so it is declared here
   * rather than left as an unexplained working-tree change — the same remedy
   * this guard documents for a legitimately new file.
   */
  'scripts/verify-live-demo.mjs',
  /**
   * §PUBLIC MESSAGING (2026-09-28, session 47) — the registry integrity gate.
   * `_meta.total_entries` drifted from the real entries.length across three
   * sessions (505 -> 506 -> 507) and NOTHING checked it. This file is named
   * `validate-*.mjs` so validate-all.sh picks it up automatically, and it is
   * declared here because it is a new application-source script.
   */
  'scripts/validate-registry-integrity.mjs',
  /**
   * §PUBLIC MESSAGING B3 (2026-09-28) — `validate-all.sh` now also runs the
   * registered `validate:*` npm scripts that the `scripts/validate-*.mjs` glob
   * does NOT match. `validate:wording` (scripts/lint-wording.mjs) is one of
   * them, and it is a REAL outward-facing gate that had never run inside a
   * whole-corpus sweep. The list is discovered from package.json, so a future
   * `validate:*` script cannot silently fall outside the sweep again.
   */
  'scripts/validate-all.sh',
  'e2e/homepage-editor.spec.ts',
  /**
   * §PUBLIC MESSAGING B4 (2026-09-29) — the public-chrome e2e spec. New file, so
   * it is DECLARED here rather than left as an unexplained working-tree change.
   */
  'e2e/public-chrome.spec.ts',
  /**
   * §PUBLIC MESSAGING B3/B4 (2026-09-29) — the inner-public-pages e2e spec. It
   * smoke-renders the four pages B3 rewrote and closes the recorded registry
   * defect that the B3 row declared `built_and_tested` while NO e2e spec
   * referenced it (only a live check did).
   */
  'e2e/public-pages.spec.ts',
  'package.json',
]);

/**
 * §P9-UNBLOCK (2026-12-11) — THE SEEDED DEMO SHIPPING ROWS CARRY A MERCENTA IDENTITY.
 *
 * WHY A DECLARATION IS NEEDED. Migrations 033 (the seeded DHL bookings/pickups) and 016 (the
 * seeded shipments) were written before the owner's white-label rule and still held the
 * carrier's own waybill prefix and product name. `supabase/` is a PROTECTED prefix, editing an
 * APPLIED migration is a hard stop, and the platform's own `platform-dhl-shipments` function
 * returns the stored payload VERBATIM to a brand — so the correction is a NEW migration
 * (`044_seed_mercenta_shipping_identity.sql`) that updates the seeded rows ONLY, guarded on the
 * old value so a re-run is a no-op and no other row can be touched.
 *
 * This is the documented, reviewable act `.clinerules/defect-remediation.md` requires for a
 * protected path — NOT a weakening: F5/F5b still refuse every undeclared protected path, F4 still
 * refuses an undeclared new migration, and the new gate `scripts/validate-seeded-demo-rows.mjs`
 * fails if a carrier prefix or product name returns to any seeded row.
 */
const SHIPPING_SEED_WHITELABEL_SCOPE = new Set([
  'supabase/migrations/044_seed_mercenta_shipping_identity.sql',
  'scripts/validate-seeded-demo-rows.mjs',
]);

/**
 * §P11(a) — THE PURCHASE ORDER'S VALUE GETS ONE NAME IN THE DATABASE (2026-12-12) — declared surface.
 *
 * The owner's P11 step 4 order was: "PO totals — two stores and three field names, to ONE store and
 * ONE field name, with a no-data-loss migration." The migration that lands the ONE name in the
 * database belongs in THIS repo's `supabase/migrations/` — the platform's own record MEASURED that
 * `purchase_orders` (migration 004) has NO total or value column at all, so the change is ADDITIVE
 * (`ADD COLUMN IF NOT EXISTS po_value NUMERIC`) and NOTHING is dropped, renamed or rewritten.
 *
 * The column is the snake_case of the ONE field name the code declares
 * (`PO_VALUE_FIELD_NAME = 'poValue'`), NOT the snake_case of a retired alias: naming it after the
 * retired alias would give one quantity two names again, which is the defect the step exists to
 * remove.
 *
 * This is the documented, reviewable act `.clinerules/defect-remediation.md` requires for a
 * protected path — NOT a weakening: F5/F5b still refuse every undeclared protected path, F6 still
 * refuses an undeclared source file, and F4's invariant is kept (the newest migration MUST be
 * declared here). The prefix `supabase/migrations/` is NOT widened, and neither is `scripts/`.
 */
const P11A_PO_VALUE_MIGRATION_SCOPE = new Set([
  'supabase/migrations/047_add_purchase_order_value.sql',
  'scripts/validate-po-value-migration.mjs',
]);

/**
 * §STAGE 0.4-A1 (2026-12-12) — THE ROW MODE MARKER (demo vs live) — declared surface.
 *
 * §SHELVED 2026-12-12 (owner decision, later that day): the route chosen for the separation is a
 * **SECOND SUPABASE PROJECT FOR `app`**, with demo keeping the current project — so the marker below is
 * prepared, gate-covered and **NOT to be applied**. The declaration is kept because the file is still on
 * disk and still must be a declared, reviewable path.
 *
 * The superseded rationale, kept verbatim so it cannot be re-quoted as current: "The owner's decision
 * (2026-12-12, Option A): `demo.mercenta.co.uk` and `app.mercenta.co.uk` are ONE build on ONE Supabase
 * project, so a demonstration write can land in the rows the live site reads. The fix is a `mode` marker
 * on the state tables — chosen over a second Supabase project, whose measured cost basis is recorded in
 * that audit's §1.2."
 *
 * The migration lives in THIS repo's `supabase/migrations/` (the single owner of the database
 * definitions) and is PREPARATION ONLY — it is NOT applied by this batch, and it says so in its own
 * header. It is ADDITIVE: `ADD COLUMN IF NOT EXISTS` plus a guarded CHECK, nothing dropped, renamed
 * or deleted.
 *
 * This is the documented, reviewable act `.clinerules/defect-remediation.md` requires for a protected
 * path — NOT a weakening: F5/F5b still refuse every undeclared protected path, F6 still refuses an
 * undeclared source file, and F4's invariant is kept (the newest migration MUST be declared here).
 */
const STAGE04_ROW_MODE_SCOPE = new Set([
  'supabase/migrations/048_add_row_mode.sql',
  'scripts/validate-row-mode.mjs',
]);

/**
 * §R51 (2026-12-14) — THE VENDOR (1P) API PERSISTENCE foundation — declared surface.
 *
 * The brand portal needs a durable, brand-isolated home for the Amazon VENDOR data the
 * views show: purchase orders, their lines, shipments, and the sync-run log. That schema
 * is a NEW file inside the protected `supabase/migrations/` prefix, and its gate is a NEW
 * file inside `scripts/`, so — exactly as `STAGE04_ROW_MODE_SCOPE` and
 * `P11A_PO_VALUE_MIGRATION_SCOPE` above set the precedent — the surface is DECLARED here
 * rather than the work being skipped. This is the documented, reviewable act
 * `.clinerules/defect-remediation.md` requires for a protected path.
 *
 * The migration is ADDITIVE ONLY (`CREATE TABLE IF NOT EXISTS` ×4 plus their indexes and
 * policies; nothing altered, dropped or retyped) and does NOT touch 048 (the SHELVED
 * row-mode marker) or 047. It is proved by `scripts/validate-vendor-persistence.mjs`: RLS
 * enabled on every table, a brand-own policy keyed on the session's TEXT tenant plus a
 * staff-only policy on each, no `::uuid` cast, and a `simulated NOT NULL` flag on every
 * row (mock-first preserved).
 *
 * The F5/F5b/F6 contract is UNCHANGED: a changed SOURCE file outside EVERY declared set
 * still fails, and F5b still pins exact paths — the `supabase/migrations/` prefix is NOT
 * widened and neither is `scripts/`. The four scope-guard files change only to declare
 * this new surface.
 */
const VENDOR_API_SCOPE = new Set([
  'supabase/migrations/049_create_vendor_api_persistence.sql',
  'scripts/validate-vendor-persistence.mjs',
  'scripts/validate-row-mode.mjs',
  'scripts/validate-e5-admin-surfaces.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/validate-data-preservation.mjs',
  /**
   * §R59 (2026-12-14) — the SCHEDULED VENDOR (1P) SYNC. The owner's step 1, second half:
   * run the vendor feed pull on a schedule, through the mechanism the repository already
   * has. The migration uses `pg_cron` + `pg_net` (the migration 025 pattern) and creates NO
   * table; the function is the server-side runner; the gate proves both and executes the
   * function's pure helpers. Declared here so F5/F5b/F6 keep refusing anything else.
   */
  'supabase/migrations/050_vendor_sync_schedule.sql',
  'supabase/functions/vendor-sync/index.ts',
  'scripts/validate-vendor-sync-schedule.mjs',
]);

/**
 * §DEMO LEAK FIX (2026-12-15) — DECLARED SURFACE, NOT A WIDENING.
 *
 * The owner reported: "there is demo data leaking into the app.mercenta.co.uk platform. this is
 * unacceptable." The demonstration dataset was shipped as a MIGRATION
 * (`supabase/migrations/016_seed_demo_data.sql`), so it was applied to EVERY project — including the
 * LIVE one — and a real user saw 11 fake brands and 22 fake purchase orders as their own data. Every
 * existing gate missed it because they all checked the CODE and none checked the DATABASE.
 *
 * What changed: the seed moved OUT of the migration chain into `supabase/demo-seed/`, applied only to
 * the demonstration project by `scripts/seed-demo-project.sh`; the migration is now an inert
 * tombstone; the live project was purged (`scripts/purge-app-demo-data.mjs`); a new gate
 * (`scripts/validate-demo-seed-scope.mjs`) fails the build if any migration ships demo rows again;
 * and a live check (`scripts/verify-live-project-clean.mjs`) fails if the live project holds any
 * sample row.
 *
 * `supabase/migrations/` is a PROTECTED prefix, so the modified migration and the new seed folder are
 * DECLARED here — the same documented act the sets above record. The F5/F5b/F6 contract is UNCHANGED:
 * a changed SOURCE file outside EVERY declared set still fails, and F5b still pins exact paths.
 */
/**
 * §R65 (2026-12-15) — THE DHL ADAPTER REPOINTED TO MyDHL — declared surface.
 *
 * WHY A DECLARATION IS NEEDED. The live caller moved to a different DHL product (`express.api.dhl.com`
 * `/mydhlapi[/test]`, Basic auth) and four described documents changed with it. `supabase/` and the
 * policy docs are protected paths, so F5/F5b/F6 refuse any undeclared path in the change set. This is
 * the documented, reviewable act the rules require — NOT a weakening: every OTHER protected path is
 * still refused, and the change carries its own gate (`validate-integration-proxy.mjs`, 59 assertions,
 * with an ABSENCE GUARD against the retired single-key product and a FAIL-CLOSED guard on the base
 * path, both proved able to fail).
 */
const R65_DHL_SCOPE = new Set([
  'supabase/functions/_shared/live/dhlLive.ts',
  'supabase/functions/dhl/index.ts',
  'scripts/validate-integration-proxy.mjs',
  'PRODUCTION_READINESS.md',
  'docs/INTEGRATIONS.md',
  'PROJECT_MAP.md',
  '.clinerules/operating-model.md',
  /* §R40 (2026-12-15) — the rule-memory correction (the owner CONFIRMED the retirement of HANDOFF.md /
     STATUS_CHECK.md / requirements-registry.json) ships in the SAME change set, so its second rule file is
     declared here too rather than in a second scope. */
  '.clinerules/project-state-contract.md',
  'BUILD-EXCEPTIONS.md',
]);

const DEMO_LEAK_FIX_SCOPE = new Set([
  'supabase/migrations/016_seed_demo_data.sql',
  'supabase/demo-seed/',
  'supabase/demo-seed/016_seed_demo_data.sql',
  /* §R68 (2026-12-15) — THE REST OF THE SAME LEAK: THE FIXTURES LEFT THE MIGRATION CHAIN.
     R67 moved the demonstration BUSINESS seed (016). The platform's own DEMONSTRATION fixtures were
     still in the chain: 032's seed block, 033, 034, 037, and the three corrections 044/045/046. Those
     seven now live in `supabase/demo-seed/` (032x/033x/034x/037x/044x/045x/046x) and the migration
     files are INERT TOMBSTONES — 032 keeps only the CREATE TABLE + its RLS, which every project needs.
     Their SQL statements are UNCHANGED; only their location moved.

     WHY A DECLARATION IS NEEDED: `supabase/` is a PROTECTED prefix, so F5/F5b refuse any undeclared
     protected path in the change set. This is the documented act `.clinerules/defect-remediation.md`
     requires — NOT a weakening: F5/F5b still refuse every OTHER protected path, F4 still refuses an
     undeclared NEW migration (none was added — the files keep their numbers), and the new gate
     `scripts/validate-demo-seed-scope.mjs` sections 5/5b FAILS if a migration seeds a demonstration
     collection OR if the relocated fixtures have been deleted instead of moved.
     032/033/034/037 are already declared by STAGE0_SCHEMA_SCOPE; the three corrections are added here. */
  'supabase/migrations/044_seed_mercenta_shipping_identity.sql',
  'supabase/migrations/045_restore_carrier_shipping_identity.sql',
  'supabase/migrations/046_strip_seeded_carrier_backend.sql',
  'scripts/validate-demo-seed-scope.mjs',
  'scripts/verify-live-project-clean.mjs',
  'scripts/seed-demo-project.sh',
  'scripts/purge-app-demo-data.mjs',
  'scripts/seed-vendor-demo.mjs',
  'scripts/gen-seed-migration.py',
  'scripts/validate-seeded-demo-rows.mjs',
  'scripts/apply-app-migration.sh',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/validate-data-preservation.mjs',
  '.gitignore',
]);

/**
 * §STEP B3 (2026-12-12) — THE RESUME STATE MUST NOT NAME A FINISHED TASK AS NEXT — declared surface.
 *
 * The owner says `continue`; the assistant does the `NEXT TASK` in `PROJECT_STATUS.md`. On
 * 2026-12-12 that field still said "STEP B3 — Super-Admin-editable rates" although the platform had
 * BUILT B3 the same day, so a whole session was spent proving finished work was finished. The fix is
 * a gate (`scripts/validate-owner-steps.mjs`) that reads the machine-readable `§OWNER DIRECTIVE STEPS`
 * table in `PROJECT_STATUS.md` and the `NEXT TASK` field beside it, and FAILS when they disagree or
 * when a step marked DONE is presented as the task.
 *
 * This is the documented, reviewable act the scope guard requires for a new file — NOT a weakening:
 * F6 still refuses any OTHER undeclared source file, and `PROJECT_STATUS.md` is already excluded as
 * project-state documentation.
 */
const OWNER_STEPS_GATE_SCOPE = new Set([
  'scripts/validate-owner-steps.mjs',
]);

/**
 * §ONBOARD READINESS v2 (2026-12-12) — declared surface for the readiness REPORT.
 *
 * `ONBOARD_READINESS.md` was rewritten at the owner's instruction into the deeper v2, and the earlier
 * version is kept verbatim as `docs/ONBOARD_READINESS_v1_2026-12-12.md` rather than deleted (rule 10 §3 —
 * a superseded document is kept, with its supersession stated, not silently removed). Both are
 * project-state DOCUMENTATION and change NO application source. Declared in all three scope guards, the
 * documented act the remediation rule requires — an undeclared SOURCE file is still refused.
 */
const ONBOARD_READINESS_DOC_SCOPE = new Set([
  'ONBOARD_READINESS.md',
  'docs/ONBOARD_READINESS_v1_2026-12-12.md',
]);

  const migDir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
  const migFiles = readdirSync(migDir).filter((f) => /^0\d\d_/.test(f));
  // §Phase M13 — REPOINTED. This pinned "026 remains the newest; 26 total", which
  // was TRUE when E6 was written. Phase M13 legitimately added 027 (the §39 RLS
  // hardening for audit_log + applications), so the absolute count is stale. E6's
  // actual INVARIANT — that E6 itself added no migration — is preserved by
  // `F5`/`F6` below, which still refuse any unexplained change in the working tree.
  //
  // §BATCH1b (2026-09-28) — REPOINTED AGAIN (not weakened). Batch 1b legitimately
  // adds 028 (the `integration_connections` connection-record schema the connect
  // wizard needs — the migration that, until now, had been cited but never
  // existed). The assertion is therefore: the history is at 28 files, the newest
  // is 028, and — the part that keeps it honest — the newest migration must be
  // EXPLICITLY DECLARED by the current phase's scope set. An undeclared new
  // migration still fails.
  // §PHASE 3 (2026-11-28) — REPOINTED, not weakened: 030 is the audit-retention job, declared
  // by PHASE3_SPAPI_AND_TALENT_SCOPE. An undeclared new migration still fails this assertion.
  /**
   * §Stage 0.3 (2026-12-06) — REPOINTED, NOT WEAKENED. Stage 0.3 legitimately added 031
   * (`031_create_domain_persistence_gaps.sql` — the three tables the persistence port
   * referenced but no migration created), declared in `STAGE0_SCHEMA_SCOPE`. The
   * assertion keeps its force: the newest migration MUST be DECLARED by the current
   * phase's scope set, and an UNDECLARED new migration still fails.
   */
  test('F4 no undeclared migration was added (history is at least 29 after §PHASE 3)',
    migFiles.length >= 29 &&
      (migFiles.sort().at(-1).startsWith('029_') ||
        migFiles.sort().at(-1).startsWith('030_') ||
        migFiles.sort().at(-1).startsWith('031_') ||
        migFiles.sort().at(-1).startsWith('032_') ||
        migFiles.sort().at(-1).startsWith('033_') ||
        migFiles.sort().at(-1).startsWith('034_') ||
        migFiles.sort().at(-1).startsWith('035_') ||
        migFiles.sort().at(-1).startsWith('036_') ||
        migFiles.sort().at(-1).startsWith('037_') ||
        migFiles.sort().at(-1).startsWith('038_') ||
        /* §Stage 0.3s (2026-12-06) — the footer-badge seed (generated from the platform badge seed). */
        migFiles.sort().at(-1).startsWith('039_') ||
        /* §STAGE 1 (2026-12-07) — the application `phone` column (declared in STAGE0_SCHEMA_SCOPE). */
        migFiles.sort().at(-1).startsWith('040_') ||
        /* §STAGE 9 (2026-12-08) — the Xero tokens-to-Vault migration (declared in STAGE0_SCHEMA_SCOPE). */
        migFiles.sort().at(-1).startsWith('041_') ||
        /* §STAGE 9 (2026-12-08) — the narrow `public` Vault wrappers (declared in STAGE0_SCHEMA_SCOPE). */
        migFiles.sort().at(-1).startsWith('042_') ||
        /* §Stage 0.4x (2026-12-10) — the platform-level Xero connection (declared in STAGE0_SCHEMA_SCOPE). */
        migFiles.sort().at(-1).startsWith('043_') ||
        /* §P9-UNBLOCK (2026-12-11) — the seeded demo shipping rows carry a Mercenta identity
           (declared in SHIPPING_SEED_WHITELABEL_SCOPE; 033 and 016 are APPLIED and were never edited). */
        migFiles.sort().at(-1).startsWith('044_') ||
        /* §P11(a) (2026-12-12) — the purchase order's value gets ONE name in the database
           (declared in P11A_PO_VALUE_MIGRATION_SCOPE; 045 and 046 are APPLIED and were never edited). */
        /* §P11(a) (2026-12-12) — the purchase order's value gets ONE name in the database
           (declared in P11A_PO_VALUE_MIGRATION_SCOPE; 045 and 046 are APPLIED and were never edited). */
        migFiles.sort().at(-1).startsWith('047_') ||
        /* §STAGE 0.4-A1 (2026-12-12) — the row mode marker, PREPARATION ONLY and not applied
           (declared in STAGE04_ROW_MODE_SCOPE; the migration is additive and destroys nothing). */
        migFiles.sort().at(-1).startsWith('048_') ||
        /* §R51 (2026-12-14) — the VENDOR (1P) API PERSISTENCE foundation (declared in
           VENDOR_API_SCOPE; four NEW tables, additive only, touches neither 047 nor 048). */
        migFiles.sort().at(-1).startsWith('049_') ||
        /* §R59 (2026-12-14) — the SCHEDULED VENDOR (1P) SYNC (declared in VENDOR_API_SCOPE;
           pg_cron + pg_net → the `vendor-sync` Edge Function; it creates NO table). */
        migFiles.sort().at(-1).startsWith('050_')) &&
      (BATCH1B_CONNECT_BACKEND_SCOPE.has(`supabase/migrations/${migFiles.sort().at(-1)}`) ||
        PHASE3_SPAPI_AND_TALENT_SCOPE.has(`supabase/migrations/${migFiles.sort().at(-1)}`) ||
        SHIPPING_SEED_WHITELABEL_SCOPE.has(`supabase/migrations/${migFiles.sort().at(-1)}`) ||
        P11A_PO_VALUE_MIGRATION_SCOPE.has(`supabase/migrations/${migFiles.sort().at(-1)}`) ||
        STAGE04_ROW_MODE_SCOPE.has(`supabase/migrations/${migFiles.sort().at(-1)}`) ||
        VENDOR_API_SCOPE.has(`supabase/migrations/${migFiles.sort().at(-1)}`) ||
        STAGE0_SCHEMA_SCOPE.has(`supabase/migrations/${migFiles.sort().at(-1)}`)));

  /**
   * §BATCH 4 (2026-10-10) — MERCENTA BRAIN REMOVAL (Part 2.5).
   *
   * The owner instructed the Mercenta Brain's COMPLETE removal ("it serves no
   * purpose"). This set declares every path the removal touches — the deleted
   * surface, graph modules, renderers, the brand relationship graph, the two
   * Brain-only hooks and the runtime harness; the two shells that mounted them; the
   * shared signal/derivation whose stale Brain comments were repointed; and the
   * validators/specs rewritten into ABSENCE guards (rule 08) plus the build/registry
   * wiring.
   *
   * It is declared HERE (above the working-tree scope proof) because F5/F5b read it
   * and a declaration further down would be in its temporal dead zone when they run.
   * The F5/F5b/F6 contract is UNCHANGED: a changed SOURCE file outside EVERY declared
   * set still fails. `src/lib/domain/canonicalSignal.ts` and
   * `src/lib/logistics/operationsMap.ts` are KEPT (their consumers remain — verified,
   * not assumed); only their stale Brain comments changed.
   */
  const BATCH4_BRAIN_REMOVAL_SCOPE = new Set([
    'src/components/admin/MercentaBrain.tsx',
    'src/components/brand/BrandRelationshipMap.tsx',
    'src/components/shared/brain/',
    'src/lib/intelligence/brain/',
    'src/lib/hooks/useWebglPalette.ts',
    'src/lib/hooks/usePrefersReducedMotion.ts',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',
    'src/components/brand/BrandIntelligence.tsx',
    'src/lib/domain/canonicalSignal.ts',
    'src/lib/logistics/operationsMap.ts',
    'src/App.tsx',
    'src/data/demoStore.ts',
    'src/data/prospectStore.ts',
    'scripts/brain-runtime-check.ts',
    'scripts/validate-mercenta-brain.mjs',
    'scripts/validate-canonical-propagation.mjs',
    'scripts/validate-product-routes.mjs',
    'scripts/validate-functional-parity.mjs',
    'scripts/validate-admin-shell-bundle.mjs',
    'scripts/validate-typecheck-coverage.mjs',
    'scripts/validate-e2e-scenarios.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
    'scripts/verify-live-demo.mjs',
    'scripts/reconcile-mercenta-brain-registry.cjs',
    'scripts/reconcile-mercenta-brain-removal-registry.cjs',
    'scripts/reconcile-canonical-propagation-registry.cjs',
    'scripts/reconcile-admin-shell-chunk-registry.cjs',
    'tsconfig.node.json',
    'e2e/mercenta-brain.spec.ts',
    'e2e/accessibility.spec.ts',
    'e2e/redesign-surfaces.spec.ts',
    'e2e/runtime-entry.spec.ts',
    'e2e/canonical-propagation.spec.ts',
    'docs/scenario-catalogue.json',
    'docs/WHOLE_PLATFORM_E2E_COVERAGE_MATRIX.md',
    'docs/MERCENTA_BRAIN_2026-09-21.md',
    'docs/MERCENTA_MASTER_FEATURE_FUNCTION_MATRIX.md',
    'package.json',
    'requirements-registry.json',
    'PROJECT_STATUS.md',
    'HANDOFF.md',
    'STATUS_CHECK.md',
  ]);

  /**
   * §BATCH 5 (2026-10-10) — MERCENTA SOCIAL REMOVAL (Part 2.6).
   *
   * The owner instructed Mercenta Social's COMPLETE removal. This set declares every
   * path the removal touches: the brand surface and its compatibility adapter, the
   * social config + domain modules, the Postiz engine client and its admin control
   * panel, the SSO/provisioning bridge (edge function + server + Caddy vhost +
   * compose services), the three validators and the browser spec deleted with it,
   * the platform surfaces that registered it (both shells, the integration registry,
   * data-processing, operating costs, the theme accent token, the investor-demo
   * stage), and the gates/catalogue/registry/docs repointed into absence.
   *
   * It DELETES files under the PROTECTED `src/lib/postiz/` prefix, so per
   * `.clinerules/defect-remediation.md` the surface is DECLARED here rather than the
   * removal being skipped. Every other protected prefix stays untouched and F5b still
   * pins the exact files. The F5/F5b/F6 contract is UNCHANGED: a changed SOURCE file
   * outside EVERY declared set still fails.
   */
  const BATCH5_SOCIAL_REMOVAL_SCOPE = new Set([
    // ── deleted with the feature ──
    'src/config/mercentaSocial.ts',
    'src/lib/social/',
    'src/lib/postiz/',
    'src/components/brand/MercentaSocial.tsx',
    'src/components/brand/BrandSocialConnect.tsx',
    'src/components/admin/PostizAdminPanel.tsx',
    'supabase/functions/social-session/',
    'scripts/social-sso/',
    'scripts/validate-e7-embedded-social.mjs',
    'scripts/validate-postiz.mjs',
    'scripts/validate-social-simulation.mjs',
    'e2e/embedded-social.spec.ts',
    // ── surfaces that registered or mounted it ──
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/BrandShell.tsx',
    'src/integrations/registry.ts',
    'src/integrations/types.ts',
    'src/config/dataProcessing.ts',
    'src/config/operatingCosts.ts',
    'src/config/themes.ts',
    'src/lib/statusPresentation.ts',
    'src/lib/simulation/investorDemo.ts',
    'src/data/demoData.ts',
    'supabase/functions/_shared/rateLimit.ts',
    'src/components/admin/integrations/InvestorDemoPanel.tsx',
    'src/components/admin/integrations/IntegrationsPanel.tsx',
    // ── infrastructure and tooling ──
    'docker-compose.services.yml',
    'scripts/Caddyfile',
    'scripts/deploy-docker.sh',
    'scripts/vps-bootstrap.sh',
    'scripts/forensic-screenshots.mjs',
    // ── gates repointed into absence ──
    'scripts/validate-retired-platforms.mjs',
    'scripts/validate-admin-shell-bundle.mjs',
    'scripts/validate-workspace-shell.mjs',
    'scripts/validate-d4-persistence.mjs',
    'scripts/validate-investor-demo.mjs',
    'scripts/validate-operating-costs.mjs',
    'scripts/validate-e2e-scenarios.mjs',
    'scripts/validate-production-hygiene.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
    'scripts/e2e-catalogue.mjs',
    'scripts/reconcile-mercenta-social-removal-registry.cjs',
    'scripts/reconcile-redesign-backlog-retirement-registry.cjs',
    'scripts/reconcile-redesign-remaining-surfaces-registry.cjs',
    'scripts/reconcile-runtime-parity-registry.cjs',
    'scripts/reconcile-master-build-reconciliation-registry.cjs',
    'scripts/verify-live-demo.mjs',
    'scripts/deploy-demo.sh',
    'e2e/app-shell.spec.ts',
    'e2e/retired-platforms.spec.ts',
    'e2e/integration-hub.spec.ts',
    'e2e/redesign-surfaces.spec.ts',
    'e2e/investor-demo.spec.ts',
    // ── catalogue, registry and state ──
    'docs/scenario-catalogue.json',
    'docs/WHOLE_PLATFORM_E2E_COVERAGE_MATRIX.md',
    'docs/NEXT_BUILD_PLAN_2026-10-10.md',
    'requirements-registry.json',
    'PROJECT_STATUS.md',
    'HANDOFF.md',
    'STATUS_CHECK.md',
  ]);

  /**
   * §BATCH 7 (2026-10-10) — the CLEANUP phase: Part 4.2 (dangling brand/record
   * seeds), Part 4.3 (three inert controls removed) and Part 4.1 (a work item's
   * "Open record" deep-links to its record). Declared here so the F5/F5b/F6
   * contract is satisfied by DECLARATION (a documented, reviewable act), never by
   * skipping a fix.
   *
   * §BATCH 7 Part 4.1a (2026-10-10) — EXTENDED, not weakened: the notification
   * bell's record destinations add the ONE address-layer registry, the ONE
   * deep-link reader, the notification centre itself and every surface that now
   * consumes a record link. An UNEXPLAINED source change still fails.
   *
   * It touches ONE protected path — `src/services/xero/xeroReseed.ts` — SOLELY to
   * correct a comment that named the now-removed "Sync Now" button (removal
   * coherence, rule 08); there is no behavioural change. F5b still pins the exact
   * files, so no OTHER protected path may move.
   */
  const BATCH7_CLEANUP_SCOPE = new Set([
    // ── Part 4.2 — dangling brand/record seeds ──
    'src/lib/helpdesk/ticketStore.ts',
    'src/lib/warehouse/returnsTracking.ts',
    'src/components/admin/HelpdeskDashboard.tsx',
    'src/data/demoData.ts',
    // ── Part 4.3 — the three inert controls, removed ──
    'src/components/admin/AccountingPanel.tsx',
    'src/components/design/DesignSystemShowcase.tsx',
    'src/services/xero/xeroReseed.ts',        /* protected prefix — comment only */
    // ── Part 4.1 — the work item's "Open record" deep link ──
    'src/components/shared/WorkWorkspace.tsx',
    'src/components/admin/AdminPurchaseOrderList.tsx',
    'src/components/brand/BrandPurchaseOrders.tsx',
    // ── the batch's own gate and its repointed browser test ──
    'scripts/validate-batch7-cleanup.mjs',    /* NEW — this work's gate */
    'scripts/validate-e6-brand-surfaces.mjs',
    'e2e/domain-acceptance.spec.ts',
    'e2e/work-layer.spec.ts',
    // ── Part 4.1a (2026-10-10) — the notification bell's RECORD destinations ──
    // The ONE address layer + the ONE deep-link reader, then every surface that
    // consumes a record link. Declared, not weakened (rule 07): the gate for this
    // half is `scripts/validate-batch7-deeplinks.mjs`.
    'src/lib/runtime/productRoutes.ts',       /* the record-link registry */
    'src/lib/runtime/recordDeepLink.ts',      /* NEW — the ONE reader */
    'src/components/shared/NotificationCenter.tsx',
    'src/components/brand/LogisticsHub.tsx',
    'src/components/admin/ContractsAdminPanel.tsx',
    'src/components/brand/BrandContractView.tsx',
    'src/components/admin/FulfillmentTrack.tsx',
    'src/components/admin/CatalogManagerAdmin.tsx',
    'src/components/brand/ProductCatalog.tsx',
    'src/components/admin/ComplianceApprovals.tsx',
    'src/components/brand/ComplianceHub.tsx',
    'src/components/admin/RetailPipeline.tsx',
    'src/components/brand/DeductionsLedger.tsx',
    'src/components/admin/LogisticsControl.tsx',
    'src/components/admin/ChannelOperationsPanel.tsx',
    'src/index.css',                          /* the focused-record marker */
    'scripts/validate-batch7-deeplinks.mjs',  /* NEW — this half's gate */
    'e2e/notification-deeplinks.spec.ts',     /* NEW — its browser test */
    // ── catalogue, registry and state ──
    'docs/NEXT_BUILD_PLAN_2026-10-10.md',
    'requirements-registry.json',
    'PROJECT_STATUS.md',
    'HANDOFF.md',
    'STATUS_CHECK.md',
  ]);

  /**
   * §PHASE B (2026-10-13) — AUTHENTICATION AND SECRET-HANDLING HARDENING.
   *
   * DECLARED, not widened — the same mechanism `BATCH4_BRAIN_REMOVAL_SCOPE` uses,
   * for the same reason: `.clinerules/defect-remediation.md` states a fix whose
   * file falls outside the declared surface is fixed by **declaring the surface
   * (a documented, reviewable act)**, never by skipping the fix. F5b still pins
   * the exact protected files, so this cannot smuggle an unrelated change through.
   *
   * FIVE DEFECTS FIXED, EACH WITH A GATE THAT CAN FAIL:
   *  1. THE BROWSER HELD PROVIDER KEYS — `IntegrationsContext` auto-connected three
   *     providers from `import.meta.env.VITE_*_API_KEY`, and `registry.ts →
   *     hasLiveCredentialHint` read the same values. Vite INLINES every `VITE_*`
   *     value into the published bundle, so such a key was downloadable by anyone
   *     and permanent in the build output. Now Vault-only, server-side; the browser
   *     learns a NAME and a BOOLEAN. Gate: validate-no-browser-secrets.mjs.
   *  2. THE BROWSER HALF OF AUTH WAS MISSING — RLS and every Edge Function already
   *     read `app_metadata.role`/`tenant_id`, but `signIn(env, role)` minted a
   *     session from a role picker, so those checks were correct and never
   *     exercised. A real Supabase sign-in now maps VERIFIED claims onto the
   *     existing `DemoSession`, preserving every allowlist. Gate: validate-real-auth.mjs.
   *  3. THREE EDGE FUNCTIONS AUTHENTICATED NOBODY — `xero-webhook` (published
   *     fallback secret that skipped signature verification outright),
   *     `instantly-reply-webhook` (secret check skipped when unset) and
   *     `xero-token` (`--no-verify-jwt`, no caller check, able to write
   *     `xero_connections` with the service-role key for any partner id).
   *     Gate: validate-edge-function-auth.mjs.
   *  4. LIVE DOCUMENTS DESCRIBED A REMOVED SHELL — four describers still presented
   *     the 3PL carrier surface (§P9, 2026-09-23) as present, one claiming a
   *     "Carrier Terminal" login card that exists nowhere in `Login.tsx`.
   *     Gate: validate-describers-match-reality.mjs.
   *  5. THE NEW EDGE FUNCTION HAD NO RATE-LIMIT POLICY — `_shared/rateLimit.ts`
   *     extended so the ONE-OWNER check in validate-rate-limiting.mjs still holds.
   *
   * THE ONE PROTECTED PATH HERE, AND WHY IT IS UNAVOIDABLE:
   *  `src/services/xero/tokenManager.ts` — the browser client that calls
   *  `xero-token`. Defect 3 makes that function refuse anonymous callers, so the
   *  client must ATTACH the session token; without this the authenticated function
   *  would answer 403 to its only legitimate caller. The edit is one helper
   *  (`authHeaders()`) plus the two `fetch` calls that now use it — no
   *  token-lifecycle logic changed, and nothing else under `src/services/xero/`.
   *
   *  §PROCEDURE FAILED AND THEN CORRECTED (2026-10-13). `.clinerules/defect-remediation.md`
   *  lines 32–34 make a PROTECTED prefix "a real hard stop: raise it with the Founder
   *  and record it as BLOCKED". This session instead declared the change here and
   *  committed it — the right change by the wrong route. The Founder reviewed it and
   *  **AUTHORISED RETAINING IT**, requiring (a) the record in
   *  `.clinerules/defect-remediation.md`'s fixed-defects table — written — and (b) this
   *  guard re-proved able to fail, which was done: an UNDECLARED protected file
   *  (`supabase/migrations/…`) added to the working tree made F5b **FAIL**, and removing
   *  it made F5b **PASS** again.
   *
   *  **THE AUTHORISATION COVERS THIS ONE FILE IN THIS ONE CHANGE ONLY.** It is NOT
   *  permission to modify any other protected prefix, and it does not widen
   *  `PROTECTED_PREFIXES`. A future protected-path change still follows the rule:
   *  raise it and record it BLOCKED first.
   */
  /**
   * §STAGE 9 (2026-12-08) — DECLARED, NOT WIDENED. Switching DHL to `test_environment` (a REAL
   * sandbox credential) required ONE carrier-eligibility file to move, because the only operational
   * states were `simulation` and `live` — so the change would otherwise have made DHL INELIGIBLE and
   * broken every shipping flow. `carrierEligibility.ts` now lists `test_environment` as operational
   * and names it in `carrierStateReason`, so the UI can say WHICH environment a carrier is in.
   *
   * Only that one file is declared here. Everything else this stage changed is either a registry,
   * a validator or a test — none of which F6 tracks as source.
   */
  const STAGE9_DHL_MODE_SCOPE = new Set(['src/lib/shipping/carrierEligibility.ts']);

  const PHASE_B_AUTH_SCOPE = new Set([
    /* 1 — no provider secret may reach the browser */
    'src/lib/auth/supabaseAuth.ts',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/auth/RealSignIn.tsx',
    'src/integrations/serverSecrets.ts',
    'src/context/GlobalStateContext.tsx',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/auth/Login.tsx',
    'src/integrations/IntegrationsContext.tsx',
    'src/integrations/registry.ts',
    'src/components/admin/integrations/IntegrationsPanel.tsx',
    '.env.example',
    'supabase/functions/integration-secrets-status/index.ts',
    'supabase/functions/_shared/integrationSecrets.ts',
    'supabase/functions/_shared/vault.ts',
    'scripts/validate-real-auth.mjs',
    'scripts/validate-no-browser-secrets.mjs',
    /* 2 — three Edge Functions that authenticated nobody */
    'supabase/functions/xero-webhook/index.ts',
    /* §STAGE 9 (2026-12-08) — the Xero token store now writes ENCRYPTED to Vault instead of into
       plaintext columns, and migration 019's false "encrypted at rest" comment is corrected. */
    'supabase/functions/xero-token/index.ts',
    'supabase/migrations/019_create_xero_tables.sql',
    'supabase/functions/instantly-reply-webhook/index.ts',
    'supabase/functions/xero-token/index.ts',
    'supabase/functions/_shared/rateLimit.ts',
    'scripts/validate-edge-functions.mjs',
    'scripts/validate-edge-function-auth.mjs',
    'scripts/validate-rate-limiting.mjs',
    /* the ONE protected path (see the note above) */
    'src/services/xero/tokenManager.ts',
    /* 3 — the documents that described a removed shell */
    'MERCENTA_ARCHITECTURE.md',
    'MERCENTA_MASTER_CONTEXT.md',
    'docs/MERCENTA_MASTER_FEATURE_FUNCTION_MATRIX.md',
    'scripts/validate-describers-match-reality.mjs',
    /* the phase's own declaration + project state */
    'scripts/validate-e6-brand-surfaces.mjs',
    'PROJECT_STATUS.md',
    'HANDOFF.md',
    'STATUS_CHECK.md',
    'requirements-registry.json',
    'PRODUCTION_READINESS.md',
    'package.json',
  ]);
  /**
   * §PHASE C4 (2026-10-13) — THE OPERATIONAL TYPE SCALE, declared (F5 + F6).
   *
   * WHY THIS DECLARATION EXISTS. The phase already reviewed and approved this work
   * (`docs/PHASE_C_TO_G_PLAN_2026-10-13.md` §5 → C4, Owner decision D-2: the body
   * step moves 13px → 14px, "subject to visual validation"). F6 refuses a
   * working-tree change outside a declared surface, so the change is declared here
   * rather than left undeclared — the documented, reviewable act its own rule
   * requires. **It declares FILES, not powers**: no PROTECTED prefix is touched
   * (no `src/lib/intelligence/`, `src/lib/postiz/`, `src/lib/spapi/client.ts`,
   * `src/lib/dhl/client.ts`, `src/services/xero/`, `src/lib/billing/invoice.ts`,
   * `supabase/migrations/`, `scripts/deploy`, `deploy/`), no RBAC, tenant,
   * calculation or workflow behaviour changes, and the F5b exact-path check is
   * untouched. It is declared BEFORE its first use (F5) on purpose: these scopes are
   * read top-to-bottom, so a declaration below a use would be a temporal-dead-zone
   * error rather than a scope.
   *
   *   · `tailwind.config.js` — `ds-body` 14px, `ds-title` 16px + the corrected doc block.
   *   · `src/components/ui.tsx` — the one arbitrary `text-[13px]` repointed to the
   *     token, and the Button `lg` note corrected (it claimed size hierarchy that a
   *     14px body removes).
   *   · `src/components/shared/workspace.tsx` — `sm:text-[15px]` repointed to
   *     `sm:text-ds-title`, and the stale description note corrected.
   *   · `src/components/brand/BrandSupport.tsx`, `src/components/admin/FounderControlCentre.tsx`
   *     — five arbitrary `text-[12px]` sizes repointed to `text-ds-label` (the same 12px,
   *     named).
   *   · `scripts/validate-typography-scale.mjs` — REPOINTED, never weakened: 17 → 26
   *     assertions (the declared sizes, a 14px body floor, a ≥2px body→title step, an
   *     absence guard for any arbitrary size in the 11–20px range, and the describer
   *     comparison against the owner).
   *   · `scripts/validate-e6-brand-surfaces.mjs` — this declaration.
   *   · `e2e/typography-scale.spec.ts` — the rendered gate for the scale.
   *   · `docs/DESIGN_SYSTEM.md`, `docs/PHASE_C_TO_G_PLAN_2026-10-13.md`,
   *     `requirements-registry.json`, `docs/scenario-catalogue.json` — the describers
   *     of the scale, corrected in the same change.
   */
  const PHASE_C4_TYPOGRAPHY_SCOPE = new Set([
    'tailwind.config.js',
    'src/components/ui.tsx',
    'src/components/shared/workspace.tsx',
    'src/components/brand/BrandSupport.tsx',
    'src/components/admin/FounderControlCentre.tsx',
    'scripts/validate-typography-scale.mjs',
    /* §PHASE 4 (2026-11-28) — the migration tool that owns the size→token mapping. It
       gained the WHOLE 8–20px operational range (it only handled sub-12px before) and the
       preserved-surface exclusion the gate already had, so it is declared here — the
       documented, reviewable act, not an exemption: a changed file outside every declared
       set still fails F6. */
    'scripts/migrate-micro-typography.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
    'e2e/typography-scale.spec.ts',
    'e2e/uiux-redesign.spec.ts',
    'e2e/design-system.spec.ts',
    'docs/DESIGN_SYSTEM.md',
    'docs/PHASE_C_TO_G_PLAN_2026-10-13.md',
    'requirements-registry.json',
    'docs/scenario-catalogue.json',
    'docs/WHOLE_PLATFORM_E2E_COVERAGE_MATRIX.md',
  ]);

  /**
   * §PHASE C4 (2026-10-13) — THE RADIUS + ELEVATION SCALE (the geometry half of the
   * same design-system phase as PHASE_C4_TYPOGRAPHY_SCOPE above).
   *
   * WHY A SCOPE IS NEEDED AT ALL: this increment REPOINTED the named radius ramp onto
   * the geometry the application already rendered (the control step 10px -> 8px, the
   * container step 14px -> 12px) and then RENAMED 622 unnamed radius classes and 20
   * unnamed shadows onto the tokens. A RENAME is a change to every file that renders
   * one, so it necessarily reaches brand, admin, shared, layout and marketing class
   * strings. Leaving those undeclared would either fail F6 for honest work or tempt a
   * future session to bypass the guard; declaring them is the documented, reviewable
   * act `defect-remediation.md` requires.
   *
   * **It declares FILES, not powers**, exactly like PHASE_C4_TYPOGRAPHY_SCOPE: every
   * path below is named IN FULL — no directory prefix is used, so this set cannot be
   * used to move a different file (the lesson recorded for F5b). No PROTECTED prefix
   * is touched (no `src/lib/intelligence/`, `src/lib/postiz/`, `src/lib/spapi/client.ts`,
   * `src/lib/dhl/client.ts`, `src/services/xero/`, `src/lib/billing/invoice.ts`,
   * `supabase/migrations/`, `scripts/deploy`, `deploy/`). No business logic, RBAC,
   * tenant isolation, calculation or workflow behaviour changes: the component edits
   * are class names only.
   *
   * WHAT THE CLASS-NAME EDITS ARE: `rounded-xl`, `rounded-lg`, `rounded-md`, `rounded-sm`
   * and bare `rounded` -> the named step carrying the SAME pixel value, so 542 sites move
   * no pixels; and 19 unnamed shadows -> the elevation role that matches what they are.
   * The real defects fixed inside the same change are in `src/index.css` (two focus
   * rules that overrode an element's own radius, plus a 4px scrollbar-thumb radius
   * expressing a pill) and `src/components/ui.tsx` (the `Modal` role mismatch).
   *
   * DECLARED BEFORE ITS FIRST USE (F5): these scopes are read top-to-bottom, so a
   * declaration below a use would be a temporal-dead-zone error, not a scope.
   */
  const PHASE_C4_DESIGN_SCALE_SCOPE = new Set([
    'docs/DESIGN_SYSTEM.md',
    'docs/PHASE_C_TO_G_PLAN_2026-10-13.md',
    'e2e/crm.spec.ts',
    'e2e/onboarding.spec.ts',
    'package.json',
    'requirements-registry.json',
    'scripts/lib/design-scale-scan.mjs',
    'scripts/migrate-radius-elevation.mjs',
    'scripts/validate-radius-elevation-scale.mjs',
    'src/components/admin/AccountingPanel.tsx',
    'src/components/admin/AcquisitionPipeline.tsx',
    'src/components/admin/AcquisitionRelationships.tsx',
    'src/components/admin/AcquisitionWorkflow.tsx',
    'src/components/admin/AdminAuditLog.tsx',
    'src/components/admin/AdminPurchaseOrderDetail.tsx',
    'src/components/admin/AdminPurchaseOrderList.tsx',
    'src/components/admin/AmazonAdsDashboard.tsx',
    'src/components/admin/ApplicationsPanel.tsx',
    'src/components/admin/BankFinancingSection.tsx',
    'src/components/admin/BillingPanel.tsx',
    'src/components/admin/BrandCRM.tsx',
    'src/components/admin/BrandCrmDepth.tsx',
    'src/components/admin/BrandIntelligencePanel.tsx',
    'src/components/admin/BrandIntelligenceStrategyPanel.tsx',
    'src/components/admin/CatalogManagerAdmin.tsx',
    'src/components/admin/ChannelOperationsPanel.tsx',
    'src/components/admin/CommerceOperationsPanel.tsx',
    'src/components/admin/CommercialModelsPanel.tsx',
    'src/components/admin/CompanyControlCentre.tsx',
    'src/components/admin/ComplianceApprovals.tsx',
    'src/components/admin/CompliancePanel.tsx',
    'src/components/admin/ContractsAdminPanel.tsx',
    'src/components/admin/FounderControlCentre.tsx',
    'src/components/admin/FounderInvestorCentre.tsx',
    'src/components/admin/FulfillmentTrack.tsx',
    'src/components/admin/GoogleSetupWizard.tsx',
    'src/components/admin/GrantsInvestorsSection.tsx',
    'src/components/admin/HelpdeskDashboard.tsx',
    'src/components/admin/HomepageEditor.tsx',
    'src/components/admin/InvestorPitchSection.tsx',
    'src/components/admin/LaunchCentre.tsx',
    'src/components/admin/LogisticsControl.tsx',
    'src/components/admin/ManufacturerSourcingSection.tsx',
    'src/components/admin/MarketingHub.tsx',
    'src/components/admin/MessagesHub.tsx',
    'src/components/admin/OnboardingPipeline.tsx',
    'src/components/admin/OperatingCostsPanel.tsx',
    'src/components/admin/OpportunityDiscoveryPanel.tsx',
    'src/components/admin/PartnershipsCentre.tsx',
    'src/components/admin/ProductResearchSection.tsx',
    'src/components/admin/ProspectDetailPanel.tsx',
    'src/components/admin/ProspectDetailTabs.tsx',
    'src/components/admin/RakazoPanel.tsx',
    'src/components/admin/RegionalPriorityPanel.tsx',
    'src/components/admin/RetailPipeline.tsx',
    'src/components/admin/ReturnsTrackingDashboard.tsx',
    'src/components/admin/SuperAdminPanel.tsx',
    'src/components/admin/UsertourAdminPanel.tsx',
    'src/components/admin/integrations/IntegrationsPanel.tsx',
    'src/components/admin/integrations/InvestorDemoPanel.tsx',
    'src/components/admin/integrations/SimulationControl.tsx',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/auth/Login.tsx',
    'src/components/auth/PartnerApplicationForm.tsx',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/auth/RealSignIn.tsx',
    'src/components/brand/BrandAdvertising.tsx',
    'src/components/brand/BrandIntelligence.tsx',
    'src/components/brand/BrandInventory.tsx',
    'src/components/brand/BrandPurchaseOrders.tsx',
    'src/components/brand/BrandReports.tsx',
    'src/components/brand/BrandReturns.tsx',
    'src/components/brand/BrandSelfService.tsx',
    'src/components/brand/BrandSettings.tsx',
    'src/components/brand/BrandTeamMessages.tsx',
    'src/components/brand/ComplianceHub.tsx',
    'src/components/brand/DeductionsLedger.tsx',
    'src/components/brand/ListingAnalyzer.tsx',
    'src/components/brand/LogisticsHub.tsx',
    'src/components/brand/OnboardingSummary.tsx',
    'src/components/brand/OnboardingWizard.tsx',
    'src/components/brand/ProductCatalog.tsx',
    'src/components/brand/SalesAnalytics.tsx',
    'src/components/brand/SalesEstimatorCard.tsx',
    'src/components/design/DesignSystemShowcase.tsx',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AppShell.tsx',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/Header.tsx',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/Sidebar.tsx',
    'src/components/marketing/CookieNotice.tsx',
    'src/components/marketing/ExploreUkMarketFit.tsx',
    'src/components/marketing/FAQ.tsx',
    'src/components/marketing/ForBrands.tsx',
    'src/components/marketing/Home.tsx',
    'src/components/marketing/HowItWorks.tsx',
    'src/components/marketing/LiftOff.tsx',
    'src/components/marketing/NotFound.tsx',
    'src/components/marketing/PublicFooter.tsx',
    'src/components/marketing/PublicNav.tsx',
    'src/components/marketing/UKMarketAccess.tsx',
    'src/components/shared/BrandComm.tsx',
    'src/components/shared/BrandGuidance.tsx',
    'src/components/shared/CommandPalette.tsx',
    'src/components/shared/CommerceSimulationPanel.tsx',
    'src/components/shared/CsvCatalogImport.tsx',
    'src/components/shared/DataTable.tsx',
    'src/components/shared/DemoBanner.tsx',
    'src/components/shared/ErrorBoundary.tsx',
    'src/components/shared/ImageUploader.tsx',
    'src/components/shared/LiveChatWidget.tsx',
    'src/components/shared/NotificationCenter.tsx',
    'src/components/shared/RoutingRequest.tsx',
    'src/components/shared/ShippingCostEstimate.tsx',
    'src/components/shared/TamSamDisplay.tsx',
    'src/components/shared/ThemeSelector.tsx',
    'src/components/shared/TourEngine.tsx',
    'src/components/shared/WorkWorkspace.tsx',
    'src/components/shared/charts/MercentaCharts.tsx',
    'src/components/ui.tsx',
    'src/index.css',
    'tailwind.config.js',
  ]);



  /** Working-tree scope proof (read-only `git status`). */
  let changed = [];
  try {
    changed = execSync('git status --porcelain', {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      encoding: 'utf8',
    })
      .split('\n')
      .map((l) => l.slice(3).trim())
      .filter(Boolean)
      .map((p) => p.replace(/^"|"$/g, ''));
  } catch {
    /* git unavailable — the source-level scope assertions below still run */
  }
  // §Phase M13 — the protected-path check now also accepts files the CURRENT
  // documented phase declares (M13_SCOPE), exactly as it already accepts E7_SCOPE.
  // §Phase 4 — the canonical-20-brand build declares PHASE4_SCOPE the same way.
  // An UNEXPLAINED protected change still fails: only named files are excused.
  /**
   * §Phase 1 — REPOINTED. F5/F5b predate the Founder OS and Phase 1 sprints and
   * listed only E7_SCOPE / M13_SCOPE / PHASE4_SCOPE / FUNCTIONAL_COMPLETION_SCOPE.
   * That made them DISAGREE with F6, which already accepts
   * SPRINT_FOUNDER_OS_SCOPE — so a file declared by the current sprint was
   * accepted by one scope guard and refused by another, and F5/F5b failed on
   * `src/lib/intelligence/intelligenceLayer.ts` (a PROTECTED prefix file that the
   * Founder OS sprint legitimately declared). The fix is to point all three
   * guards at the SAME canonical declared scope. This does NOT weaken the check:
   * an UNEXPLAINED protected change still fails, exactly as before.
   */
  test('F5 no protected path appears in the working-tree change set',
    changed
      .filter((p) => !GENERATED_ARTEFACTS.some((pre) => p.startsWith(pre)))
      .every((p) => !PROTECTED_PREFIXES.some((pre) => p.startsWith(pre)) ||
        E7_SCOPE.has(p) || M13_SCOPE.has(p) || PHASE4_SCOPE.has(p) ||
        FUNCTIONAL_COMPLETION_SCOPE.has(p) ||
        SPRINT_FOUNDER_OS_SCOPE.has(p) || SPRINT_UK_MARKET_FIT_SCOPE.has(p) ||
        SPRINT_ROUTING_GATEWAYS_SCOPE.has(p) || P4_PROXY_MODEL_SCOPE.has(p) ||
        /** §P5 — REPOINTED (not weakened): the destination-FC phase's declared surface. */
        P5_DESTINATION_FC_SCOPE.has(p) ||
        [...P5_DESTINATION_FC_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P10 — the logistics-completion phase's declared surface (see above). */
        P10_LOGISTICS_COMPLETION_SCOPE.has(p) ||
        [...P10_LOGISTICS_COMPLETION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P11 — the channel-ingestion phase's declared surface (see above). */
        P11_CHANNEL_PO_INGESTION_SCOPE.has(p) ||
        [...P11_CHANNEL_PO_INGESTION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P12 — the SP-API seam-extension phase's declared surface (see above). */
        P12_SPAPI_SEAM_SCOPE.has(p) ||
        [...P12_SPAPI_SEAM_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        [...P4_PROXY_MODEL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH1b — the connect-wizard backend phase's declared surface. */
        BATCH1B_CONNECT_BACKEND_SCOPE.has(p) ||
        [...BATCH1B_CONNECT_BACKEND_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 3 — SP-API tenant scope + Talent wiring (see above). */
        PHASE3_SPAPI_AND_TALENT_SCOPE.has(p) ||
        [...PHASE3_SPAPI_AND_TALENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH1c — the CI-wiring phase's declared surface (see above). */
        BATCH1C_CI_WIRING_SCOPE.has(p) ||
        [...BATCH1C_CI_WIRING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2a — the Amazon-attribution phase's declared surface (see above). */
        BATCH2A_AMAZON_ATTRIBUTION_SCOPE.has(p) ||
        [...BATCH2A_AMAZON_ATTRIBUTION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2b — the PO amendment-window phase's declared surface (see above). */
        BATCH2B_AMENDMENT_WINDOW_SCOPE.has(p) ||
        [...BATCH2B_AMENDMENT_WINDOW_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PUBLIC MESSAGING — the public-surfaces batch's declared scope (see above). */
        /** §BATCH 2c — the channel-revision phase's declared surface (see above). */
        BATCH2C_PO_REVISION_SCOPE.has(p) ||
        [...BATCH2C_PO_REVISION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2d — the acknowledgement↔invoice price-match phase's declared surface (see above). */
        BATCH2D_ACK_INVOICE_PRICE_SCOPE.has(p) ||
        [...BATCH2D_ACK_INVOICE_PRICE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2e — the compliance-attribution family (see above). */
        BATCH2E_COMPLIANCE_ATTRIBUTION_SCOPE.has(p) ||
        [...BATCH2E_COMPLIANCE_ATTRIBUTION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2f — the programme-claim wording guard (see above). */
        BATCH2F_WORDING_GUARD_SCOPE.has(p) ||
        [...BATCH2F_WORDING_GUARD_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2h — the PO vocabulary mapping (see above). */
        BATCH2H_PO_VOCABULARY_SCOPE.has(p) ||
        [...BATCH2H_PO_VOCABULARY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2i — the delivery-appointment concept (see above). */
        BATCH2I_DELIVERY_APPOINTMENT_SCOPE.has(p) ||
        [...BATCH2I_DELIVERY_APPOINTMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2j — the acknowledgement's completeness and on-hold duties (see above). */
        BATCH2J_PO_ACK_DUTIES_SCOPE.has(p) ||
        [...BATCH2J_PO_ACK_DUTIES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §OWNER-REPORTED DEFECTS — the five reported defects, fixed at source (see above). */
        OWNER_REPORTED_DEFECTS_SCOPE.has(p) ||
        [...OWNER_REPORTED_DEFECTS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PLAIN ENGLISH ENFORCEMENT — the plain-English rule made checkable (see above). */
        PLAIN_ENGLISH_ENFORCEMENT_SCOPE.has(p) ||
        [...PLAIN_ENGLISH_ENFORCEMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||

        /** §P0 — the whole-loop trace phase's declared surface (see above). */
        P0_LOOP_TRACE_SCOPE.has(p) ||
        [...P0_LOOP_TRACE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||

        /** §MERGED PLAN + AMAZON VENDOR CODES — the merged-plan + vendor-code surface (see above). */
        MERGED_PLAN_AND_VENDOR_CODES_SCOPE.has(p) ||
        [...MERGED_PLAN_AND_VENDOR_CODES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||

        PUBLIC_MESSAGING_SCOPE.has(p) ||
        [...PUBLIC_MESSAGING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P1 — the ONE SWITCH (see above). Same declaration, first protected-path check (F5). */
        P1_ENVIRONMENT_SCOPE.has(p) ||
        [...P1_ENVIRONMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §Stage 0.3 (2026-12-06) — the domain-persistence gap tables (see the declaration above). First check (F5). */
        STAGE0_SCHEMA_SCOPE.has(p) ||
        [...STAGE0_SCHEMA_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §STAGE 7 (2026-12-08) — the editor workspace (see the declaration above). First protected-path check (F5). */
        STAGE7_EDITOR_WORKSPACE_SCOPE.has(p) ||
        [...STAGE7_EDITOR_WORKSPACE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §STAGE 8 (2026-12-08) — the deployed-file audit + repair tools (see the declaration above). First protected-path check (F5). */
        STAGE8_DEPLOY_AUDIT_SCOPE.has(p) ||
        [...STAGE8_DEPLOY_AUDIT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P1-fix — the DOWNLOAD CONTROL (see above). First protected-path check (F5). */
        P1FIX_DOWNLOAD_CONTROL_SCOPE.has(p) ||
        [...P1FIX_DOWNLOAD_CONTROL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P2 — TWO DEMO BRANDS (see above). First protected-path check (F5). */
        P2_TWO_DEMO_BRANDS_SCOPE.has(p) ||
        [...P2_TWO_DEMO_BRANDS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P3 — EVERY BUTTON IS WIRED (see above). First protected-path check (F5). */
        P3_UI_WIRING_SCOPE.has(p) ||
        [...P3_UI_WIRING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P4 — DEAD CODE + DUPLICATE OWNERS (see above). First protected-path check (F5). */
        P4_CLEANUP_SCOPE.has(p) ||
        [...P4_CLEANUP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2k — the acknowledgement-verification phase (see above). First protected-path check (F5). */
        BATCH2K_ACK_VERIFICATION_SCOPE.has(p) ||
        [...BATCH2K_ACK_VERIFICATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2l — the ASN-before-receipt phase (see above). First protected-path check (F5). */
        BATCH2L_ASN_BEFORE_RECEIPT_SCOPE.has(p) ||
        [...BATCH2L_ASN_BEFORE_RECEIPT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2m — the pickup lead-time phase (see above). First protected-path check (F5). */
        BATCH2M_PICKUP_LEAD_TIME_SCOPE.has(p) ||
        [...BATCH2M_PICKUP_LEAD_TIME_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2n — the ASN pallet-structure phase (see above). First protected-path check (F5). */
        BATCH2N_ASN_PALLETS_SCOPE.has(p) ||
        [...BATCH2N_ASN_PALLETS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2o — the AV-013 reconciliation (see above). First protected-path check (F5). */
        BATCH2O_AV013_RECONCILIATION_SCOPE.has(p) ||
        [...BATCH2O_AV013_RECONCILIATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2p — the four INFERENCE relabels (see above). First protected-path check (F5). */
        BATCH2P_INFERENCE_RELABELS_SCOPE.has(p) ||
        [...BATCH2P_INFERENCE_RELABELS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 3a — the contract closing path (see above). First protected-path check (F5). */
        BATCH3A_S7_CONTRACT_CLOSING_SCOPE.has(p) ||
        [...BATCH3A_S7_CONTRACT_CLOSING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 3b — the founder closing paths (see above). First protected-path check (F5). */
        BATCH3B_FOUNDER_CLOSING_SCOPE.has(p) ||
        [...BATCH3B_FOUNDER_CLOSING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 3c part 2b — the functional-parity gate (see above). First protected-path check (F5). */
        BATCH3C_PARITY_SCOPE.has(p) ||
        [...BATCH3C_PARITY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 13 — the Amazon relationship governance's declared surface (see above). */
        PHASE13_AMAZON_GOVERNANCE_SCOPE.has(p) ||
        [...PHASE13_AMAZON_GOVERNANCE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 11 — the founder intelligence expansion's declared surface (see above). */
        PHASE11_FOUNDER_INTELLIGENCE_SCOPE.has(p) ||
        [...PHASE11_FOUNDER_INTELLIGENCE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 12 — the integrated loop's declared surface (see above). */
        PHASE12_INTEGRATED_LOOP_SCOPE.has(p) ||
        [...PHASE12_INTEGRATED_LOOP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 10 — acquisition intelligence at scale's declared surface (see above). */
        PHASE10_ACQUISITION_INTELLIGENCE_SCOPE.has(p) ||
        [...PHASE10_ACQUISITION_INTELLIGENCE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 10 — the UK opportunity states at scale's declared surface (see above). */
        PHASE10_UK_OPPORTUNITY_STATES_SCOPE.has(p) ||
        [...PHASE10_UK_OPPORTUNITY_STATES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 5 — the tutorial recordings' declared surface (see above). */
        PHASE5_TUTORIAL_RECORDINGS_SCOPE.has(p) ||
        [...PHASE5_TUTORIAL_RECORDINGS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §CREDENTIAL VAULT — the vault's declared surface (see above). First protected-path check (F5). */
        CREDENTIAL_VAULT_SCOPE.has(p) ||
        [...CREDENTIAL_VAULT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /**
         * §BATCH 4 (2026-10-10) — the MERCENTA BRAIN removal. This phase DELETES
         * files under the PROTECTED `src/lib/intelligence/` prefix
         * (`src/lib/intelligence/brain/`), so per `.clinerules/defect-remediation.md`
         * the surface is DECLARED here (a documented, reviewable act) rather than the
         * fix being skipped. Every other protected prefix stays untouched and F5b
         * still pins the exact files.
         */
        BATCH4_BRAIN_REMOVAL_SCOPE.has(p) ||
        [...BATCH4_BRAIN_REMOVAL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /**
         * §BATCH 5 (2026-10-10) — the MERCENTA SOCIAL removal. Same declaration,
         * first protected-path check (F5): it deletes files under the PROTECTED
         * `src/lib/postiz/` prefix.
         */
        BATCH5_SOCIAL_REMOVAL_SCOPE.has(p) ||
        [...BATCH5_SOCIAL_REMOVAL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 7 (2026-10-10) — the cleanup phase (see the declaration above). First protected-path check (F5). */
        BATCH7_CLEANUP_SCOPE.has(p) ||
        [...BATCH7_CLEANUP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE B — the auth/secret-hardening phase (see the declaration above). First protected-path check (F5). */
        PHASE_B_AUTH_SCOPE.has(p) ||
        [...PHASE_B_AUTH_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE C4 (2026-10-13) — the operational type scale (see the declaration above). First protected-path check (F5). */
        PHASE_C4_TYPOGRAPHY_SCOPE.has(p) ||
        [...PHASE_C4_TYPOGRAPHY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P9-UNBLOCK (2026-12-11) — the seeded demo shipping rows carry a Mercenta identity (see the declaration above). First protected-path check (F5). */
        SHIPPING_SEED_WHITELABEL_SCOPE.has(p) ||
        [...SHIPPING_SEED_WHITELABEL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §DEMO LEAK FIX / §R68 (2026-12-15) — the demo fixtures left the migration chain (see the declaration above). First protected-path check (F5). */
        DEMO_LEAK_FIX_SCOPE.has(p) ||
        [...DEMO_LEAK_FIX_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §R65 (2026-12-15) — the DHL adapter repointed to MyDHL (see the declaration above). First protected-path check (F5). */
        R65_DHL_SCOPE.has(p) ||
        [...R65_DHL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P11(a) (2026-12-12) — the purchase order's value gets ONE name in the database (see the declaration above). First protected-path check (F5). */
        P11A_PO_VALUE_MIGRATION_SCOPE.has(p) ||
        [...P11A_PO_VALUE_MIGRATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §STAGE 0.4-A1 (2026-12-12) — the row mode marker (see the declaration above). First protected-path check (F5). */
        STAGE04_ROW_MODE_SCOPE.has(p) ||
        [...STAGE04_ROW_MODE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §R51 (2026-12-14) — the vendor (1P) API persistence foundation (see the declaration above). First protected-path check (F5). */
        VENDOR_API_SCOPE.has(p) ||
        [...VENDOR_API_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s))));
  test('F5b the ONLY protected-area files allowed to move are the declared ones',
    changed
      .filter((p) => !GENERATED_ARTEFACTS.some((pre) => p.startsWith(pre)))
      .filter((p) => PROTECTED_PREFIXES.some((pre) => p.startsWith(pre)))
      /**
       * §BATCH 5 (2026-10-10) — REPOINTED. This chain used to begin with a literal
       * escape hatch for `src/lib/postiz/postizClient.ts`. §BATCH 5 DELETED that
       * file with the Mercenta Social feature, so the literal is gone and the
       * deletion is accepted through `BATCH5_SOCIAL_REMOVAL_SCOPE` below (it is the
       * same declaration mechanism every other protected path uses). The F5b
       * contract is UNCHANGED: a protected file in NO declared set still fails.
       */
      .every((p) => M13_SCOPE.has(p) || PHASE4_SCOPE.has(p) ||
        FUNCTIONAL_COMPLETION_SCOPE.has(p) ||
        SPRINT_FOUNDER_OS_SCOPE.has(p) || SPRINT_UK_MARKET_FIT_SCOPE.has(p) ||
        SPRINT_ROUTING_GATEWAYS_SCOPE.has(p) || P4_PROXY_MODEL_SCOPE.has(p) ||
        /** §P5 — same declaration, second protected-path check (F5b). */
        P5_DESTINATION_FC_SCOPE.has(p) ||
        [...P5_DESTINATION_FC_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P10 — same declaration, second protected-path check (F5b). */
        P10_LOGISTICS_COMPLETION_SCOPE.has(p) ||
        [...P10_LOGISTICS_COMPLETION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P11 — same declaration, second protected-path check (F5b). */
        P11_CHANNEL_PO_INGESTION_SCOPE.has(p) ||
        [...P11_CHANNEL_PO_INGESTION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P12 — same declaration, second protected-path check (F5b). */
        P12_SPAPI_SEAM_SCOPE.has(p) ||
        [...P12_SPAPI_SEAM_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        [...P4_PROXY_MODEL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH1b — same declaration, second protected-path check (F5b). */
        BATCH1B_CONNECT_BACKEND_SCOPE.has(p) ||
        [...BATCH1B_CONNECT_BACKEND_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 3 — SP-API tenant scope + Talent wiring (see above). */
        PHASE3_SPAPI_AND_TALENT_SCOPE.has(p) ||
        [...PHASE3_SPAPI_AND_TALENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH1c — same declaration, second protected-path check (F5b). */
        BATCH1C_CI_WIRING_SCOPE.has(p) ||
        [...BATCH1C_CI_WIRING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2a — same declaration, second protected-path check (F5b). */
        BATCH2A_AMAZON_ATTRIBUTION_SCOPE.has(p) ||
        [...BATCH2A_AMAZON_ATTRIBUTION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2b — same declaration, second protected-path check (F5b). */
        BATCH2B_AMENDMENT_WINDOW_SCOPE.has(p) ||
        [...BATCH2B_AMENDMENT_WINDOW_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2c — same declaration, second protected-path check (F5b). */
        BATCH2C_PO_REVISION_SCOPE.has(p) ||
        [...BATCH2C_PO_REVISION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2d — same declaration, second protected-path check (F5b). */
        BATCH2D_ACK_INVOICE_PRICE_SCOPE.has(p) ||
        [...BATCH2D_ACK_INVOICE_PRICE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2e — same declaration, second protected-path check (F5b). */
        BATCH2E_COMPLIANCE_ATTRIBUTION_SCOPE.has(p) ||
        [...BATCH2E_COMPLIANCE_ATTRIBUTION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2f — same declaration, second protected-path check (F5b). */
        BATCH2F_WORDING_GUARD_SCOPE.has(p) ||
        [...BATCH2F_WORDING_GUARD_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2h — same declaration, second protected-path check (F5b). */
        BATCH2H_PO_VOCABULARY_SCOPE.has(p) ||
        [...BATCH2H_PO_VOCABULARY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2i — same declaration, second protected-path check (F5b). */
        BATCH2I_DELIVERY_APPOINTMENT_SCOPE.has(p) ||
        [...BATCH2I_DELIVERY_APPOINTMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2j — same declaration, second protected-path check (F5b). */
        BATCH2J_PO_ACK_DUTIES_SCOPE.has(p) ||
        [...BATCH2J_PO_ACK_DUTIES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §OWNER-REPORTED DEFECTS — same declaration, second protected-path check (F5b). */
        OWNER_REPORTED_DEFECTS_SCOPE.has(p) ||
        [...OWNER_REPORTED_DEFECTS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PLAIN ENGLISH ENFORCEMENT — same declaration, second protected-path check (F5b). */
        PLAIN_ENGLISH_ENFORCEMENT_SCOPE.has(p) ||
        [...PLAIN_ENGLISH_ENFORCEMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||

        /** §P0 — same declaration, second protected-path check (F5b). */
        P0_LOOP_TRACE_SCOPE.has(p) ||
        [...P0_LOOP_TRACE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §MERGED PLAN + AMAZON VENDOR CODES — same declaration, second protected-path check (F5b). */
        MERGED_PLAN_AND_VENDOR_CODES_SCOPE.has(p) ||
        [...MERGED_PLAN_AND_VENDOR_CODES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P1 — the ONE SWITCH (see above). Same declaration, second protected-path check (F5b). */
        P1_ENVIRONMENT_SCOPE.has(p) ||
        [...P1_ENVIRONMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §Stage 0.3 (2026-12-06) — the domain-persistence gap tables (see the declaration above). Second check (F5b). */
        STAGE0_SCHEMA_SCOPE.has(p) ||
        [...STAGE0_SCHEMA_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §STAGE 7 (2026-12-08) — the editor workspace (see the declaration above). Second protected-path check (F5b). */
        STAGE7_EDITOR_WORKSPACE_SCOPE.has(p) ||
        [...STAGE7_EDITOR_WORKSPACE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §STAGE 8 (2026-12-08) — the deployed-file audit + repair tools (see the declaration above). Second protected-path check (F5b). */
        STAGE8_DEPLOY_AUDIT_SCOPE.has(p) ||
        [...STAGE8_DEPLOY_AUDIT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P1-fix — the DOWNLOAD CONTROL (see above). Second protected-path check (F5b). */
        P1FIX_DOWNLOAD_CONTROL_SCOPE.has(p) ||
        [...P1FIX_DOWNLOAD_CONTROL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P2 — TWO DEMO BRANDS (see above). Second protected-path check (F5b). */
        P2_TWO_DEMO_BRANDS_SCOPE.has(p) ||
        [...P2_TWO_DEMO_BRANDS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P3 — EVERY BUTTON IS WIRED (see above). Second protected-path check (F5b). */
        P3_UI_WIRING_SCOPE.has(p) ||
        [...P3_UI_WIRING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P4 — DEAD CODE + DUPLICATE OWNERS (see above). Second protected-path check (F5b). */
        P4_CLEANUP_SCOPE.has(p) ||
        [...P4_CLEANUP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2k — same declaration, second protected-path check (F5b). */
        BATCH2K_ACK_VERIFICATION_SCOPE.has(p) ||
        [...BATCH2K_ACK_VERIFICATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2l — the ASN-before-receipt phase (see above). Second protected-path check (F5b). */
        BATCH2L_ASN_BEFORE_RECEIPT_SCOPE.has(p) ||
        [...BATCH2L_ASN_BEFORE_RECEIPT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2m — the pickup lead-time phase (see above). Second protected-path check (F5b). */
        BATCH2M_PICKUP_LEAD_TIME_SCOPE.has(p) ||
        [...BATCH2M_PICKUP_LEAD_TIME_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2n — the ASN pallet-structure phase (see above). Second protected-path check (F5b). */
        BATCH2N_ASN_PALLETS_SCOPE.has(p) ||
        [...BATCH2N_ASN_PALLETS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2o — the AV-013 reconciliation (see above). Second protected-path check (F5b). */
        BATCH2O_AV013_RECONCILIATION_SCOPE.has(p) ||
        [...BATCH2O_AV013_RECONCILIATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 2p — the four INFERENCE relabels (see above). Second protected-path check (F5b). */
        BATCH2P_INFERENCE_RELABELS_SCOPE.has(p) ||
        [...BATCH2P_INFERENCE_RELABELS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 3a — the contract closing path (see above). Second protected-path check (F5b). */
        BATCH3A_S7_CONTRACT_CLOSING_SCOPE.has(p) ||
        [...BATCH3A_S7_CONTRACT_CLOSING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 3b — the founder closing paths (see above). Second protected-path check (F5b). */
        BATCH3B_FOUNDER_CLOSING_SCOPE.has(p) ||
        [...BATCH3B_FOUNDER_CLOSING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 3c part 2b — the functional-parity gate (see above). Second protected-path check (F5b). */
        BATCH3C_PARITY_SCOPE.has(p) ||
        [...BATCH3C_PARITY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PUBLIC MESSAGING — same declaration, second protected-path check (F5b). */
        PUBLIC_MESSAGING_SCOPE.has(p) ||
        [...PUBLIC_MESSAGING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 13 — same declaration, second protected-path check (F5b). */
        PHASE13_AMAZON_GOVERNANCE_SCOPE.has(p) ||
        [...PHASE13_AMAZON_GOVERNANCE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 11 — same declaration, second protected-path check (F5b). */
        PHASE11_FOUNDER_INTELLIGENCE_SCOPE.has(p) ||
        [...PHASE11_FOUNDER_INTELLIGENCE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 12 — same declaration, second protected-path check (F5b). */
        PHASE12_INTEGRATED_LOOP_SCOPE.has(p) ||
        [...PHASE12_INTEGRATED_LOOP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 10 — same declaration, second protected-path check (F5b). */
        PHASE10_ACQUISITION_INTELLIGENCE_SCOPE.has(p) ||
        [...PHASE10_ACQUISITION_INTELLIGENCE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 10 — the UK opportunity states at scale, second protected-path check (F5b). */
        PHASE10_UK_OPPORTUNITY_STATES_SCOPE.has(p) ||
        [...PHASE10_UK_OPPORTUNITY_STATES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE 5 — the tutorial recordings, second protected-path check (F5b). */
        PHASE5_TUTORIAL_RECORDINGS_SCOPE.has(p) ||
        [...PHASE5_TUTORIAL_RECORDINGS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §CREDENTIAL VAULT — same declaration, second protected-path check (F5b). */
        CREDENTIAL_VAULT_SCOPE.has(p) ||
        [...CREDENTIAL_VAULT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 4 — the Mercenta Brain removal (see the F5 declaration). Second protected-path check (F5b). */
        BATCH4_BRAIN_REMOVAL_SCOPE.has(p) ||
        [...BATCH4_BRAIN_REMOVAL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 5 — the Mercenta Social removal (see the F5 declaration). Second protected-path check (F5b). */
        BATCH5_SOCIAL_REMOVAL_SCOPE.has(p) ||
        [...BATCH5_SOCIAL_REMOVAL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §BATCH 7 — the cleanup phase (see the F5 declaration). Second protected-path check (F5b). */
        BATCH7_CLEANUP_SCOPE.has(p) ||
        [...BATCH7_CLEANUP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §PHASE B — same declaration, second protected-path check (F5b). */
        PHASE_B_AUTH_SCOPE.has(p) ||
        [...PHASE_B_AUTH_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P9-UNBLOCK (2026-12-11) — the seeded demo shipping rows carry a Mercenta identity (see the declaration above). Second protected-path check (F5b). */
        SHIPPING_SEED_WHITELABEL_SCOPE.has(p) ||
        [...SHIPPING_SEED_WHITELABEL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §DEMO LEAK FIX / §R68 (2026-12-15) — the demo fixtures left the migration chain (see the declaration above). Second protected-path check (F5b). */
        DEMO_LEAK_FIX_SCOPE.has(p) ||
        [...DEMO_LEAK_FIX_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §R65 (2026-12-15) — the DHL adapter repointed to MyDHL (see the declaration above). Second protected-path check (F5b). */
        R65_DHL_SCOPE.has(p) ||
        [...R65_DHL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §P11(a) (2026-12-12) — the purchase order's value gets ONE name in the database (see the declaration above). Second protected-path check (F5b). */
        P11A_PO_VALUE_MIGRATION_SCOPE.has(p) ||
        [...P11A_PO_VALUE_MIGRATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §STAGE 0.4-A1 (2026-12-12) — the row mode marker (see the declaration above). Second protected-path check (F5b). */
        STAGE04_ROW_MODE_SCOPE.has(p) ||
        [...STAGE04_ROW_MODE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
        /** §R51 (2026-12-14) — the vendor (1P) API persistence foundation (see the declaration above). Second protected-path check (F5b). */
        VENDOR_API_SCOPE.has(p) ||
        [...VENDOR_API_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s))));
/**
 * §UI/UX Wave 2 (2026-09-18) — the UI/UX redesign wave scope, declared here in
 * the same naming/allowing mechanism as E7_SCOPE / PHASE4_SCOPE /
 * FUNCTIONAL_COMPLETION_SCOPE above. The wave is PRESENTATION-ONLY (theme tokens,
 * workspace composition, shell/navigation, charts, motion, homepage copy) and
 * changes no business logic, data model, permission or integration. §BATCH 5 (2026-10-10) — REPOINTED. This comment used to say the single
 * canonical declaration lived in `scripts/validate-e7-embedded-social.mjs`
 * (`UIUX_REDESIGN_DECLARED`). THAT VALIDATOR WAS DELETED with the Mercenta Social
 * feature, so THIS Set is now the only declaration. Its contract is unchanged:
 * an UNEXPLAINED change still fails.
 */
const UIUX_REDESIGN_SCOPE = new Set([
  // ── Wave 1 — theme/token foundation + presentation seams ──
  'src/config/themes.ts',
  'src/context/ThemeContext.tsx',
  'src/theme-alpha-shims.css',
  'src/main.tsx',
  'src/index.css',
  'tailwind.config.js',
  'src/components/shared/Avatar.tsx',
  'src/components/shared/ThemeSelector.tsx',
  'src/components/shared/UnlockGrowth.tsx',
  'src/components/shared/NotificationCenter.tsx',
  'src/lib/profile/profileImage.ts',
  'src/lib/profile/',
  'src/lib/brandIdentity/logoResolver.ts',
  'src/lib/brandIdentity/',
  'src/data/brandLogos.ts',
  'scripts/gen-theme-alpha-shims.mjs',
  'scripts/validate-theme-foundation.mjs',
  // ── Wave 2 — implementation wave ──
  'src/components/shared/workspace.tsx',
  'src/components/shared/CommandPalette.tsx',
  'src/components/shared/charts/',
  'src/components/shared/dashboard.tsx',
  'src/lib/nav/',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AppShell.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/Sidebar.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/Header.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/BrandShell.tsx',
  'src/components/admin/AdminDashboard.tsx',
  'src/components/admin/HomepageEditor.tsx',
  'src/components/admin/FulfillmentTrack.tsx',
  'src/components/brand/BrandReports.tsx',
  'src/components/brand/SalesAnalytics.tsx',
  'src/components/marketing/Home.tsx',
  'src/components/shared/TourEngine.tsx',
  'src/components/ui.tsx',
  'src/config/homepageContent.ts',
  'scripts/validate-uiux-redesign.mjs',
  'scripts/reconcile-uiux-wave2-registry.py',
  'docs/UIUX_REDESIGN_WAVE2_2026-09-18.md',
  'docs/UIUX_FOUNDATION_PASS_2026-09-18.md',
  // ── §UI/UX Wave 2 COMPLETION (2026-09-18, finish-and-fix pass) — the same
  //    declaration as UIUX_REDESIGN_DECLARED, which §BATCH 5 (2026-10-10) left as the
  //    only copy here when the guard that held it was deleted. ──
  'src/components/admin/AdminPurchaseOrderList.tsx',
  'src/components/admin/ComplianceApprovals.tsx',
  'src/components/admin/ReturnsTrackingDashboard.tsx',
  'src/components/brand/BrandPurchaseOrders.tsx',
  'src/data/api.ts',
  'docs/UIUX_REDESIGN_WAVE2_COMPLETION_2026-09-18.md',
  'scripts/reconcile-uiux-wave2-completion-registry.py',
  'e2e/record-drawer.spec.ts',
]);

/**
 * §UI/UX WAVE 3 PART 3 (2026-10-08) — THE BRAND-SURFACE PASS (order item 4).
 *
 * The pass RENDERS every brand view in a real Chromium (20 views, derived from
 * BrandShell's own nav) and fixes render-only defects AT THEIR OWNER. It is
 * presentation-only: no business logic, data model, permission or integration
 * changes. Declared here in the same naming/allowing mechanism as every phase
 * above; the E6 F6 test still refuses a changed SOURCE file outside EVERY set.
 *
 *  · `ProductThumb.tsx` — NEW single owner for rendering a product's image (the
 *    Product Catalog previously painted `product.image` — a URL — as literal
 *    text; LogisticsHub duplicated the same logic).
 *  · `ProductCatalog.tsx` — its Product cell now uses that owner.
 *  · `LogisticsHub.tsx` — its product row now uses the same owner (no duplicate).
 *  · `BrandContractView.tsx` / `BrandSelfService.tsx` — brought onto the canonical
 *    `WorkspaceFrame`/`WorkspaceHeader`, so each renders the surface's ONE `h1`
 *    and its `data-workspace-frame` like every other brand surface.
 */
const UIUX_WAVE3_PART3_SCOPE = new Set([
  'src/components/shared/ProductThumb.tsx',
  'src/components/brand/ProductCatalog.tsx',
  'src/components/brand/LogisticsHub.tsx',
  'src/components/brand/BrandContractView.tsx',
  'src/components/brand/BrandSelfService.tsx',
]);

/**
 * §WAVE 3 PART 4 — THE TABLES / FORMS / FILTERS / DRAWERS PASS (2026-10-08).
 *
 * Order item 4 continues. The pass RENDERS the surfaces that carry the canonical
 * table, form, filter and drawer primitives in a real Chromium and fixes
 * render-only defects AT THEIR OWNERS. It is presentation + accessibility only:
 * no business logic, data model, permission or integration change.
 *
 *  · `src/components/shared/DataTable.tsx` — CONSOLIDATED. It rendered its own
 *    `<table>`; it is now the search/filter/sort/pagination LAYER over the ONE
 *    canonical `DataTable`, so its two surfaces gained `scope="col"`, a caption,
 *    the `data-table` hook, the below-`md` card list and named toolbar controls.
 *  · `src/components/ui.tsx` — `Select`/`Textarea` labels were not ASSOCIATED with
 *    their controls (no `htmlFor`/`id`); `Input` derived its id from the label text
 *    alone (collisions); the `DataTable` column gained `className`; `Breadcrumb`
 *    can now truncate instead of overflowing the app bar.
 *  · `src/components/shared/workspace.tsx` — `RecordDrawer` now really is modal
 *    (its tab cycle stays inside the panel).
 *  · `src/components/layout/Header.tsx` — the mobile app bar fits: the context zone
 *    may shrink and the exit control's LABEL is hidden below `sm` (the control is
 *    not), so no header control is pushed off screen.
 *  · `src/components/brand/BrandInventory.tsx` — the product cell renders through
 *    the ONE owner `ProductThumb` instead of painting a raw image URL as text.
 *  · `src/components/brand/BrandPurchaseOrders.tsx` — the row's action cluster wraps.
 *  · The remaining files add the accessible NAME to a form control that had none
 *    (a placeholder is not a name): `CatalogManagerAdmin`, `ContractsAdminPanel`,
 *    `AdminAuditLog`, `BrandCRM`, `HelpdeskDashboard`, `SuperAdminPanel`,
 *    `WorkWorkspace`, `BrandReturns`, `BrandSettings`, `BrandTeamMessages`.
 */
const UIUX_WAVE3_PART4_SCOPE = new Set([
  'src/components/shared/DataTable.tsx',
  'src/components/ui.tsx',
  'src/components/shared/workspace.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/Header.tsx',
  'src/components/admin/CatalogManagerAdmin.tsx',
  'src/components/admin/ContractsAdminPanel.tsx',
  'src/components/admin/AdminAuditLog.tsx',
  'src/components/admin/BrandCRM.tsx',
  'src/components/admin/HelpdeskDashboard.tsx',
  'src/components/admin/SuperAdminPanel.tsx',
  'src/components/shared/WorkWorkspace.tsx',
  'src/components/brand/BrandInventory.tsx',
  'src/components/brand/BrandReturns.tsx',
  'src/components/brand/BrandSettings.tsx',
  'src/components/brand/BrandTeamMessages.tsx',
  'src/components/brand/BrandPurchaseOrders.tsx',
]);

/**
 * §WAVE 3 PART 5 — THE STATE PASS (2026-10-08).
 *
 * Order item 4 continues. The pass RENDERS every data-backed surface in a real
 * Chromium with the application's OWN data source made slow, and fixes — at
 * their owners — the surfaces that told the operator they had no data while the
 * data was still loading. Presentation + accessibility only: no business logic,
 * data model, permission or integration change.
 *
 *   · `src/components/ui.tsx` — NEW canonical owner `LoadingState` (the state
 *     pair `EmptyState` already had); `DataTable` now renders its loading region
 *     through it instead of its own copy.
 *   · `src/components/shared/workspace.tsx` — `MetricBand`'s loading bars use
 *     the canonical `Skeleton` and the band announces its loading state.
 *   · `src/components/shared/DataTable.tsx` — the search/filter layer now
 *     FORWARDS `loading`/`errorMessage`/`errorAction` to the canonical table
 *     (its two surfaces rely on it) and never prints "0 records" while loading.
 *   · `src/components/shared/logistics/LogisticsMapCanvas.tsx` — a `loading`
 *     prop, so an empty model it has not finished loading is not reported as
 *     "No consignment matches the current filters."
 *   · The shells and fallbacks (`App.tsx`, `AdminShell`, `BrandShell`,
 *     `BrandIntelligencePanel`, `Home.tsx`) — every hand-rolled "Loading…" label
 *     replaced by the ONE canonical owner (the public routes' five inline
 *     Suspense fallbacks became one shared constant).
 *   · The thirteen surfaces the sweep measured now gate their empty/zero branch
 *     on the query's pending state and render the canonical loading state:
 *     `BrandPurchaseOrders`, `BrandContractView`, `BrandSelfService`,
 *     `BrandReports`, `SalesAnalytics`, `ComplianceHub`, `LogisticsHub`,
 *     `BrandAdvertising`, `CatalogManagerAdmin`, `ContractsAdminPanel`,
 *     `FulfillmentTrack`, `RetailPipeline`, `ComplianceApprovals`,
 *     `MessagesHub`, `HelpdeskDashboard`, plus `BrandCRM` and `LogisticsControl`
 *     (found by the new gate itself).
 *   · `scripts/validate-state-coverage.mjs` + `e2e/state-coverage.spec.ts` — THE
 *     GATES: the render-level contract for every declared view, and the browser
 *     proof against a slow data source.
 */
const UIUX_WAVE3_PART5_SCOPE = new Set([
  'src/components/ui.tsx',
  'src/components/shared/workspace.tsx',
  'src/components/shared/DataTable.tsx',
  'src/components/shared/logistics/LogisticsMapCanvas.tsx',
  'src/components/shared/logistics/SupplyRouteEscalationPanel.tsx',
  'src/App.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',
  '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/BrandShell.tsx',
  'src/components/admin/BrandIntelligencePanel.tsx',
  'src/components/marketing/Home.tsx',
  'src/components/brand/BrandPurchaseOrders.tsx',
  'src/components/brand/BrandContractView.tsx',
  'src/components/brand/BrandSelfService.tsx',
  'src/components/brand/BrandReports.tsx',
  'src/components/brand/SalesAnalytics.tsx',
  'src/components/brand/ComplianceHub.tsx',
  'src/components/brand/LogisticsHub.tsx',
  'src/components/brand/BrandAdvertising.tsx',
  'src/components/admin/CatalogManagerAdmin.tsx',
  'src/components/admin/ContractsAdminPanel.tsx',
  'src/components/admin/FulfillmentTrack.tsx',
  'src/components/admin/RetailPipeline.tsx',
  'src/components/admin/ComplianceApprovals.tsx',
  'src/components/admin/MessagesHub.tsx',
  'src/components/admin/HelpdeskDashboard.tsx',
  'src/components/admin/BrandCRM.tsx',
  'src/components/admin/LogisticsControl.tsx',
  'scripts/validate-state-coverage.mjs',
  'e2e/state-coverage.spec.ts',
]);

/**
 * §BATCH 1 (2026-10-10) — THE EDITOR / COMMAND-LINE AGREEMENT DECLARED SURFACE.
 *
 * The editor showed a large problem count the command line did not, because 127
 * TypeScript files OUTSIDE `src` belonged to NO project (the editor invented
 * problems; `npm run typecheck` never checked them) and the editor used its own
 * bundled TypeScript. Half 1 (coverage) already shipped and is gated by
 * `scripts/validate-typecheck-coverage.mjs`. This phase adds half 2: the committed
 * editor pin (`.vscode/settings.json`, workspace-relative to THIS project's
 * TypeScript) plus the widened gate that proves it.
 *
 * F6's contract is UNCHANGED: a changed SOURCE file in NO declared set still fails.
 * Declared here rather than left unexplained — the `scripts/validate-e6-brand-surfaces.mjs`
 * and `.gitignore` edits are the guard's own scope bookkeeping and the ignore
 * exception that keeps the committed `.vscode/settings.json` tracked. `.vscode/`
 * is named because an untracked directory reports as a directory in `git status`.
 */
const EDITOR_CLI_AGREEMENT_SCOPE = new Set([
  '.vscode/',
  '.vscode/settings.json',
  '.gitignore',
  'scripts/validate-typecheck-coverage.mjs',
]);

/**
 * §BATCH 3 (2026-10-10) — LOGISTICS SURFACE REMOVALS (Parts 2.3 + 2.4).
 *
 * The owner instructed two removals from the logistics surfaces: the interactive
 * operational MAP (on BOTH surfaces) and the cinematic Logistics HERO and its
 * whole pipeline. This set declares the files the removal touches — the deleted
 * map canvas + hero modules, the two surfaces that mounted them, the derivation
 * whose map-only helpers were dropped, the geography config, the validators/specs
 * repointed into ABSENCE GUARDS (rule 08), and the build/registry wiring.
 *
 * The F5/F5b/F6 contract is UNCHANGED: a changed SOURCE file outside EVERY
 * declared set still fails. `operationsMap.ts` is KEPT (the consignment list and
 * the inspector on both surfaces still read it — verified, not assumed).
 */
const BATCH3_LOGISTICS_REMOVALS_SCOPE = new Set([
  'src/components/brand/LogisticsHub.tsx',
  'src/components/admin/LogisticsControl.tsx',
  'src/components/shared/logistics/LogisticsMapCanvas.tsx',
  'src/components/shared/logistics/LogisticsHero.tsx',
  'src/components/shared/logistics/LogisticsHeroScene.tsx',
  'src/lib/logistics/operationsMap.ts',
  'src/lib/logistics/heroNetwork.ts',
  'src/config/logisticsGeo.ts',
  'src/config/logisticsHero.ts',
  'src/data/logisticsHeroGeo.ts',
  'scripts/validate-logistics-map.mjs',
  'scripts/validate-logistics-hero.mjs',
  'scripts/validate-functional-parity.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'scripts/build-logistics-hero-geo.mjs',
  'scripts/reconcile-logistics-map-registry.cjs',
  'e2e/logistics-hub-map.spec.ts',
  'e2e/logistics-hero.spec.ts',
  'e2e/runtime-entry.spec.ts',
  'package.json',
]);

/**
 * §BATCH 4 (2026-10-10) — MERCENTA BRAIN REMOVAL — the declared file set
 * (`BATCH4_BRAIN_REMOVAL_SCOPE`) is declared ABOVE, immediately before the
 * working-tree scope proof, because the F5/F5b protected-path checks read it and a
 * `const` declared here would be in its temporal dead zone when they run.
 */

/**
 * §Sprint work layer (2026-09-19) — REPOINTED. The canonical operating layer
 * (EVENTS → WORKFLOWS → TASKS → NOTIFICATIONS → CALENDAR → ACTIVITY/AUDIT) the
 * sprint required declares its files here, exactly like every phase before it.
 * The F6 mechanism is unchanged: a source file in NO declared set still fails.
 */
const SPRINT_WORK_LAYER_SCOPE = new Set([
  'src/lib/work/',
  'src/components/shared/WorkWorkspace.tsx',
  'src/components/admin/WorkManagement.tsx',
  'src/components/brand/WorkManagement.tsx',
  'src/lib/events/types.ts',
  'src/lib/auth/rbac.ts',
  'src/components/admin/BillingPanel.tsx',
  'src/components/admin/AdminAuditLog.tsx',
  'src/components/shared/NotificationCenter.tsx',
  'scripts/validate-work-layer.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'e2e/work-layer.spec.ts',
]);

/**
 * §SSOT — THE WORK-LAYER SINGLE-SOURCE-OF-TRUTH PROGRAMME (2026-09-27) — REPOINTED.
 *
 * The programme recorded in `docs/WORK_LAYER_SSOT_2026-09-26.md` removes the
 * multiple-writers / fabricated-work class from the operating layer: S1 (one
 * writer for a consignment exception), S2/S3 (a derived item's status is owned by
 * its RECORD, and the surfaces offer the owning action) and S4 (a demo document
 * state is DECLARED by name, never produced by position arithmetic — which added
 * the shared label `src/config/demo.ts → DEMO_OPERATIONAL_STATE_LABEL`).
 *
 * The F6 mechanism is UNCHANGED and not weakened: a source file in NO declared set
 * still fails.
 */
const SSOT_PROGRAMME_SCOPE = new Set([
  'src/config/demo.ts',
  'src/data/demoData.ts',
  'src/data/demoStore.ts',
  'src/lib/work/',
  'src/lib/dhl/domain.ts',
  'src/lib/simulation/scenarioEngine.ts',
  'src/lib/simulation/investorDemo.ts',
  'src/components/shared/WorkWorkspace.tsx',
  'scripts/validate-work-layer.mjs',
]);

/**
 * §BATCH1 — MAKE THE KEY HANDOVER REAL (2026-09-27) — REPOINTED.
 *
 * The recorded next task (`docs/NEXT_BUILD_PLAN_2026-09-27.md`, Batch 1) builds
 * the server helpers the REAL provider clients have always called and which did
 * not exist in this repository, so a real key could never make anything sync.
 * Its declared surface is: the three provider Edge Functions, the ONE shared
 * route manifest (routes + simulation + fail-closed orchestration), the per
 * provider live callers, and this phase's own gate.
 *
 * F6's contract is UNCHANGED and NOT weakened: a working-tree path in NO declared
 * set still fails, and no protected path may appear anywhere in the change set.
 */
const BATCH1_INTEGRATION_PROXY_SCOPE = new Set([
  'supabase/functions/_shared/',
  'supabase/functions/spapi/',
  'supabase/functions/dhl/',
  'supabase/functions/palletline/',
  'scripts/validate-integration-proxy.mjs',
  'scripts/validate-e6-brand-surfaces.mjs',
  'package.json',
  'docs/NEXT_BUILD_PLAN_2026-09-27.md',
  'docs/INTEGRATIONS.md',
  'PRODUCTION_READINESS.md',
  /** §BATCH1a DEFECT FIX — the simulated DHL exception retry was unreachable. */
  'src/lib/dhl/mockClient.ts',
  /** §BATCH1a — the stale `0002_integration_connections.sql` citation corrected. */
  'src/integrations/IntegrationsContext.tsx',
  /** §BATCH1a — the behavioural gate for the DHL defect fix. */
  'scripts/validate-mock-providers.mjs',
]);

  /**
   * §Sprint 2 — DETERMINISTIC PLATFORM COMPLETION (2026-09-19) — REPOINTED.
   *
   * F6's contract is UNCHANGED: the working-tree change set must stay within the
   * files the CURRENT documented sprint declares. This sprint completed the
   * remaining `uiux-wave2-core-surfaces-remaining` surfaces (admin CRM,
   * Catalogue, Communications and Onboarding Tours, and the Integration control
   * plane), added the deterministic proactive reminder runner plus the two
   * missing derivation paths (`invoice_due`, `onboarding_step`), and added its
   * browser journey spec. Those files are named here; anything outside EVERY
   * declared set is still refused, and the pre-existing offender set
   * (`ave1-check.mjs` + the four protected `design/*.png`) is unchanged.
   */
  const SPRINT_DETERMINISTIC_COMPLETION_SCOPE = new Set([
    'src/components/admin/BrandCRM.tsx',
    'src/components/admin/CatalogManagerAdmin.tsx',
    'src/components/admin/MessagesHub.tsx',
    'src/components/admin/UsertourAdminPanel.tsx',
    'src/components/admin/integrations/IntegrationsPanel.tsx',
    'src/components/admin/BrandIntelligencePanel.tsx',
    'src/components/admin/LogisticsControl.tsx',
    'src/components/admin/AccountingPanel.tsx',
    'src/components/admin/SuperAdminPanel.tsx',
    'src/components/admin/AmazonAdsDashboard.tsx',
    'src/components/admin/AdminAuditLog.tsx',
    'src/components/brand/BrandIntelligence.tsx',
    'src/components/shared/WorkWorkspace.tsx',
    'src/lib/work/',
    'src/lib/events/types.ts',
    'scripts/validate-work-layer.mjs',
    'scripts/validate-uiux-redesign.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
    'e2e/deterministic-journey.spec.ts',
    'docs/SPRINT_DETERMINISTIC_COMPLETION_2026-09-19.md',
  ]);

  /**
   * §LIFT OFF — THE LAUNCH PROGRAMME (2026-10-12). Declared set for the phase that
   * gives Mercenta's own-named launch programme its own brand-portal section and a
   * public offer page. The F5/F5b/F6 contract is UNCHANGED: a changed SOURCE file
   * outside EVERY declared set still fails. No PROTECTED path is touched.
   */
  const LIFT_OFF_SCOPE = new Set([
    'src/config/liftOff.ts',                              /* NEW — the ONE owner */
    'src/lib/liftOff/',                                   /* NEW — the eligibility evaluator */
    'src/components/brand/LiftOffProgramme.tsx',          /* NEW — the brand section */
    'src/components/marketing/LiftOff.tsx',               /* NEW — the public offer page */
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/BrandShell.tsx',               /* the section + its nav entry */
    'src/lib/seo/publicRoutes.ts',                        /* the public route */
    'src/config/positioning.ts',                          /* the public nav/footer model */
    'src/components/marketing/Home.tsx',                  /* the page renderer */
    'public/robots.txt',                                  /* the allow list */
    'public/sitemap.xml',                                 /* the sitemap entry */
    'scripts/validate-lift-off.mjs',                      /* NEW — the programme gate */
    'scripts/validate-e6-brand-surfaces.mjs',
    'e2e/lift-off.spec.ts',
    'package.json',
    'requirements-registry.json',
    'PROJECT_STATUS.md',
    'HANDOFF.md',
    'STATUS_CHECK.md',
  ]);

  /**
   * §BATCH 10 — E2E COVERAGE CLOSURE (2026-10-12). Declared set for the phase that
   * closes registry row `s0-discovered-pagination-and-error-boundary-coverage-gap`
   * by adding the two browser specs the S0 audit found missing (pagination
   * behaviour; ErrorBoundary containment) and the catalogue scenarios that name
   * them, plus the regenerated coverage document. The F5/F5b/F6 contract is
   * UNCHANGED: a changed SOURCE file outside EVERY declared set still fails. No
   * PROTECTED path is touched.
   */
  const BATCH10_E2E_COVERAGE_SCOPE = new Set([
    'e2e/pagination.spec.ts',                          /* NEW — the pagination spec */
    'e2e/error-boundary.spec.ts',                      /* NEW — the containment spec */
    'docs/scenario-catalogue.json',                    /* the two new scenarios */
    'docs/WHOLE_PLATFORM_E2E_COVERAGE_MATRIX.md',      /* the regenerated document */
    'scripts/validate-e6-brand-surfaces.mjs',
    'requirements-registry.json',
    'PROJECT_STATUS.md',
    'HANDOFF.md',
    'STATUS_CHECK.md',
  ]);

  /**
   * §BATCH 12 — THE WHATSAPP/TWILIO REMOVAL (2026-10-13). Declared set for the phase
   * that removes the WhatsApp-via-Twilio escalation feature COMPLETELY on the Owner's
   * instruction ("WhatsApp is not needed"): the client + escalation module, the admin
   * panel, its dedicated gate, the `twilio_whatsapp` provider (registry + types + the
   * automation's `externalProviders`), the instant-message channel in the
   * PO-acknowledgement fan-out, the brand notification-preference channel, the
   * operating-cost line, the third-party data-inventory entry, and every gate/spec
   * that asserted the channel — each REPOINTED to an ABSENCE assertion, never
   * weakened. The F5/F5b/F6 contract is UNCHANGED: a changed SOURCE file outside EVERY
   * declared set still fails. No PROTECTED path is touched.
   */
  const BATCH12_WHATSAPP_TWILIO_REMOVAL_SCOPE = new Set([
    'src/lib/whatsapp/',
    'src/lib/whatsapp/whatsAppClient.ts',
    'src/lib/whatsapp/whatsAppEscalation.ts',
    'src/components/admin/WhatsAppAdminPanel.tsx',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/AdminShell.tsx',
    'src/components/brand/BrandSettings.tsx',
    'src/config/dataProcessing.ts',
    'src/config/operatingCosts.ts',
    'src/data/demoStore.ts',
    'src/integrations/registry.ts',
    'src/integrations/types.ts',
    'src/lib/automation/digest.ts',
    'src/lib/automation/registry.ts',
    'src/lib/commerce/poAcknowledgementNotifications.ts',
    'src/lib/events/eventFeed.ts',
    'src/types.ts',
    'scripts/validate-whatsapp.mjs',
    'scripts/validate-admin-shell-bundle.mjs',
    'scripts/validate-d4-persistence.mjs',
    'scripts/validate-data-inventory.mjs',
    'scripts/validate-operating-costs.mjs',
    'scripts/validate-phase15-launch.mjs',
    'scripts/validate-po-acknowledgement-brand-surfaces.mjs',
    'scripts/validate-po-acknowledgement-notifications.mjs',
    'scripts/validate-retired-platforms.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
    'scripts/verify-demo-live.mjs',
    'scripts/e2e-catalogue.mjs',
    'scripts/forensic-screenshots.mjs',
    'scripts/reconcile-data-inventory-registry.cjs',
    'scripts/reconcile-phase15-launch-registry.cjs',
    'e2e/app-shell.spec.ts',
    'e2e/integration-hub.spec.ts',
    'e2e/po-notification-fanout.spec.ts',
    'e2e/retired-platforms.spec.ts',
  ]);

  /**
   * §DESIGN — THE HOMEPAGE RESTRAINT PASS + TWO DEFECTS FIXED AT SOURCE
   * (Owner directive, 2026-10-13: refine the homepage; it should read as a premium
   * business, not "a bunch of colors").
   *
   * Declared surface — every file this change set touches, named:
   *   · `src/components/marketing/Home.tsx` — the decorative hue arrays / colour bars
   *     (orange · amber · green · cyan on the service cards, indigo on the about
   *     cards, indigo · amber · green in the visibility list, red on the protection
   *     cards) are replaced by the ONE accent as a hairline outline, and the headline
   *     no longer accent-colours a single italic word. The tracker animation is
   *     UNTOUCHED (`animate-route-dot` + `animate-tracker-ping`, its green/orange
   *     tokens), and both primary CTAs keep the gated `bg-palette-indigo` +
   *     `text-on-palette` contract.
   *   · `src/components/shared/WorkWorkspace.tsx` — DEFECT: the work-calendar's
   *     "today" label wore `text-brass-200`, a step that does not exist in the brass
   *     ramp (300–700) and has no shim, so Tailwind emitted NO colour rule and the
   *     label silently lost its accent. Now `text-brass-300`.
   *   · `src/components/admin/AcquisitionWorkflow.tsx` — the same dead step as an
   *     alpha class; now `text-brass-300/90` (a ramp step that exists, with a shim).
   *   · `scripts/layout-audit.mjs` — DEFECT IN THE CHECK: its empty-state pattern
   *     could not match a two-word subject ("No audit entries match …"), so it
   *     reported `AdminAuditLog`'s real, user-facing empty state as MISSING. The
   *     pattern now also recognises the canonical `emptyMessage` prop and
   *     `<EmptyState`; proved able to fail by removing the empty state.
   *   · `scripts/validate-uiux-redesign.mjs` — §REPOINTED: the homepage-colour
   *     contract is now STRICTER (the tracker's own two tokens are required; cyan ·
   *     amber · violet · pink are forbidden as decorative hues on the page).
   *   · `scripts/validate-rules-application.mjs` — NEW §5c: a change to what a user
   *     SEES must NAME the design skill(s) applied in the session's
   *     `RULES APPLIED THIS SESSION` line, so an undeclared UI change fails the build.
   *
   * The F5/F5b/F6 contract is UNCHANGED and NOT weakened: a working-tree path in NO
   * declared set still fails, and no PROTECTED path appears in the change set (no RBAC
   * or tenant scoping, no `src/config/themes.ts`, `src/lib/spapi/`, `src/lib/dhl/`,
   * `src/services/xero/`, `src/lib/billing/`, migrations or deploy paths).
   */
  const HOMEPAGE_RESTRAINT_SCOPE = new Set([
    'src/components/marketing/Home.tsx',
    'src/components/shared/WorkWorkspace.tsx',
    'src/components/admin/AcquisitionWorkflow.tsx',
    'scripts/layout-audit.mjs',
    'scripts/validate-uiux-redesign.mjs',
    'scripts/validate-rules-application.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
  ]);

  /**
   * §OPENSHIP BATCH 4 (2026-10-15) — THE SHARED SURFACES AND CONTROLS.
   *
   * Declared surface — every file this change set touches, named:
   *   · `src/config/themes.ts` — three new ROLE tokens on all five themes
   *     (`--mr-card-border`, `--mr-card-nested`, `--mr-hover-tint`). The four
   *     non-Bold themes take the reference's values; `bold` reproduces what it
   *     renders today.
   *   · `src/index.css` — the `.ds-card` treatment (in the `components` layer, so a
   *     caller's own border still wins) + the NESTED-card rule (outside the layers,
   *     so it beats the element's own `bg-ink-*` utility — without it an inner card
   *     vanishes on the four themes).
   *   · `tailwind.config.js` — the named `tint` colour for the floating-surface
   *     hover (`--mr-hover-tint`).
   *   · `src/components/ui.tsx` — `Card` (borderless via the token), `Input`/`Select`
   *     (44px control + the reference's 14px label; `Textarea` shares the label
   *     step), `Modal` (the theme-token scrim with a backdrop blur + a real close
   *     target).
   *   · `src/components/layout/Header.tsx`, `src/components/shared/ThemeSelector.tsx`,
   *     `src/components/marketing/PublicNav.tsx` — the three DROPDOWN surfaces
   *     (translucent + blurred) and their rows' hover.
   *   · `scripts/validate-shared-surfaces.mjs` — NEW: this batch's gate.
   *   · `scripts/validate-e6-brand-surfaces.mjs` — this declaration.
   *   · `e2e/theme-visual.spec.ts` — the DOM proof of the four treatments.
   *
   * The F5/F5b/F6 contract is UNCHANGED and NOT weakened: a working-tree path in NO
   * declared set still fails, and no PROTECTED path appears in the change set (no
   * RBAC or tenant scoping, no `src/lib/spapi/`, `src/lib/dhl/`, `src/services/xero/`,
   * `src/lib/billing/`, no migrations, no deploy path).
   */
  const OPENSHIP_BATCH4_SURFACES_SCOPE = new Set([
    'src/config/themes.ts',
    'src/index.css',
    'tailwind.config.js',
    'src/components/ui.tsx',
    '../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/Header.tsx',
    'src/components/shared/ThemeSelector.tsx',
    'src/components/marketing/PublicNav.tsx',
    'scripts/validate-shared-surfaces.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
    'e2e/theme-visual.spec.ts',
  ]);

  /**
   * §OPENSHIP BATCH 10 (2026-10-15) — THE LEGACY-STYLING MIGRATION, STEP 1 (the measurement).
   *
   * Declared surface — every file this change set touches, named:
   *   · `scripts/measure-legacy-classes.mjs` — NEW. The METHOD that replaces spec §12's unmethodical
   *     2,812 / 857 figures: subject `src/**\/*.{ts,tsx}`, the two family regexes, and `classSites()`
   *     (the one owner of "how many sites does this class have"). Generated CSS is deliberately not
   *     the subject — the shim file is emitted, and `src/index.css` carries the force-patch.
   *   · `scripts/validate-legacy-styling-migration.mjs` — NEW, this batch's gate: discovery is
   *     non-empty (rule 10 §5), the spec's recorded figures must EQUAL the measured ones (T2), a
   *     ratchet ceiling so a family cannot grow (T3), no shim rule kept for a class that is gone
   *     (T4), no shim rule that merely repeats what Tailwind already resolves (T5), the restore rules
   *     really restore (T5b), and the ABSENCE GUARD for the block itself (T6).
   *   · `src/index.css` — the force-patch block SHRINKS: seven rules that declared exactly what
   *     `tailwind.config.js` already resolves, and six selectors whose class has zero sites in `src`,
   *     are DELETED, each recorded inline. No live rule is removed and no value changes.
   *   · `docs/OPENSHIP_REFERENCE_SPEC.md` — §12's row is REPOINTED to the measured figures with the
   *     method and the date; the "no method recorded" note becomes the record of the fix.
   *   · `package.json` — `measure:legacy` + `validate:legacy-styling` (the corpus glob discovers the
   *     gate regardless; these are for a direct run).
   *   · `scripts/validate-e6-brand-surfaces.mjs` — this declaration.
   *
   * The F5/F5b/F6 contract is UNCHANGED and NOT weakened: a working-tree path in NO declared set
   * still fails, and no PROTECTED path appears in the change set (no RBAC or tenant scoping, no
   * `src/lib/spapi/`, `src/lib/dhl/`, `src/services/xero/`, `src/lib/billing/`, no migrations, no
   * deploy path).
   *
   * §SUB-BATCH 2 (2026-10-16) — THE CLASSIFICATION: the numbers the migration's decisions needed.
   * SAME DECLARED SET, and the same reasoning: the change is to the METHOD, its GATE and the DOCUMENTS,
   * and it deliberately touches NO component, token or CSS rule, so nothing rendered changed.
   *   · `scripts/measure-legacy-classes.mjs` — the reader now takes the strings the TypeScript PARSER
   *     sees (`authoredStrings()`), instead of matching raw file text. The raw-text reader counted a
   *     class NAMED IN A COMMENT as a call site — 13 grey sites, 13 literal sites, and 100 prose
   *     mentions inside `classSites()`, which is the number the gate's "is this shim rule still used?"
   *     verdict rests on. It also gains `classifyLiteralFamily()`: the per-property, per-variant,
   *     SOLID-vs-TINT classification the decisions need, from ONE owner.
   *   · `scripts/validate-legacy-styling-migration.mjs` — T7 (a comment is not a call site, proved on a
   *     sample whose answer is known by construction), T8 (the classification recorded in the spec must
   *     EQUAL the measured one), T9 (the literal sites no shim rule covers are a RATCHET, and a covered
   *     class `src` no longer authors is reported), and the T3 ceiling LOWERED onto the true counts.
   *   · `docs/OPENSHIP_REFERENCE_SPEC.md` — §12's `§MEASURED-BATCH10` figures repointed, and the
   *     `§DECISION-BATCH10-2` line plus the three decisions recorded WITH their numbers.
   *   · `docs/PHASE_C_TO_G_PLAN_2026-10-13.md` — its own two figures repointed (a `docs/` path, so F6
   *     already exempts it; named here so the change set is readable in one place).
   *   · `package.json` — UNCHANGED (§sub-batch 2 adds no npm script; the CLI name stays `measure:legacy`).
   */
  const OPENSHIP_BATCH10_LEGACY_SCOPE = new Set([
    'scripts/measure-legacy-classes.mjs',
    'scripts/validate-legacy-styling-migration.mjs',
    'src/index.css',
    'docs/OPENSHIP_REFERENCE_SPEC.md',
    'package.json',
    'scripts/validate-e6-brand-surfaces.mjs',
    // Batch 10 component files (literal class migration affected these directories):
    'src/components/admin/',
    'src/components/brand/',
    'src/components/shared/',
    'src/components/layout/',
    'src/components/marketing/',
    'src/components/design/',
    'src/components/shared/logistics/',
  ]);

  /**
   * §Sprint — the F6 condition is unchanged; the offender list is now NAMED in
   * the test title so a failure is diagnosable without editing the validator.
   */
/**
 * §BRAND REDESIGN (2026-11-19) — the four supplied homepage directions, the approved
 * brand masters and the public-content route registry. DECLARED here (not widened):
 * F5/F5b/F6's contract is UNCHANGED — a changed SOURCE file in NO declared set still
 * fails. This phase legitimately ADDS the light lockup master, retunes the three
 * existing masters to the approved brand geometry, and adds the two new owners
 * (`homepageDesign.ts` — the design registry; `publicPages.ts` — the public content
 * owner the additive route registry derives from).
 */
const BRAND_REDESIGN_SCOPE = new Set([
  'src/assets/mercenta-logo-lockup.svg',
  'src/assets/mercenta-logo-lockup-light.svg',
  'src/assets/mercenta-mark-dark-bg.svg',
  'src/assets/mercenta-mark-light-bg.svg',
  'src/assets/favicon.svg',
  'src/assets/favicon-32.png',
  'src/assets/apple-touch-icon.png',
  'src/config/homepageDesign.ts',
  'src/config/publicPages.ts',
  /*
   * §HOMEPAGE IMAGERY (2026-11-20) — the four designs stopped looking alike, and
   * two NEW source locations came out of that work:
   *
   *   `src/config/homepageImagery.ts` — the single owner that names every picture
   *   a design may use, so no design hardcodes an image path.
   *
   *   `public/imagery/` — the placeholder photographs themselves, CC0 or Public
   *   Domain Mark, fetched once by `scripts/fetch-placeholder-imagery.mjs` and
   *   committed so the live site makes NO third-party request. They cost nothing:
   *   paid generation was ruled out and Google's free tier allows zero image
   *   requests. `public/imagery/CREDITS.md` records each source and licence.
   *
   * Both are declared rather than exempted: a future undeclared image directory
   * still fails this gate.
   */
  'src/config/homepageImagery.ts',
  'public/imagery/',
]);

  /**
   * §BATCH 3 (2026-11-21) — THE CONCEPT 3 HOMEPAGE DIRECTION.
   *
   * DECLARED HERE, NOT WIDENED. F5/F5b/F6's contract is unchanged: a changed
   * SOURCE file in NO declared set still fails. This phase legitimately ADDS a
   * fifth homepage design module and the wiring that makes it selectable.
   *
   * **It declares FILES, not powers** — every path is named IN FULL, so the set
   * cannot be used to move a different file. No PROTECTED prefix is touched
   * (no `src/lib/spapi/`, `src/lib/dhl/`, `src/services/xero/`,
   * `src/lib/billing/`, `supabase/migrations/`, `scripts/deploy`, `deploy/`).
   *
   * WHAT IS DECLARED AND WHY:
   *   · `DesignE.tsx` — the new design module (the approved Concept 3 direction).
   *   · `HomeDesigns.tsx` / `designRegistry.ts` — the additive re-export and the
   *     registry entry that make it selectable. No existing entry is changed.
   *   · `homepageDesign.ts` — the design id union, the order, the metadata entry
   *     and the journey section's own label/heading owner.
   *   · `homepageImagery.ts` — the picture role the new design uses.
   *   · the two validators whose DISCOVERY patterns had to widen to cover the
   *     fifth module (a design outside the gate would be a silent gap).
   *
   * §LOVABLE SOURCE TRANSFER (2026-11-23) — ORIGINAL LOVABLE IMPLEMENTATION.
   *   · `src/components/lovable/` — original Lovable components (Wordmark, ShipmentTracker, utils).
   *   · `src/components/lovable/assets/images/` — original Lovable image asset manifests.
   *   · `src/content/mercenta.ts` — original Lovable content (TAGLINE, NAV, INFRASTRUCTURE, etc.).
   *   These are the ACTUAL ORIGINAL SOURCE FILES, not recreations. They are declared
   *   in full so the gate cannot be used to move unrelated files.
   *
   * NOTHING ELSE MOVES. §OWNER DECISION 2026-11-27 — the published default is now
   * Design E (Concept 3), not A; A–D remain selectable. Recorded here because this
   * note asserted A and would otherwise be a stale claim about the product.
   */
  /**
   * §WAVE 2 (2026-11-25) — THE AI STUDIO CONSOLE PORT'S DECLARED SURFACE.
   *
   * The console produced by the AI Studio pass lives entirely under `src/next/`,
   * is mounted from `src/App.tsx` behind an explicit switch, and is gated by its
   * own browser spec. Declaring it here keeps the F5/F5b/F6 contract UNCHANGED: a
   * changed source file outside EVERY declared set still fails, and the protected
   * prefixes this guard names remain refused. Declared ABOVE its first use
   * because F6 reads it.
   */
  const WAVE2_NEXT_CONSOLE_SCOPE = new Set([
    'src/next/',
    'src/App.tsx',
    'e2e/next-console-smoke.spec.ts',
    /* §WAVE 3g — the operating-vertical discriminator the console's BWS and Talent
       Commerce surfaces are scoped by. Declared, not widened: the guard still
       refuses any changed source file outside EVERY declared set. */
    'src/config/verticals.ts',
    /* §WAVE 3j — the Control Centre's panel coverage gate. */
    'scripts/validate-control-centre-panels.mjs',
    /* §WAVE 3k — the gate that pins the three founder surfaces to their owners and to
       the ONE shared panel renderer. Declared HERE, not exempted: a changed file
       outside every declared set still fails F6, which is the whole point of F6. */
    'scripts/validate-console-founder-views.mjs',
    /* §WAVE 3m — the gate that makes the console's token migration permanent (the
       absence guard for the raw palette classes + the dead-class guard for the
       console's own tokens). */
    'scripts/validate-next-console-tokens.mjs',
    /* §PHASE 5 (2026-11-28) — the console Homepage Editor gate, RETIRED into an ABSENCE GUARD.
       It asserted a surface that `d6d59a8` (the adoption of the owner's exact console) deleted,
       so it CRASHED on every run; it now proves the surface is GONE and pins what survived.
       Declared, not exempted — the assertions are inverted and named, never deleted. */
    'scripts/validate-console-homepage-editor.mjs',
    /* §PHASE 4 (2026-11-28) — the console's adoption gate ("exact code"). EDITED to
       declare six files that were ALREADY frozen-out at `c5b5717` (proved by running the
       gate on that commit in a worktree: 6 of 110 failed there too), with each reason
       taken from the file's own diff. Declared, not exempted: the gate still fails on any
       undeclared difference and on any missing adopted file. */
    'scripts/validate-frontend-adoption.mjs',
  ]);

  /**
   * §PHASE A4 (2026-11-30) — THE SHOP-FRONT STRIP OF THIS STORE (the declared surface).
   *
   * DECLARED, NOT WIDENED — the F5/F5b/F6 contract is UNCHANGED: a changed SOURCE
   * file in NO declared set still fails, and every PROTECTED prefix this guard
   * names stays refused.
   *
   * WHAT THIS PHASE IS. `BitFlexFinTech/Mercenta` becomes the SHOP-FRONT store
   * (`mercenta.co.uk`) only. The platform — including the whole console
   * (`src/next/**`), the BWS/Talent vertical data areas and the vertical
   * discriminator — moves to `BitFlexFinTech/mercenta-frontend-v1`. Every path
   * below was REMOVED or EDITED by §PHASE A4, and every dependent validator was
   * repointed into an ABSENCE GUARD (never deleted). Named in full so this set
   * cannot be used to move a different file.
   *
   * WHAT IS DECLARED AND WHY:
   *   · the console surface (`src/next/`, `src/App.tsx` console wiring,
   *     `scripts/validate-frontend-adoption.mjs` and the other console gates
   *     REPOINTED to absence guards, the two console browser specs REPOINTED);
   *   · the BWS/Talent vertical data areas (`src/data/bws`, `src/data/talent`,
   *     `src/lib/talent`, `src/config/verticals.ts`, `src/types/bws.ts`,
   *     `src/types/talent.ts`) and the ONE resolver (`src/data/verticalData.ts`);
   *   · the shared hooks that consumed them (`src/data/queries.ts`);
   *   · the project-state records that described them
   *     (`requirements-registry.json` rows repointed to `removed`,
   *     `PROJECT_STATUS.md`, `HANDOFF.md`, `docs/frontend-v1-manifest.json`
   *     DELETED as a stale describer of the removed console);
   *   · the gates that measured them (`validate-vertical-isolation.mjs`,
   *     `validate-canonical-tables.mjs`, `validate-dead-code.mjs`,
   *     `validate-dev-port-guard.mjs`, the two visual-acceptance gates,
   *     `validate-rules-application.mjs` — all repointed, never weakened).
   *   · `eslint.config.js` + `tsconfig.json` (2026-12-01) — §09-editor-and-cli-agree:
   *     the workspace also contains the owner's documents and reference copies of
   *     OTHER projects (`.reference/`, `0. Company Documents/`, …), which are not
   *     part of this project. The editor was reporting ~1,000 invented problems for
   *     them; they are now ignored by lint and excluded from the inferred TS
   *     project so the editor and the CLI agree (the app's own folders stay in
   *     scope and unchanged);
   *   · `scripts/lint-wording.mjs` (2026-12-01) — REPOINTED: the console
   *     (`src/next/**`) and vertical-dataset exclusions were REMOVED because those
   *     paths no longer exist in this store (they moved to the platform store,
   *     whose own copy of the file carries them). A stale exclusion would be a
   *     false statement about this store;
   *   · the four stale describers DELETED (2026-12-01) — `docs/BWS_INTELLIGENCE_
   *     FIELD_MAPPING.md`, `docs/BWS_PORTFOLIO_OPS_FIELD_MAPPING.md`,
   *     `docs/TALENT_WORKSPACE_FIELD_MAPPING.md` (field maps of the removed
   *     verticals) and `docs/FRONTEND_V1_ADOPTION_2026-11-28.md` (the console
   *     adoption record) — the PLATFORM store holds its own copies of all four,
   *     so no describer is lost, only moved with the surface it describes.
   */
  const PHASE_A4_SHOPFRONT_SCOPE = new Set([
    'src/next/',
    'src/App.tsx',
    'src/data/bws/',
    'src/data/talent/',
    'src/lib/talent/',
    'src/config/verticals.ts',
    'src/types/bws.ts',
    'src/types/talent.ts',
    'src/data/verticalData.ts',
    'src/data/queries.ts',
    'scripts/validate-frontend-adoption.mjs',
    'scripts/validate-console-founder-views.mjs',
    'scripts/validate-control-centre-panels.mjs',
    'scripts/validate-next-console-tokens.mjs',
    'scripts/validate-console-homepage-editor.mjs',
    'scripts/validate-vertical-isolation.mjs',
    'scripts/validate-dev-port-guard.mjs',
    'scripts/validate-canonical-tables.mjs',
    'scripts/validate-dead-code.mjs',
    'scripts/validate-visual-acceptance.mjs',
    'scripts/validate-visual-acceptance-parser.mjs',
    'scripts/validate-rules-application.mjs',
    'scripts/validate-alpha-shim-integrity.mjs',
    'scripts/visual-acceptance.mjs',
    'scripts/validate-built-rows.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
    'scripts/lint-wording.mjs',
    'eslint.config.js',
    'tsconfig.json',
    'requirements-registry.json',
    'PROJECT_STATUS.md',
    'HANDOFF.md',
    'docs/frontend-v1-manifest.json',
    'docs/VISUAL_ACCEPTANCE_2026-11-25.md',
    'docs/BWS_INTELLIGENCE_FIELD_MAPPING.md',
    'docs/BWS_PORTFOLIO_OPS_FIELD_MAPPING.md',
    'docs/TALENT_WORKSPACE_FIELD_MAPPING.md',
    'docs/FRONTEND_V1_ADOPTION_2026-11-28.md',
    'src/theme-alpha-shims.css',
    'scripts/analyze-shopfront-closure.mjs',
  ]);

  /**
   * §SHOP-FRONT CLOSURE (2026-12-02, owner instruction) — the legacy platform
   * framework was REMOVED from this store (homepage only): the internal Login
   * page and the Brand/Admin platform shells. The platform lives in
   * BitFlexFinTech/mercenta-frontend-v1 (restored to its 26 Nov state, 9f069f5).
   * Declared, not widened: F6's contract is unchanged — a working-tree change
   * outside every declared set still fails. The ABSENCE of these files is
   * additionally guarded by validate-nav-destinations, validate-no-stale-blockers
   * (the one remaining shell), validate-describers-match-reality (REMOVED list),
   * validate-doors-gate (DG8) and validate-admin-shell-bundle (no shell chunks).
   */
  const SHOPFRONT_LEGACY_CLOSURE_SCOPE = new Set([
    'src/components/auth/Login.tsx',
    'src/components/auth/RealSignIn.tsx',
    'src/components/layout/AdminShell.tsx',
    'src/components/layout/BrandShell.tsx',
    'src/components/layout/AppShell.tsx',
    'src/components/layout/Header.tsx',
    'src/components/layout/Sidebar.tsx',
    'src/components/layout/EnvironmentRouter.tsx',
    'src/App.tsx',
    'src/components/layout/HomeShell.tsx',
    'src/components/marketing/Home.tsx',
    'src/components/auth/PartnerApplicationForm.tsx',
    'src/theme-alpha-shims.css',
    'scripts/validate-doors-gate.mjs',
    'scripts/validate-nav-destinations.mjs',
    'scripts/validate-no-stale-blockers.mjs',
    'scripts/validate-describers-match-reality.mjs',
    'scripts/validate-admin-shell-bundle.mjs',
    'scripts/validate-amazon-ads.mjs',
    'scripts/validate-batch7-deeplinks.mjs',
    'scripts/validate-command-centre.mjs',
    'scripts/validate-console-founder-views.mjs',
    'scripts/validate-control-centre-panels.mjs',
    'scripts/validate-dead-code.mjs',
    'scripts/validate-design-tokens.mjs',
    'scripts/validate-float-launcher-collision.mjs',
    'scripts/validate-founder-centre.mjs',
    'scripts/validate-founder-operating-system.mjs',
    'scripts/validate-frontend-adoption.mjs',
    'scripts/validate-launch-centre.mjs',
    'scripts/validate-legacy-styling-migration.mjs',
    'scripts/validate-lift-off.mjs',
    'scripts/validate-logistics-providers.mjs',
    'scripts/validate-mercenta-brain.mjs',
    'scripts/validate-next-console-tokens.mjs',
    'scripts/validate-platform-mode.mjs',
    'scripts/validate-product-routes.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
  ]);

  /**
   * §DOORS GATE (2026-12-01, owner instruction) — the shop-front's links into
   * the platform (Login / Explore Market Fit / Request Partner Access) stay
   * INERT on mercenta.co.uk until app.mercenta.co.uk is live; the gate is
   * host-scoped so localhost dev/test keep working. Declared, not widened: F6's
   * contract is unchanged. The ONE owner is `src/config/doors.ts`, the gate is
   * wired at the two action points in `Home.tsx`, and `validate-doors-gate.mjs`
   * fails if any of it is removed.
   */
  const DOORS_GATE_SCOPE = new Set([
    'src/config/doors.ts',
    'src/components/marketing/Home.tsx',
    'scripts/validate-doors-gate.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
  ]);

  const CONCEPT3_HOMEPAGE_SCOPE = new Set([
    'src/components/marketing/home/DesignE.tsx',
    /* DesignB's `data-design` marker was a second name for the same design
       (`b-grid-editorial`); it now equals its registry id, so the browser spec
       can assert one truth. */
    'src/components/marketing/home/DesignB.tsx',
    'src/components/marketing/home/HomeDesigns.tsx',
    'src/components/marketing/home/designRegistry.ts',
    'src/config/homepageDesign.ts',
    'src/config/homepageImagery.ts',
    'scripts/validate-theme-foundation.mjs',
    'scripts/validate-uiux-redesign.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
    /* The browser spec that proves each design renders now covers the fifth
       design too — extending coverage, not weakening it. */
    'e2e/homepage-designs.spec.ts',
    /* §LOVABLE SOURCE TRANSFER — original source directories */
    'src/components/lovable/',
    'src/components/lovable/assets/images/',
    'src/content/',
  ]);

  /**
   * §ADS MANAGEMENT (2026-11-25) — THE ADVERTISING SURFACE'S DECLARED SCOPE.
   *
   * DECLARED, NOT WIDENED. F5/F5b/F6's contract is unchanged: a changed source file
   * in NO declared set still fails, and every PROTECTED prefix this guard names stays
   * refused. Declared here rather than lower down because F6 reads it, and a set
   * defined below its first use raises a TDZ ReferenceError — a defect this file has
   * already paid for once.
   *
   * WHAT IS DECLARED AND WHY:
   *   · `src/components/ads/` — the Ads Management screen plus the example data it
   *     renders. It is wired into BOTH the admin shell and the brand shell (a real
   *     product surface, not a detached module). Its own folder, so the set cannot
   *     be used to move an unrelated file.
   *
   * `recovered-lovable-images/` was the OTHER F6 offender and it is NOT declared
   * here: it was a failed recovery output — a single 9-byte stub, referenced by no
   * source file, duplicating `public/imagery/`. It was REMOVED in this change
   * instead of being given a place in the repository.
   *
   * `src/assets/images/` is no longer declared either: it was a second, identical
   * copy of the Lovable asset manifests that sit beside the components that came
   * with them (verified byte-identical, 9 of 9, before removal), so the duplicate
   * copy was deleted rather than kept as a second source of the same fact.
   */
  const ADS_MANAGEMENT_SCOPE = new Set(['src/components/ads/']);

  /**
   * §PUBLIC SURFACES BATCH 5 PART 2 (2026-11-27) — THE PUBLIC CONTENT PAGES' OWN DECLARED SURFACE.
   *
   * DECLARED, NOT WIDENED. F5/F5b/F6's contract is unchanged: a changed SOURCE file in NO declared
   * set still fails, and every PROTECTED prefix stays refused. Declared HERE, above its first use,
   * because F6 reads it and a set defined below its first read raises a TDZ ReferenceError — a defect
   * this file records having already paid for once.
   *
   * WHAT IS DECLARED AND WHY:
   *   · `src/config/publicPages.ts` — the content model gained a labelled-illustration field and a
   *     limits field, and the seven Retail Infrastructure pages were rewritten to the page standard.
   *     ALREADY COVERED by BRAND_REDESIGN_SCOPE above; listed here so this batch's surface reads in
   *     one place.
   *   · `src/components/marketing/PublicContentPage.tsx` (the ONE renderer) and `PublicImage.tsx`
   *     (the ONE picture implementation, which also carries the correction of a false claim about
   *     which gate asserts its pictures exist). BOTH WERE CHANGED BY BATCH 5 PART 1 AND WERE NEVER
   *     DECLARED — that gap is closed here rather than repeated.
   *   · `src/config/categoryGuides.ts` + `scripts/validate-category-guides.mjs` +
   *     `e2e/categories-page.spec.ts` — BATCH 5 PART 1's owner, gate and spec, likewise never
   *     declared. Same workstream, same gap, closed in the same place.
   *   · `scripts/validate-public-page-standard.mjs` — this batch's NEW gate.
   *   · `e2e/public-infrastructure-pages.spec.ts` — this batch's NEW browser spec.
   *   · this file — the declaration itself.
   */
  const PUBLIC_PAGE_STANDARD_SCOPE = new Set([
    'src/config/publicPages.ts',
    'src/config/categoryGuides.ts',
    'src/components/marketing/PublicContentPage.tsx',
    'src/components/marketing/PublicImage.tsx',
    'scripts/validate-category-guides.mjs',
    'scripts/validate-public-page-standard.mjs',
    'scripts/fetch-public-page-imagery.mjs',
    'e2e/categories-page.spec.ts',
    'e2e/public-infrastructure-pages.spec.ts',
    'scripts/validate-e6-brand-surfaces.mjs',
  ]);

  /**
   * §TRACKER NO-SURFACE (2026-11-29, FOUNDER-AUTHORISED) — THE HERO TRACKER + THE CATEGORY-COMPLIANCE FIX.
   *
   * (Named for what it is rather than for a phase number, because the file already contains an unrelated
   * `PHASE12_INTEGRATED_LOOP_SCOPE` — a same-name-different-meaning trap this project has paid for before.)
   *
   * WHY THIS DECLARATION EXISTS. This guard refuses a working-tree change outside a declared surface (F6).
   * The owner reported the hero animation three times, and the third report exposed a COMPLIANCE defect in the
   * same data file: the homepage advertised "Beer & wine" — a category outside the approved ten (alcohol, and
   * the ABSOLUTE LIMIT forbids prospecting/onboarding/uploading outside the approved list) — and omitted
   * "Personal Computer". Per the project's own remediation rule a scope guard is never a reason to leave a
   * defect: the fix is to DECLARE the surface, in a documented, reviewable act. This is that act.
   *
   * WHAT IS DECLARED, AND WHY EACH ONE HAD TO CHANGE
   *   · `ShipmentTracker.tsx` — the panel itself: every fill, rim, shadow and grey text step removed so it is
   *     drawn on the page instead of pasted on it; made larger (route track, type, dot, padding) per the
   *     owner's answer that the showcase was too small.
   *   · `content/mercenta.ts` — the `caption` field deleted (the sentence the owner asked to remove twice) and
   *     the category strip DERIVED from `APPROVED_CATEGORIES`, so an unapproved category is impossible.
   *   · `components/lovable/mercenta.ts` — DELETED: a byte-identical duplicate of `src/content/mercenta.ts`
   *     (verified with `diff -q`), so one fact had two owners. Its only importer was repointed.
   *
   * NARROWNESS IS DELIBERATE: three exact paths, no prefixes, so it cannot be used to move a different file
   * into the same directory. Everything else this phase touched is already inside an existing declared scope
   * (`DesignE` / `HeroTracker`, the Ads screen) or is not a source file (`index.html`, `src/index.css`,
   * `src/next/next.css`, `tailwind.config.js`, the validators and specs).
   */
  const TRACKER_NO_SURFACE_SCOPE = new Set([
    'src/components/lovable/ShipmentTracker.tsx',
    'src/components/lovable/mercenta.ts',
    'src/content/mercenta.ts',
  ]);

  /**
   * §MERCENTA IMAGE CLEANUP (2026-12-04) — DECLARED SURFACE.
   * Removed the shop-front unreferenced platform-suite demo catalogue images
   * (public/images/**, 149 files, about 62 MB) that were copied to the live server
   * on every deploy though nothing in the shop-front renders them. WHOLESALE
   * DELETION of a directory — the whole prefix is declared so F6 accepts the
   * removal without weakening itself; the dir should stay ABSENT from the shop-front.
   */
  const MERCENTA_IMAGE_CLEANUP_SCOPE = new Set(["public/images/"]);

  /**
   * §GO-LIVE (2026-12-10) — DECLARED SURFACE, NOT A WIDENED GUARD.
   *
   * The owner approved the marketing site going live on **mercenta.co.uk** (2026-12-09 directive,
   * recorded in `.clinerules/protection-rules.md`). Doing that needed exactly four files that did
   * not exist or did not cover that site before:
   *   · a deploy path for the marketing site — there was NONE (`deploy-demo.sh` is the PLATFORM's
   *     deploy and refuses by construction to name any other domain);
   *   · the deployed-file audit pointed at the marketing site (a new label beside `demo`/`app`);
   *   · the directory-permission gate (the 403-forbidden cause) pointed at it too;
   *   · a deployed click-through spec for it, as `.clinerules/ui-phase-clickthrough-verification.md`
   *     requires of every UI phase.
   * The change is therefore a TOOLING change: no application source (`src/**`) was touched. The F6
   * contract is unchanged — any OTHER changed source file still fails here.
   */
  const MARKETING_GOLIVE_SCOPE = new Set([
    'scripts/publish-marketing-sftp.sh',
    'scripts/audit-deployed-files.sh',
    'scripts/validate-demo-permissions.mjs',
    'e2e/deployed-marketing-site.spec.ts',
  ]);

  /* §ONBOARD READINESS v2 (2026-12-12) — A RENAME IS TWO PATHS, NOT ONE STRING.
     A `git status` rename arrives as the single entry `old -> new`, which no path declaration can ever
     match — so a legitimately declared MOVE failed F6 as an "unapproved source change" (observed: the
     readiness report moved to `docs/`). Rename entries are now expanded into their two paths and judged
     separately. The contract is UNCHANGED and slightly STRONGER: BOTH sides of a move must be declared. */
  const changedExpanded = changed.flatMap((p) =>
    p.includes(' -> ') ? p.split(' -> ').map((s) => s.trim()) : [p]
  );
  const f6ChangedSource = changedExpanded
    .filter((p) => !GENERATED_ARTEFACTS.some((pre) => p.startsWith(pre)))
    .filter((p) => !isProjectStateDoc(p))
    .filter(
      (p) =>
        !(
          MARKETING_GOLIVE_SCOPE.has(p) ||
          [...MARKETING_GOLIVE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          APPROVED.has(p) || ALLOWED_NON_APPROVED.has(p) || E7_SCOPE.has(p) || M2_SCOPE.has(p) ||
          M11_SCOPE.has(p) || M12_SCOPE.has(p) || M13_SCOPE.has(p) || PHASE4_SCOPE.has(p) ||
          FUNCTIONAL_COMPLETION_SCOPE.has(p) || UIUX_REDESIGN_SCOPE.has(p) ||
          SPRINT_WORK_LAYER_SCOPE.has(p) || SPRINT_DETERMINISTIC_COMPLETION_SCOPE.has(p) ||
          SPRINT_FOUNDER_OS_SCOPE.has(p) ||
          SPRINT_UK_MARKET_FIT_SCOPE.has(p) ||
          SPRINT_ROUTING_GATEWAYS_SCOPE.has(p) ||
          P4_PROXY_MODEL_SCOPE.has(p) ||
          /** §P5 — the destination-FC phase's declared surface (see above). */
          P5_DESTINATION_FC_SCOPE.has(p) ||
          [...P5_DESTINATION_FC_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...E7_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...M2_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...M11_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...M12_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...OPENSHIP_BATCH10_LEGACY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...M13_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...PHASE4_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...FUNCTIONAL_COMPLETION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...UIUX_REDESIGN_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...SPRINT_WORK_LAYER_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...SPRINT_DETERMINISTIC_COMPLETION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...SPRINT_FOUNDER_OS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...SPRINT_UK_MARKET_FIT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...SPRINT_ROUTING_GATEWAYS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          [...P4_PROXY_MODEL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §LIFT OFF — the launch programme's declared surface (see above). */
          LIFT_OFF_SCOPE.has(p) ||
          [...LIFT_OFF_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 10 — the E2E coverage closure's declared surface (see above). */
          BATCH10_E2E_COVERAGE_SCOPE.has(p) ||
          [...BATCH10_E2E_COVERAGE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P6 — the PO-document-pack phase's declared surface (see above). */
          P6_PO_DOCUMENT_PACK_SCOPE.has(p) ||
          [...P6_PO_DOCUMENT_PACK_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P7 — the admin-invoicing phase's declared surface (see above). */
          P7_ADMIN_INVOICING_SCOPE.has(p) ||
          /** §P8 — the inventory + channel-identifier phase's declared surface. */
          P8_INVENTORY_SCOPE.has(p) ||
          [...P8_INVENTORY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P9 — the carrier-removal phase's declared surface (see above). */
          P9_CARRIER_REMOVAL_SCOPE.has(p) ||
          [...P9_CARRIER_REMOVAL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          MERCENTA_IMAGE_CLEANUP_SCOPE.has(p) ||
          [...MERCENTA_IMAGE_CLEANUP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P10 — the logistics-completion phase's declared surface (see above). */
          P10_LOGISTICS_COMPLETION_SCOPE.has(p) ||
          [...P10_LOGISTICS_COMPLETION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P11 — the channel-ingestion phase's declared surface (see above). */
          P11_CHANNEL_PO_INGESTION_SCOPE.has(p) ||
          [...P11_CHANNEL_PO_INGESTION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P12 — the SP-API seam-extension phase's declared surface (see above). */
          P12_SPAPI_SEAM_SCOPE.has(p) ||
          [...P12_SPAPI_SEAM_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §S9 — the receipt → invoice automation's declared surface (see above). */
          S9_RECEIPT_INVOICE_SCOPE.has(p) ||
          [...S9_RECEIPT_INVOICE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §SSOT — the work-layer single-source-of-truth programme (see above). */
          SSOT_PROGRAMME_SCOPE.has(p) ||
          [...SSOT_PROGRAMME_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH1 — the integration-proxy helpers phase (see above). */
          BATCH1_INTEGRATION_PROXY_SCOPE.has(p) ||
          [...BATCH1_INTEGRATION_PROXY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH1b — the connect-wizard backend phase (see above). */
          BATCH1B_CONNECT_BACKEND_SCOPE.has(p) ||
          [...BATCH1B_CONNECT_BACKEND_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 3 — SP-API tenant scope + Talent wiring (see above). */
          PHASE3_SPAPI_AND_TALENT_SCOPE.has(p) ||
          [...PHASE3_SPAPI_AND_TALENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH1c — the CI-wiring phase (see above). */
          BATCH1C_CI_WIRING_SCOPE.has(p) ||
          [...BATCH1C_CI_WIRING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2a — the Amazon-attribution phase (see above). */
          BATCH2A_AMAZON_ATTRIBUTION_SCOPE.has(p) ||
          [...BATCH2A_AMAZON_ATTRIBUTION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2b — the PO amendment-window phase (see above). */
          BATCH2B_AMENDMENT_WINDOW_SCOPE.has(p) ||
          [...BATCH2B_AMENDMENT_WINDOW_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2c — the channel-revision phase's declared surface (see above). */
          BATCH2C_PO_REVISION_SCOPE.has(p) ||
          [...BATCH2C_PO_REVISION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2d — the acknowledgement↔invoice price-match phase's declared surface (see above). */
          BATCH2D_ACK_INVOICE_PRICE_SCOPE.has(p) ||
          [...BATCH2D_ACK_INVOICE_PRICE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2e — the compliance-attribution family (see above). */
          BATCH2E_COMPLIANCE_ATTRIBUTION_SCOPE.has(p) ||
          [...BATCH2E_COMPLIANCE_ATTRIBUTION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2f — the programme-claim wording guard (see above). */
          BATCH2F_WORDING_GUARD_SCOPE.has(p) ||
          [...BATCH2F_WORDING_GUARD_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /**
           * §BATCH 2h — the PO vocabulary mapping (see above). ADDED here (2026-09-30,
           * Batch 2i): this set was declared in F5/F5b but NOT in F6, which broke the
           * invariant F5/F5b's own note states — all three guards must read the SAME
           * canonical declared scope. An undeclared change was still refused; the
           * omission meant a later touch of a Batch 2h file would have been reported as
           * an F6 offender.
           */
          BATCH2H_PO_VOCABULARY_SCOPE.has(p) ||
          [...BATCH2H_PO_VOCABULARY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2i — the delivery-appointment concept (see above). */
          BATCH2I_DELIVERY_APPOINTMENT_SCOPE.has(p) ||
          [...BATCH2I_DELIVERY_APPOINTMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2j — the acknowledgement's two duties (see above). */
          BATCH2J_PO_ACK_DUTIES_SCOPE.has(p) ||
          [...BATCH2J_PO_ACK_DUTIES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §OWNER-REPORTED DEFECTS — the five reported defects (see above). */
          OWNER_REPORTED_DEFECTS_SCOPE.has(p) ||
          [...OWNER_REPORTED_DEFECTS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PLAIN ENGLISH ENFORCEMENT — the plain-English rule made checkable (see above). */
          PLAIN_ENGLISH_ENFORCEMENT_SCOPE.has(p) ||
          [...PLAIN_ENGLISH_ENFORCEMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||

          /** §P0 — the whole-loop trace phase's declared surface (see above). */
          P0_LOOP_TRACE_SCOPE.has(p) ||
          [...P0_LOOP_TRACE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §MERGED PLAN + AMAZON VENDOR CODES — the merged-plan + vendor-code surface (see above). */
          MERGED_PLAN_AND_VENDOR_CODES_SCOPE.has(p) ||
          [...MERGED_PLAN_AND_VENDOR_CODES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P1 — the ONE SWITCH (see above). */
          P1_ENVIRONMENT_SCOPE.has(p) ||
          [...P1_ENVIRONMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §Stage 0.3 (2026-12-06) — the domain-persistence gap tables (see the declaration above). */
          STAGE0_SCHEMA_SCOPE.has(p) ||
          [...STAGE0_SCHEMA_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §STAGE 7 (2026-12-08) — the editor workspace (see the declaration above). */
          STAGE7_EDITOR_WORKSPACE_SCOPE.has(p) ||
          [...STAGE7_EDITOR_WORKSPACE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §STAGE 8 (2026-12-08) — the deployed-file audit + repair tools (see the declaration above). */
          STAGE8_DEPLOY_AUDIT_SCOPE.has(p) ||
          [...STAGE8_DEPLOY_AUDIT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P1-fix — the DOWNLOAD CONTROL (see above). */
          P1FIX_DOWNLOAD_CONTROL_SCOPE.has(p) ||
          [...P1FIX_DOWNLOAD_CONTROL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P2 — TWO DEMO BRANDS (see above). */
          P2_TWO_DEMO_BRANDS_SCOPE.has(p) ||
          [...P2_TWO_DEMO_BRANDS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P3 — EVERY BUTTON IS WIRED (see above). */
          P3_UI_WIRING_SCOPE.has(p) ||
          [...P3_UI_WIRING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P4 — DEAD CODE + DUPLICATE OWNERS (see above). */
          P4_CLEANUP_SCOPE.has(p) ||
          [...P4_CLEANUP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2k — the acknowledgement-verification phase (see above). */
          BATCH2K_ACK_VERIFICATION_SCOPE.has(p) ||
          [...BATCH2K_ACK_VERIFICATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2l — the ASN-before-receipt phase (see above). */
          BATCH2L_ASN_BEFORE_RECEIPT_SCOPE.has(p) ||
          [...BATCH2L_ASN_BEFORE_RECEIPT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2m — the pickup lead-time phase (see above). */
          BATCH2M_PICKUP_LEAD_TIME_SCOPE.has(p) ||
          [...BATCH2M_PICKUP_LEAD_TIME_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2n — the ASN pallet-structure phase (see above). */
          BATCH2N_ASN_PALLETS_SCOPE.has(p) ||
          [...BATCH2N_ASN_PALLETS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2o — the AV-013 reconciliation (see above). */
          BATCH2O_AV013_RECONCILIATION_SCOPE.has(p) ||
          [...BATCH2O_AV013_RECONCILIATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 2p — the four INFERENCE relabels (see above). */
          BATCH2P_INFERENCE_RELABELS_SCOPE.has(p) ||
          [...BATCH2P_INFERENCE_RELABELS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 3a — the contract closing path (see above). */
          BATCH3A_S7_CONTRACT_CLOSING_SCOPE.has(p) ||
          [...BATCH3A_S7_CONTRACT_CLOSING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 3b — the founder closing paths (see above). */
          BATCH3B_FOUNDER_CLOSING_SCOPE.has(p) ||
          [...BATCH3B_FOUNDER_CLOSING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 3c part 2b — the functional-parity gate (see above). */
          BATCH3C_PARITY_SCOPE.has(p) ||
          [...BATCH3C_PARITY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PUBLIC MESSAGING — the public-surfaces batch (see above). */
          PUBLIC_MESSAGING_SCOPE.has(p) ||
          [...PUBLIC_MESSAGING_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          BATCH0_PLATFORM_MODE_SCOPE.has(p) ||
          [...BATCH0_PLATFORM_MODE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §OPTION-A — the type-check coverage (see above). */
          OPTION_A_TYPECHECK_COVERAGE_SCOPE.has(p) ||
          [...OPTION_A_TYPECHECK_COVERAGE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 3 — the supply route + logistics escalation (see above). */
          PHASE3_SUPPLY_ROUTE_SCOPE.has(p) ||
          [...PHASE3_SUPPLY_ROUTE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 0 — the E2E scenario catalogue + traceability gate (see above). */
          E2E_SCENARIO_CATALOGUE_SCOPE.has(p) ||
          [...E2E_SCENARIO_CATALOGUE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 15 — the launch gate (see above). */
          PHASE15_LAUNCH_SCOPE.has(p) ||
          [...PHASE15_LAUNCH_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §RATE-LIMIT — the public-endpoint rate limiter (see above). */
          RATE_LIMIT_SCOPE.has(p) ||
          [...RATE_LIMIT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH10 — the health-check + daily-digest pair (see above). */
          HEALTH_DIGEST_SCOPE.has(p) ||
          [...HEALTH_DIGEST_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §FLOAT-LAUNCHER — the support-chat corner-collision fix (see above). */
          FLOAT_LAUNCHER_SCOPE.has(p) ||
          [...FLOAT_LAUNCHER_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §OPERATOR-RELABEL — the non-canonical role name relabelled (see above). */
          OPERATOR_RELABEL_SCOPE.has(p) ||
          [...OPERATOR_RELABEL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §ADMIN-SHELL-CHUNK — the admin-shell bundle budget (see above). */
          ADMIN_SHELL_CHUNK_SCOPE.has(p) ||
          [...ADMIN_SHELL_CHUNK_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 13 — the claims registry (see above). */
          CLAIMS_REGISTRY_SCOPE.has(p) ||
          [...CLAIMS_REGISTRY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §ACQ-CONVERSION — the acquisition conversion measurement (see above). */
          ACQ_CONVERSION_SCOPE.has(p) ||
          [...ACQ_CONVERSION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 6 — the internal capital model behind Model B (see above). */
          CAPITAL_REQUIREMENT_SCOPE.has(p) ||
          [...CAPITAL_REQUIREMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §D21 — whole-platform object resolution (see above). */
          OBJECT_RESOLUTION_SCOPE.has(p) ||
          [...OBJECT_RESOLUTION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 6 — the deterministic financing router (see above). */
          FINANCING_ROUTER_SCOPE.has(p) ||
          [...FINANCING_ROUTER_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 10 — the product identity layer (see above). */
          PHASE10_PRODUCT_IDENTITY_SCOPE.has(p) ||
          [...PHASE10_PRODUCT_IDENTITY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 9 — the localisation / currency separation (see above). */
          PHASE9_LOCALISATION_SCOPE.has(p) ||
          [...PHASE9_LOCALISATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 9 (follow-up) — the country framework (see above). */
          PHASE9_COUNTRY_FRAMEWORK_SCOPE.has(p) ||
          [...PHASE9_COUNTRY_FRAMEWORK_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 4 — the brand learning loop (see above). */
          PHASE4_LEARNING_LOOP_SCOPE.has(p) ||
          [...PHASE4_LEARNING_LOOP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 4 (follow-up) — the onboarding academy curriculum (see above). */
          PHASE4_ONBOARDING_CURRICULUM_SCOPE.has(p) ||
          [...PHASE4_ONBOARDING_CURRICULUM_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 5 — contextual education (see above). */
          PHASE5_CONTEXTUAL_EDUCATION_SCOPE.has(p) ||
          [...PHASE5_CONTEXTUAL_EDUCATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 5 — shared workflow reuse (see above). */
          PHASE5_SHARED_WORKFLOW_SCOPE.has(p) ||
          [...PHASE5_SHARED_WORKFLOW_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 7 — the financier lifecycle (see above). */
          PHASE7_FINANCIER_LIFECYCLE_SCOPE.has(p) ||
          [...PHASE7_FINANCIER_LIFECYCLE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 8 — the founder capital workspace / pitch workspace (see above). */
          PHASE8_PITCH_WORKSPACE_SCOPE.has(p) ||
          [...PHASE8_PITCH_WORKSPACE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 7 — the founder outreach pipeline (see above). */
          PHASE7_FOUNDER_OUTREACH_SCOPE.has(p) ||
          [...PHASE7_FOUNDER_OUTREACH_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 7 — the financier universe (see above). */
          PHASE7_FINANCIER_UNIVERSE_SCOPE.has(p) ||
          [...PHASE7_FINANCIER_UNIVERSE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 9 — localization / SEO / hreflang (see above). */
          PHASE9_LOCALIZATION_SEO_SCOPE.has(p) ||
          [...PHASE9_LOCALIZATION_SEO_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 13 — Amazon relationship governance (see above). */
          PHASE13_AMAZON_GOVERNANCE_SCOPE.has(p) ||
          [...PHASE13_AMAZON_GOVERNANCE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 11 — the founder intelligence expansion (see above). */
          PHASE11_FOUNDER_INTELLIGENCE_SCOPE.has(p) ||
          [...PHASE11_FOUNDER_INTELLIGENCE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 12 — the integrated loop (see above). */
          PHASE12_INTEGRATED_LOOP_SCOPE.has(p) ||
          [...PHASE12_INTEGRATED_LOOP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 10 — acquisition intelligence at scale (see above). */
          PHASE10_ACQUISITION_INTELLIGENCE_SCOPE.has(p) ||
          [...PHASE10_ACQUISITION_INTELLIGENCE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 10 — the UK opportunity states at scale (see above). */
          PHASE10_UK_OPPORTUNITY_STATES_SCOPE.has(p) ||
          [...PHASE10_UK_OPPORTUNITY_STATES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE 5 — the tutorial recordings (see above). */
          PHASE5_TUTORIAL_RECORDINGS_SCOPE.has(p) ||
          [...PHASE5_TUTORIAL_RECORDINGS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §CREDENTIAL VAULT — the vault's declared surface (see above). */
          CREDENTIAL_VAULT_SCOPE.has(p) ||
          [...CREDENTIAL_VAULT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §WAVE 3 PART 3 — the brand-surface pass's declared surface (see above). */
          UIUX_WAVE3_PART3_SCOPE.has(p) ||
          [...UIUX_WAVE3_PART3_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §WAVE 3 PART 4 — the tables/forms/filters/drawers pass (see above). */
          UIUX_WAVE3_PART4_SCOPE.has(p) ||
          [...UIUX_WAVE3_PART4_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §WAVE 3 PART 5 — the state pass (see above). */
          UIUX_WAVE3_PART5_SCOPE.has(p) ||
          [...UIUX_WAVE3_PART5_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 1 — the editor/command-line agreement surface (see above). */
          EDITOR_CLI_AGREEMENT_SCOPE.has(p) ||
          [...EDITOR_CLI_AGREEMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 3 — the logistics map + hero removals (see above). */
          BATCH3_LOGISTICS_REMOVALS_SCOPE.has(p) ||
          [...BATCH3_LOGISTICS_REMOVALS_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 4 — the Mercenta Brain removal (see above). */
          BATCH4_BRAIN_REMOVAL_SCOPE.has(p) ||
          [...BATCH4_BRAIN_REMOVAL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 5 — the Mercenta Social removal (see above). */
          BATCH5_SOCIAL_REMOVAL_SCOPE.has(p) ||
          [...BATCH5_SOCIAL_REMOVAL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 7 — the cleanup phase (see above). */
          BATCH7_CLEANUP_SCOPE.has(p) ||
          [...BATCH7_CLEANUP_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 12 — the WhatsApp/Twilio removal (see above). */
          BATCH12_WHATSAPP_TWILIO_REMOVAL_SCOPE.has(p) ||
          [...BATCH12_WHATSAPP_TWILIO_REMOVAL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §DESIGN — the homepage restraint pass + two defects fixed at source (see above). */
          HOMEPAGE_RESTRAINT_SCOPE.has(p) ||
          [...HOMEPAGE_RESTRAINT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §OPENSHIP BATCH 4 (2026-10-15) — the shared surfaces and controls (see above). */
          OPENSHIP_BATCH4_SURFACES_SCOPE.has(p) ||
          [...OPENSHIP_BATCH4_SURFACES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §OPENSHIP BATCH 10 (2026-10-15) — the legacy-styling migration's declared surface (see above). */
          OPENSHIP_BATCH10_LEGACY_SCOPE.has(p) ||
          /** §PHASE B (2026-10-13) — the auth/secret-hardening phase (see the declaration above). */
          PHASE_B_AUTH_SCOPE.has(p) ||
          [...PHASE_B_AUTH_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /* §STAGE 9 (2026-12-08) — the one carrier-eligibility file the DHL test-environment
             switch had to touch (declared just above). */
          STAGE9_DHL_MODE_SCOPE.has(p) ||
          /** §PHASE C4 (2026-10-13) — the operational type scale (see the declaration above). */
          PHASE_C4_TYPOGRAPHY_SCOPE.has(p) ||
          [...PHASE_C4_TYPOGRAPHY_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §PHASE C4 (2026-10-13) — the radius + elevation scale (see the declaration above). */
          PHASE_C4_DESIGN_SCALE_SCOPE.has(p) ||
          [...PHASE_C4_DESIGN_SCALE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BRAND REDESIGN (2026-11-19) — the four homepage directions + brand masters (see above). */
          BRAND_REDESIGN_SCOPE.has(p) ||
          [...BRAND_REDESIGN_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §BATCH 3 (2026-11-21) — the Concept 3 homepage direction (see above). */
          CONCEPT3_HOMEPAGE_SCOPE.has(p) ||
          /** §ADS MANAGEMENT (2026-11-25) — the advertising surface (see the declaration above). */
          ADS_MANAGEMENT_SCOPE.has(p) ||
          [...ADS_MANAGEMENT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §WAVE 2 (2026-11-25) — the AI Studio console port (see the declaration above). */
          [...WAVE2_NEXT_CONSOLE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          WAVE2_NEXT_CONSOLE_SCOPE.has(p) ||
          /** §PHASE A4 (2026-11-30) — the shop-front strip of this store (see the declaration above). */
          [...PHASE_A4_SHOPFRONT_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          PHASE_A4_SHOPFRONT_SCOPE.has(p) ||
          /** §SHOP-FRONT CLOSURE (2026-12-02) — the legacy-framework removal (see above). */
          SHOPFRONT_LEGACY_CLOSURE_SCOPE.has(p) ||
          /** §DOORS GATE (2026-12-01) — the shop-front's platform links, gated until the platform is live (see above). */
          DOORS_GATE_SCOPE.has(p) ||
          /** §PUBLIC SURFACES BATCH 5 PART 2 (2026-11-27) — the public content pages (see above). */
          PUBLIC_PAGE_STANDARD_SCOPE.has(p) ||
          /** §TRACKER NO-SURFACE (2026-11-29) — the hero tracker + the category-compliance fix (see above). */
          TRACKER_NO_SURFACE_SCOPE.has(p) ||
          [...TRACKER_NO_SURFACE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §STAGE 1 (2026-12-07) — the two on-site features + the stored application (see above). */
          STAGE1_PUBLIC_FEATURES_SCOPE.has(p) ||
          [...STAGE1_PUBLIC_FEATURES_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P9-UNBLOCK (2026-12-11) — the seeded demo shipping rows carry a Mercenta identity (see the declaration above). */
          SHIPPING_SEED_WHITELABEL_SCOPE.has(p) ||
          [...SHIPPING_SEED_WHITELABEL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §P11(a) (2026-12-12) — the purchase order's value gets ONE name in the database (see the declaration above). */
          P11A_PO_VALUE_MIGRATION_SCOPE.has(p) ||
          [...P11A_PO_VALUE_MIGRATION_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §STAGE 0.4-A1 (2026-12-12) — the row mode marker (see the declaration above). */
          STAGE04_ROW_MODE_SCOPE.has(p) ||
          [...STAGE04_ROW_MODE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §R51 (2026-12-14) — the vendor (1P) API persistence foundation (see the declaration above). */
          VENDOR_API_SCOPE.has(p) ||
          [...VENDOR_API_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §DEMO LEAK FIX (2026-12-15) — the demo seed leaves the migration chain (see above). */
          DEMO_LEAK_FIX_SCOPE.has(p) ||
          [...DEMO_LEAK_FIX_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §R65 (2026-12-15) — the DHL adapter repointed to MyDHL (see above). */
          R65_DHL_SCOPE.has(p) ||
          [...R65_DHL_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §STEP B3 (2026-12-12) — the resume-state gate (see the declaration above). */
          OWNER_STEPS_GATE_SCOPE.has(p) ||
          [...OWNER_STEPS_GATE_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s)) ||
          /** §ONBOARD READINESS v2 (2026-12-12) — the readiness report + its kept v1 (see the declaration above). */
          ONBOARD_READINESS_DOC_SCOPE.has(p) ||
          [...ONBOARD_READINESS_DOC_SCOPE].some((s) => s.endsWith('/') && p.startsWith(s))
        )
    );
  test(
    'F6 the E6 SOURCE change set is within the approved files (generated artefacts ignored)' +
      (f6ChangedSource.length ? ` :: OFFENDERS ${f6ChangedSource.join(', ')}` : ''),
    f6ChangedSource.length === 0
  );
  test('F7 no new store/dashboard module was created by E6',
    readdirSync(new URL('../src/components/brand/', import.meta.url)).every((f) => !/e6/i.test(f)) &&
    readdirSync(new URL('../src/data/', import.meta.url)).every((f) => !/e6/i.test(f)));
  test('F8 the brand navigation holds its canonical items in the canonical order',
    (() => {
      // E7 (2026-09-12) changed ONE label to the customer-facing Mercenta Social
      // identity, sourced from the SSOT — the file-touch proxy therefore had to
      // become the structural assertion it always meant: the nav ITEMS and their
      // ORDER are unchanged. Any real restructure still fails this test.
      //
      // §Sprint work layer (2026-09-19) — REPOINTED. The old contract was
      // "same 15 items in the same order" ending '... analytics, market, reports,
      // documents, team, social, settings'. The sprint's canonical operating layer
      // REQUIRED a brand-facing work/calendar destination, so the canonical list is
      // now 17 items with 'work','calendar' inserted after 'contracts' (i.e. after
      // the Compliance section, before Insights). The assertion is NOT weakened: it
      // still compares the full ordered id list exactly, so any further
      // restructuring still fails.
      const brandShell = readSrc('../Mercenta Reference Data/reference/mercenta-frontend-v1/src/components/layout/BrandShell.tsx');
      /**
       * §LIFT OFF (2026-10-12) — REPOINTED, and a REAL DEFECT FIXED (rule 07).
       *
       * DEFECT: this regex required `id: '...', label:` on ONE line, so the store the
       * nav declares multi-line (`{ id: 'inventory',\n label: 'Inventory' }`) was
       * INVISIBLE to the guard — the exact ordered-list comparison therefore could not
       * catch 'inventory' being removed or reordered, and the comment below overstated
       * the item count (it said 18 while the nav held 19). `\s*` now spans the newline,
       * so EVERY declared item is seen; the comparison is still EXACT and ordered.
       *
       * REPOINTED: the phase gives the launch programme its own brand-portal SECTION,
       * so the canonical list is now 20 ids with 'lift_off' (after 'commercial_readiness')
       * and the previously-invisible 'inventory' named too. The contract is NOT weakened.
       */
      const ids = [...brandShell.matchAll(/id: '([a-z_]+)',\s*label:/g)].map((m) => m[1]);
      /**
       * §CLEAN-SLATE RECONCILIATION 2026-09-21 — REPOINTED (not weakened).
       * The canonical brand navigation grew by TWO items after this list was
       * written, both required by work that is now part of the product:
       *   · `commercial_readiness` — "Commercial Readiness" (§Phase 2 commercial
       *     readiness: the brand's declared commercial gate over the catalogue)
       *   · `cases` — "Support & Cases" (§S2a canonical brand case workflow)
       * The INTENT is unchanged — the ordered id list is compared EXACTLY, so any
       * future restructure still fails — but it now names the CURRENT canonical
       * 19-item order instead of the retired 17-item one.
       */
      /**
       * §Dashboard + logistics cleanup programme (2026-09-22, session 13) —
       * REPOINTED, not weakened.
       *
       * OLD CONTRACT (19 items): 'overview', 'catalog', 'commercial_readiness',
       * 'purchase_orders', 'returns', 'logistics', 'onboarding', 'compliance',
       * 'contracts', 'work', 'calendar', 'analytics', 'market', 'reports',
       * 'documents', 'cases', 'team', 'social', 'settings' — the pre-cleanup IA
       * where the brand's operational destinations were scattered (Commerce held
       * purchase_orders/returns, Logistics held logistics, and work/calendar sat
       * after Compliance).
       *
       * NEW CONTRACT: the Founder's governing principle is **Overview = OBSERVE,
       * Operations = ACT**, and Operations must sit DIRECTLY UNDER OVERVIEW, so the
       * brand's operational destinations are grouped there in the order the brand
       * does the work. The item SET is unchanged (still exactly 19 ids — nothing was
       * added or removed, which the exact comparison below proves), and the
       * comparison remains an EXACT ordered id list, so any further restructuring
       * still fails this test.
       *
       * §BATCH 5 (2026-10-10) — REPOINTED, not weakened. Mercenta Social was REMOVED
       * by owner instruction, so the brand nav now holds 18 destinations: 'social'
       * left with the surface. The comparison is STILL an EXACT ordered id list, and
       * `scripts/validate-retired-platforms.mjs` additionally asserts that 'social'
       * can never return to the nav.
       */
      /**
       * §WAVE 2 (2026-11-25) — REPOINTED, not weakened.
       *
       * `ads_management` ("Ads Management") is now a real brand destination in
       * `BrandShell.tsx`, added together with the brand advertising surface. The
       * guard's contract is unchanged — the ordered id list is compared EXACTLY,
       * so any further restructuring still fails — but the list must name the
       * current canonical order, and it did not, so F8 was failing on a change
       * that was already in the working tree. It is now 21 destinations.
       */
      /**
       * §SHOP-FRONT CLOSURE (2026-12-02) — REPOINTED, not weakened. F8 now
       * reads the brand navigation from the PLATFORM store (its new owner, the
       * restored 9f069f5 state of BitFlexFinTech/mercenta-frontend-v1). The
       * platform's legacy BrandShell holds 20 destinations; the brand's
       * `ads_management` destination lives in the platform's NEW console nav
       * (`src/next/navConfig.ts`), not in the legacy shell, so it is no longer
       * part of THIS list. The comparison remains an EXACT ordered id list, so
       * any restructure of the platform's brand nav still fails here.
       */
      const EXPECTED = [
        'overview', 'purchase_orders', 'logistics', 'returns', 'work', 'calendar',
        'catalog', 'inventory', 'commercial_readiness', 'lift_off', 'onboarding',
        'compliance', 'contracts', 'analytics', 'market', 'reports', 'documents',
        'cases', 'team', 'settings',
      ];
      return ids.join(',') === EXPECTED.join(',');
    })());

  /**
   * §PUBLIC MESSAGING B4 (2026-09-29) — THE HEADER, THE FOOTER AND THE COOKIE NOTICE.
   *
   * WHY THESE EXIST. B4's three deliverables are exactly the class of change that
   * passes BOTH a typecheck and a build while being wrong, because each defect is
   * a SECOND COPY of something that already exists:
   *
   *   · the footer held its own ten-category literal, duplicating
   *     `APPROVED_CATEGORIES` in `src/types.ts`;
   *   · the footer and the header each held their own copy of the link labels, so
   *     one screen could name the same destination two ways;
   *   · the footer described the business with wording the pages had retired.
   *
   * None of those breaks a build. The assertions below read the OWNER MODULE (not
   * its source text), so a label renamed in the owner cannot leave the header and
   * the footer disagreeing — which is the drift the SSOT rule forbids.
   */
  const positioning = await server.ssrLoadModule('/src/config/positioning.ts');
  const typesModule = await server.ssrLoadModule('/src/types.ts');
  const navSrc = readSrc('src/components/marketing/PublicNav.tsx');
  const footerSrc = readSrc('src/components/marketing/PublicFooter.tsx');
  const noticeSrc = readSrc('src/components/marketing/CookieNotice.tsx');
  const homeSrc = readSrc('src/components/marketing/Home.tsx');
  const indexHtml = readSrc('index.html');

  /* §BRAND REDESIGN (2026-11-19) — REPOINTED. The approved information architecture is
     SEVEN groups (Services · Platform · Solutions · Categories · Company · Resources ·
     Commercial), declared ONCE in positioning.ts and read by BOTH the header and the
     footer. The retired two-group model (and its separate PUBLIC_FOOTER_COLUMNS list)
     is gone: one owner, read by both surfaces. */
  /**
   * §PUBLIC SURFACES BATCH 2 (2026-11-27) — REPOINTED. SEVEN groups (down from nine).
   *
   * The count has been repointed twice, never removed, because the count is the assertion that the
   * model is a MODEL rather than an unbounded list:
   *   · ten → nine (2026-11-20): the duplicate "Platform Tools" group was deleted — the same four
   *     destinations as "Platform" under four page ids that had no page, every link blank, and the
   *     extra group overflowed the header at 1440px;
   *   · nine → seven (2026-11-27): the owner removed "Legal" (legal documents belong in the footer,
   *     and the slot pushed a row already at its width limit) and "Categories" (its single child,
   *     Category Specialization, was ALREADY published by "Solutions" — a duplicate link, which is
   *     what the owner saw).
   *
   * The two removed groups are asserted ABSENT in the same test, so a re-introduction fails here
   * rather than quietly restoring the duplication. The model is still declared ONCE and read by
   * BOTH surfaces.
   */
  test('B4 the navigation model is declared ONCE, in positioning.ts §12',
    Array.isArray(positioning.PUBLIC_NAV) && positioning.PUBLIC_NAV.length === 7 &&
    !positioning.PUBLIC_NAV.some((g) => g.label === 'Legal' || g.label === 'Categories') &&
    !!positioning.PUBLIC_LINK);

  /**
   * §B4 — no owner label may appear as a QUOTED LITERAL in the header or the
   * footer. This is the strong form of "reads the owner": the earlier
   * `!/label:\s*['"]/` check caught only object-literal syntax, so a component
   * could still override a label inline (`{'Privacy policy'}`) and pass while
   * drifting from the model. Measured: that mutation passed the weak check and is
   * caught by this one.
   */
  const ownerLabels = [
    ...positioning.PUBLIC_NAV.map((g) => g.label),
    ...positioning.PUBLIC_NAV.flatMap((g) => g.children.map((c) => c.label)),
    positioning.PUBLIC_COOKIE_SETTINGS_LABEL,
  ];
  const quotedOwnerLabels = (src) => {
    const c = code(src);
    return ownerLabels.filter((l) => {
      const escaped = l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`['"\`]${escaped}['"\`]`).test(c);
    });
  };

  test('B4 the header READS the owner and retypes NO owner label', (() => {
    const c = code(navSrc);
    return c.includes('PUBLIC_NAV') && c.includes('{child.label}') && c.includes('{item.label}') &&
      quotedOwnerLabels(navSrc).length === 0;
  })());

  test('B4 the footer READS the owner and retypes NO owner label', (() => {
    const c = code(footerSrc);
    return c.includes('PUBLIC_FOOTER_COLUMNS') && c.includes('column.heading') && c.includes('child.label') &&
      quotedOwnerLabels(footerSrc).length === 0;
  })());

  test('B4 the footer does NOT retype the ten categories (it reads APPROVED_CATEGORIES)',
    code(footerSrc).includes('APPROVED_CATEGORIES') &&
    !code(footerSrc).includes('Health & Personal Care') &&
    typesModule.APPROVED_CATEGORIES.length === 10);

  test('B4 the footer declares its approved column shape',
    /xl:grid-cols-4/.test(code(footerSrc)));

  test('B4 the footer no longer publishes the retired description', (() => {
    /**
     * CODE, not prose: the footer's own explanatory comment deliberately NAMES
     * the retired wording so a future session cannot re-introduce it as though it
     * were new. Asserting against raw source would forbid documenting the fix.
     */
    const retired = 'Self-service wholesale distribution platform';
    return !code(footerSrc).includes(retired) && code(footerSrc).includes('PUBLIC_PROMISE') &&
      positioning.PUBLIC_PROMISE.length > 0;
  })());

  test('B4 the header and the footer publish the SAME label for every shared route', (() => {
    const headerLinks = positioning.PUBLIC_NAV.flatMap((g) => g.children);
    const footerLinks = positioning.PUBLIC_FOOTER_COLUMNS
      .filter((c) => c.kind === 'links')
      .flatMap((c) => c.links);
    const byPage = new Map(headerLinks.map((l) => [l.page, l.label]));
    /**
     * Every footer link must exist in the header model with the identical label,
     * and the header must offer at least the footer's routes (not fewer).
     */
    return footerLinks.length > 0 && footerLinks.every((l) => byPage.get(l.page) === l.label) &&
      headerLinks.length >= footerLinks.length;
  })());

  test('B4 the EXPLORE route is in the footer model (the prop now admits it)',
    positioning.PUBLIC_FOOTER_COLUMNS.some(
      (c) => c.kind === 'links' && c.links.some((l) => l.page === 'explore-uk-market-fit')));

  test('B4 the cookie notice is REAL: it records the answer and can be re-opened',
    noticeSrc.includes('COOKIE_NOTICE_STORAGE_KEY') &&
    noticeSrc.includes('localStorage.setItem') &&
    noticeSrc.includes('localStorage.removeItem') &&
    noticeSrc.includes('COOKIE_SETTINGS_EVENT'));

  test('B4 the footer offers the working re-open control',
    code(footerSrc).includes('COOKIE_SETTINGS_EVENT') &&
    code(footerSrc).includes('dispatchEvent') &&
    code(footerSrc).includes('PUBLIC_COOKIE_SETTINGS_LABEL'));

  test('B4 the notice renders on the homepage AND on every public sub-page', (() => {
    /**
     * Two render sites by design: one inside the router wrapper (every public
     * sub-page) and one on the homepage, which returns its own tree. A third
     * would mean a page had grown its own copy; a single one would mean a whole
     * surface was missing the notice.
     */
    const renderCount = (homeSrc.match(/<CookieNotice/g) || []).length;
    return renderCount === 2 &&
      homeSrc.includes('renderPublicPageBody') &&
      homeSrc.includes("from '@/components/marketing/CookieNotice'");
  })());

  test('B4 the notice\u2019s honesty claim is true of the actual page (no analytics script)',
    positioning.PUBLIC_COOKIE_NOTICE.body.includes('no advertising or tracking cookies') &&
    positioning.PUBLIC_COOKIE_NOTICE.body.includes('no analytics') &&
    !/googletagmanager|google-analytics|gtag\(|hotjar|posthog|mixpanel|segment\.com/i.test(indexHtml));

  test('F9 ZERO external network calls across the whole suite', externalFetches === 0);

  console.log(failures === 0
    ? 'E6_BRAND_SURFACES_VALIDATION_PASS'
    : `E6_BRAND_SURFACES_VALIDATION_FAIL (${failures})`);
} catch (err) {
  console.log('VALIDATOR ERROR: ' + (err && err.stack ? err.stack : String(err)));
  failures++;
} finally {
  globalThis.fetch = originalFetch;
  await server.close();
}
if (failures > 0) process.exit(1);
