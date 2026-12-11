/**
 * §Canonical model §9 — THE CANONICAL VAT CONFIGURATION + CALCULATION LAYER.
 *
 * VAT treatment is a BUSINESS/ACCOUNTING decision, not a UI detail. This module
 * is the ONE place a VAT amount is derived from, so no other module ever
 * hardcodes a rate into unrelated logic.
 *
 * TWO DISTINCT FACTS, never collapsed:
 *   • the PRODUCTION treatment — `src/config/commercial.ts → VAT_TREATMENT`,
 *     which stays `configuration_required` until the real decision is taken, and
 *     therefore computes NO tax figure; and
 *   • the DEMO ILLUSTRATION — `DEMO_VAT_ILLUSTRATION` below, which uses the
 *     standard UK VAT rate (20%) so the investor demo can show real arithmetic.
 *     It is labelled as an illustration everywhere it is used and is NEVER
 *     presented as a production tax determination.
 *
 * The layer supports every treatment the business needs to express: standard,
 * zero-rated, exempt, reverse charge, and explicitly unconfigured. Net / VAT /
 * gross are always returned together so a caller can never show a gross figure
 * without the VAT that composed it.
 */

/* §P11(d) (2026-12-12) — THE ENTITY'S REGISTRATION FACT IS OWNED BY THE COMPANY MODULE.
   The specifier carries an EXPLICIT extension (this repo typechecks with
   `allowImportingTsExtensions`), and nothing is retyped here: the registration fact is
   DERIVED from `src/config/company.ts`. */
import { COMPANY_TAX_REGISTRATION } from './company.ts';

/** What the platform can express. `configuration_required` = no decision yet. */
export type VatTreatment =
  | 'standard'
  | 'zero_rated'
  | 'exempt'
  | 'reverse_charge'
  | 'configuration_required';

/** The standard UK VAT rate (§9). A rate, not a conclusion about any product. */
export const UK_STANDARD_VAT_RATE_PCT = 20;

/**
 * §P11(d) (2026-12-12) — THE ONE VAT-POSTURE OWNER.
 *
 * WHY THIS BLOCK EXISTS. The VAT posture had THREE authors, and they could disagree:
 *   · THIS module owned the rate and one treatment vocabulary (`'standard'`);
 *   · `src/config/commercial.ts` owned a SECOND vocabulary (`'standard_20'`), a second
 *     "is it configured?" flag (`VAT_TREATMENT_CONFIGURED`) and a second NAME for the
 *     rate (`VAT_RATE_PCT_PLACEHOLDER`) — while `src/types.ts` declared a THIRD copy of
 *     the same `'standard_20'` union;
 *   · `src/lib/finance/financialReconciliation.ts` re-derived the posture from that pair,
 *     so the reconciliation could disagree with this layer about whether a treatment had
 *     been decided at all.
 *
 * A written fact with two authors is a false statement about the product
 * (`10-describers-must-match-reality`). The posture now has ONE owner — this module —
 * and the consumer above DERIVES from it.
 *
 * THE GUARANTEE THIS KEEPS PROVABLE: while the production treatment is
 * `configuration_required`, `productionVatAmountFor()` returns `undefined` (never 0)
 * and `outputVatPermitted()` is FALSE for every input — so no production tax figure is
 * computed and no output VAT may be presented.
 * `scripts/validate-vat-posture-ssot.mjs` EXECUTES exactly that and fails if a second
 * posture returns.
 */

/**
 * THE PRODUCTION TREATMENT (§M6). VAT treatment is an EXTERNAL business/accounting
 * decision, so it is NOT invented here: it stays `configuration_required` until the
 * decision is actually taken and recorded in this ONE constant.
 */
export const PRODUCTION_VAT_TREATMENT: VatTreatment = 'configuration_required';

/** True only when the external decision above has actually been taken. */
export const PRODUCTION_VAT_TREATMENT_CONFIGURED = false;

/** Mercenta's own registration facts — DERIVED from the company owner, never retyped. */
export const VAT_ENTITY_VAT_REGISTERED = COMPANY_TAX_REGISTRATION.vatRegistered;
export const VAT_ENTITY_VAT_NUMBER = COMPANY_TAX_REGISTRATION.vatNumber;

export interface VatPosture {
  /** How a supply is treated in production. */
  treatment: VatTreatment;
  /** True only when a treatment has actually been decided. */
  configured: boolean;
  /** The standard UK rate — a rate, never a conclusion about a product. */
  standardRatePct: number;
  /** Present only when the configured treatment is a rated one. */
  ratePct?: number;
  /** The entity's registration fact (owner: `src/config/company.ts`). */
  entityVatRegistered: boolean;
  vatNumber: string;
}

/** THE ONE resolution of the production posture. Every consumer reads this. */
export function resolveVatPosture(): VatPosture {
  const configured = PRODUCTION_VAT_TREATMENT_CONFIGURED && isConfiguredTreatment(PRODUCTION_VAT_TREATMENT);
  const rated = configured && isRatedTreatment(PRODUCTION_VAT_TREATMENT);
  return {
    treatment: configured ? PRODUCTION_VAT_TREATMENT : 'configuration_required',
    configured,
    standardRatePct: UK_STANDARD_VAT_RATE_PCT,
    ...(rated ? { ratePct: UK_STANDARD_VAT_RATE_PCT } : {}),
    entityVatRegistered: VAT_ENTITY_VAT_REGISTERED,
    vatNumber: VAT_ENTITY_VAT_NUMBER,
  };
}

export const VAT_TREATMENT_LABELS: Record<VatTreatment, string> = {
  standard: 'Standard-rated (UK standard rate)',
  zero_rated: 'Zero-rated',
  exempt: 'Exempt',
  reverse_charge: 'Reverse charge',
  configuration_required: 'Not configured — no tax figure is computed',
};

/** Only a RATED treatment produces a VAT amount. Everything else is explicit. */
export function isRatedTreatment(treatment: VatTreatment): boolean {
  return treatment === 'standard';
}

/** A treatment that is decided (anything except the unconfigured state). */
export function isConfiguredTreatment(treatment: VatTreatment): boolean {
  return treatment !== 'configuration_required';
}

export interface VatBreakdown {
  /** The amount excluding VAT. */
  netGbp: number;
  /** The VAT amount, or 0 for a non-rated treatment (see `configured`). */
  vatGbp: number;
  /** net + vat. */
  grossGbp: number;
  treatment: VatTreatment;
  /** Present only for a rated treatment. */
  ratePct?: number;
  /** False when no treatment has been decided — `vatGbp` is then NOT a tax figure. */
  configured: boolean;
  /** Human-readable statement of what the numbers mean. */
  basis: string;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * The canonical VAT calculation. Returns net / VAT / gross TOGETHER so a caller
 * can never present a gross figure without the arithmetic behind it.
 *
 * An unconfigured or non-rated treatment returns `vatGbp: 0` with
 * `configured`/`basis` explaining precisely why — never a silent zero that looks
 * like a determination.
 */
export function computeVat(input: {
  netGbp: number;
  treatment: VatTreatment;
  /** Required for a rated treatment; ignored otherwise. */
  ratePct?: number;
}): VatBreakdown {
  const netGbp = round2(input.netGbp);

  if (input.treatment === 'configuration_required') {
    return {
      netGbp,
      vatGbp: 0,
      grossGbp: netGbp,
      treatment: 'configuration_required',
      configured: false,
      basis:
        'No VAT treatment has been decided for this supply, so no tax amount is computed. The net amount is shown unchanged and is NOT a VAT-inclusive or VAT-exclusive determination.',
    };
  }

  if (!isRatedTreatment(input.treatment)) {
    return {
      netGbp,
      vatGbp: 0,
      grossGbp: netGbp,
      treatment: input.treatment,
      ratePct: 0,
      configured: true,
      basis: `Supplied ${VAT_TREATMENT_LABELS[
        input.treatment
      ].toLowerCase()} — no VAT is charged on this supply, so gross equals net.`,
    };
  }

  const ratePct = input.ratePct ?? UK_STANDARD_VAT_RATE_PCT;
  const vatGbp = round2((netGbp * ratePct) / 100);
  return {
    netGbp,
    vatGbp,
    grossGbp: round2(netGbp + vatGbp),
    treatment: 'standard',
    ratePct,
    configured: true,
    basis: `Standard-rated at ${ratePct}% — net £${netGbp.toFixed(
      2
    )} + VAT £${vatGbp.toFixed(2)} = gross £${round2(netGbp + vatGbp).toFixed(2)}.`,
  };
}

/**
 * THE ONE GUARANTEE. The production VAT amount for an amount, or `undefined` when no
 * treatment has been decided. `undefined` — NEVER 0 — so a caller cannot present a zero
 * as a tax determination (a caller that wants a number must supply the demo
 * illustration explicitly, via `computeIllustrativeVatGbp`).
 */
export function productionVatAmountFor(amountGbp: number): number | undefined {
  const posture = resolveVatPosture();
  if (!posture.configured || posture.ratePct === undefined) return undefined;
  return round2((amountGbp * posture.ratePct) / 100);
}

export interface OutputVatPermission {
  permitted: boolean;
  failClosed: boolean;
  basis: string;
}

/**
 * THE ONE ACCOUNTING RULE. An output (rated) VAT figure may be considered ONLY when the
 * entity is positively VAT-registered AND a rated treatment has actually been decided.
 * Every other state FAILS CLOSED.
 *
 * §P11(d) — the former registration-only rule (registered ⇒ output VAT permitted, even
 * with the treatment undecided) is gone: it contradicted `computeVat()`, which computes
 * no tax figure in that state.
 */
export function outputVatPermitted(
  input: { entityVatRegistered?: boolean; treatment?: VatTreatment } = {}
): OutputVatPermission {
  const registered = input.entityVatRegistered ?? VAT_ENTITY_VAT_REGISTERED;
  const treatment = input.treatment ?? PRODUCTION_VAT_TREATMENT;
  if (!registered) {
    return {
      permitted: false,
      failClosed: true,
      basis: `VAT number ${VAT_ENTITY_VAT_NUMBER} is not confirmed as registered, so no output VAT figure may be presented.`,
    };
  }
  if (!isConfiguredTreatment(treatment) || !isRatedTreatment(treatment)) {
    return {
      permitted: false,
      failClosed: true,
      basis: `The production VAT treatment is "${treatment}", so no output VAT figure is computed or presented — an undecided treatment is never treated as standard-rated.`,
    };
  }
  return {
    permitted: true,
    failClosed: false,
    basis: `Registered (VAT number ${VAT_ENTITY_VAT_NUMBER}) and the production treatment is rated, so an output VAT figure may be presented at ${UK_STANDARD_VAT_RATE_PCT}%.`,
  };
}

/**
 * §9 — the DEMO ILLUSTRATION. Standard UK VAT 20%, used ONLY to show real
 * arithmetic in the investor demo. It is deliberately a separate constant from
 * the production treatment so the demo can never be mistaken for a production
 * tax determination.
 */
export const DEMO_VAT_ILLUSTRATION: {
  treatment: VatTreatment;
  ratePct: number;
  label: string;
  disclaimer: string;
} = {
  treatment: 'standard',
  ratePct: UK_STANDARD_VAT_RATE_PCT,
  label: 'Illustrative example — standard UK VAT (20%)',
  disclaimer:
    'Illustration only. The production VAT treatment of any supply is an external accounting decision and is NOT configured; no real product or service is asserted to be standard-rated.',
};

/** Convenience: the demo illustration applied to an amount. */
export function computeIllustrativeVatGbp(netGbp: number): VatBreakdown {
  return computeVat({
    netGbp,
    treatment: DEMO_VAT_ILLUSTRATION.treatment,
    ratePct: DEMO_VAT_ILLUSTRATION.ratePct,
  });
}

/**
 * §9 — CONFIGURABLE PRODUCT/SERVICE TREATMENT. A configured per-item decision
 * wins; anything unknown resolves to `configuration_required` (fail-closed —
 * the platform never assumes standard VAT for an unclassified supply).
 */
export const CONFIGURED_VAT_TREATMENT_BY_KEY: Record<string, VatTreatment> = {};

export function resolveVatTreatmentForItem(key?: string | null): VatTreatment {
  if (key && CONFIGURED_VAT_TREATMENT_BY_KEY[key] !== undefined) {
    return CONFIGURED_VAT_TREATMENT_BY_KEY[key];
  }
  return 'configuration_required';
}
