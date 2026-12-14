-- §R51 — VENDOR (1P) API PERSISTENCE.
--
-- The durable home for the Amazon VENDOR (1P) data the brand portal shows: the
-- purchase orders, their lines, the shipments, and the sync-run log. This is the
-- foundation the R51 slice's sync job writes into and its views read from.
--
-- WHY ITS OWN TABLES (and not a table that already exists):
--   · `purchase_orders` (004) and `shipments` (006) are keyed on a UUID `brand_id`
--     with RLS `brand_id = (auth.jwt() ->> 'tenant_id')::uuid`, but the tenants this
--     platform actually signs in as are TEXT ids (`brand-test-pecans`, a brand's own
--     slug). A text tenant can NEVER satisfy that uuid cast, so those tables are
--     unusable for the portal — the already-recorded §R8-M3 finding ("the brands
--     browser read is RLS-refused for a non-uuid tenant").
--   · `commerce_purchase_orders` (023) uses the right SHAPE but is the
--     OPERATIONAL-SIMULATION namespace (PO → ack → fulfil → invoice → pay); the
--     Amazon vendor read is a different concern and must not be filed there.
--
-- SHAPE — the SAME pattern as 022/023: ONE database, ONE persistence port,
-- canonical TEXT keys (`id` = the artefact's CANONICAL id, so a replay is an
-- idempotent upsert that updates in place), the typed columns queries and RLS need,
-- and the full domain artefact in `payload jsonb`.
--
-- TENANCY (RLS): every row belongs to the brand tenant that owns it
-- (`brand_id`/`tenant_id` carried directly, so the policy is a direct TEXT
-- comparison and never a uuid join). A brand session reads ONLY its own rows;
-- Mercenta staff (super_admin / admin_staff) read every row. RLS is ENABLED on
-- every table with NO blanket allow-all policy.
--
-- MOCK-FIRST IS PRESERVED: `simulated` is NOT NULL on every row, so a record that
-- could never have been produced by a live Amazon call is recorded as such and can
-- never later be mistaken for real channel activity. No external outcome is
-- fabricated by this schema and no figure is invented — where Amazon refuses a read
-- the row is simply absent and the view says "Unavailable, awaiting Amazon
-- permission".
--
-- ADDITIVE ONLY: creates new tables; alters or drops NOTHING created by 001–048, and
-- does NOT touch 048 (the SHELVED row-mode marker) or 047.
--
-- NOT YET APPLIED: written and gate-covered by `scripts/validate-vendor-persistence.mjs`.
-- It reaches a Supabase project only through that project's own migration path, and is
-- not applied by the commit that adds it.

/* ── vendor_sync_runs — one row per scheduled pull (the run log) ───────────── */

CREATE TABLE IF NOT EXISTS vendor_sync_runs (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  source text NOT NULL,
  status text NOT NULL,
  simulated boolean NOT NULL DEFAULT true,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  counts jsonb,
  error text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vendor_sync_runs_tenant ON vendor_sync_runs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_vendor_sync_runs_status ON vendor_sync_runs(status);
CREATE INDEX IF NOT EXISTS idx_vendor_sync_runs_started ON vendor_sync_runs(started_at);

ALTER TABLE vendor_sync_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_vendor_sync_runs" ON vendor_sync_runs
  FOR ALL
  USING ((auth.jwt() ->> 'role') IN ('super_admin', 'admin_staff'));

CREATE POLICY "brand_own_vendor_sync_runs" ON vendor_sync_runs
  FOR ALL
  USING (tenant_id = (auth.jwt() ->> 'tenant_id'));

/* ── vendor_purchase_orders — the retail channel's PO, addressed to Mercenta ── */

CREATE TABLE IF NOT EXISTS vendor_purchase_orders (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  brand_id text NOT NULL,
  po_number text NOT NULL,
  vendor_code text,
  status text NOT NULL,
  currency text,
  ordered_amount numeric,
  order_date timestamptz,
  ship_window_start date,
  ship_window_end date,
  delivery_window_start date,
  delivery_window_end date,
  simulated boolean NOT NULL DEFAULT true,
  payload jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vendor_po_tenant ON vendor_purchase_orders(tenant_id);
CREATE INDEX IF NOT EXISTS idx_vendor_po_brand ON vendor_purchase_orders(brand_id);
CREATE INDEX IF NOT EXISTS idx_vendor_po_number ON vendor_purchase_orders(po_number);
CREATE INDEX IF NOT EXISTS idx_vendor_po_status ON vendor_purchase_orders(status);

ALTER TABLE vendor_purchase_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_vendor_purchase_orders" ON vendor_purchase_orders
  FOR ALL
  USING ((auth.jwt() ->> 'role') IN ('super_admin', 'admin_staff'));

CREATE POLICY "brand_own_vendor_purchase_orders" ON vendor_purchase_orders
  FOR ALL
  USING (brand_id = (auth.jwt() ->> 'tenant_id'));

/* ── vendor_po_lines — one row per ordered line of a vendor PO ─────────────── */

CREATE TABLE IF NOT EXISTS vendor_po_lines (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  brand_id text NOT NULL,
  po_id text NOT NULL,
  asin text,
  ean text,
  vendor_sku text,
  ordered_qty int,
  accepted_qty int,
  unit_cost numeric,
  currency text,
  status text,
  simulated boolean NOT NULL DEFAULT true,
  payload jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vendor_po_lines_tenant ON vendor_po_lines(tenant_id);
CREATE INDEX IF NOT EXISTS idx_vendor_po_lines_brand ON vendor_po_lines(brand_id);
CREATE INDEX IF NOT EXISTS idx_vendor_po_lines_po ON vendor_po_lines(po_id);
CREATE INDEX IF NOT EXISTS idx_vendor_po_lines_asin ON vendor_po_lines(asin);

ALTER TABLE vendor_po_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_vendor_po_lines" ON vendor_po_lines
  FOR ALL
  USING ((auth.jwt() ->> 'role') IN ('super_admin', 'admin_staff'));

CREATE POLICY "brand_own_vendor_po_lines" ON vendor_po_lines
  FOR ALL
  USING (brand_id = (auth.jwt() ->> 'tenant_id'));

/* ── vendor_shipments — the ASN a brand/Mercenta sends into an Amazon FC ────── */

CREATE TABLE IF NOT EXISTS vendor_shipments (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  brand_id text NOT NULL,
  po_id text,
  shipment_confirmation_id text,
  ship_to_fc text,
  carrier text,
  tracking text,
  units int,
  status text,
  simulated boolean NOT NULL DEFAULT true,
  payload jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vendor_shipments_tenant ON vendor_shipments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_vendor_shipments_brand ON vendor_shipments(brand_id);
CREATE INDEX IF NOT EXISTS idx_vendor_shipments_po ON vendor_shipments(po_id);
CREATE INDEX IF NOT EXISTS idx_vendor_shipments_status ON vendor_shipments(status);

ALTER TABLE vendor_shipments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_vendor_shipments" ON vendor_shipments
  FOR ALL
  USING ((auth.jwt() ->> 'role') IN ('super_admin', 'admin_staff'));

CREATE POLICY "brand_own_vendor_shipments" ON vendor_shipments
  FOR ALL
  USING (brand_id = (auth.jwt() ->> 'tenant_id'));
