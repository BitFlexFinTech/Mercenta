-- §STAGE 0.4-A1 — THE ROW MODE MARKER (demo vs live). **§SHELVED 2026-12-12 — DO NOT APPLY.**
-- PREPARATION ONLY: NOT APPLIED.
--
-- ⚠ §SHELVED (2026-12-12, owner decision later that day). THE ROUTE CHANGED: the two environments are
-- separated by a **SECOND SUPABASE PROJECT FOR `app`** (demo keeps the current one), NOT by a marker
-- column. So this file STAYS ON FILE, kept as the prepared record of the route that was NOT taken, and
-- **MUST NOT BE APPLIED** to any project. Why it could have been dangerous to leave ambiguous: a wildcard
-- push of `supabase/migrations/*.sql` would pick this file up, so the apply step for the new project lists
-- migrations **001 → 047 by explicit filename**. The plain report (cost, steps, separation, rollback,
-- and the read-only checks behind it) is `PROJECT_STATUS.md` → `§THE SUPABASE SEPARATION REPORT`; the
-- replacement decision is `MASTER_TRACKER.md` → `§OWNER DIRECTIVE 2026-12-12`. Its gate
-- (`scripts/validate-row-mode.mjs`, 13/13) is UNCHANGED and still passes: it keeps proving this file is
-- preparation-only, additive, and complete for the tables it names.
--
-- ⚠ THIS FILE IS PREPARED, NOT EXECUTED — **PREPARATION ONLY / NOT APPLIED**. THE SAFE ORDER
-- (MEASURED 2026-12-12; the batch plan 0.4-A1 … 0.4-A5 lives in `MASTER_TRACKER.md` §STAGE 0):
--   1. APPLY this marker FIRST. It is additive: every existing row becomes `demo`, and NO code reads
--      the column yet, so nothing changes behaviourally.
--   2. THEN deploy the stamping code (0.4-A2). A write that names `mode` FAILS with a missing-column
--      error (PostgREST `PGRST204`) when the marker has NOT been applied — so the marker MUST be
--      applied BEFORE that code is deployed, or EVERY platform write breaks.
--   3. THEN deploy the read filter (0.4-A3) — never before the stamping: a live row written while
--      unstamped would be marked `demo` and hidden from the live reads.
--   4. THEN the gate (0.4-A4); 0.4-A5 records the apply, its read-back and the proof nothing was lost.
--
-- WHY THIS EXISTS (owner decision, 2026-12-12 — Option A). `demo.mercenta.co.uk` and
-- `app.mercenta.co.uk` are ONE build served from ONE Supabase project (`jcjevaepsweoeiawfurr`), so
-- they share ONE database. The DATA MODE is already separated on the READ side (the address decides
-- it: `src/config/activeHost.ts` → `environmentModeForHost()`, consumed by
-- `src/config/environment.ts`; a seed is refused in live via `seedFallback`). What was NOT separated
-- is the WRITE side: a demonstration-copy write lands in the SAME ROWS the live site reads. This
-- migration adds the marker that lets every row say which copy it belongs to.
--
-- §REPOINTED 2026-12-12 (owner decision later that day) — SUPERSEDED. The owner did NOT reject a second
-- project: the decision is a second Supabase project **for `app`** (the live app), with demo keeping the
-- current one. The superseded line, kept verbatim so it cannot be re-quoted as current: "THE OWNER
-- REJECTED THE ALTERNATIVE. A second Supabase project for the demonstration copy was declined."
--
-- THIS MIGRATION IS ADDITIVE AND LOSES NOTHING.
--   · `ADD COLUMN IF NOT EXISTS` — safe to re-run; no existing column is altered, renamed or dropped.
--   · The CHECK is added GUARDED (DROP … IF EXISTS, then ADD) so a re-run is a no-op.
--   · NOTHING is deleted, truncated or rewritten, and NO existing row's other columns change.
--
-- THE DEFAULT IS `'demo'`, AND THAT IS DELIBERATE (fail-closed for isolation). Every row that exists
-- today is demonstration data: the live platform has never been used (`app.mercenta.co.uk` is not
-- deployed and the owner's decision is that live STARTS EMPTY). So backfilling to `'demo'` is
-- correct. Going forward the default also means a write that FORGETS to stamp cannot leak
-- demonstration data ONTO the live site — the failure direction is "a live row is not shown", which
-- batch 0.4-A4's gate catches loudly, rather than "sample data appears to a real brand". A later
-- batch may tighten this to NO default once every write path stamps explicitly.

-- WHICH TABLES — and which are deliberately NOT included. Every table the platform reads or writes as
-- BUSINESS STATE is included. Four tables are EXCLUDED on purpose, because they are ONE shared
-- instance that serves both addresses rather than per-copy state:
--   · `homepage_content`        — the public marketing site's content (one owner, shared);
--   · `platform_admin_state`    — the Super-Admin switch/config store (one owner, shared);
--   · `integration_connections` — credential records (shared infrastructure);
--   · `xero_connections`        — the Xero OAuth token store (shared infrastructure; the demo
--                                 SIMULATES Xero, so it never writes a live token).
-- This list IS the single owner: the gate `scripts/validate-row-mode.mjs` READS it from this file and
-- fails if a table is missing, duplicated, or if an excluded table is silently skipped.
--
-- AFTER THIS BATCH (do not start one before the previous is verified):
--   0.4-A2 stamp every write with the current mode · 0.4-A3 filter every read by it ·
--   0.4-A4 the gate that fails on a missing stamp or filter · 0.4-A5 apply in ONE transaction,
--   read back, prove nothing was destroyed, verify on the demo.

-- ── BUSINESS STATE ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.applications DROP CONSTRAINT IF EXISTS applications_mode_check;
ALTER TABLE public.applications ADD CONSTRAINT applications_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_applications_mode ON public.applications(mode);

ALTER TABLE public.preaudit_assessments ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.preaudit_assessments DROP CONSTRAINT IF EXISTS preaudit_assessments_mode_check;
ALTER TABLE public.preaudit_assessments ADD CONSTRAINT preaudit_assessments_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_preaudit_assessments_mode ON public.preaudit_assessments(mode);

ALTER TABLE public.brands ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.brands DROP CONSTRAINT IF EXISTS brands_mode_check;
ALTER TABLE public.brands ADD CONSTRAINT brands_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_brands_mode ON public.brands(mode);

ALTER TABLE public.brand_onboarding ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.brand_onboarding DROP CONSTRAINT IF EXISTS brand_onboarding_mode_check;
ALTER TABLE public.brand_onboarding ADD CONSTRAINT brand_onboarding_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_brand_onboarding_mode ON public.brand_onboarding(mode);

ALTER TABLE public.brand_agreements ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.brand_agreements DROP CONSTRAINT IF EXISTS brand_agreements_mode_check;
ALTER TABLE public.brand_agreements ADD CONSTRAINT brand_agreements_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_brand_agreements_mode ON public.brand_agreements(mode);

ALTER TABLE public.brand_asin_scope ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.brand_asin_scope DROP CONSTRAINT IF EXISTS brand_asin_scope_mode_check;
ALTER TABLE public.brand_asin_scope ADD CONSTRAINT brand_asin_scope_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_brand_asin_scope_mode ON public.brand_asin_scope(mode);

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_mode_check;
ALTER TABLE public.products ADD CONSTRAINT products_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_products_mode ON public.products(mode);

ALTER TABLE public.purchase_orders ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.purchase_orders DROP CONSTRAINT IF EXISTS purchase_orders_mode_check;
ALTER TABLE public.purchase_orders ADD CONSTRAINT purchase_orders_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_purchase_orders_mode ON public.purchase_orders(mode);

ALTER TABLE public.purchase_order_lines ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.purchase_order_lines DROP CONSTRAINT IF EXISTS purchase_order_lines_mode_check;
ALTER TABLE public.purchase_order_lines ADD CONSTRAINT purchase_order_lines_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_purchase_order_lines_mode ON public.purchase_order_lines(mode);

ALTER TABLE public.shipments ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.shipments DROP CONSTRAINT IF EXISTS shipments_mode_check;
ALTER TABLE public.shipments ADD CONSTRAINT shipments_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_shipments_mode ON public.shipments(mode);

ALTER TABLE public.shipment_cartons ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.shipment_cartons DROP CONSTRAINT IF EXISTS shipment_cartons_mode_check;
ALTER TABLE public.shipment_cartons ADD CONSTRAINT shipment_cartons_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_shipment_cartons_mode ON public.shipment_cartons(mode);

ALTER TABLE public.deductions ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.deductions DROP CONSTRAINT IF EXISTS deductions_mode_check;
ALTER TABLE public.deductions ADD CONSTRAINT deductions_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_deductions_mode ON public.deductions(mode);

ALTER TABLE public.commerce_activities ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.commerce_activities DROP CONSTRAINT IF EXISTS commerce_activities_mode_check;
ALTER TABLE public.commerce_activities ADD CONSTRAINT commerce_activities_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_commerce_activities_mode ON public.commerce_activities(mode);

ALTER TABLE public.commerce_invoices ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.commerce_invoices DROP CONSTRAINT IF EXISTS commerce_invoices_mode_check;
ALTER TABLE public.commerce_invoices ADD CONSTRAINT commerce_invoices_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_commerce_invoices_mode ON public.commerce_invoices(mode);

ALTER TABLE public.commerce_payments ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.commerce_payments DROP CONSTRAINT IF EXISTS commerce_payments_mode_check;
ALTER TABLE public.commerce_payments ADD CONSTRAINT commerce_payments_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_commerce_payments_mode ON public.commerce_payments(mode);

ALTER TABLE public.commerce_purchase_orders ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.commerce_purchase_orders DROP CONSTRAINT IF EXISTS commerce_purchase_orders_mode_check;
ALTER TABLE public.commerce_purchase_orders ADD CONSTRAINT commerce_purchase_orders_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_commerce_purchase_orders_mode ON public.commerce_purchase_orders(mode);

ALTER TABLE public.commercial_readiness_records ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.commercial_readiness_records DROP CONSTRAINT IF EXISTS commercial_readiness_records_mode_check;
ALTER TABLE public.commercial_readiness_records ADD CONSTRAINT commercial_readiness_records_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_commercial_readiness_records_mode ON public.commercial_readiness_records(mode);

ALTER TABLE public.compliance_docs ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.compliance_docs DROP CONSTRAINT IF EXISTS compliance_docs_mode_check;
ALTER TABLE public.compliance_docs ADD CONSTRAINT compliance_docs_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_compliance_docs_mode ON public.compliance_docs(mode);

ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.contracts DROP CONSTRAINT IF EXISTS contracts_mode_check;
ALTER TABLE public.contracts ADD CONSTRAINT contracts_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_contracts_mode ON public.contracts(mode);

ALTER TABLE public.crm_notes ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.crm_notes DROP CONSTRAINT IF EXISTS crm_notes_mode_check;
ALTER TABLE public.crm_notes ADD CONSTRAINT crm_notes_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_crm_notes_mode ON public.crm_notes(mode);

ALTER TABLE public.crm_tasks ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.crm_tasks DROP CONSTRAINT IF EXISTS crm_tasks_mode_check;
ALTER TABLE public.crm_tasks ADD CONSTRAINT crm_tasks_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_crm_tasks_mode ON public.crm_tasks(mode);

ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_mode_check;
ALTER TABLE public.messages ADD CONSTRAINT messages_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_messages_mode ON public.messages(mode);

ALTER TABLE public.billing_invoices ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.billing_invoices DROP CONSTRAINT IF EXISTS billing_invoices_mode_check;
ALTER TABLE public.billing_invoices ADD CONSTRAINT billing_invoices_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_billing_invoices_mode ON public.billing_invoices(mode);

ALTER TABLE public.catalog_submissions ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.catalog_submissions DROP CONSTRAINT IF EXISTS catalog_submissions_mode_check;
ALTER TABLE public.catalog_submissions ADD CONSTRAINT catalog_submissions_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_catalog_submissions_mode ON public.catalog_submissions(mode);

ALTER TABLE public.routing_decisions ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.routing_decisions DROP CONSTRAINT IF EXISTS routing_decisions_mode_check;
ALTER TABLE public.routing_decisions ADD CONSTRAINT routing_decisions_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_routing_decisions_mode ON public.routing_decisions(mode);

ALTER TABLE public.bi_prospects ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.bi_prospects DROP CONSTRAINT IF EXISTS bi_prospects_mode_check;
ALTER TABLE public.bi_prospects ADD CONSTRAINT bi_prospects_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_bi_prospects_mode ON public.bi_prospects(mode);

ALTER TABLE public.bi_prospect_changes ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.bi_prospect_changes DROP CONSTRAINT IF EXISTS bi_prospect_changes_mode_check;
ALTER TABLE public.bi_prospect_changes ADD CONSTRAINT bi_prospect_changes_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_bi_prospect_changes_mode ON public.bi_prospect_changes(mode);

ALTER TABLE public.bi_snapshots ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.bi_snapshots DROP CONSTRAINT IF EXISTS bi_snapshots_mode_check;
ALTER TABLE public.bi_snapshots ADD CONSTRAINT bi_snapshots_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_bi_snapshots_mode ON public.bi_snapshots(mode);

ALTER TABLE public.bi_intelligence_runs ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.bi_intelligence_runs DROP CONSTRAINT IF EXISTS bi_intelligence_runs_mode_check;
ALTER TABLE public.bi_intelligence_runs ADD CONSTRAINT bi_intelligence_runs_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_bi_intelligence_runs_mode ON public.bi_intelligence_runs(mode);

ALTER TABLE public.acquisition_events ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.acquisition_events DROP CONSTRAINT IF EXISTS acquisition_events_mode_check;
ALTER TABLE public.acquisition_events ADD CONSTRAINT acquisition_events_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_acquisition_events_mode ON public.acquisition_events(mode);

ALTER TABLE public.acquisition_opportunities ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.acquisition_opportunities DROP CONSTRAINT IF EXISTS acquisition_opportunities_mode_check;
ALTER TABLE public.acquisition_opportunities ADD CONSTRAINT acquisition_opportunities_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_acquisition_opportunities_mode ON public.acquisition_opportunities(mode);

ALTER TABLE public.acquisition_outreach ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.acquisition_outreach DROP CONSTRAINT IF EXISTS acquisition_outreach_mode_check;
ALTER TABLE public.acquisition_outreach ADD CONSTRAINT acquisition_outreach_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_acquisition_outreach_mode ON public.acquisition_outreach(mode);

ALTER TABLE public.acquisition_responses ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.acquisition_responses DROP CONSTRAINT IF EXISTS acquisition_responses_mode_check;
ALTER TABLE public.acquisition_responses ADD CONSTRAINT acquisition_responses_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_acquisition_responses_mode ON public.acquisition_responses(mode);

ALTER TABLE public.audit_log ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.audit_log DROP CONSTRAINT IF EXISTS audit_log_mode_check;
ALTER TABLE public.audit_log ADD CONSTRAINT audit_log_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_audit_log_mode ON public.audit_log(mode);

ALTER TABLE public.spapi_access_audit ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.spapi_access_audit DROP CONSTRAINT IF EXISTS spapi_access_audit_mode_check;
ALTER TABLE public.spapi_access_audit ADD CONSTRAINT spapi_access_audit_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_spapi_access_audit_mode ON public.spapi_access_audit(mode);

ALTER TABLE public.xero_sync_log ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'demo';
ALTER TABLE public.xero_sync_log DROP CONSTRAINT IF EXISTS xero_sync_log_mode_check;
ALTER TABLE public.xero_sync_log ADD CONSTRAINT xero_sync_log_mode_check CHECK (mode IN ('demo','live'));
CREATE INDEX IF NOT EXISTS idx_xero_sync_log_mode ON public.xero_sync_log(mode);

-- ── AUDIT TRAIL TABLES — stamped, and the ONE place a read must NOT filter ─────────────────────
-- `audit_log` and `spapi_access_audit` are STAMPED so a demonstration action is distinguishable from
-- a real one, but their reads are NEVER filtered by mode: `.clinerules/mercenta-business-model.md`
-- requires that history is never destroyed or hidden. Batch 0.4-A4's gate encodes that exception.

COMMENT ON COLUMN audit_log.mode IS
  'Which copy produced this record: ''demo'' (demonstration) or ''live''. STAMPED for every row; audit reads are NEVER filtered by it — history is never hidden (see 048_add_row_mode.sql and the A4 gate).';
COMMENT ON COLUMN applications.mode IS
  'Which copy this row belongs to: ''demo'' (demonstration) or ''live''. Reads filter by the current address''s mode; writes stamp it. Default ''demo'' is fail-closed so a forgotten stamp cannot leak demonstration data onto the live site.';

-- NOTHING ELSE IS TOUCHED. No column is dropped, renamed or retyped; no row is deleted; no policy,
-- function or table is created or removed; no data is moved. Every statement above is idempotent, so
-- this file is safe to re-run.




