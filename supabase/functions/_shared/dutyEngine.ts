/**
 * §P7 (2026-12-11) — THE SUPABASE TWIN OF THE DUTY ENGINE AND THE LANDED COST.
 *
 * THE RULE THIS ENCODES, identical to the platform's `src/lib/shipping/dutyEngine.ts`:
 * a duty figure comes ONLY from a rate the publisher states for the goods' commodity
 * code; when the goods cannot be resolved to a single rate the answer is
 * `unclassified` WITH a reason and a required action — never a default, never blank.
 *
 * POSTPONED VAT ACCOUNTING. Mercenta is Importer of Record under DDP, so import VAT
 * is declared and recovered on the same VAT Return rather than paid at the border.
 * It is therefore a REAL cost line with ZERO cash due at the border, and the two
 * facts are returned separately so neither can hide the other.
 *
 *   Source: HM Revenue & Customs, "Check when you can account for import VAT on your
 *   VAT Return" (published 27 July 2020, last updated 16 June 2025).
 */
import {
  UK_GLOBAL_TARIFF_PUBLISHER,
  UK_GLOBAL_TARIFF_RETRIEVED_ON,
  UK_STANDARD_VAT_RATE_PCT,
  DUTY_UNCLASSIFIED_REQUIRED_ACTION,
  findTariffRow,
  normaliseHsCode,
  type UkGlobalTariffRate,
} from './ukGlobalTariff.ts';

/** The publication the postponed-VAT rule comes from. */
export const POSTPONED_VAT_SOURCE_LABEL =
  'HM Revenue & Customs (HMRC), "Check when you can account for import VAT on your VAT Return" ' +
  '(published 27 July 2020, last updated 16 June 2025)';

export interface DutyResolution {
  state: 'classified' | 'unclassified';
  uncertain: boolean;
  hsCode: string | null;
  ratePct: number | null;
  rateKind: 'third_country' | 'preference' | null;
  matchedBy: 'exact' | 'subheading' | 'heading' | 'none';
  basis: string;
  source: string;
  reason: string | null;
  requiredAction: string | null;
  requiresReview: boolean;
  reviewReasons: string[];
}

function sourceLine(): string {
  return `${UK_GLOBAL_TARIFF_PUBLISHER}; commodity records read on ${UK_GLOBAL_TARIFF_RETRIEVED_ON}`;
}

function refuse(code: string, matchedBy: 'heading' | 'none', reason: string): DutyResolution {
  return {
    state: 'unclassified',
    uncertain: true,
    hsCode: code || null,
    ratePct: null,
    rateKind: null,
    matchedBy,
    basis: `${reason} No duty rate is stated for these goods, because a rate the publisher does not state would be an invention.`,
    source: sourceLine(),
    reason,
    requiredAction: DUTY_UNCLASSIFIED_REQUIRED_ACTION,
    requiresReview: true,
    reviewReasons: [reason],
  };
}

/** Resolve the duty rate for a consignment's goods. Pure; makes no network call. */
export function resolveDutyRate(input: {
  hsCode?: string | null;
  preferenceClaimed?: string | null;
}): DutyResolution {
  const code = normaliseHsCode(input.hsCode);
  if (!code) {
    return refuse('', 'none', 'No commodity code was supplied for these goods, so the UK Global Tariff rate for them is unknown.');
  }
  const match = findTariffRow(code);
  if (match.kind === 'heading') {
    return refuse(code, 'heading',
      `The code supplied (${code}) identifies only heading ${code.slice(0, 4)}, and a heading alone does not identify the goods precisely enough for the publisher's rate to be applied.`);
  }
  if (match.kind === 'none' || !match.row) {
    return refuse(code, 'none',
      `Commodity code ${code} is not in the shipped UK Global Tariff snapshot, and no measured record shares its heading.`);
  }
  const row: UkGlobalTariffRate = match.row;
  const thirdCountry = row.thirdCountryDutyPct;
  const claimed = String(input.preferenceClaimed ?? '').trim() || null;
  let ratePct = thirdCountry;
  let rateKind: 'third_country' | 'preference' = 'third_country';
  const reviewReasons: string[] = [];
  let basis = `UK Global Tariff Third country duty (ERGA OMNES) ${thirdCountry.toFixed(2)}% for commodity ${row.commodityCode} (${row.commodityDescription}).`;
  if (claimed) {
    const measured = row.preferenceDutyPct[claimed];
    if (measured === undefined) {
      reviewReasons.push(
        `A tariff preference under "${claimed}" was claimed, but the publisher's record for ${row.commodityCode} shows no rate under that scheme, so it was NOT applied — an unmeasured preference is not a zero rate.`
      );
    } else if (measured < thirdCountry) {
      ratePct = measured;
      rateKind = 'preference';
      basis = `UK Global Tariff preferential rate ${measured.toFixed(2)}% under "${claimed}" for commodity ${row.commodityCode} (${row.commodityDescription}); the Third country duty for the same code is ${thirdCountry.toFixed(2)}%.`;
    }
  }
  return {
    state: 'classified',
    uncertain: false,
    hsCode: row.commodityCode,
    ratePct,
    rateKind,
    matchedBy: match.kind,
    basis,
    source: sourceLine(),
    reason: null,
    requiredAction: null,
    requiresReview: reviewReasons.length > 0,
    reviewReasons,
  };
}

export interface TwinLandedCost {
  dutyGbp: number | null;
  importVatGbp: number | null;
  importVatDueAtBorderGbp: number;
  importVatPostponedGbp: number;
  totalLandedCostGbp: number | null;
  knownSubtotalGbp: number;
  totalBasis: string;
  dutyBasis: string;
  dutySource: string;
  dutyState: 'classified' | 'unclassified';
  requiresReview: boolean;
  reviewReasons: string[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Compose the landed cost with postponed VAT — the twin of the platform's owner. */
export function computeLandedCost(input: {
  goodsValueGbp: number;
  freightGbp: number;
  hsCode?: string | null;
  preferenceClaimed?: string | null;
}): TwinLandedCost {
  const goodsValueGbp = round2(Math.max(0, Number(input.goodsValueGbp) || 0));
  const freightGbp = round2(Math.max(0, Number(input.freightGbp) || 0));
  const duty = resolveDutyRate({ hsCode: input.hsCode, preferenceClaimed: input.preferenceClaimed });
  const dutyGbp =
    duty.state === 'classified' && duty.ratePct !== null
      ? round2(goodsValueGbp * (duty.ratePct / 100))
      : null;
  const customsValueGbp = dutyGbp === null ? null : round2(goodsValueGbp + freightGbp + dutyGbp);
  const importVatGbp =
    customsValueGbp === null ? null : round2(customsValueGbp * (UK_STANDARD_VAT_RATE_PCT / 100));
  const importVatPostponedGbp = importVatGbp ?? 0;
  const knownSubtotalGbp = round2(goodsValueGbp + freightGbp + (dutyGbp ?? 0) + (importVatGbp ?? 0));
  const missing: string[] = [];
  if (dutyGbp === null) missing.push('import duty');
  if (importVatGbp === null) missing.push('import VAT');
  return {
    dutyGbp,
    importVatGbp,
    /* POSTPONED VAT ACCOUNTING: a real cost line, and NO cash at the border. */
    importVatDueAtBorderGbp: 0,
    importVatPostponedGbp,
    totalLandedCostGbp: missing.length === 0 ? knownSubtotalGbp : null,
    knownSubtotalGbp,
    totalBasis:
      missing.length === 0
        ? `Goods £${goodsValueGbp.toFixed(2)} + freight £${freightGbp.toFixed(2)} + duty £${(dutyGbp as number).toFixed(2)} + import VAT £${(importVatGbp as number).toFixed(2)} = £${knownSubtotalGbp.toFixed(2)}. Duty basis: ${duty.basis}`
        : `A complete landed cost cannot be stated: ${missing.join(' and ')} could not be computed. The subtotal shown (£${knownSubtotalGbp.toFixed(2)}) covers only the figures that are known and is NOT a landed cost.`,
    dutyBasis: duty.basis,
    dutySource: duty.source,
    dutyState: duty.state,
    requiresReview: duty.requiresReview,
    reviewReasons: duty.reviewReasons,
  };
}

