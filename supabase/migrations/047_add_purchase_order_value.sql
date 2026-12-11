-- §P11(a) — THE PURCHASE ORDER'S VALUE GETS ONE HOME AND ONE NAME (owner instruction 2026-12-12).
--
-- WHY THIS MIGRATION EXISTS. A purchase order's value in GBP was declared under THREE field names
-- across two stores and derived inline in two seed blocks, so one money figure had four homes and
-- could be stated differently in each:
--
--   · `PurchaseOrder.poValue`                  — the brand PO, "net GBP"  (the ONE canonical name);
--   · `Commission.poValue`                     — a COPY of the same money;
--   · `PaymentReconciliation.fact.poValueGbp`  — a COPY again (a RETIRED alias);
--   · `UnifiedPoItem.partnerPayoutValueGbp`    — a DIFFERENT, hand-typed store (a RETIRED alias).
--
-- The owner's order (P11 step 4) was: "PO totals — two stores and three field names, to ONE store
-- and ONE field name, with a no-data-loss migration."  THIS IS THAT MIGRATION.
--
-- THE NAME. The ONE field name is declared ONCE, in code, as
-- `PO_VALUE_FIELD_NAME = 'poValue'` (`src/config/purchaseOrderValue.ts`). Its database column is
-- therefore `po_value` — the snake_case of that ONE name, exactly as `brand_id` mirrors `brandId`.
-- The RETIRED aliases are deliberately NOT used as the column name: naming the column after a
-- retired alias would give one quantity two names again, which is the very defect this migration
-- exists to remove. The retired-alias spellings therefore appear NOWHERE as an identifier here.
--
-- THIS MIGRATION IS ADDITIVE AND LOSES NOTHING.
--   · `purchase_orders` (migration 004) has NO total or value column at all — its columns are
--     id, brand_id, po_number, status, ship_window_start, ship_window_end, delivery_window_start,
--     delivery_window_end, created_at. There is no existing column to rename, no value to move, and
--     therefore no value that can be dropped.
--   · `ADD COLUMN IF NOT EXISTS` makes the migration safe to re-run.
--   · NOTHING is dropped, renamed, truncated or rewritten. No other table, policy or function is
--     touched, and no existing row is modified.
--
-- THE TWO QUANTITIES ARE KEPT APART. `po_value` is the purchase order's NET VALUE — what the goods
-- are worth. A brand's PAYOUT is a DIFFERENT quantity: the PO's net value LESS the deductions the
-- commercial relationship allows (carrier/freight borne by the brand, payment fees, other agreed
-- fees, the agreed commission or retention, and any deductions or chargebacks). This migration adds
-- the PO's value ONLY. It adds no payout column and equates the two nowhere. The relationship is
-- declared once, in the numbers register (`numbers-register.json` → `relationships` →
-- `poValue.vs.partnerPayout`).
--
-- THE BACKFILL SOURCE, AND WHY THERE IS NONE FROM THE DATABASE SIDE. The ONE derivation of the
-- value is `purchaseOrderValueGbp(lines)` — the sum of the PO's lines' `quantity × unitPrice`, to
-- two decimal places. Its source is the APPLICATION's PO lines, which carry a unit price. The
-- database's own `purchase_order_lines` (migration 005) stores `ordered_qty` but NO unit price, and
-- `products` stores `ex_works_cost` — the brand's COST, a different figure from the price a PO line
-- is valued at. The database therefore holds no price from which the value could honestly be
-- derived, so this migration does NOT invent one: existing rows keep `po_value` NULL. A missing
-- total is NOT a zero total — the ONE reader `readPurchaseOrderValueGbp` returns `undefined`, never
-- 0 — so NULL is the truthful state for a row whose value was never stored. NO figure is fabricated.

ALTER TABLE purchase_orders
  ADD COLUMN IF NOT EXISTS po_value NUMERIC;

COMMENT ON COLUMN purchase_orders.po_value IS
  'The purchase order''s NET VALUE in GBP: the ONE name for this quantity (PO_VALUE_FIELD_NAME = ''poValue''). Derived by the application as the sum of the PO''s lines (quantity x unitPrice) via purchaseOrderValueGbp(); it is NOT the brand''s payout, which is a DIFFERENT quantity. NULL means the value was never stored — it is not a zero total.';

-- A purchase order cannot be worth a negative amount. The constraint is added GUARDED so a re-run
-- is a no-op, and it cannot fail on existing rows because the column was just created (every value
-- NULL, and the constraint admits NULL).
DO $$
BEGIN
  ALTER TABLE purchase_orders
    ADD CONSTRAINT purchase_orders_po_value_non_negative CHECK (po_value IS NULL OR po_value >= 0);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
