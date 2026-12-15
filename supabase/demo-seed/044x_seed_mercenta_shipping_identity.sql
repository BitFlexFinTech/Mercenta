-- §R68 (2026-12-15) — MOVED, NOT REWRITTEN. This file is the DEMONSTRATION seed that used to live in
-- supabase/migrations/. Its SQL statements are UNCHANGED. It is applied ONLY to the demonstration
-- project, by scripts/seed-demo-project.sh. Where the text below calls 016/033 a "migration", read
-- "the demonstration seed file"; the technical meaning is unchanged.

-- §P9-UNBLOCK (2026-12-11) — THE SEEDED DEMO SHIPPING ROWS CARRY A MERCENTA IDENTITY.
--
-- WHY. The owner's carrier model is that the CARRIER BILLS MERCENTA and MERCENTA BILLS THE
-- BRAND — so a brand must never see a carrier name, prefix, product code or product name.
-- Two SEEDED DEMO rows broke that: they were written before the white-label model existed and
-- still carried the carrier's own waybill prefix and the carrier's own product name:
--
--   platform_admin_state / dhlShipments / 'DHL-884102941'  → waybill 'DHL-884102941',
--        serviceCode 'P', serviceName 'DHL Express Worldwide (Priority)'
--   platform_admin_state / dhlShipments / 'DHL-741905312'  → waybill 'DHL-741905312',
--        serviceCode 'Y', serviceName 'DHL Express 12:00 (Timed Noon)'
--   platform_admin_state / dhlPickups   / 'DHL-884102941'  → waybill 'DHL-884102941'
--   public.shipments (migration 016)    → tracking 'DHL-PO-9007', 'DHL-PO-9012' (+ 5 other
--        carrier prefixes: FDX- / BAK- / PAL- / AMZ-)
--
-- AND THEY ARE BRAND-VISIBLE: `supabase/functions/platform-dhl-shipments/index.ts` reads
-- `platform_admin_state` and returns the stored `payload` VERBATIM to a brand session
-- (filtered to the brand's own rows). The runtime booking path white-labels its payload
-- (§P5 `src/config/shippingChannels.ts`); these two SEEDED rows never did, so the DEPLOYED
-- demo showed a carrier waybill prefix and a carrier product name to a brand.
--
-- WHAT THIS DOES — AND WHAT IT DELIBERATELY DOES NOT.
--   · DEMO SEED ROWS ONLY. It updates the seeded shipping rows and NOTHING else. No table,
--     column, policy, function or other row is created, altered or removed.
--   · NO DATA IS DESTROYED. Every statement is guarded on the OLD value it is replacing, so
--     it matches a real seeded row and a second run is a NO-OP. A row that does not still
--     hold the carrier value is left exactly as it is; hence a re-run (or a later
--     `supabase db push`, which may legitimately replay this file) can never overwrite a
--     genuine booking or a value an operator has since changed.
--   · NEVER EDITING AN APPLIED MIGRATION. 033 and 016 are already applied on the demo
--     project, so they are untouched; this is a NEW correcting migration, applied after them.
--   · THE ONE OWNER OF THE BRAND-FACING IDENTITY IS THE PLATFORM's `src/config/shippingChannels.ts`
--     ('Mercenta Express Network — Priority' / '— Timed Noon' / '— Early Morning',
--     channel codes MER-EXPRESS-NETWORK[-NOON|-EARLY]). The values below are copied from
--     that owner, NOT invented here. `scripts/validate-seeded-demo-rows.mjs` fails if a
--     carrier prefix or a carrier product name returns to any seeded row.
--   · THE ROW `id` IS UNCHANGED ON PURPOSE. The id is the row's internal key; it is never
--     returned to any viewer (every reader selects `payload`), so it is not a carrier
--     identity a brand can see. Changing a primary key value would be a data-shape change the
--     owner did not ask for.
--
-- APPLIED TO THE DEMO PROJECT (jcjevaepsweoeiawfurr) as migration 044 on 2026-12-11, and
-- verified by reading the rows back (no 'DHL' token remains in any seeded payload).

/* ── 1. The two seeded DHL bookings → the Mercenta channel identity ─────────────── */

UPDATE platform_admin_state
   SET payload = payload
         || jsonb_build_object(
              'waybillNumber', 'MER-884102941',
              'serviceCode',   'MER-EXPRESS-NETWORK',
              'serviceName',   'Mercenta Express Network — Priority')
         || jsonb_build_object(
              'trackingEvents',
              jsonb_set(
                payload -> 'trackingEvents',
                '{1,description}',
                to_jsonb('Collected by the Mercenta courier (24 cases / 196.0 kg)'::text),
                true)),
       updated_at = now()
 WHERE collection = 'dhlShipments'
   AND id = 'DHL-884102941'
   AND payload ->> 'waybillNumber' = 'DHL-884102941'
   AND payload ->> 'serviceName' = 'DHL Express Worldwide (Priority)';

UPDATE platform_admin_state
   SET payload = payload
         || jsonb_build_object(
              'waybillNumber', 'MER-741905312',
              'serviceCode',   'MER-EXPRESS-NETWORK-NOON',
              'serviceName',   'Mercenta Express Network — Timed Noon'),
       updated_at = now()
 WHERE collection = 'dhlShipments'
   AND id = 'DHL-741905312'
   AND payload ->> 'waybillNumber' = 'DHL-741905312'
   AND payload ->> 'serviceName' = 'DHL Express 12:00 (Timed Noon)';

/* ── 2. The seeded pickup for the same consignment ─────────────────────────────── */

UPDATE platform_admin_state
   SET payload = payload || jsonb_build_object('waybillNumber', 'MER-884102941'),
       updated_at = now()
 WHERE collection = 'dhlPickups'
   AND id = 'DHL-884102941'
   AND payload ->> 'waybillNumber' = 'DHL-884102941';

/* ── 3. The seeded shipments (migration 016) → the Mercenta tracking prefix ─────── */
/* One statement per row, guarded on the old value: a re-run matches nothing. */

UPDATE shipments SET tracking = 'MER-PO-9007' WHERE id = 'd0000000-0000-0000-0000-000000000001' AND tracking = 'DHL-PO-9007';
UPDATE shipments SET tracking = 'MER-PO-9008' WHERE id = 'd0000000-0000-0000-0000-000000000002' AND tracking = 'FDX-PO-9008';
UPDATE shipments SET tracking = 'MER-PO-9009' WHERE id = 'd0000000-0000-0000-0000-000000000003' AND tracking = 'BAK-PO-9009';
UPDATE shipments SET tracking = 'MER-PO-9010' WHERE id = 'd0000000-0000-0000-0000-000000000004' AND tracking = 'PAL-PO-9010';
UPDATE shipments SET tracking = 'MER-PO-9011' WHERE id = 'd0000000-0000-0000-0000-000000000005' AND tracking = 'AMZ-PO-9011';
UPDATE shipments SET tracking = 'MER-PO-9012' WHERE id = 'd0000000-0000-0000-0000-000000000006' AND tracking = 'DHL-PO-9012';
UPDATE shipments SET tracking = 'MER-PO-9021' WHERE id = 'd0000000-0000-0000-0000-000000000007' AND tracking = 'FDX-PO-9021';
