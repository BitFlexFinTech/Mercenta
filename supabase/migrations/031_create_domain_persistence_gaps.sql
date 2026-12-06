-- §Phase 2 / §Stage 0.3 — DOMAIN PERSISTENCE GAPS (2026-12-06).
--
-- WHY: the platform's persistence port (`src/lib/data/domainRepository.ts` in the
-- platform repo) declares THREE tables that NO migration ever created, so every
-- write/read for them would fail with HTTP 404 (code PGRST205) the moment browser
-- Supabase credentials are configured:
--   · `preaudit_assessments`        (§Phase 1 — Explore UK Market Fit)
--   · `routing_decisions`           (§Phase 2 — the routing gateway)
--   · `commercial_readiness_records`(§Phase 2 — commercial readiness)
-- This migration closes that gap in the EXISTING database — no second database,
-- no second store, no duplicate identity. It is the same defect class reviewed in
-- `022_create_catalog_persistence.sql` (a table referenced in code but never
-- migrated) and is fixed the same way.
--
-- SHAPE: mirrors 020/021/022/023 EXACTLY — the canonical typed key columns that
-- queries and RLS need, plus the full domain artefact in `payload jsonb`. `id` is
-- the artefact's CANONICAL deterministic id (e.g. `commercial-readiness-<assessmentId>`
-- / the decision's idempotency id), so re-running an identical evaluation is an
-- idempotent upsert that updates in place instead of duplicating a row.
--
-- TENANCY: an ops-owned row carries the Mercenta ops tenant; a handed-off row
-- carries the brand tenant. A brand session may read only its OWN rows; Mercenta
-- staff (super_admin / admin_staff) may read every row. RLS is enabled with no
-- blanket allow-all policy.
--
-- NON-DESTRUCTIVE: purely additive. It does not alter or drop any table created by
-- migrations 001–030.

/* ── preaudit_assessments — one record per Explore-UK-Market-Fit assessment ── */

CREATE TABLE IF NOT EXISTS preaudit_assessments (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  brand_id text,
  status text,
  qualification text,
  simulated boolean NOT NULL DEFAULT true,
  payload jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_preaudit_tenant ON preaudit_assessments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_preaudit_brand  ON preaudit_assessments(brand_id);
CREATE INDEX IF NOT EXISTS idx_preaudit_status ON preaudit_assessments(status);

ALTER TABLE preaudit_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_preaudit_assessments" ON preaudit_assessments
  FOR ALL
  USING ((auth.jwt() ->> 'role') IN ('super_admin', 'admin_staff'));

CREATE POLICY "brand_own_preaudit_assessments" ON preaudit_assessments
  FOR ALL
  USING (brand_id = (auth.jwt() ->> 'tenant_id'));

/* ── routing_decisions — one auditable gateway decision per evaluation ────── */

CREATE TABLE IF NOT EXISTS routing_decisions (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  brand_id text,
  gateway_kind text,
  refused boolean NOT NULL DEFAULT false,
  terminal boolean NOT NULL DEFAULT false,
  idempotency_key text,
  payload jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_routing_tenant ON routing_decisions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_routing_brand  ON routing_decisions(brand_id);
CREATE INDEX IF NOT EXISTS idx_routing_kind   ON routing_decisions(gateway_kind);
CREATE INDEX IF NOT EXISTS idx_routing_idem   ON routing_decisions(idempotency_key);

ALTER TABLE routing_decisions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_routing_decisions" ON routing_decisions
  FOR ALL
  USING ((auth.jwt() ->> 'role') IN ('super_admin', 'admin_staff'));

CREATE POLICY "brand_own_routing_decisions" ON routing_decisions
  FOR ALL
  USING (brand_id = (auth.jwt() ->> 'tenant_id'));

/* ── commercial_readiness_records — one record per readiness assessment ───── */

CREATE TABLE IF NOT EXISTS commercial_readiness_records (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  brand_id text,
  route text,
  refused boolean NOT NULL DEFAULT false,
  revision text,
  payload jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_crr_tenant ON commercial_readiness_records(tenant_id);
CREATE INDEX IF NOT EXISTS idx_crr_brand  ON commercial_readiness_records(brand_id);
CREATE INDEX IF NOT EXISTS idx_crr_route  ON commercial_readiness_records(route);

ALTER TABLE commercial_readiness_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_commercial_readiness_records" ON commercial_readiness_records
  FOR ALL
  USING ((auth.jwt() ->> 'role') IN ('super_admin', 'admin_staff'));

CREATE POLICY "brand_own_commercial_readiness_records" ON commercial_readiness_records
  FOR ALL
  USING (brand_id = (auth.jwt() ->> 'tenant_id'));
