-- §R68 (2026-12-15) — MOVED, NOT REWRITTEN. This file is the DEMONSTRATION seed that used to live in
-- supabase/migrations/. Its SQL statements are UNCHANGED. It is applied ONLY to the demonstration
-- project, by scripts/seed-demo-project.sh. Where the text below calls 016/033 a "migration", read
-- "the demonstration seed file"; the technical meaning is unchanged.

-- §CORRECTION (2026-12-12) — THE SEEDED DEMO BOOKINGS NO LONGER EXPOSE THE CARRIER BACK END.
--
-- WHY. Found by the widened `scripts/validate-seeded-demo-rows.mjs` while correcting the
-- concealment rule, and it is a REAL pre-existing leak, not a theoretical one:
--
--   `supabase/functions/platform-dhl-shipments/index.ts` returns the stored
--   `platform_admin_state` payload VERBATIM to a brand session. The two SEEDED `dhlShipments`
--   payloads (migration 033) carry `carrierBaseFreightGbp` — the RAW CARRIER COST — and
--   `mercentaCommissionGbp` — the SHIPPING COMMISSION — at the top level of that payload.
--   So the deployed demo showed a brand the carrier's net base and Mercenta's margin on it.
--
-- The owner's corrected rule forbids exactly that: a brand sees the carrier name, the service,
-- the waybill and Mercenta's final Freight Rate; it never sees the raw carrier cost, the
-- negotiated rate, the discount, or the commission percentage or margin.
--
-- The RUNTIME booking path (§P5/§P7) already keeps these two numbers inside `_internal`, which
-- is only sent to a non-brand viewer. The SEED predates that contract and never adopted it.
-- This migration brings the seeded rows to the same contract the runtime already enforces.
--
-- WHAT IT DOES — AND WHAT IT DOES NOT.
--   · It REMOVES exactly two keys from the seeded `dhlShipments` payloads, and nothing else.
--     No table, column, policy or function is created, altered or removed, and NO other row or
--     key is touched. The brand-facing figures (`shippingAndHandlingGbp`,
--     `totalCustomerShippingGbp`, the duty and VAT lines, the landed cost) are all KEPT: they
--     are what the brand is entitled to see.
--   · It is GUARDED on the key being present, so a re-run is a NO-OP.
--   · It removes a KEY rather than blanking a VALUE, so no half-truth such as a 0.00 carrier
--     cost is left behind.
--   · Staff do not lose the numbers they need: the shipping ledger and the accounting bridge
--     hold the carrier cost and the margin per consignment from the domain layer, which is
--     where an operator reads them.

UPDATE platform_admin_state
   SET payload = payload - 'carrierBaseFreightGbp' - 'mercentaCommissionGbp',
       updated_at = now()
 WHERE collection = 'dhlShipments'
   AND (payload ? 'carrierBaseFreightGbp' OR payload ? 'mercentaCommissionGbp');
