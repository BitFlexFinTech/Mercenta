/**
 * §P6 (2026-12-11) — MERCENTA'S CUSTOMS IDENTITY + INCOTERM (Supabase / Deno side).
 *
 * MIRROR OF THE PLATFORM'S OWNER. The platform owns these facts in
 * `src/config/company.ts` (legalName / EORI / VAT) and `src/config/shippingCommercial.ts`
 * (`SHIPPING_INCOTERM`). A Deno Edge Function cannot import from that repo, so this
 * module carries the SAME values for the Supabase twins.
 *
 * DRIFT IS A DEFECT. The platform's `scripts/validate-po-gate-and-customs.mjs` reads
 * THIS file and FAILS if the identity or the Incoterm disagrees with the platform's
 * owner — so the two copies cannot silently diverge.
 */
export const CUSTOMS_IDENTITY = {
  legalName: 'Mercenta Partners Ltd',
  eori: 'GB532445309000',
  vat: 'GB532445309',
};

/** The ONE Incoterms rule — the platform's owner is `shippingCommercial.ts → SHIPPING_INCOTERM`. */
export const DEFAULT_INCOTERMS = 'DDP';
