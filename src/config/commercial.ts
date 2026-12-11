/**
 * Commercial terms — PLACEHOLDERS.
 *
 * ⚠️ These values involve money and have NOT been commercially signed off.
 * They exist so the document generator and contract templates can be built
 * end-to-end. Replace with agreed terms (or wire to a settings table) before
 * anything customer-facing or legally binding is produced from them.
 */
export const COMMISSION_RATE_PLACEHOLDER = 12; // % of net PO value
export const MONTHLY_FEE_PLACEHOLDER_GBP = 250; // flat GBP

/**
 * §8 auto-approval threshold: commission invoices below this amount are
 * auto-generated and sent; at/above it they are held for one-click admin
 * approval in the daily digest. PLACEHOLDER pending commercial sign-off.
 */
export const COMMISSION_AUTO_APPROVE_THRESHOLD_PLACEHOLDER_GBP = 10_000;

/**
 * §P11(d) (2026-12-12) — THE VAT POSTURE IS NOT DECLARED HERE ANY MORE.
 *
 * This file used to declare its OWN treatment vocabulary (`ConfiguredVatTreatment`,
 * spelling the rated treatment `'standard_20'`), its OWN configured flag
 * (`VAT_TREATMENT_CONFIGURED`) and its OWN name for the rate
 * (`VAT_RATE_PCT_PLACEHOLDER`, a bare `20`) — three second authors for facts the VAT owner
 * holds, and they had already DRIFTED from it (`'standard_20'` here versus `'standard'` in
 * `src/config/vat.ts`).
 *
 * THE ONE OWNER IS `src/config/vat.ts`: `PRODUCTION_VAT_TREATMENT`,
 * `PRODUCTION_VAT_TREATMENT_CONFIGURED`, `resolveVatPosture()`,
 * `productionVatAmountFor()` and `outputVatPermitted()`. Nothing in this file describes a
 * VAT posture any more, so the two can never disagree again.
 */

