-- §Stage 0.4x (2026-12-10) — XERO IS A PLATFORM-LEVEL CONNECTION, NOT A PER-BRAND ONE.
--
-- THE CORRECTION (owner directive 2026-12-10). Xero is Mercenta's OWN company accounting connection:
-- it is set up ONCE by the Super Admin, at platform level, and it is NOT per brand. Migration 019
-- modelled it as `partner_id uuid NOT NULL REFERENCES brands(id)` — a NOT NULL foreign key to
-- `brands` — which forced a brand to exist before accounting could be connected (the "open a brand
-- first" requirement the owner has now removed) and which never described Mercenta's own books.
--
-- IT DESTROYS NO DATA.
--   · `partner_id` is made NULLABLE — it is NEVER dropped, and no column is dropped anywhere.
--   · Every existing row is left EXACTLY as it is. A brand-scoped row remains perfectly valid and
--     keeps working unchanged; a NULL `partner_id` is the documented PLATFORM scope.
--   · `xero_sync_log.partner_id` is made nullable for the same reason: the platform connection's
--     sync log belongs to no brand.
--
-- AT MOST ONE PLATFORM ROW. A partial UNIQUE index on a CONSTANT expression (`partner_id IS NULL`,
-- which is TRUE for every row inside the index) permits exactly ONE row with `partner_id IS NULL`,
-- so two competing "company accounting" connections cannot exist.
--
-- RLS. The platform row is an OPERATOR row (Super Admin / admin staff) and never a brand row, so an
-- explicit operator policy is added; the two brand policies from 019 are untouched, so nothing a
-- brand could reach before is widened.

ALTER TABLE xero_connections ALTER COLUMN partner_id DROP NOT NULL;
ALTER TABLE xero_sync_log   ALTER COLUMN partner_id DROP NOT NULL;

COMMENT ON COLUMN xero_connections.partner_id IS
  'The brand this connection belongs to, or NULL for the PLATFORM-LEVEL connection (Mercenta''s own '
  'company accounting, set up once by the Super Admin). Xero is NOT per brand. A brand-scoped row '
  'remains valid for back-compatibility; nothing creates one any more.';
COMMENT ON COLUMN xero_sync_log.partner_id IS
  'The brand this sync belongs to, or NULL when the operation belongs to the PLATFORM-LEVEL Xero '
  'connection (Mercenta''s own company accounting).';

CREATE UNIQUE INDEX IF NOT EXISTS xero_connections_one_platform_row
  ON xero_connections ((partner_id IS NULL)) WHERE partner_id IS NULL;

DROP POLICY IF EXISTS "operator_platform_xero_connection" ON xero_connections;
CREATE POLICY "operator_platform_xero_connection" ON xero_connections
  FOR ALL
  USING (partner_id IS NULL AND (auth.jwt() ->> 'role') IN ('super_admin', 'admin_staff'))
  WITH CHECK (partner_id IS NULL AND (auth.jwt() ->> 'role') IN ('super_admin', 'admin_staff'));
