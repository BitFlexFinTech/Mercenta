/**
 * §P8 (2026-12-11) — THE SHIPPING ACCOUNTING BRIDGE. ONE place a shipment becomes postings.
 *
 * WHY THIS EXISTS. A booked shipment creates THREE financial facts at once, and
 * before P8 the platform recorded only the middle one: the ledger route returned a
 * carrier cost, a margin and a brand-billed figure with
 * `accountingJournalRef: 'PENDING_ACCOUNTING_BRIDGE'` — a placeholder that named a
 * bridge nobody had built. Nothing reconciled, and nothing said which counterparty
 * owed what to whom.
 *
 * THE THREE POSTINGS, and who owes whom:
 *   1. **CARRIER PAYABLE** — Mercenta owes the CARRIER. Settled against the carrier's
 *      own billing group (read from `src/config/dhlAccounts.ts`, never retyped here).
 *   2. **BRAND RECEIVABLE** — the BRAND owes Mercenta, at the Freight Rate, under a
 *      **Mercenta reference**. The brand never sees the carrier, the carrier's
 *      billing group, or the carrier payable (owner rule: the brand never sees a
 *      carrier) — so this bridge returns a separate `brandView` that carries only
 *      the Mercenta reference and the amount the brand is billed.
 *   3. **MERCENTA REVENUE** — the margin between what the carrier invoices and what
 *      the brand is charged, posted to revenue.
 *
 * WHAT IT DELIBERATELY DOES NOT DO — IT DOES NOT DO THE ARITHMETIC.
 * `computeShippingCommercials` (`src/lib/shipping/shippingCalculator.ts`) is the ONE
 * owner of the shipping commercial numbers, and a shipment record already carries the
 * figures it produced. This bridge takes those figures as INPUT and turns them into
 * postings, so no second implementation of the margin can ever exist. It imports no
 * `@/` alias, so the plain-node Express server reads the SAME module the browser does.
 *
 * FAIL-CLOSED. If a required fact is missing or nonsensical the bridge returns
 * `state: 'blocked'` with the reason and produces NO postings — it never invents an
 * amount and never posts a partial one.
 */
import { DHL_BILLING_GROUP } from '../../config/dhlAccounts';
import { WIRED_CARRIER_IDS, type PolicyCarrierId } from '../../config/carrierPolicy';

/** One penny: the tolerance inside which a rounded reconciliation counts as balanced. */
export const RECONCILIATION_TOLERANCE_GBP = 0.01;

/** The states a bridge result can be in. There is no fourth state. */
export const BRIDGE_STATES = ['balanced', 'out_of_balance', 'blocked'] as const;
export type BridgeState = (typeof BRIDGE_STATES)[number];

/**
 * THE COMMERCIAL FACTS OF ONE SHIPMENT, already computed by the ONE owner of the
 * shipping arithmetic. This bridge never recomputes them.
 */
export interface ShippingCommercialFact {
  /** The consignment's own reference (the Mercenta waybill reference). */
  shipmentRef: string;
  /** The purchase order the consignment fulfils, when it has one. */
  poNumber?: string | null;
  brandId: string;
  brandName: string;
  /** The carrier that carried it. Read from the carrier policy owner. */
  carrierId: PolicyCarrierId;
  /** What the carrier invoices Mercenta for this consignment (ex VAT). */
  carrierCostGbp: number;
  /** What Mercenta bills the brand, at the Freight Rate (ex VAT). */
  brandChargeGbp: number;
  /** The VAT charged to the brand on that charge. */
  brandChargeVatGbp: number;
  /** The margin: `carrierCostGbp + marginGbp` must equal `brandChargeGbp`. */
  marginGbp: number;
  /**
   * What the margin is composed of, when the caller knows. Recorded on the revenue
   * posting's basis so the figure is never presented as pure freight margin when it
   * also contains a labelled surcharge or cover.
   */
  revenueNote?: string | null;
}

/** A posting, with the counterparty it is owed to or by, and its basis. */
export interface ShippingPosting {
  kind: 'carrier_payable' | 'brand_receivable' | 'mercenta_revenue';
  label: string;
  amountGbp: number;
  /** Who the posting is against. */
  counterparty: 'carrier' | 'brand' | 'mercenta_revenue';
  /** The account or reference the posting settles against. */
  settlementRef: string;
  /** The document reference the posting quotes. */
  reference: string;
  basis: string;
  source: string;
}

/** What the BRAND may be shown. It carries NO carrier, NO billing group, NO cost. */
export interface ShippingBrandView {
  reference: string;
  amountGbp: number;
  vatGbp: number;
  totalGbp: number;
  basis: string;
}

export interface ShippingBridgeResult {
  bridgeRef: string;
  state: BridgeState;
  blockedReason: string | null;
  postings: {
    carrierPayable: ShippingPosting;
    brandReceivable: ShippingPosting;
    mercentaRevenue: ShippingPosting;
  } | null;
  reconciliation: {
    carrierCostGbp: number;
    marginGbp: number;
    carrierPlusMarginGbp: number;
    brandChargeGbp: number;
    differenceGbp: number;
    balanced: boolean;
    toleranceGbp: number;
    basis: string;
  } | null;
  /** The only shape a brand-facing surface may render. */
  brandView: ShippingBrandView | null;
  requiresReview: boolean;
  reviewReasons: readonly string[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function finite(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n);
}

/** The Mercenta reference a brand sees on its bill. Never a carrier token. */
export function brandFreightReference(fact: ShippingCommercialFact): string {
  const po = String(fact.poNumber ?? '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const ship = String(fact.shipmentRef ?? '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  return `MER-FR-${po || 'NOPO'}-${ship || 'NOSHIP'}`;
}

/** The bridge's own journal reference — what replaces PENDING_ACCOUNTING_BRIDGE. */
export function bridgeJournalReference(fact: ShippingCommercialFact): string {
  const ship = String(fact.shipmentRef ?? '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  return `MER-ACC-${ship || 'UNREFERENCED'}`;
}

/**
 * Turn ONE shipment's already-computed commercial facts into the three postings
 * and their reconciliation. Pure and synchronous: no network, no side effect.
 */
export function buildShippingAccountingBridge(fact: ShippingCommercialFact): ShippingBridgeResult {
  const bridgeRef = bridgeJournalReference(fact);

  const blocked = (reason: string): ShippingBridgeResult => ({
    bridgeRef,
    state: 'blocked',
    blockedReason: reason,
    postings: null,
    reconciliation: null,
    brandView: null,
    requiresReview: true,
    reviewReasons: [reason],
  });

  if (!String(fact.shipmentRef ?? '').trim()) {
    return blocked('The consignment has no reference, so no posting can be attributed to it.');
  }
  if (!String(fact.brandId ?? '').trim()) {
    return blocked('The consignment names no brand, so no receivable can be raised against one.');
  }
  if (!WIRED_CARRIER_IDS.includes(fact.carrierId)) {
    return blocked(`The consignment names carrier "${fact.carrierId}", which is not a carrier the platform is wired for.`);
  }
  if (!finite(fact.carrierCostGbp) || !finite(fact.brandChargeGbp) || !finite(fact.marginGbp)) {
    return blocked('The consignment is missing a carrier cost, a brand charge or a margin, so no posting can be made.');
  }
  if (fact.carrierCostGbp < 0 || fact.brandChargeGbp < 0 || fact.marginGbp < 0) {
    return blocked('The consignment carries a negative amount, which is not a posting this bridge will make.');
  }
  if (!finite(fact.brandChargeVatGbp) || fact.brandChargeVatGbp < 0) {
    return blocked('The consignment carries no usable VAT figure for the brand charge.');
  }

  const carrierCostGbp = round2(fact.carrierCostGbp);
  const brandChargeGbp = round2(fact.brandChargeGbp);
  const marginGbp = round2(fact.marginGbp);
  const vatGbp = round2(fact.brandChargeVatGbp);
  const carrierPlusMarginGbp = round2(carrierCostGbp + marginGbp);
  const differenceGbp = round2(brandChargeGbp - carrierPlusMarginGbp);
  const balanced = Math.abs(differenceGbp) <= RECONCILIATION_TOLERANCE_GBP;

  /* THE CARRIER'S OWN SETTLEMENT ACCOUNT, read from the ONE owner. A carrier the
     platform is not wired for never reaches here (refused above), so this can
     never silently settle against the wrong account. */
  const carrierRef = fact.carrierId === 'dhl' ? DHL_BILLING_GROUP : `${fact.carrierId.toUpperCase()}-ACCOUNT`;

  const postings = {
    carrierPayable: {
      kind: 'carrier_payable' as const,
      label: 'Carrier payable',
      amountGbp: carrierCostGbp,
      counterparty: 'carrier' as const,
      settlementRef: carrierRef,
      reference: bridgeRef,
      basis: `The carrier's own invoice cost for consignment ${fact.shipmentRef} (${fact.carrierId}), settled against the carrier's billing account.`,
      source:
        'src/config/dhlAccounts.ts (the ONE owner of the carrier account structure) and src/config/shippingCommercial.ts (the ONE owner of the negotiated discount).',
    },
    brandReceivable: {
      kind: 'brand_receivable' as const,
      label: 'Brand receivable at the Freight Rate',
      amountGbp: brandChargeGbp,
      counterparty: 'brand' as const,
      settlementRef: brandFreightReference(fact),
      reference: brandFreightReference(fact),
      basis: `What ${fact.brandName} is charged for consignment ${fact.shipmentRef} at the Mercenta Freight Rate, under a Mercenta reference.`,
      source: 'src/lib/shipping/shippingCalculator.ts → computeShippingCommercials (the ONE owner of the shipping arithmetic).',
    },
    mercentaRevenue: {
      kind: 'mercenta_revenue' as const,
      label: 'Mercenta shipping revenue (margin)',
      amountGbp: marginGbp,
      counterparty: 'mercenta_revenue' as const,
      settlementRef: 'MERCENTA-SHIPPING-REVENUE',
      reference: bridgeRef,
      basis: `The margin between the carrier's invoice cost (${carrierCostGbp.toFixed(2)}) and the brand charge (${brandChargeGbp.toFixed(2)}) for consignment ${fact.shipmentRef}.` +
        (String(fact.revenueNote ?? '').trim() ? ` ${String(fact.revenueNote).trim()}` : ''),
      source: 'Derived by the ONE owner of the shipping arithmetic, never recomputed here.',
    },
  };

  const reviewReasons: string[] = [];
  if (!balanced) {
    reviewReasons.push(
      `The consignment does not reconcile: the carrier payable (${carrierCostGbp.toFixed(2)}) plus the margin (${marginGbp.toFixed(2)}) is ${carrierPlusMarginGbp.toFixed(2)}, but the brand is charged ${brandChargeGbp.toFixed(2)} — a difference of ${differenceGbp.toFixed(2)}.`
    );
  }

  return {
    bridgeRef,
    state: balanced ? 'balanced' : 'out_of_balance',
    blockedReason: null,
    postings,
    reconciliation: {
      carrierCostGbp,
      marginGbp,
      carrierPlusMarginGbp,
      brandChargeGbp,
      differenceGbp,
      balanced,
      toleranceGbp: RECONCILIATION_TOLERANCE_GBP,
      basis:
        'Reconciliation: the carrier payable plus the Mercenta margin must equal the brand receivable, within one penny of rounding.',
    },
    brandView: {
      reference: brandFreightReference(fact),
      amountGbp: brandChargeGbp,
      vatGbp,
      totalGbp: round2(brandChargeGbp + vatGbp),
      basis: `Your freight charge for consignment ${fact.shipmentRef}, at the Mercenta Freight Rate. Mercenta operates the carrier account, so no carrier charge is passed to you directly.`,
    },
    requiresReview: reviewReasons.length > 0,
    reviewReasons,
  };
}



