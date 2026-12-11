/**
 * §P11(c)-HOMEPAGE (2026-12-12) — THE ONE OWNER OF THE FREIGHT MARK-UP, IN THIS REPO TOO.
 *
 * WHY THIS FILE EXISTS HERE. This repo carries its own copy of the app, and that copy
 * had DRIFTED: `src/config/shipping.ts` still declared `markUpPct: { dhl: 0.5,
 * palletline: 0.5 }` — a 50% freight mark-up — while the platform's ONE owner had been
 * set to 15% by the owner's decision D2 (2026-12-10: "default 15%, relabelled Freight
 * Rate, one owner for the number"). The same money therefore had two different authors,
 * and the copy in this repo was the wrong one.
 *
 * THE OLD CONTRACT (recorded, never silently dropped): 50% declared inline in
 * `src/config/shipping.ts`. It is REPOINTED to this module, which is byte-comparable in
 * value to the platform's `src/config/shippingCommercial.ts`. The register
 * (`numbers-register.json`, entry `shipping.freightRatePct`) is the record of the value
 * and of the owner's decision, and `scripts/validate-numbers-register.mjs` fails if this
 * value ever drifts from the platform's register again.
 *
 * This module imports only the VAT owner (`./vat`), which itself imports nothing but the
 * company registration facts — so the plain-node server path can read this module too.
 */
import { UK_STANDARD_VAT_RATE_PCT } from './vat';

/**
 * §P1 — THE OPTIONAL ENVIRONMENT OVERRIDE. The mark-up must be changeable by environment
 * while staying ONE fact, so the environment is an INPUT to this owner and never a second
 * copy: nothing else reads the variable.
 */
function readCommissionOverridePct(): number | null {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const procEnv = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const raw = String(
    metaEnv?.VITE_MERCENTA_SHIPPING_COMMISSION_PCT ?? procEnv?.MERCENTA_SHIPPING_COMMISSION_PCT ?? ''
  ).trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}

/** The declared default. Owner decision D2 (2026-12-10). */
export const SHIPPING_COMMISSION_PCT_DEFAULT = 15;

/** The resolved freight mark-up: the override when one is set, else the default. */
export const SHIPPING_COMMISSION_PCT = readCommissionOverridePct() ?? SHIPPING_COMMISSION_PCT_DEFAULT;

/** The same value as a fraction, so no caller ever divides it again. */
export const SHIPPING_COMMISSION_FRACTION = SHIPPING_COMMISSION_PCT / 100;

/** The two carriers Mercenta holds accounts for. Declared as a local union so this
 *  module stays dependency-free (it imports nothing, so the plain-node path can read it). */
type MercentaCarrierId = 'dhl' | 'palletline';

/**
 * §P11(c)-HOMEPAGE (2026-12-12) — THE SHIPPING COMMERCIAL TERMS MOVE HERE.
 *
 * These were declared inline in `src/config/shipping.ts`. The platform's ONE owner for
 * them is `src/config/shippingCommercial.ts`, and the register records that as the owner
 * file — so this repo's copy must have the same owner file, or the two copies can drift
 * apart unnoticed (which is exactly how the 50% mark-up above survived). `shipping.ts`
 * now RE-EXPORTS these, so every existing reader is unchanged.
 *
 * ⚠️ THE VALUES BELOW ARE PLACEHOLDERS pending commercial sign-off (`placeholder: true`).
 * They are registered as DEMO_DATA; nothing customer-facing may treat them as agreed.
 */
export const SHIPPING_COMMERCIAL_TERMS = {
  /** Placeholder flag — true until finance signs the real terms off. */
  placeholder: true,
  /** Negotiated discount off the carrier list cost, by carrier (fraction). */
  negotiatedDiscountPct: {
    dhl: 0.4, // illustrative — NOT the customer mark-up
    palletline: 0.25,
  } as Record<MercentaCarrierId, number>,
  /** Mercenta mark-up applied to the discounted carrier cost — DERIVED from the owner above. */
  markUpPct: {
    dhl: SHIPPING_COMMISSION_FRACTION,
    palletline: SHIPPING_COMMISSION_FRACTION,
  } as Record<MercentaCarrierId, number>,
  /** Fixed handling fee per shipment (GBP). Placeholder. */
  handlingFeeGbp: 0,
  /** Fuel/surcharge fraction of the discounted cost. Placeholder. */
  surchargePct: 0,
  /**
   * VAT treatment for shipping. Placeholder — the accounting treatment is NOT finalised,
   * so this is configurable rather than silently assumed.
   */
  vatTreatment: 'standard' as 'standard' | 'zero_rated' | 'exempt' | 'not_applicable',
  /** Standard UK VAT rate (fraction) — DERIVED from the VAT owner (`./vat`). */
  vatRate: UK_STANDARD_VAT_RATE_PCT / 100,
} as const;

export type ShippingCommercialTerms = typeof SHIPPING_COMMERCIAL_TERMS;
