/**
 * §Canonical business model §11/§12 — shipping carrier routing + commercial terms.
 *
 * THE SINGLE SOURCE OF TRUTH for:
 *   1. which Mercenta carrier account is used for which lane, and
 *   2. the shipping commercial model (negotiated discount, mark-up, fees, VAT).
 *
 * Business rule (non-negotiable, centralised HERE — never duplicated in a UI):
 *   International brands  → DHL        (Mercenta's DHL UK account)
 *   UK domestic brands    → Palletline (Mercenta's Palletline account)
 *
 * Mercenta is the account holder. A brand never selects an arbitrary carrier;
 * the lane decides the carrier. Admin may override a single shipment, but the
 * default is this rule.
 *
 * ⚠️ COMMERCIAL TERMS BELOW ARE PLACEHOLDERS pending commercial sign-off. They
 * exist so the shipping economics are modelled end-to-end and are configurable
 * in ONE place. Nothing customer-facing should treat them as agreed terms.
 */

import type { CarrierId, ShippingLane } from '@/types';
/** §BATCH 2l (`AV-015`) — the ASN-before-receipt vocabulary's ONE owner lives in `@/types`. */
import { ASN_BEFORE_RECEIPT_STATES, type AsnBeforeReceiptState } from '@/types';
/** The UK marketplace id's ONE canonical home (§P12 reads it, never retypes it). */
import { UK_MARKETPLACE_ID } from '@/lib/spapi/transform';
/**
 * §P11(c)/§P11(d)-HOMEPAGE (2026-12-12) — the shipping commercial terms' ONE owner in this
 * repo lives in `./shippingCommercial` and is RE-EXPORTED below. Declared here (as an
 * import) so no literal can be retyped, and so the owner file matches the platform's.
 */

/** Canonical Mercenta carrier accounts — the ONLY carriers Mercenta can select. */
export const MERCENTA_CARRIER_ACCOUNTS: readonly CarrierId[] = ['dhl', 'palletline'] as const;

/** The partnered-carrier pseudo-id used when Amazon arranges freight (collect). */
export const AMAZON_PARTNERED_CARRIER = 'amazon_partner';

/** Lane → carrier account. The whole routing rule, declared exactly once. */
export const SHIPPING_CARRIER_ROUTING: Record<ShippingLane, CarrierId> = {
  international: 'dhl',
  uk_domestic: 'palletline',
};

/** Human-readable lane labels (one declaration). */
export const SHIPPING_LANE_LABELS: Record<ShippingLane, string> = {
  international: 'International (DHL)',
  uk_domestic: 'UK domestic (Palletline)',
};

/**
 * Mercenta carrier-account labels — one declaration, reused by every UI.
 *
 * §P9 (programme decision 1) — REPOINTED: the old contract also carried
 * `fedex: 'FedEx'` and `bak: 'BAK Logistics'`. Carriers are DHL + Palletline
 * ONLY, so no retired carrier is presentable as a carrier any more.
 */
export const MERCENTA_CARRIER_LABELS: Record<CarrierId, string> = {
  dhl: 'DHL Express (Mercenta account)',
  palletline: 'Palletline (Mercenta account)',
};

/**
 * §P9 (programme decision 1) — RETIRED CARRIER IDS (recorded once, for REFUSAL).
 *
 * `fedex` and `bak` are no longer `CarrierId`s, no longer labelled, no longer
 * capability-declared and no longer reachable from any UI. The business model
 * still requires that a carrier which is NOT a Mercenta account is REFUSED, and
 * that the refusal names the reason — so the two retired ids are declared here,
 * in the same single source of truth, purely so
 * `carrierEligibility`/`carrierRouting` can refuse them explicitly instead of
 * falling back to a generic "unknown carrier".
 *
 * They confer nothing: they are never selectable, never capable and never
 * operational.
 */
export const RETIRED_CARRIER_IDS: readonly string[] = ['fedex', 'bak'] as const;

/** Is this a carrier id Mercenta has RETIRED (never an account, never usable)? */
export function isRetiredCarrier(carrier: string | null | undefined): boolean {
  return !!carrier && RETIRED_CARRIER_IDS.includes(carrier);
}

/**
 * Nation/region inputs that count as UK-domestic.
 * Europe is NOT domestic — only the United Kingdom itself.
 */
export const UK_DOMESTIC_NATION_ALIASES: readonly string[] = [
  'united kingdom',
  'uk',
  'gb',
  'great britain',
  'england',
  'scotland',
  'wales',
  'northern ireland',
] as const;

/**
 * §12 — shipping commercial model. All values are configurable placeholders.
 *
 * §P11(c)/§P11(d)-HOMEPAGE (2026-12-12) — REPOINTED, AND TWO REAL DRIFTS FIXED.
 *
 * The terms used to be declared inline HERE, and this repo's copy had drifted from the
 * owner's decisions in two ways:
 *   · `markUpPct` was still the literal `{ dhl: 0.5, palletline: 0.5 }` — a 50% freight
 *     mark-up — while the owner's decision D2 (2026-12-10: "default 15%, relabelled
 *     Freight Rate, one owner for the number") had set it to 15%. The same money had two
 *     authors and this copy held the wrong one.
 *   · `vatRate` retyped the VAT owner's rate as the literal `0.2`, a second author for a
 *     rate `src/config/vat.ts` already owns.
 *
 * The declaration now lives in `./shippingCommercial` — the SAME owner file the platform
 * uses, which is what lets `scripts/validate-numbers-register.mjs` see it and fail if the
 * two copies ever disagree again — and is RE-EXPORTED below, so every existing reader of
 * `@/config/shipping` is unchanged.
 *
 * DHL negotiated discount = 40% (illustrative); the carrier list cost is discounted to
 * the ACTUAL carrier invoice cost. Mercenta charges the brand a mark-up on the discounted
 * cost and keeps the margin. Carrier cost and the brand charge are BOTH recorded — never
 * overwritten into each other.
 */
import { SHIPPING_COMMERCIAL_TERMS } from './shippingCommercial';
export { SHIPPING_COMMERCIAL_TERMS };

/**
 * §WAVE 3 — DECLARED LANE CAPABILITY PER MERCENTA CARRIER ACCOUNT.
 *
 * Eligibility is a DERIVATION (see `src/lib/shipping/carrierEligibility.ts`):
 * declared capability × provider state × lane × freight term. Declaring the
 * capability HERE, once, is what stops eligibility collapsing back into a
 * hardcoded if/else inside a component.
 *
 * The values are NOT invented: they restate the canonical business model and the
 * existing account labels in this file — international → DHL (parcel/general),
 * UK domestic → Palletline (palletised freight). Nothing else is claimed, and a
 * consignment whose declared service is not covered is refused rather than
 * silently booked on an account that does not declare it.
 */
export const MERCENTA_CARRIER_LANE_CAPABILITY: Record<
  CarrierId,
  { lanes: readonly ShippingLane[]; services: readonly ('parcel' | 'palletised')[]; label: string }
> = {
  dhl: {
    lanes: ['international'],
    services: ['parcel'],
    label: 'International parcel / general freight (Mercenta DHL UK account)',
  },
  palletline: {
    lanes: ['uk_domestic'],
    services: ['palletised'],
    label: 'UK domestic palletised freight (Mercenta Palletline account)',
  },
  /* §P9 (programme decision 1) — REPOINTED: the `fedex` and `bak` entries
     ('Retired carrier — no Mercenta account, never eligible') are REMOVED from
     the capability table. Retired carriers are refused through the declared
     `RETIRED_CARRIER_IDS` refusal path instead, so the table describes ONLY the
     accounts Mercenta actually holds. */
};

export type ShippingCommercialTerms = typeof SHIPPING_COMMERCIAL_TERMS;

/**
 * §P12 — CHANNEL-GENERATED SHIPMENT LABELS: THE REGION RULE (declared once).
 *
 * The retail channel's `GetShipmentLabels` operation — *"Generate shipping labels
 * from Amazon"* — is offered in **one region only: NA** (programme
 * `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md` §3, and its
 * "never claim downloadable Amazon labels for UK/EU" rule). Mercenta operates the
 * UK/EU marketplaces, so the operation is NOT available to it, and the platform
 * must never claim a channel-generated label for a UK/EU consignment.
 *
 * Mercenta's OWN labels (the DHL / Palletline templates it issues as the account
 * holder) are unaffected — this rule governs the CHANNEL's label service only.
 *
 * It lives HERE, not in a component and not in a client, because it is a RULE
 * about the channel: both SP-API clients read this one declaration, so a client
 * cannot "succeed" at an operation the channel does not offer in this region.
 */
export type MarketplaceRegion = 'NA' | 'EU' | 'FE';

/** The ONLY region the channel's label generation covers. */
export const CHANNEL_SHIPMENT_LABEL_REGIONS: readonly MarketplaceRegion[] = ['NA'] as const;

/**
 * The channel's NA marketplace identifiers — declared explicitly so availability
 * is decided by a known id list rather than by "not obviously Europe", and an
 * UNKNOWN marketplace fails closed instead of defaulting to available.
 */
export const CHANNEL_NA_MARKETPLACE_IDS: readonly string[] = [
  /** amazon.com */
  'ATVPDKIKX0DER',
  /** amazon.ca */
  'A2EUQ1WTGCTBG2',
  /** amazon.com.mx */
  'A1AM78C64UM0Y8',
] as const;

/**
 * Marketplace id → region. The ONE mapping. `UK_MARKETPLACE_ID` is imported from
 * its existing canonical home rather than retyped, so the UK id cannot drift.
 */
export const MARKETPLACE_REGION_BY_ID: Record<string, MarketplaceRegion> = {
  [UK_MARKETPLACE_ID]: 'EU',
  ...Object.fromEntries(CHANNEL_NA_MARKETPLACE_IDS.map((id) => [id, 'NA' as MarketplaceRegion])),
};

/** The rule, stated once with its source, for surfaces and validators. */
export const CHANNEL_SHIPMENT_LABEL_RULE = {
  label: 'Channel-generated shipping labels',
  source:
    'GetShipmentLabels — the retail channel’s own label-generation operation. Regions: NA (only). Programme research table §3.',
  statement:
    'The retail channel generates shipment labels in NA only, so Mercenta never issues a channel-generated label for a UK/EU consignment. Mercenta issues its own carrier labels (DHL / Palletline) as the account holder.',
} as const;

/**
 * The region a marketplace belongs to — `'unknown'` when it is not declared,
 * which is REFUSED by `channelShipmentLabelsAvailability` rather than assumed.
 */
export function marketplaceRegion(
  marketplaceId: string | null | undefined
): MarketplaceRegion | 'unknown' {
  if (!marketplaceId) return 'unknown';
  return MARKETPLACE_REGION_BY_ID[marketplaceId] ?? 'unknown';
}

export interface ChannelShipmentLabelsAvailability {
  available: boolean;
  region: MarketplaceRegion | 'unknown';
  /** A stated reason either way — never a silent no-op. */
  reason: string;
}

/**
 * Whether the CHANNEL will generate shipment labels for this marketplace.
 *
 * FAIL CLOSED: only a positively-declared NA marketplace is available. A UK/EU
 * marketplace — and any marketplace this platform does not know — is refused,
 * naming the rule. This is a rule-driven refusal, not a provider error, so a
 * caller can present it truthfully.
 */
export function channelShipmentLabelsAvailability(
  marketplaceId: string | null | undefined
): ChannelShipmentLabelsAvailability {
  const region = marketplaceRegion(marketplaceId);
  if (region !== 'unknown' && CHANNEL_SHIPMENT_LABEL_REGIONS.includes(region)) {
    return {
      available: true,
      region,
      reason: `${CHANNEL_SHIPMENT_LABEL_RULE.label} are generated by the channel in ${region} — the operation is offered in this region. ${CHANNEL_SHIPMENT_LABEL_RULE.source}`,
    };
  }
  return {
    available: false,
    region,
    reason: `${region === 'unknown' ? 'MARKETPLACE_REGION_UNKNOWN' : 'LABELS_NOT_GENERATED_IN_REGION'} — ${CHANNEL_SHIPMENT_LABEL_RULE.statement} ${CHANNEL_SHIPMENT_LABEL_RULE.source}`,
  };
}

/**
 * AMAZON-DOCUMENTED (`AV-015`) — the ASN-BEFORE-RECEIPT rule, quoted from the channel's
 * own documentation (source `S9` of the Phase 0A audit).
 *
 * The rule was recorded in the platform's evidence but ENFORCED NOWHERE and SURFACED
 * NOWHERE: a consignment could be received at the channel with no confirmation on file
 * and nothing said so. The ONE owner (`src/lib/shipping/asnBeforeReceipt.ts`) now derives
 * the verdict and its operator-facing statement from this declaration, so the documented
 * chargeback trigger is visible rather than silent.
 */
export const ASN_BEFORE_RECEIPT_RULE_TEXT =
  'The retail channel requires the shipment confirmation (the ASN) to reach it BEFORE the goods are received at ' +
  'its fulfilment centre. Missing or delayed shipment confirmations result in chargebacks, so Mercenta reports ' +
  'whether the confirmation was on file before the receipt was logged.';

/**
 * §BATCH 2l (`AV-015`) — the operator-readable label of every declared ASN-before-receipt
 * state. Declared once, so a surface never invents its own wording; the guard below fails
 * at module load if a state is ever added without a label.
 */
export const ASN_BEFORE_RECEIPT_STATE_LABELS: Record<AsnBeforeReceiptState, string> = {
  compliant: 'the confirmation was on file before the receipt',
  pending: 'not received yet — the ordering rule is not due',
  exposed: 'received WITHOUT the confirmation on file first — chargeback risk',
  unknown: 'not verifiable — the channel’s receiving state could not be read',
};

for (const state of ASN_BEFORE_RECEIPT_STATES) {
  if (!ASN_BEFORE_RECEIPT_STATE_LABELS[state]) {
    throw new Error(
      `[shipping] the ASN-before-receipt state "${state}" has no declared label. Every declared state must be ` +
        `labelled once, here, so no surface invents its own wording.`
    );
  }
}

/**
 * §BATCH 2n (`AV-016`) — THE ASN PALLET PROFILE (the ONE declaration of how
 * cartons are stacked for the ASN).
 *
 * WHY THIS EXISTS
 * ---------------
 * The channel documents that the ASN it receives carries *“carton + pallet
 * structures”* (source `S9` of the Phase 0A audit; `AV-016`). The platform
 * modelled the CARTON structure — and its SSCC identifiers — from P6, but a
 * carton was never assigned to a PALLET, so the ASN carried no pallet structure
 * at all: `AsnDetail` held cartons plus a loose pallet COUNT used only for
 * freight costing (`ShippingEstimateInput.palletCount`), which is a different
 * concept and is deliberately NOT reused here.
 *
 * WHAT THIS IS — AND IS NOT
 * -------------------------
 * This is **Mercenta's OWN declared packing model** — how many cartons Mercenta
 * stacks on one pallet in this environment. It is **NOT a retail-channel rule**:
 * no channel source reached states a cartons-per-pallet figure, and presenting
 * Mercenta's own assumption as if the channel required it would be a false
 * claim. The carton→pallet grouping itself is DERIVED from this declaration by
 * ONE owner (`src/lib/shipping/asnPallets.ts`), so the pallet structure on the
 * ASN is deterministic and there can never be a second, drifting copy.
 *
 * ACTIVATION: when a brand's real pallet profile is recorded, it replaces this
 * value. The grouping owner accepts an explicit capacity, so wiring the real
 * profile through changes no caller shape and no file outside this one.
 */
export const ASN_PALLET_PROFILE = {
  /** Cartons Mercenta stacks on one pallet — Mercenta's declared model, not a channel rule. */
  cartonsPerPallet: 6,
  /** Whose model this is. Stated so no surface can attribute it to the retail channel. */
  owner: 'Mercenta',
  /** The stated basis, rendered wherever the structure is shown. */
  basis:
    'Mercenta-declared ASN pallet profile for this environment — a packing assumption, not a retail-channel rule.',
  /** How the real packing replaces it. */
  activation:
    'Replaced by a brand’s declared pallet profile once it is recorded; the grouping owner accepts an explicit capacity, so nothing else changes.',
  /** The channel's OWN documented evidence this models. */
  channelEvidence:
    'The retail channel documents that the shipment confirmation (ASN) it receives carries carton and pallet structures (source S9, register AV-016).',
} as const;
