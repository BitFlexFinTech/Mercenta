-- §Stage 0.3b — PLATFORM ADMIN STATE (2026-12-06).
--
-- WHY: the platform's admin/partner surfaces (Command Centre, Brand CRM, Marketing
-- Studio, Workflows, DHL portal) read `/api/admin/overview` — served only by the local
-- Node server (`server.ts` → `server/platformState.ts`, an IN-MEMORY store). On the
-- static host there is no server, so those calls fail and the screens error. §Stage 0
-- moves that data onto Supabase (the platform's single back-end, no VPS).
--
-- SHAPE: ONE table holding the platform admin state, one row per artefact, keyed by
-- (collection, id), the artefact stored VERBATIM in `payload jsonb`. This mirrors the
-- established persistence pattern (020/021/022/023/031: typed key columns + `payload`
-- jsonb) so a client read re-assembles the overview EXACTLY as the server produced it,
-- with no field re-mapping and no fabrication. `collection` is one of: tenants,
-- onboarding, cases, liveMessages, purchaseOrders, campaigns, payouts, crmNotes,
-- agencies, commercialSettings.
--
-- TENANCY + RLS: RLS is enabled with the SAME posture as the other admin-owned tables
-- (021/023/031) — an admin policy (super_admin / admin_staff) plus a brand-own policy
-- (`brand_id = jwt tenant_id`) — and NO blanket allow-all. Live admin data therefore
-- requires an authenticated role; it is never world-readable.
--
-- NON-DESTRUCTIVE: purely additive; it alters/drops nothing.
--
-- IRREVERSIBLE-NEUTRAL: this migration may later be applied to the live project; the
-- seed rows are the platform's OWN demo fixtures (§Stage 0.3b), reproduced verbatim.

CREATE TABLE IF NOT EXISTS platform_admin_state (
  collection text NOT NULL,
  id text NOT NULL,
  brand_id text,
  vertical text,
  payload jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  PRIMARY KEY (collection, id)
);

CREATE INDEX IF NOT EXISTS idx_pas_collection ON platform_admin_state(collection);
CREATE INDEX IF NOT EXISTS idx_pas_brand      ON platform_admin_state(brand_id);
CREATE INDEX IF NOT EXISTS idx_pas_vertical   ON platform_admin_state(vertical);

ALTER TABLE platform_admin_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_platform_admin_state" ON platform_admin_state
  FOR ALL
  USING ((auth.jwt() ->> 'role') IN ('super_admin', 'admin_staff'));

CREATE POLICY "brand_own_platform_admin_state" ON platform_admin_state
  FOR ALL
  USING (brand_id = (auth.jwt() ->> 'tenant_id'));


-- §R68 (2026-12-15) — THE FIXTURES THAT USED TO FOLLOW THIS SCHEMA HAVE MOVED OUT.
-- The TABLE, its indexes and its RLS policies ABOVE stay: every project needs them.
-- The demonstration ROWS now live in supabase/demo-seed/032x_platform_admin_state_fixtures.sql and are
-- applied ONLY to the demonstration project by scripts/seed-demo-project.sh.
-- WHY: a migration reaches EVERY project, including the LIVE project app.mercenta.co.uk reads, and the
-- owner reported that leak on 2026-12-15. PROVEN INERT by scripts/validate-demo-seed-scope.mjs.
