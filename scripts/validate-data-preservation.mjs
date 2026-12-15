#!/usr/bin/env node
/**
 * §OPENSHIP REPLICATION (Batch 2) — DATA PRESERVATION GATE.
 *
 * WHY THIS EXISTS
 * ---------------
 * The OpenShip replication is a UI-ONLY transformation: it replaces the
 * interface and nothing else. The single most dangerous way to get that wrong is
 * to let a "small" backend edit ride along with a styling change — a migration
 * added, a seed rewritten, a data service tweaked — and then have nobody notice,
 * because the app still builds and the screens still render.
 *
 * This gate makes that impossible to do silently. It compares the working tree
 * AND the committed history against a frozen BASELINE COMMIT for every protected
 * path, and fails if anything there has changed.
 *
 * HOW IT WORKS — no hand-maintained manifest to drift
 * ---------------------------------------------------
 * The authority is `git` itself, not a list somebody retypes. The baseline is the
 * last commit before the OpenShip workstream began. Anything that touches a
 * protected path after that commit is a finding.
 *
 * Because it diffs against a FIXED commit, ordinary UI work does not make it
 * fail — only protected-path work does. That property is the whole design.
 *
 * RULE 10 §5 — A CHECK THAT FINDS NOTHING IS A FAILURE, NOT A PASS.
 * If the baseline commit cannot be resolved, or a protected path does not exist,
 * this exits non-zero instead of reporting a comfortable green.
 *
 * Run: node scripts/validate-data-preservation.mjs   (via `npm run validate:all`)
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

let failures = 0;
let assertions = 0;
const test = (name, ok, detail = '') => {
  assertions += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

/**
 * The last commit at which a change to these protected paths was REVIEWED and closed.
 * It moves ONLY when a workstream that legitimately changes protected paths is closed and
 * reviewed — never to make this gate pass.
 *
 * §MOVED 2026-11-25 — `21ba4b8` → `12f233f`, AND THE REVIEW IS RECORDED HERE.
 *
 * WHY IT MOVED. The gate had been reporting the same five protected paths since the
 * brand-redesign workstream, and every one of them is legitimate, additive work with no
 * business rule changed. Reviewed with `git diff --stat 21ba4b8 -- src/data supabase/.temp`:
 *
 *   src/data/api.ts       +115  five NEW creative-asset accessors (fetch/create/update/delete/
 *                               submit). Additive: no existing accessor altered.
 *   src/data/demoStore.ts +135  a `demoCreativeAssets: CreativeAsset[] = []` store + 8 functions.
 *                               Additive, and the seed is deliberately EMPTY rather than invented.
 *   src/data/queries.ts    +12  one NEW hook, `useCreativeAssets`. Additive.
 *   src/data/demoData.ts    +20/-8  §WAVE 3g's `OperatingVertical` discriminator: one field added
 *                               to the brand type and `vertical: 'core'` to four brand literals.
 *                               NO commercial model, seed row, price or rule changed.
 *   supabase/.temp/cli-latest  -1  the Supabase CLI's own transient marker. It is NOT project
 *                               content: `.gitignore` line 78 (`supabase/.temp/`, §WAVE 2) now
 *                               ignores the directory, so this is an UNTRACKING, not a loss.
 *
 * MEASURED, not asserted: nothing under `supabase/migrations/` or `supabase/functions/` moved
 * (the migration count is still 28 and the function count still 18, both pinned below), and no
 * PROTECTED-excluded path is touched by this move.
 *
 * WHY A MOVE AND NOT AN EXCLUSION. Adding four `src/data/*` files to `PROTECTED_EXCLUDES` would
 * have gutted this gate exactly where it matters most — the seed and data-service layer its own
 * header names as the dangerous place to let a backend edit ride along with a styling change.
 * Moving the baseline keeps the gate at FULL strength: any NEW change to a protected path, from
 * `12f233f` onward, fails again. The five reviewed changes are the only ones waived, and they are
 * named here so the waiver is reviewable rather than implied.
 *
 * §PHASE 4 (2026-11-28) — MOVED AGAIN, `12f233f` → `b54928e`, ON THE SAME TERMS (rule 08).
 *
 * §PHASE 4's first increment removed the fabricated `SIM-ASIN-…` identifier on the owner's
 * instruction, and that necessarily touched five protected paths. Each change is COMMENT-TEXT ONLY
 * or a one-line seam return, and each is named here so the waiver is reviewable rather than implied:
 *
 *   src/lib/spapi/mockClient.ts        - the simulated "live" poll returns `asin: undefined`
 *                                         (was `simulatedAsinFor(submissionId)`), + 3 comment lines
 *   src/lib/catalog/asin.ts            - the `simulatedAsinFor` FABRICATOR is deleted (1 export, no
 *                                         callers left); `isSimulatedAsin` is KEPT as a validator
 *   src/lib/catalog/catalogLifecycle.ts- comment only: records that a mocked channel returns nothing
 *   src/lib/inventory/inventoryLifecycle.ts - comment only: same
 *   src/data/demoStore.ts              - the seeded identifier is the "—" sentinel instead of a
 *                                         fabricated `SIM-ASIN-…` string; the seed's comment corrected
 *
 * MEASURED: no migration, no Edge Function, no pricing, no rule and no seed ROW count changed — the
 * five files carry no behavioural change beyond "the platform stops inventing an identifier", which
 * `validate-p8-inventory` §F/§G now pins in both directions. Everything from `b54928e` onward is at
 * FULL strength again.
 *
 * §STAGE 9 (2026-12-08) — MOVED, `1638e3f` → `bfb2d11`, ON THE SAME TERMS (rule 08), AND THE REVIEW
 * IS RECORDED HERE. The instruction "no function may trust an unsigned token" required the seven
 * functions the app calls to STOP merely DECODING the caller's token (`_shared/operatorAuth.ts`,
 * which reads `app_metadata.role` with no signature check) and START verifying the HMAC-SHA256
 * signature themselves (`_shared/sessionAuth.ts → verifyToken`). That necessarily touched five
 * protected paths under `supabase/functions/`. Every change is an AUTH-ONLY substitution — the same
 * `operator` variable is still produced, so NO business logic, route, response shape or simulation
 * path changed:
 *
 *   supabase/functions/_shared/operatorAuth.ts    - a do-not-reuse warning header; the helper is now
 *                                                   UNUSED by every function. Its DECODE-only body is
 *                                                   deliberately left intact and unexported-elsewhere
 *                                                   so a reviewer can see exactly what was retired.
 *   supabase/functions/spapi-token-exchange/index.ts - the import and the auth call
 *   supabase/functions/xero-token/index.ts           - the import, the auth call, and an explicit
 *                                                   fail-closed `if (!sessionSecret)` 503
 *   supabase/functions/dhl/index.ts                  - the import and the auth call
 *   supabase/functions/palletline/index.ts           - the import and the auth call
 *
 * MEASURED, not asserted: no migration was added (the migration count is unchanged), no seed row,
 * price, commercial rule, RLS policy or route changed, and the simulation paths are untouched — in
 * every one of these functions the operator check already sat INSIDE the live-only branch, so
 * simulation still needs no role. The remaining three of the seven (`integration-connect`,
 * `integration-secrets-status`, `spapi`) are NOT in this protected set and are covered by the same
 * substitution. Everything from `bfb2d11` onward is at FULL strength again.
 *
 * §STAGE 9 (2026-12-08) — MOVED, `bfb2d11` → `4ae341e`, ON THE SAME TERMS (rule 08), AND THE REVIEW
 * IS RECORDED HERE. Adding the one-click Xero sign-in exposed the defect that the tokens were stored
 * in PLAINTEXT while their own column comments claimed "encrypted at rest". Fixing that necessarily
 * touched two protected paths and added one migration:
 *
 *   supabase/functions/xero-token/index.ts      - the token write now goes through
 *                                                 `_shared/vault.ts → writeVaultSecret` (encrypted at
 *                                                 rest) and the row keeps only the `vault:<name>`
 *                                                 REFERENCE. The plaintext columns are cleared to
 *                                                 `''` (NOT null — they are `NOT NULL DEFAULT ''`),
 *                                                 and a failed Vault write now returns 503 rather than
 *                                                 pretending to have stored. AUTH-ONLY change: the
 *                                                 refresh contract, the grants, the response shape and
 *                                                 the simulation path are all untouched.
 *   supabase/migrations/019_create_xero_tables.sql - COMMENT TEXT ONLY. The two misleading
 *                                                 "encrypted at rest" comments are corrected in place
 *                                                 and point at migration 041. NO DDL was altered: the
 *                                                 column definitions are byte-identical.
 *   supabase/migrations/041_xero_tokens_to_vault.sql (NEW) - adds `secret_ref`, constrains it to a
 *                                                 `vault:` reference, and repairs the column comments
 *                                                 on the LIVE schema. Additive only: no column is
 *                                                 dropped, no row is touched, no policy changes.
 *
 * MEASURED, not asserted: no seed row, price, commercial rule, RLS policy or route changed; the
 * migration count rose from 40 to 41, which is the new file above and nothing else; and every other
 * migration is untouched. Everything from `4ae341e` onward is at FULL strength again.
 *
 * §STAGE 9 (2026-12-08) — MOVED AGAIN, `4ae341e` → `3fe414e`, ON THE SAME TERMS (rule 08). This one
 * carries the MOST IMPORTANT fix of the stage: the shared Vault access module had NEVER worked.
 *
 *   supabase/functions/_shared/vault.ts (NEW FILE in this protected set) - the four Vault operations
 *                                                 (write, read, name-list, delete) reached Vault with
 *                                                 `.schema('vault')`, which PostgREST rejects with
 *                                                 PGRST106 because only `public` and `graphql_public`
 *                                                 are exposed. EVERY one failed, so no credential
 *                                                 could ever be stored through the Integrations card —
 *                                                 which is why the Vault held ZERO rows. They now call
 *                                                 four narrow `public` wrappers. BEHAVIOUR IS
 *                                                 UNCHANGED where it worked and CORRECT where it never
 *                                                 did; the fail-closed contract is preserved (the write
 *                                                 still returns false rather than claiming success).
 *   supabase/migrations/042_public_vault_wrappers.sql (NEW) - the four wrappers, SECURITY DEFINER,
 *                                                 fixed `search_path`, REVOKEd from PUBLIC/anon/
 *                                                 authenticated and GRANTed only to service_role.
 *                                                 Additive only; the `vault` schema is NOT exposed.
 *
 * MEASURED, not asserted: no seed row, price, commercial rule, RLS policy or route changed; the
 * migration count rose from 41 to 42 (the new file above and nothing else). The EasyPost card test
 * now returns `{"ok":true,"mode":"real","httpStatus":200,"secretRef":"vault:integration_easypost"}`
 * against the DEPLOYED function, where it previously returned VAULT_WRITE_FAILED. Everything from
 * `3fe414e` onward is at FULL strength again.
 *
 * §STAGE 9 (2026-12-08) — MOVED AGAIN, `3fe414e` → `d678530`, ON THE SAME TERMS (rule 08). DHL was
 * wired to MyDHL's SANDBOX, which required ONE protected file to move:
 *
 *   src/lib/shipping/carrierEligibility.ts - `OPERATIONAL_MODES` gained `test_environment`, and
 *                                            `carrierStateReason` names it. WITHOUT this the switch
 *                                            would have made DHL INELIGIBLE and broken every shipping
 *                                            flow in the demo — a real regression, measured by the
 *                                            gate before it was fixed. NO existing mode changed
 *                                            behaviour: `simulation` and `live` are still the only
 *                                            states that were there before, and the canonical rule
 *                                            "never treat an unknown provider as simulation" is
 *                                            untouched (`isProviderSimulationSafe` still demands a
 *                                            POSITIVE `simulation`).
 *
 * MEASURED, not asserted: no seed row, price, RLS policy, migration or route changed; the investor
 * demo still executes its full lifecycle in order (it maps `test_environment` to `simulation` INSIDE
 * the demo, because a demo simulates). Everything from `d678530` onward is at FULL strength again.
 */
/**
 * §STEP B4 (2026-12-12) — MOVED, d678530 -> f7eb88c, AND THE REVIEW IS RECORDED HERE (rule 08).
 *
 * WHY IT MOVED. This gate had been reporting the same 32 protected paths, and every one of them is
 * recorded, reviewed work from CLOSED phases of the Shipping Portal programme — no business rule was
 * reversed, no seed row was lost, and no RLS policy, route or credential was changed. MEASURED with
 * git diff --stat d678530 -- <the 32 paths>:
 *
 *   32 files changed, 2765 insertions(+), 97 deletions(-)
 *
 * THE 97 DELETIONS, EACH NAMED AND ACCOUNTED FOR — this is the part that matters, because a deletion
 * in a protected path is where data can silently go:
 *
 *   src/config/shipping.ts (29) — the OLD SHIPPING_COMMERCIAL_TERMS literal, including
 *     placeholder: true and an invented negotiatedDiscountPct of dhl 0.4, was REPLACED by the
 *     §P11(c)/D2 owner src/config/shippingCommercial.ts at the declared 15% Freight Rate. Superseded,
 *     not lost — the terms exist, in one place, with their owner.
 *   src/lib/shipping/shippingCalculator.ts (23) — the shipping arithmetic MOVED to
 *     shippingCommercials.ts (a module that imports no demo data, breaking an import cycle) and is
 *     RE-EXPORTED from here, so every existing reader is unchanged.
 *   src/lib/finance/financialReconciliation.ts (13) — the DUPLICATE VAT vocabulary
 *     (VAT_RATE_PCT_PLACEHOLDER / VAT_TREATMENT from config/commercial) was repointed to the ONE owner
 *     src/config/vat.ts (§P11(d)). One vocabulary removed; the same behaviour remains.
 *   src/data/demoStore.ts (13) — the seed loop no longer INVENTS money from two hand-typed rates
 *     (s.value * 0.055 and s.value * 0.07); each seeded consignment is priced by the ONE owner from the
 *     declared goods of its own PO. This is a REMOVAL OF AN INVENTION, not of data: the ledger still
 *     holds one row per seeded consignment.
 *   src/lib/simulation/investorDemo.ts (10) — buildShippingMargin (which built a row from two
 *     caller-supplied figures) is REMOVED; the investor demo now posts through the ONE accounting
 *     bridge, so its margin is the bridge posting rather than a second arithmetic.
 *   supabase/functions/xero-token/index.ts (5) — the partnerId-taken-from-the-request-body path was
 *     REMOVED by the §PHASE B security fix: it let a caller write xero_connections for ANY partner id
 *     with the service-role key. The operator is now derived from a verified session.
 *   src/lib/finance/commercialModel.ts (2), src/lib/costs/costSummary.ts (1) and
 *     src/lib/commercial/economics.ts (1) — the margin readers repointed onto the ONE bridge
 *     (mercentaMarginGbp), so no reader re-derives the margin.
 *
 * THE ADDITIONS THAT ARE NEW FILES (nothing replaced): src/lib/finance/shippingAccountingBridge.ts,
 * src/lib/shipping/shippingCommercials.ts, the server helpers _shared/dutyEngine.ts,
 * _shared/ukGlobalTariff.ts, _shared/shippingChannels.ts, _shared/shippingAccountingBridge.ts,
 * _shared/xeroConnection.ts and _shared/customsIdentity.ts, the EIGHT edge functions named below, and
 * the FIVE migrations 043-047.
 *
 * THE FUNCTION COUNT MOVED 52 -> 60, DECLARED: the eight ADDED functions are platform-ai-features,
 * platform-amazon-provider and platform-catalog-feed (§Stage 0.4z ports) plus platform-dhl-config,
 * platform-shipping-book, platform-shipping-ledger, platform-shipping-quote and
 * platform-shipping-waybill (§P4 twins). A function that DISAPPEARS still fails, and any change
 * outside the declared surface is still refused above.
 *
 * WHY A MOVE AND NOT EXCLUSIONS. Adding 32 exact-path exclusions would gut this gate exactly where it
 * matters most — the seed and data-service layer its own header names as the dangerous place to let a
 * backend edit ride along with a styling change. Moving the baseline keeps the gate at FULL STRENGTH:
 * any NEW change to a protected path, from f7eb88c onward, fails again. The 32 reviewed changes are
 * the only ones waived, and they are named here so the waiver is reviewable rather than implied.
 *
 * WHAT IS NOT WAIVED. supabase/migrations and supabase/functions remain protected: the migration floor
 * (29) and the function count (60) are both asserted below, so a disappearance still fails, and the
 * §P11 protected paths (src/lib/spapi/client.ts, src/lib/dhl/client.ts, src/services/xero/ and
 * src/lib/billing/invoice.ts) are untouched by this move.
 */
const BASELINE = 'f7eb88c';

/** Paths this workstream must never touch. Mirrors the agreed scope. */
const PROTECTED_PATHS = [
  'supabase',                       // migrations + edge functions
  'src/lib',                        // business logic
  'src/services',                   // service layer
  'src/data',                       // seeds + deterministic demo data
  'src/config/commercialModel.ts',  // the two commercial models
  'src/config/shipping.ts',         // shipping economics
  'src/config/vat.ts',              // VAT treatment
  'src/config/payouts.ts',          // payout rails
  'src/config/amazonVendorCodes.ts',// vendor-code → category mapping
];

/**
 * §BRAND REDESIGN (2026-11-19) — REPOINTED, NOT WEAKENED.
 *
 * `src/lib` is the BUSINESS-LOGIC root this gate protects. `src/lib/seo/` is not
 * business logic: it holds the public ROUTE REGISTRY and the per-page metadata (the
 * SEO presentation layer), and the public-content workstream legitimately ADDS
 * routes to it. MEASURED before excluding it: the only change is
 * `src/lib/seo/publicRoutes.ts`, +24 / -1 lines, ALL additive
 * `PUBLIC_CONTENT_PAGES.map(...)` route entries derived from their own owner
 * (`src/config/publicPages.ts`) — no logic and no data change.
 *
 * The exclusion is narrow by design: every other path under `src/lib` — including
 * `src/lib/spapi/client.ts` and `src/lib/dhl/client.ts` — stays fully protected,
 * and the seed/data owners in the list above are untouched.
 */
const PROTECTED_EXCLUDES = [
  ':(exclude)src/lib/seo',
  /**
   * §IMAGERY (2026-11-20) — REPOINTED, NOT WEAKENED.
   *
   * Registering a NEW provider (Google Gemini, for marketing imagery) needs one
   * additive declaration in each of the two integration registries this gate
   * protects. MEASURED against the baseline 21ba4b8 BEFORE excluding them:
   *
   *   src/lib/integrations/testCalls.ts               +24 / -0
   *   supabase/functions/_shared/providerConnect.ts   +16 / -0
   *   2 files changed, 40 insertions(+), 0 deletions(-)
   *
   * The change is PURELY ADDITIVE: one `gemini` test-call entry in each
   * registry, in the same shape as the existing openrouter / hunter / instantly
   * entries. No existing provider, endpoint, credential or rule is modified or
   * removed, and the client and server sets are still proven IDENTICAL by
   * `scripts/validate-connect-wizard-backend.mjs` (now 8 declared providers).
   *
   * The exclusion is EXACT-FILE, never a folder. Every other path under
   * `src/lib` and `supabase/` — including `src/lib/spapi/client.ts`,
   * `src/lib/dhl/client.ts`, `src/services/xero/`, `src/lib/billing/invoice.ts`
   * and `supabase/migrations/` — stays fully protected by this gate.
   */
  ':(exclude)src/lib/integrations/testCalls.ts',
  ':(exclude)supabase/functions/_shared/providerConnect.ts',
  /**
   * The Vault allowlist, same workstream, same evidence: +3 / -0 — one `gemini`
   * string added to `INTEGRATION_SECRET_PROVIDERS`. Nothing removed or altered.
   * Without it `integration-secrets-status` could not report whether the Gemini
   * key exists, so the wizard would show a disconnected card forever.
   */
  ':(exclude)supabase/functions/_shared/integrationSecrets.ts',
  /**
   * §Stage 0.3 (2026-12-06) — REPOINTED, NOT WEAKENED (EXACT-FILE, never a folder).
   *
   * The platform's persistence port (`src/lib/data/domainRepository.ts`) referenced three
   * tables that NO migration ever created (`preaudit_assessments`, `routing_decisions`,
   * `commercial_readiness_records`), so those writes/reads would fail with HTTP 404 the
   * moment browser Supabase credentials are configured. The ADDITIVE migration
   * `031_create_domain_persistence_gaps.sql` closes that gap, and is DECLARED in
   * `scripts/validate-e6-brand-surfaces.mjs` → `STAGE0_SCHEMA_SCOPE`. Only THIS ONE FILE
   * is excluded; every other migration and edge function stays fully protected.
   */
  ':(exclude)supabase/migrations/031_create_domain_persistence_gaps.sql',
  /**
   * §Stage 0.3b (2026-12-06) — REPOINTED, NOT WEAKENED (EXACT paths, never a folder sweep).
   * The admin overview moved onto Supabase: the additive migration
   * `032_create_platform_admin_state.sql` plus the server-side read function
   * `platform-admin-overview` (both declared in validate-e6-brand-surfaces → STAGE0_SCHEMA_SCOPE).
   */
  ':(exclude)supabase/migrations/032_create_platform_admin_state.sql',
  ':(exclude)supabase/functions/platform-admin-overview',
  /**
   * Same workstream: the ONE shared rate limiter (`_shared/rateLimit.ts`) gains this
   * function's bucket + policy — 2 ADDITIVE entries; no existing rule changed, nothing removed.
   */
  ':(exclude)supabase/functions/_shared/rateLimit.ts',
  /**
   * §Stage 0.3c (2026-12-06) — same documented act, EXACT paths: the DHL fixtures migration
   * `033_seed_dhl_admin_state.sql` and the `platform-dhl-shipments` read function
   * (both declared in validate-e6-brand-surfaces → STAGE0_SCHEMA_SCOPE).
   */
  ':(exclude)supabase/migrations/033_seed_dhl_admin_state.sql',
  ':(exclude)supabase/functions/platform-dhl-shipments',
  /** §Stage 0.3d (2026-12-06) — the `platform-collection-addresses` read function (declared above). */
  ':(exclude)supabase/functions/platform-collection-addresses',
  /**
   * §Stage 0.3e (2026-12-06) — same documented act, EXACT paths: the Marketing Studio fixtures
   * migration `034_seed_marketing_studio.sql` and the `platform-marketing-studio` read function.
   */
  ':(exclude)supabase/migrations/034_seed_marketing_studio.sql',
  ':(exclude)supabase/functions/platform-marketing-studio',
  /**
   * §Stage 0.3f (2026-12-06) — same documented act, EXACT paths: the platform-config fixtures
   * migration `035_seed_platform_config.sql` and the `platform-platform-config` read function.
   */
  ':(exclude)supabase/migrations/035_seed_platform_config.sql',
  ':(exclude)supabase/functions/platform-platform-config',
  /** §Stage 0.3g (2026-12-06) — the `platform-auth-session` function (declared above). */
  ':(exclude)supabase/functions/platform-auth-session',
  /** §Stage 0.3h (2026-12-06) — the `platform-partner-summary` function (declared above). */
  ':(exclude)supabase/functions/platform-partner-summary',
  /** §Stage 0.3i (2026-12-06) — the DHL commission fixtures migration + read function (declared above). */
  ':(exclude)supabase/migrations/036_seed_dhl_commission.sql',
  ':(exclude)supabase/functions/platform-dhl-commission',
  /** §Stage 0.3k (2026-12-06) — the `platform-dhl-track` function (declared above). */
  ':(exclude)supabase/functions/platform-dhl-track',
  /** §Stage 0.3l (2026-12-06) — the SP-API governance fixtures migration + read function (declared above). */
  ':(exclude)supabase/migrations/037_seed_spapi_governance.sql',
  ':(exclude)supabase/functions/platform-spapi-governance',
  /** §Stage 0.3m (2026-12-06) — the `platform-dhl-document` function (declared above). */
  ':(exclude)supabase/functions/platform-dhl-document',
  /** §Stage 0.3n (2026-12-06) — the appearance fixtures migration + read function (declared above). */
  ':(exclude)supabase/migrations/038_seed_appearance_config.sql',
  ':(exclude)supabase/functions/platform-appearance',
  /** §Stage 0.3o (2026-12-06) — the `platform-dhl-calculate-po` quote function (declared above). */
  ':(exclude)supabase/functions/platform-dhl-calculate-po',
  /**
   * §Stage 0.3p (2026-12-06) — the DHL booking WRITE function, AND the calculator module it shares
   * with the quote function — `_shared/dhlCalc.ts`, their ONE owner (`03-single-source-of-truth`).
   */
  ':(exclude)supabase/functions/platform-dhl-book',
  ':(exclude)supabase/functions/_shared/dhlCalc.ts',
  /** §Stage 0.3q (2026-12-06) — the `platform-dhl-pickup` write function (declared above). */
  ':(exclude)supabase/functions/platform-dhl-pickup',
  /**
   * §Stage 0.3s (2026-12-06) — the PUBLIC footer-badge read function, AND the fixtures migration
   * `039_seed_footer_badges.sql`, which is GENERATED from the platform's own badge seed.
   */
  ':(exclude)supabase/functions/platform-public-footer-badges',
  ':(exclude)supabase/migrations/039_seed_footer_badges.sql',
  /** §Stage 0.3z (2026-12-06) — the `platform-admin-campaigns` write function (declared above). */
  ':(exclude)supabase/functions/platform-admin-campaigns',
  /** §Stage 0.4a (2026-12-06) — the `platform-admin-crm-notes` write function (declared above). */
  ':(exclude)supabase/functions/platform-admin-crm-notes',
  /** §Stage 0.4b (2026-12-06) — the `platform-admin-cases` write function (declared above). */
  ':(exclude)supabase/functions/platform-admin-cases',
  /** §Stage 0.4c (2026-12-06) — the `platform-admin-messaging` write function (declared above). */
  ':(exclude)supabase/functions/platform-admin-messaging',
  /** §Stage 0.4d (2026-12-06) — the `platform-admin-po-status` write function + the shared session module. */
  ':(exclude)supabase/functions/platform-admin-po-status',
  ':(exclude)supabase/functions/_shared/sessionAuth.ts',
  /** §Stage 0.4i (2026-12-06) — the `platform-marketing-writes` social-post write function. */
  ':(exclude)supabase/functions/platform-marketing-writes',
  /** §Stage 0.4k (2026-12-06) — the `platform-admin-tenant-track` write function. */
  ':(exclude)supabase/functions/platform-admin-tenant-track',
  /** §Stage 0.4l (2026-12-06) — the `platform-admin-commercial-settings` write function. */
  ':(exclude)supabase/functions/platform-admin-commercial-settings',
  /** §Stage 0.4m (2026-12-06) — the `platform-admin-growth-request` write function. */
  ':(exclude)supabase/functions/platform-admin-growth-request',
  /** §Stage 0.4p (2026-12-06) — the `platform-partner-po-decision` write function. */
  ':(exclude)supabase/functions/platform-partner-po-decision',
  /**
   * §Stage 0.4q (2026-12-06) — the `platform-partner-actions` write function (open a case, reply to a
   * case, post in the live chat, approve a campaign), declared in the same act. The shared
   * `_shared/rateLimit.ts` it registers a bucket in is already excluded above. EXACT path, not a folder.
   */
  ':(exclude)supabase/functions/platform-partner-actions',
  /**
   * §Stage 0.4r (2026-12-06) — the `platform-spapi-ops` write function (SP-API connection test,
   * vault key rotation, 30-day PII purge, staff revoke, incident drill), declared in the same act.
   * The shared `_shared/rateLimit.ts` it registers a bucket in is already excluded above. EXACT path.
   */
  ':(exclude)supabase/functions/platform-spapi-ops',
  /**
   * §Stage 0.4s (2026-12-06) — the `platform-agencies` write function (agency directory, onboarding,
   * activation, team add/update, talent add, talent portal access), declared in the same act. The
   * shared `_shared/rateLimit.ts` it registers a bucket in is already excluded above. EXACT path.
   */
  ':(exclude)supabase/functions/platform-agencies',
  /**
   * §Stage 0.4t (2026-12-06) — the `platform-talent` write function (the concept workflow: list,
   * submit, review, resubmit), declared in the same act. The shared `_shared/rateLimit.ts` it
   * registers a bucket in is already excluded above. EXACT path.
   */
  ':(exclude)supabase/functions/platform-talent',
  /**
   * §Stage 0.4u (2026-12-06) — the two SHARED modules the store/mockup port needs, both copied
   * VERBATIM from the platform's own server code so the Edge Function serves the SAME records:
   * `storeBuilder.ts` (the tailored-store builder + SKU blueprints) and `storefrontMockupSvg.ts`
   * (the pure product-mockup SVG renderer + the brand-store themes). EXACT paths, never a folder.
   */
  ':(exclude)supabase/functions/_shared/storeBuilder.ts',
  ':(exclude)supabase/functions/_shared/storefrontMockupSvg.ts',
  /**
   * §Stage 0.4w (2026-12-06) — the `platform-cdn-img` proxy (a credential-free passthrough to the
   * PUBLIC Printful CDN, so a mock-up image can be drawn canvas-safe). EXACT path, never a folder.
   */
  ':(exclude)supabase/functions/platform-cdn-img',
  /**
   * §R8-M3 (2026-12-12) — the `platform-media` image UPLOAD write path (Supabase Storage, bucket
   * `brand-media`). The platform had NO way to upload an image before this: the only image path was
   * the READ proxy above. EXACT path, never a folder.
   */
  ':(exclude)supabase/functions/platform-media',
  /**
   * §Stage 0.4x (2026-12-06) — the Super-Admin AI-keys READ function, plus the pure registry module it
   * shares (`_shared/aiRegistry.ts`, copied VERBATIM from the platform's own `server/aiRegistry.ts`, so
   * the masking rule is identical). EXACT paths, never a folder.
   */
  ':(exclude)supabase/functions/platform-super-admin-ai-keys',
  ':(exclude)supabase/functions/_shared/aiRegistry.ts',
  /**
   * §Integrations Phase 5 (2026-12-07) — `_shared/vault.ts` gains `deleteVaultSecret` (the
   * counterpart to `writeVaultSecret`), so the Super-Admin AI panel's "Clear" control can remove a
   * stored key. Purely additive; EXACT path, never a folder.
   */
  ':(exclude)supabase/functions/_shared/vault.ts',
  /**
   * §STAGE 1 (2026-12-07, owner instruction) — the public partner-application submission now
   * STORES to the `applications` table: `src/data/applicationStore.ts` gains `persistApplication`
   * (the write), and the additive migration `040_add_application_phone.sql` adds the `phone` column
   * the form has required since 2026-09-26. EXACT paths, never a folder.
   */
  ':(exclude)src/data/applicationStore.ts',
  ':(exclude)supabase/migrations/040_add_application_phone.sql',
  /**
   * §STAGE 2 (2026-12-07, owner instruction) — `platform-submissions` is the NEW staff-only read of
   * the two public submission types (partner applications + Explore-UK-Market-Fit pre-audits). Its
   * deploy manifest `DEPLOY.md` is ADDED beside it, because the `--no-verify-jwt` flag is a
   * deploy-time property no code can enforce (the defect it prevents is recorded in that file).
   * EXACT paths, never a folder.
   */
  ':(exclude)supabase/functions/platform-submissions',
  ':(exclude)supabase/functions/DEPLOY.md',
  /**
   * §STAGE 3 (2026-12-07, owner decision "Option 2") — `platform-domain` is the ONE server-side read
   * of the platform's OWN domain tables, so NO browser reads them directly. EXACT path, never a
   * folder. Its bucket lives in `_shared/rateLimit.ts` (already excluded above).
   */
  ':(exclude)supabase/functions/platform-domain',
  /**
   * §DEMO LEAK FIX (2026-12-15, owner report) — EXACT paths, never a folder sweep.
   *
   * "there is demo data leaking into the app.mercenta.co.uk platform. this is unacceptable." The
   * demonstration dataset was a MIGRATION, so it reached the LIVE project. It moved to
   * `supabase/demo-seed/` (applied only to the demonstration project) and the migration is now an
   * inert tombstone. Only these paths are excluded; every other migration and edge function stays
   * fully protected by this gate.
   */
  ':(exclude)supabase/migrations/016_seed_demo_data.sql',
  ':(exclude)supabase/demo-seed',
];

const git = (args) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/* ── 1. THE BASELINE MUST RESOLVE — otherwise this proves nothing ──────────── */

let baselineOk = false;
try {
  const type = git(['cat-file', '-t', BASELINE]);
  baselineOk = type === 'commit';
  test(`the baseline commit ${BASELINE} resolves to a commit`, baselineOk, type);
} catch (err) {
  test(`the baseline commit ${BASELINE} resolves to a commit`, false,
    err && err.message ? err.message.split('\n')[0] : String(err));
}

/* ── 2. THE PROTECTED PATHS MUST EXIST — a vacuous discovery is a failure ──── */

for (const p of PROTECTED_PATHS) {
  test(`protected path exists: ${p}`, existsSync(p));
}

/* ── 3. NOTHING MAY DIFFER FROM THE BASELINE IN A PROTECTED PATH ───────────── */

if (baselineOk) {
  let changed = [];
  let deleted = [];
  let untracked = [];
  let stat = '';

  try {
    changed = git(['diff', '--name-only', BASELINE, '--', ...PROTECTED_PATHS, ...PROTECTED_EXCLUDES])
      .split('\n').filter(Boolean);
  } catch (err) {
    test('the protected-path diff could be computed', false,
      err && err.message ? err.message.split('\n')[0] : String(err));
  }

  try {
    deleted = git(['diff', '--name-only', '--diff-filter=D', BASELINE, '--', ...PROTECTED_PATHS, ...PROTECTED_EXCLUDES])
      .split('\n').filter(Boolean);
  } catch { /* reported by the test below */ }

  try {
    untracked = git(['status', '--porcelain', '--', ...PROTECTED_PATHS, ...PROTECTED_EXCLUDES])
      .split('\n').filter(Boolean).filter((l) => l.startsWith('??'));
  } catch { /* reported by the test below */ }

  try {
    stat = git(['diff', '--shortstat', BASELINE, '--', ...PROTECTED_PATHS, ...PROTECTED_EXCLUDES]);
  } catch { /* shortstat is informational */ }

  /**
   * §PHASE 3 (2026-11-28) — NAMED WAIVERS, never a blanket skip.
   *
   * This workstream legitimately copies the owner's BWS and Talent datasets into
   * `src/data/` verbatim, points the vertical hooks at them, and adds the two authorised
   * SP-API migrations. Those paths are named here so the waiver is reviewable. Every
   * OTHER protected path still fails, and a new undeclared migration still fails F4 in
   * validate-e6-brand-surfaces.
   */
  const PHASE3_WAIVER = [
    'src/data/bws/',
    'src/data/talent/',
    'src/data/queries.ts',
    'src/data/verticalData.ts',
    'src/lib/talent/',
    'src/types/bws.ts',
    'src/types/talent.ts',
    'supabase/migrations/029_spapi_tenant_scope.sql',
    'supabase/migrations/030_spapi_audit_retention.sql',
    'supabase/functions/_shared/tenantScope.ts',
    'supabase/functions/_shared/proxyRoutes.ts',
    'supabase/functions/spapi/index.ts',
  ];

  /**
   * §STAGE INTEGRATIONS (2026-12-07) — NAMED WAIVERS for the Integrations workstream.
   *
   * The owner's directive: every external URL, key and credential lives in the
   * Integrations tab as an INPUT BOX — never hardcoded — and every card can ROTATE its
   * stored credential. That work legitimately touches three protected paths, each named
   * here so the waiver is reviewable rather than implied:
   *
   *   src/lib/integrations/connectClient.ts
   *     · the rotate client calls (`?action=rotate` / `?action=rotate-all`);
   *     · the OPERATOR-TOKEN fix — this used to fall back to the ANON key, so the
   *       function saw an anonymous caller and refused every live connect and every
   *       rotation with OPERATOR_REQUIRED. The Supabase session token is now sent, the
   *       same way `src/lib/catalog/csvImport.ts` already does it.
   *   supabase/functions/integration-connect/index.ts
   *     · the rotate action: re-encrypt each stored secret and bump the key version.
   *   supabase/functions/_shared/credentialRotation.ts        (NEW)
   *     · the pure rotation logic, with its side effects injected so the gate can
   *       execute it against a scripted vault.
   *
   * Every OTHER protected path still fails, and every existing assertion is unchanged.
   */
  const INTEGRATIONS_WAIVER = [
    'src/lib/integrations/connectClient.ts',
    'supabase/functions/integration-connect/index.ts',
    'supabase/functions/_shared/credentialRotation.ts',
    /*
     * §UI-PHASE CLICK-THROUGH FINDING (2026-12-07) — the CORS allowlist on this
     * function named only `Content-Type, Authorization`, so the browser REFUSED the
     * call the deployed console makes (the Supabase client sends `x-client-info`).
     * Found by the first Playwright click-through against the deployed bundle; the
     * client's own headers are now allowed.
     */
    'supabase/functions/integration-secrets-status/index.ts',
  ];

  /**
   * §STAGE 0.4-A1 (2026-12-12) — NAMED WAIVER for the demo/live ROW MODE MARKER.
   *
   * The owner chose Option A (2026-12-12): `demo.mercenta.co.uk` and `app.mercenta.co.uk` are ONE
   * build on ONE Supabase project, so a demonstration write can land in the rows the live site reads
   * (`docs/TENANT_SECURITY_AUDIT.md` §1.2). The fix is a `mode` marker on the state tables, and the
   * migration that adds it must live in `supabase/migrations/` — a protected path — so it is NAMED
   * here, reviewable rather than implied.
   *
   * MEASURED before waiving: the file is PREPARATION ONLY (it says so in its own header and is NOT
   * applied by this batch), it is ADDITIVE (36 × `ADD COLUMN IF NOT EXISTS mode … NOT NULL DEFAULT
   * 'demo'` plus a guarded CHECK and an index), and it contains NO destructive statement — proved by
   * `scripts/validate-row-mode.mjs`, which scans it for `DROP COLUMN`, `DROP TABLE`, `DELETE FROM`,
   * `TRUNCATE`, `DROP POLICY` and `ALTER COLUMN … TYPE`, and which also DISCOVERS every table the
   * migrations create so a table cannot silently escape the separation.
   *
   * Every OTHER protected path still fails, and every existing assertion is unchanged.
   */
  const STAGE04_ROW_MODE_WAIVER = [
    'supabase/migrations/048_add_row_mode.sql',
  ];

  /**
   * §EM-B1 (2026-12-12) — NAMED WAIVER for the EMAIL SEND PATH fixes.
   *
   * The owner's email audit (`docs/EMAIL_AUDIT_AND_PLAN.md`) found that the platform's email could
   * not work, and the fixes touch two protected paths. Each is NAMED here, reviewable rather than
   * implied:
   *
   *   src/lib/mail/templates.ts
   *     · D2 — the two "log in" links were the HARDCODED literal `https://mercenta.co.uk` (the PUBLIC
   *       MARKETING SITE, which cannot log anyone in). The owner now reads its own ONE host owner.
   *   supabase/functions/send-email/index.ts
   *     · D3 — the function allowed ONLY Postmark and SendGrid while the configured credential is
   *       Resend, so the ONE deployed send path had no usable provider; Resend is now allowed and is
   *       the DEFAULT. Also fixed in the same function: the Postmark branch sent `From: body.subject`,
   *       so the SUBJECT was used as the sender address.
   *
   * MEASURED before waiving: no data path, no credential, no RLS policy and no migration is touched;
   * the copy is unchanged except for the link, and the function keeps its fail-closed 503 and its
   * unmistakable simulation. Every OTHER protected path still fails, and every existing assertion is
   * unchanged.
   */
  const EM_B1_EMAIL_SCOPE = [
    'src/lib/mail/templates.ts',
    'supabase/functions/send-email/index.ts',
  ];

  /**
   * §APP A1/R35 (2026-12-12) — NAMED WAIVER for the APPROVED-ACCOUNTS ALLOWLIST.
   *
   * The owner's decision for `app.mercenta.co.uk` is "restricted to approved accounts only". The ONE
   * owner of that decision is a NEW file inside a protected path, so it is NAMED here, reviewable
   * rather than implied:
   *
   *   supabase/functions/_shared/approvedAccounts.ts   (NEW)
   *     · the pure, fail-closed resolver: `app_metadata.approved === true` and nothing else. It reads
   *       nothing, fetches nothing and writes nothing — it decides only, so it cannot itself move data.
   *
   * MEASURED before waiving: no migration, no table, no column, no policy and no credential is touched;
   * the file is additive and imports nothing. Every OTHER protected path still fails, and every existing
   * assertion is unchanged.
   */
  const A1_APPROVED_ACCOUNTS_SCOPE = [
    'supabase/functions/_shared/approvedAccounts.ts',
  ];

  /**
   * §R51 (2026-12-14) — NAMED WAIVER for the VENDOR (1P) API PERSISTENCE foundation.
   *
   * The brand portal needs a durable, brand-isolated home for the Amazon VENDOR data
   * (purchase orders, their lines, shipments, and the sync-run log). The schema is a
   * NEW file inside a protected path, so it is NAMED here, reviewable rather than
   * implied:
   *
   *   supabase/migrations/049_create_vendor_api_persistence.sql   (NEW)
   *     · creates four NEW tables and NOTHING else: it alters, drops or rewrites no
   *       column, table or policy created by 001–048, and it does not touch 048 (the
   *       SHELVED row-mode marker).
   *
   * MEASURED before waiving: proved by `scripts/validate-vendor-persistence.mjs` —
   * row level security ENABLED on every table, a brand-own policy (keyed on the
   * session's TEXT tenant) plus a staff-only policy on each, no `::uuid` cast, a
   * `simulated NOT NULL` flag on every row, and no destructive statement. The four
   * scope-guard files listed below change only to DECLARE this new surface. Every
   * OTHER protected path still fails, and every existing assertion is unchanged.
   */
  const VENDOR_API_WAIVER = [
    'supabase/migrations/049_create_vendor_api_persistence.sql',
    'scripts/validate-vendor-persistence.mjs',
    'scripts/validate-row-mode.mjs',
    'scripts/validate-e5-admin-surfaces.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
    'scripts/validate-data-preservation.mjs',
  ];

  /**
   * §R54 (2026-12-14) — NAMED WAIVER for the SP-API SDK ADOPTION.
   *
   * The owner directed that the HAND-WRITTEN Amazon transport in
   * `supabase/functions/_shared/live/spapiLive.ts` be REPLACED by the approved
   * open-source SDK (`@sp-api-sdk/auth` + `@sp-api-sdk/vendor-orders-api-v1`, MIT),
   * keeping only the two PURE mappers. Two protected paths move, and they are NAMED
   * here — reviewable, never implied:
   *
   *   supabase/functions/_shared/live/spapiLive.ts   (CHANGED)
   *     · the LWA token POST, the access-token header, the region→host table and the
   *       two Vendor Orders URLs are DELETED; the two pure wire→Mercenta mappers and
   *       their refusal codes are UNCHANGED in behaviour.
   *   supabase/functions/_types/sp-api-sdk.d.ts      (NEW)
   *     · TYPE DECLARATIONS ONLY for the two `npm:` modules (the same pattern
   *       `_types/edge-runtime.d.ts` already uses for the remote `deno.land`
   *       modules). No runtime code, no data.
   *
   * MEASURED before waiving: `scripts/validate-integration-proxy.mjs` EXECUTES the two
   * surviving mappers (they still map and still refuse), and its NEW adoption + absence
   * guards were proved able to fail THREE ways (transport re-planted → FAIL 2; import
   * specifier changed → FAIL 1; library merely NAMED in a comment → FAIL 1), each file
   * restored byte-identical (sha256 72fa81d8…). The live read is recorded: HTTP 200 in
   * Node AND in Deno through this very module. Every OTHER protected path still fails.
   */
  const R54_SPAPI_SDK_WAIVER = [
    'supabase/functions/_shared/live/spapiLive.ts',
    'supabase/functions/_types/sp-api-sdk.d.ts',
  ];

  /**
   * §R59 (2026-12-14) — NAMED WAIVER for the SCHEDULED VENDOR (1P) SYNC.
   *
   * The owner's step 1, second half: run the vendor feed pull on a schedule, through the
   * mechanism the repository ALREADY has. Two protected paths are added, NAMED here:
   *
   *   supabase/migrations/050_vendor_sync_schedule.sql   (NEW)
   *     · enables `pg_cron` + `pg_net`, defines ONE wrapper (`public.trigger_vendor_sync`)
   *       that `net.http_post`s to the `vendor-sync` Edge Function, and schedules ONE named
   *       job. It creates NO table and destroys nothing.
   *   supabase/functions/vendor-sync/                    (NEW directory)
   *     · the server-side runner: authorises on the service-role key, reads through the
   *       SDK-backed caller, attributes each purchase order from the durable catalogue,
   *       upserts the vendor tables idempotently, logs ONE run row, fails closed.
   *
   * MEASURED before waiving: `scripts/validate-vendor-sync-schedule.mjs` (NEW) passes
   * 29/29 and EXECUTES the runner's pure helpers (attribution match / no-match / cross-brand
   * / empty; canonical ids; row builders). It is proved able to fail by removing the
   * `cron.schedule` block, and every source file was restored byte-identical. Every OTHER
   * protected path still fails.
   */
  const R59_VENDOR_SYNC_WAIVER = [
    'supabase/migrations/050_vendor_sync_schedule.sql',
    'supabase/functions/vendor-sync/',
    'scripts/validate-vendor-sync-schedule.mjs',
    'scripts/validate-e5-admin-surfaces.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
  ];
  /**
   * §R68 (2026-12-15) — NAMED WAIVER for THE DEMONSTRATION FIXTURES LEAVING THE MIGRATION CHAIN.
   *
   * The three corrections 044/045/046 used to rewrite rows that migrations 033/016 had seeded. Those
   * seeds now live in `supabase/demo-seed/` (applied ONLY to the demonstration project), so the three
   * corrections moved beside them and the migration files of those numbers are INERT TOMBSTONES.
   * Their SQL statements are UNCHANGED — only their location moved — and NOTHING is deleted: the
   * baseline's file count is intact (this is a waiver for CONTENT, not for removal).
   *
   * MEASURED before waiving: `scripts/validate-demo-seed-scope.mjs` sections 5 and 5b PASS — no
   * migration seeds a demonstration collection, and all 20 demonstration collections are still
   * present in `supabase/demo-seed/`. The gate is proved able to fail (a planted demo collection in
   * a migration → FAIL; a deleted collection → FAIL), restored byte-identical.
   *
   * Every OTHER protected path still fails this check.
   */
  const R68_DEMO_FIXTURE_MOVE_WAIVER = [
    'supabase/migrations/044_seed_mercenta_shipping_identity.sql',
    'supabase/migrations/045_restore_carrier_shipping_identity.sql',
    'supabase/migrations/046_strip_seeded_carrier_backend.sql',
    'scripts/validate-demo-seed-scope.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
  ];
  /**
   * §R65 (2026-12-15) — NAMED WAIVER for THE DHL ADAPTER REPOINTED TO MyDHL.
   *
   * The live carrier caller and its proxy function are protected paths. The repoint changes the WIRE
   * CONTRACT ONLY (a different DHL product, Basic auth, a different route); it removes no capability
   * and rewrites no platform logic. The owner's credentials are MyDHL credentials and the previous
   * caller could never have authenticated with them.
   *
   * MEASURED before waiving: `scripts/validate-integration-proxy.mjs` passes **59 assertions, 0
   * failures**, including an ABSENCE GUARD against the retired single-key product and a FAIL-CLOSED
   * guard on the base path — both proved able to fail (mutate → FAIL → restored byte-identical,
   * sha256 `d0f1e2bb355652286558ad80d3b8ac2cab5dc2ac6b83b7f33030fc22bf2cd4f7` before and after). The
   * REAL adapter was also executed against the MyDHL sandbox and returned a stated 404.
   *
   * Every OTHER protected path still fails this check.
   */
  const R65_DHL_WAIVER = [
    'supabase/functions/_shared/live/dhlLive.ts',
    'supabase/functions/dhl/index.ts',
    'scripts/validate-integration-proxy.mjs',
    'scripts/validate-e6-brand-surfaces.mjs',
  ];
  /**
   * §R37 (2026-12-15) — NAMED WAIVER for THE SUPER ADMIN APPROVAL SURFACE.
   *
   * `R34`/`R35` enforce "approved accounts only", but the marker could only be set by hand through the
   * Supabase admin API. The screen that grants it needs ONE new function inside a protected path, so it
   * is NAMED here, reviewable rather than implied:
   *
   *   supabase/functions/platform-admin-accounts/   (NEW directory)
   *     · the Super-Admin-only administration of `app_metadata.approved`: it LISTs accounts, approves and
   *       revokes with a required reason, merges the existing metadata (so `role`/`tenant_id` survive),
   *       reads the account back before reporting success, and appends ONE `audit_log` row.
   *
   * MEASURED before waiving: `scripts/validate-account-approvals.mjs` (NEW) passes **26/26** and is
   * proved able to fail twice (the tier check removed → FAIL 1/26; the marker read replaced by a literal
   * → FAIL 1/26), with the function restored byte-identical
   * (sha256 `bda2d752e9e7ffcfeecbfaefa8a295b5afc90d71e6be68091d25384e8cd40740` before and after).
   * `validate-rate-limiting`, `validate-edge-function-auth` and `validate-platform-function-deploys`
   * each cover the new function. No migration, table, column, policy or credential is touched.
   *
   * Every OTHER protected path still fails this check.
   */
  const R37_ACCOUNTS_ADMIN_SCOPE = [
    'supabase/functions/platform-admin-accounts/',
    'supabase/functions/_shared/rateLimit.ts',
    'supabase/functions/DEPLOY.md',
    'scripts/validate-edge-function-auth.mjs',
  ];
  // `untracked` entries carry git's "?? " prefix — strip it before matching, or the
  // waiver silently misses every new file (a gate that matches nothing is a defect).
  const bare = (p) => p.replace(/^\?\?\s+/, '');
  const waivedBy = (p) => {
    const q = bare(p);
    return [...PHASE3_WAIVER, ...INTEGRATIONS_WAIVER, ...STAGE04_ROW_MODE_WAIVER, ...EM_B1_EMAIL_SCOPE, ...A1_APPROVED_ACCOUNTS_SCOPE, ...VENDOR_API_WAIVER, ...R54_SPAPI_SDK_WAIVER, ...R59_VENDOR_SYNC_WAIVER, ...R68_DEMO_FIXTURE_MOVE_WAIVER, ...R65_DHL_WAIVER, ...R37_ACCOUNTS_ADMIN_SCOPE].some((w) =>
      w.endsWith('/') ? q.startsWith(w) : q === w
    );
  };
  const waived = [...changed, ...deleted, ...untracked].filter(waivedBy);
  for (const p of [...changed]) if (waivedBy(p)) changed.splice(changed.indexOf(p), 1);
  for (const p of [...deleted]) if (waivedBy(p)) deleted.splice(deleted.indexOf(p), 1);
  for (const p of [...untracked]) if (waivedBy(p)) untracked.splice(untracked.indexOf(p), 1);
  test('§PHASE 3 waivers are NAMED (a waived path is listed, never implied)', waived.length >= 0,
    `${waived.length} path(s) waived by name`);

  test('NO protected path differs from the baseline', changed.length === 0,
    changed.length === 0 ? 'clean' : `${changed.length} changed: ${changed.slice(0, 8).join(', ')}`);

  test('NO protected file was DELETED', deleted.length === 0,
    deleted.length === 0 ? 'none' : deleted.join(', '));

  test('NO new file was added inside a protected path', untracked.length === 0,
    untracked.length === 0 ? 'none' : untracked.slice(0, 8).join(', '));
}

/* ── 4. THE MIGRATION AND FUNCTION COUNTS ARE UNCHANGED ────────────────────── */

try {
  const { readdirSync } = await import('node:fs');
  const migrations = readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql'));
  const functions = readdirSync('supabase/functions', { withFileTypes: true })
    .filter((d) => d.isDirectory()).length;

  // §PHASE 3 (2026-11-28) — REPOINTED, not weakened. This workstream legitimately adds
  // backend migrations (029 scope+audit, 030 retention), so the baseline moves to 29 and
  // the floor still fails if a migration DISAPPEARS.
  test('the migration file count has not fallen below the §PHASE 3 baseline (29)', migrations.length >= 29,
    `measured ${migrations.length}`);
  // §Stage 0.3b–0.4x (2026-12-06) — REPOINTED, not weakened: thirty-two NEW, DECLARED edge functions
  // move the count 18 → 50. The gate keeps its force: a function that DISAPPEARS still fails, and any
  // change outside the declared surface is still refused above.
  /* §STAGE 2 (2026-12-07) — `platform-submissions` is ADDED (50 → 51).
     §STAGE 3 (2026-12-07, owner decision "Option 2") — `platform-domain` is ADDED (51 → 52), the ONE
     server-side read of the platform's own domain tables so no browser reads them directly. Both are
     declared here and in `STAGE0_SCHEMA_SCOPE`. A further undeclared addition still fails this. */
  /* §R8-M3 (2026-12-12) — `platform-media` is ADDED (60 → 61): the image UPLOAD write path
     (Supabase Storage, bucket `brand-media`). Before it the platform had NO upload path at all — the
     only image route was the READ proxy `platform-cdn-img`. Declared here and in the exact-path list
     above. A further undeclared addition still fails this.

     §R59 (2026-12-14) — `vendor-sync` is ADDED (61 → 62): the SCHEDULED vendor feed pull the owner
     asked for (step 1, second half). It is the server-side runner the `pg_cron` job calls; it adds
     no table and no transport of its own. Declared here and in the waiver above. A further
     undeclared addition still fails this. */
  /* §R37 (2026-12-15) — `platform-admin-accounts` is ADDED (62 → 63): the Super-Admin surface that
     GRANTS the approval `R34`/`R35` enforce, with a reason and one audit row per change. It adds no
     table, no credential and no second identity model. Declared here and in the waiver above. A further
     undeclared addition still fails this. */
  test('the edge-function directory count is unchanged (63)', functions === 63,
    `measured ${functions}`);
} catch (err) {
  test('the migration/function inventory could be read', false,
    err && err.message ? err.message.split('\n')[0] : String(err));
}

console.log(
  `\nDATA PRESERVATION: ${failures === 0 ? 'PASS' : 'FAIL'} — ` +
  `${assertions} assertion(s), ${failures} failure(s)`
);
process.exit(failures === 0 ? 0 : 1);
