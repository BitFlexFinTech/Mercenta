/**
 * §P8 (2026-12-11) — THE SUPABASE TWIN OF THE SHIPPING ACCOUNTING BRIDGE.
 *
 * A shipment creates THREE financial facts: what Mercenta owes the CARRIER (settled
 * against the carrier's own billing account), what the BRAND owes Mercenta at the
 * Freight Rate under a MERCENTA reference, and the MARGIN posted to revenue. Before
 * P8 the deployed ledger returned `accountingJournalRef: "PENDING_ACCOUNTING_BRIDGE"`
 * — a placeholder naming a bridge nobody had built.
 *
 * It does NOT do the arithmetic: the caller passes the figures the ONE owner of the
 * shipping arithmetic already produced. It FAILS CLOSED: a missing or nonsensical
 * fact yields `state: "blocked"` with the reason and NO postings.
 *
 * The platform gate `scripts/validate-shipping-accounting-bridge.mjs` reads BOTH this
 * file and the platform's owner and fails if the reference format, the posting kinds
 * or the billing group ever drift apart.
 */

/** One penny: the tolerance inside which a rounded reconciliation is balanced. */
export const RECONCILIATION_TOLERANCE_GBP = 0.01;

export interface ShippingCommercialFact {
  shipmentRef: string;
  poNumber?: string | null;
  brandId: string;
  brandName: string;
  carrierId: string;
  carrierCostGbp: number;
  brandChargeGbp: number;
  brandChargeVatGbp: number;
  marginGbp: number;
  revenueNote?: string | null;
}

export interface ShippingPosting {
  kind: 'carrier_payable' | 'brand_receivable' | 'mercenta_revenue';
  label: string;
  amountGbp: number;
  counterparty: 'carrier' | 'brand' | 'mercenta_revenue';
  settlementRef: string;
  reference: string;
  basis: string;
  source: string;
}

export interface ShippingBridgeResult {
  bridgeRef: string;
  state: 'balanced' | 'out_of_balance' | 'blocked';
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
  brandView: {
    reference: string;
    amountGbp: number;
    vatGbp: number;
    totalGbp: number;
    basis: string;
  } | null;
  requiresReview: boolean;
  reviewReasons: string[];
}

const round2 = (n: number): number => Math.round(n * 100) / 100;
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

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

/** The carrier settlement account, keyed by carrier. */
export const CARRIER_SETTLEMENT_ACCOUNTS: Record<string, string> = {
  dhl: '1005267648',
};

/** Turn ONE shipment's already-computed commercial facts into the three postings. */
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
  const settlementRef = CARRIER_SETTLEMENT_ACCOUNTS[fact.carrierId];
  if (!settlementRef) {
    return blocked(`The consignment names carrier "${fact.carrierId}", which has no declared settlement account.`);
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
  const revenueNote = String(fact.revenueNote ?? '').trim();

  const postings = {
    carrierPayable: {
      kind: 'carrier_payable' as const,
      label: 'Carrier payable',
      amountGbp: carrierCostGbp,
      counterparty: 'carrier' as const,
      settlementRef,
      reference: bridgeRef,
      basis: `The carrier's own invoice cost for consignment ${fact.shipmentRef} (${fact.carrierId}), settled against the carrier's billing account.`,
      source: 'src/config/dhlAccounts.ts (the ONE owner of the carrier account structure).',
    },
    brandReceivable: {
      kind: 'brand_receivable' as const,
      label: 'Brand receivable at the Freight Rate',
      amountGbp: brandChargeGbp,
      counterparty: 'brand' as const,
      settlementRef: brandFreightReference(fact),
      reference: brandFreightReference(fact),
      basis: `What ${fact.brandName} is charged for consignment ${fact.shipmentRef} at the Mercenta Freight Rate, under a Mercenta reference.`,
      source: 'The ONE owner of the shipping arithmetic (computeShippingCommercials).',
    },
    mercentaRevenue: {
      kind: 'mercenta_revenue' as const,
      label: 'Mercenta shipping revenue (margin)',
      amountGbp: marginGbp,
      counterparty: 'mercenta_revenue' as const,
      settlementRef: 'MERCENTA-SHIPPING-REVENUE',
      reference: bridgeRef,
      basis: `The margin between the carrier's invoice cost (${carrierCostGbp.toFixed(2)}) and the brand charge (${brandChargeGbp.toFixed(2)}) for consignment ${fact.shipmentRef}.` +
        (revenueNote ? ` ${revenueNote}` : ''),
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
      basis: 'Reconciliation: the carrier payable plus the Mercenta margin must equal the brand receivable, within one penny of rounding.',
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

