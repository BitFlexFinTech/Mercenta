/**
 * §Batch-14 — Shipping cost estimate calculator.
 *
 * Computes estimated carrier costs from weight/volume/carton-count inputs
 * using built-in mock rates (placeholder until real carrier rate cards are
 * loaded). The markup layer applies the admin-configured CarrierMarkupConfig
 * to produce the brand-facing price.
 *
 * Mock rate tables approximate real UK domestic and EU-origin commercial
 * parcel/pallet pricing. DHL is the primary parcel carrier; Palletline is
 * the dedicated palletised-freight option (Amazon IPCP).
 */
import type {
  CarrierId,
  ShippingCommercialBreakdown,
  ShippingEstimate,
  ShippingEstimateInput,
  ShippingLane,
  ShippingMargin,
} from '@/types';
import { demoCarrierMarkup } from '@/data/demoStore';
import { SHIPPING_COMMERCIAL_TERMS } from '@/config/shipping';

/* ── Mock carrier rate tables ─────────────────────────────────────── */

/** Per-kg rate bands for DHL Express (UK domestic / EU origin). */
function mockDhlRate(totalWeightKg: number, totalCbm: number): number {
  const base = 12.50;
  const perKg = totalWeightKg * 1.85;
  const volumeFactor = Math.max(0, (totalCbm * 250) - totalWeightKg * 1.2);
  return base + perKg + volumeFactor;
}

/**
 * §P9 (programme decision 1) — REPOINTED: `mockFedExRate` (FedEx International
 * Economy) and `mockBakRate` (BAK consolidated sea freight) are REMOVED with the
 * carriers they priced. Mercenta holds DHL and Palletline accounts only, so a
 * rate card for a carrier Mercenta cannot book was a fabrication.
 */

/** Palletline IPCP palletised-freight rates (per pallet + per-kg above threshold). */
function mockPalletlineRate(palletCount: number, totalWeightKg: number): number {
  const perPallet = 38.00;
  const palletBase = palletCount * perPallet;
  // Excess weight charge above 500kg per pallet
  const excessPerPallet = Math.max(0, (totalWeightKg / palletCount) - 500) * 0.12;
  return palletBase + excessPerPallet * palletCount + 15.00; // booking fee
}

/* ── Default markup config ────────────────────────────────────────── */

/**
 * §P0 REPOINT (2026-12-12) — THE HARDCODED 7% DEFAULT IS GONE FROM THIS COPY TOO.
 *
 * This repo's copy of the app still fell back to `0.07` — the rate the owner's
 * decision D2 (2026-12-10) had already retired in favour of the ONE declared
 * mark-up (15%). The fallback is now the ONE declared owner
 * (`SHIPPING_COMMISSION_FRACTION`, owned by `src/config/shippingCommercial.ts`),
 * read from that file directly because it imports no `@/` alias — so the copy and
 * the platform can no longer disagree about the default freight mark-up.
 *
 * The admin-editable `CarrierMarkupConfig` list in demoStore remains an OPERATOR
 * OVERRIDE on top of that number; it is not an independent source of the default.
 */
import { SHIPPING_COMMISSION_FRACTION } from '@/config/shippingCommercial';

/**
 * Get active markup rate for a given carrier.
 * Reads from the admin-configurable CarrierMarkupConfig list in demoStore.
 * Falls back to per-carrier config, then the global override, then the ONE
 * declared owner (never a hardcoded rate).
 */
export function getMarkupRate(carrier: CarrierId): number {
  // Try carrier-specific config first
  const carrierConfig = demoCarrierMarkup.find((m) => m.carrier === carrier && m.active);
  if (carrierConfig) {
    return carrierConfig.markupType === 'percentage' ? carrierConfig.markupValue : 0;
  }
  // Fall back to global default
  const globalConfig = demoCarrierMarkup.find((m) => m.carrier === 'global' && m.active);
  if (globalConfig) {
    return globalConfig.markupType === 'percentage' ? globalConfig.markupValue : 0;
  }
  return SHIPPING_COMMISSION_FRACTION;
}

/* ── Main calculator ──────────────────────────────────────────────── */

export function computeShippingEstimate(input: ShippingEstimateInput): ShippingEstimate {
  const { carrier, totalWeightKg, totalCbm, cartonCount, palletised, palletCount } = input;
  let baseCarrierCost: number;

  switch (carrier) {
    case 'dhl':
      baseCarrierCost = mockDhlRate(totalWeightKg, totalCbm);
      break;
    /* §P9 (programme decision 1) — REPOINTED: the `case 'fedex'` and `case 'bak'`
       branches are REMOVED. `CarrierId` is now exactly `'dhl' | 'palletline'`, so
       a retired carrier cannot even reach this calculator; an unexpected value
       falls through to the conservative DHL band below. */
    case 'palletline': {
      const pc = palletCount ?? Math.max(1, Math.ceil(cartonCount / 8));
      baseCarrierCost = mockPalletlineRate(pc, totalWeightKg);
      break;
    }
    default:
      baseCarrierCost = mockDhlRate(totalWeightKg, totalCbm);
  }

  const markupRate = getMarkupRate(carrier);
  const markupApplied = Math.round(baseCarrierCost * markupRate * 100) / 100;
  const brandPrice = Math.round((baseCarrierCost + markupApplied) * 100) / 100;

  return {
    baseCarrierCost: Math.round(baseCarrierCost * 100) / 100,
    markupApplied,
    brandPrice,
    currency: 'GBP',
    carrier,
    mockRate: true,
  };
}

/**
 * §P11(c)-HOMEPAGE (2026-12-12) — `buildShippingMargin` is REMOVED.
 *
 * REPOINTED (the old contract, recorded): it built a ledger row from two figures its
 * CALLER supplied (`carrierCostPrice`, `brandBilledPrice`), so the ledger and the
 * accounting bridge could state different money for the same consignment. The ONE
 * builder is now `shippingMarginFromCarrierListCost` in
 * `src/lib/shipping/shippingCommercials.ts`, which prices the consignment from the
 * declared Freight Rate and takes the row from the bridge's own postings.
 */
/* §P11(c)-HOMEPAGE — the moved arithmetic is RE-EXPORTED, so every existing reader
   (e.g. `calc.shippingMarginFromCarrierListCost` in investorDemo) is unchanged. */
export {
  shippingMarginFromCarrierListCost,
  carrierListCost,
  laneForCarrier,
} from './shippingCommercials';

/* ── §12 Canonical shipping commercial model ──────────────────────────── */

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Compute the FULL shipping commercial breakdown for a lane/carrier and its
 * carrier LIST cost.
 *
 * This is the canonical model: it keeps BOTH sides of the transaction — the
 * carrier list cost, the negotiated discount, what Mercenta actually pays the
 * carrier, the brand-facing charge, fees/surcharge and the VAT treatment —
 * and derives the shipping margin. It NEVER overwrites the carrier cost with
 * the customer price.
 *
 * The terms live in `src/config/shipping.ts` (per-carrier negotiated discount,
 * mark-up, fees, VAT) and are all placeholder-configurable pending sign-off.
 * Nothing here assumes a fixed mark-up such as "90%".
 */
export function computeShippingCommercials(input: {
  lane: ShippingLane;
  carrier: CarrierId;
  /** Carrier list cost (pre-discount). Use computeShippingEstimate().baseCarrierCost. */
  carrierListCost: number;
  /** Whether the carrier cost is a mock rate (defaults to true in simulation). */
  mockRate?: boolean;
}): ShippingCommercialBreakdown {
  const terms = SHIPPING_COMMERCIAL_TERMS;
  const { lane, carrier } = input;

  const carrierListCost = round2(Math.max(0, input.carrierListCost));
  const negotiatedDiscountPct = terms.negotiatedDiscountPct[carrier] ?? 0;
  const negotiatedDiscountAmount = round2(carrierListCost * negotiatedDiscountPct);
  const carrierInvoiceCost = round2(carrierListCost - negotiatedDiscountAmount);

  const markUpAmount = round2(carrierInvoiceCost * (terms.markUpPct[carrier] ?? 0));
  const surchargeAmount = round2(carrierInvoiceCost * terms.surchargePct);
  const handlingFee = round2(terms.handlingFeeGbp);

  const brandAmountCharged = round2(
    carrierInvoiceCost + markUpAmount + surchargeAmount + handlingFee
  );

  const vatTreatment = terms.vatTreatment;
  const vatRate = vatTreatment === 'standard' ? terms.vatRate : 0;
  const vatAmount = round2(brandAmountCharged * vatRate);
  const brandAmountChargedIncVat = round2(brandAmountCharged + vatAmount);

  const inputVatRecoverable = round2(carrierInvoiceCost * vatRate);
  const vatPayableToHmrc = round2(vatAmount - inputVatRecoverable);

  const grossShippingMargin = round2(brandAmountCharged - carrierInvoiceCost);
  const netMercentaRevenue = round2(grossShippingMargin - vatPayableToHmrc);

  return {
    carrier,
    lane,
    carrierListCost,
    negotiatedDiscountPct,
    negotiatedDiscountAmount,
    carrierInvoiceCost,
    markUpAmount,
    surchargeAmount,
    handlingFee,
    brandAmountCharged,
    vatTreatment,
    vatRate,
    vatAmount,
    inputVatRecoverable,
    vatPayableToHmrc,
    brandAmountChargedIncVat,
    grossShippingMargin,
    netMercentaRevenue,
    currency: 'GBP',
    mockRate: input.mockRate ?? true,
    placeholderTerms: terms.placeholder,
  };
}
