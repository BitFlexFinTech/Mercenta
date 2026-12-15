-- §R68 (2026-12-15) — MOVED, NOT REWRITTEN. This file is the DEMONSTRATION seed that used to live in
-- supabase/migrations/. Its SQL statements are UNCHANGED. It is applied ONLY to the demonstration
-- project, by scripts/seed-demo-project.sh. Where the text below calls 016/033 a "migration", read
-- "the demonstration seed file"; the technical meaning is unchanged.

-- §CORRECTION (2026-12-12) — THE SEEDED DEMO SHIPPING ROWS CARRY THE CARRIER IDENTITY AGAIN.
--
-- WHY. The owner corrected the concealment rule. A brand SHOULD see which carrier is
-- shipping its goods — carrier name, service name, tracking number, waybill. What a brand
-- must NEVER see is the commercial back end: Mercenta's carrier account numbers and
-- billing group (238152931, 1005267648), the raw carrier cost, negotiated rates,
-- discounts, the commission percentage or margin, EasyPost and its IDs (ca_, shp_, rate_,
-- label URLs), and carrier credit terms such as "DHL Express Credit Account" or Net-30.
-- The brand sees Mercenta's final Freight Rate under a Mercenta billing reference (MER-).
--
-- Migration 044 (2026-12-11) whitened these seeded rows to the Mercenta channel identity,
-- because the rule of that time banned the carrier name. This NEW migration RESTORES the
-- carrier's own waybill prefix and the carrier's own service name in EXACTLY the rows 044
-- changed, and in nothing else.
--
-- NOTHING IS DESTROYED, AND A RE-RUN IS A NO-OP. Every statement is guarded on the CURRENT
-- (Mercenta) value it replaces, so it matches a real seeded row exactly once; a row that
-- does not still hold that value — a genuine booking, or an operator's edit — is left
-- exactly as it is. 033 and 016 are APPLIED history and are NOT edited.
--
-- THE ROW `id` IS UNCHANGED ON PURPOSE. The id is the row's internal key and is never
-- returned to a viewer (every reader selects `payload`), so changing a primary-key value
-- would be a data-shape change the owner did not ask for.
--
-- THE RESTORED PREFIXES AGREE WITH THE ROWS. Every seeded `shipments` row ALREADY carries
-- a `carrier` column (dhl / fedex / bak / palletline / amazon_partner), so restoring the
-- matching tracking prefix makes the row consistent with itself instead of contradicting it.
--
-- ONE ADDITIONAL LINE, AND WHY: 044 also rewrote the first booking's tracking-event copy to
-- "Collected by the Mercenta courier". Left as-is beside a DHL waybill and a DHL service
-- name it would be a FALSE statement about who collected the consignment, so it is restored
-- to the carrier-accurate line it replaced. It is in the same guarded statement.

/* ── 1. The two seeded DHL bookings → the carrier's own identity ─────────────────── */

UPDATE platform_admin_state
   SET payload = payload
         || jsonb_build_object(
              'waybillNumber', 'DHL-884102941',
              'serviceCode',   'P',
              'serviceName',   'DHL Express Worldwide (Priority)')
         || jsonb_build_object(
              'trackingEvents',
              jsonb_set(
                payload -> 'trackingEvents',
                '{1,description}',
                to_jsonb('Collected by DHL Express courier (24 cases / 196.0 kg)'::text),
                true)),
       updated_at = now()
 WHERE collection = 'dhlShipments'
   AND id = 'DHL-884102941'
   AND payload ->> 'waybillNumber' = 'MER-884102941';

UPDATE platform_admin_state
   SET payload = payload
         || jsonb_build_object(
              'waybillNumber', 'DHL-741905312',
              'serviceCode',   'Y',
              'serviceName',   'DHL Express 12:00 (Timed Noon)'),
       updated_at = now()
 WHERE collection = 'dhlShipments'
   AND id = 'DHL-741905312'
   AND payload ->> 'waybillNumber' = 'MER-741905312';

/* ── 2. The seeded pickup for the same consignment ─────────────────────────────── */

UPDATE platform_admin_state
   SET payload = payload || jsonb_build_object('waybillNumber', 'DHL-884102941'),
       updated_at = now()
 WHERE collection = 'dhlPickups'
   AND id = 'DHL-884102941'
   AND payload ->> 'waybillNumber' = 'MER-884102941';

/* ── 3. The seeded shipments (migration 016) → their own carrier's prefix ───────── */
/* One statement per row, guarded on the current Mercenta value: a re-run matches nothing. */

UPDATE shipments SET tracking = 'DHL-PO-9007' WHERE id = 'd0000000-0000-0000-0000-000000000001' AND tracking = 'MER-PO-9007';
UPDATE shipments SET tracking = 'FDX-PO-9008' WHERE id = 'd0000000-0000-0000-0000-000000000002' AND tracking = 'MER-PO-9008';
UPDATE shipments SET tracking = 'BAK-PO-9009' WHERE id = 'd0000000-0000-0000-0000-000000000003' AND tracking = 'MER-PO-9009';
UPDATE shipments SET tracking = 'PAL-PO-9010' WHERE id = 'd0000000-0000-0000-0000-000000000004' AND tracking = 'MER-PO-9010';
UPDATE shipments SET tracking = 'AMZ-PO-9011' WHERE id = 'd0000000-0000-0000-0000-000000000005' AND tracking = 'MER-PO-9011';
UPDATE shipments SET tracking = 'DHL-PO-9012' WHERE id = 'd0000000-0000-0000-0000-000000000006' AND tracking = 'MER-PO-9012';
UPDATE shipments SET tracking = 'FDX-PO-9021' WHERE id = 'd0000000-0000-0000-0000-000000000007' AND tracking = 'MER-PO-9021';
