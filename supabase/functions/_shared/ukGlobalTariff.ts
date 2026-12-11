/**
 * §P7 (2026-12-11) — THE SUPABASE TWIN OF THE UK GLOBAL TARIFF TABLE.
 *
 * WHY A TWIN EXISTS AT ALL. The Supabase functions run on Deno and cannot import
 * the platform's `@/`-aliased modules, so the shipped functions need their own copy
 * of the duty table. A copy is a drift risk, so it is treated as one: the platform
 * gate `scripts/validate-duty-engine.mjs` READS BOTH FILES and FAILS if a single
 * commodity code or rate differs. The two can therefore never disagree silently.
 *
 * THE SOURCE IS THE SAME PUBLISHER. Every rate below is the figure HMRC's own UK
 * Trade Tariff API returned on the date recorded here — nothing is estimated.
 *
 * THE DEFECT THIS REPLACES, fixed in BOTH places rather than mirrored:
 * `_shared/dhlCalc.ts` used to compute `declaredValueGbp * 0.045` — a flat 4.5%
 * with no commodity code and no source, deployed and live. It now composes the
 * landed cost through this table's resolver, and an unclassified consignment is
 * reported as unclassified instead of being given a made-up rate.
 */

/** The publisher, named. */
export const UK_GLOBAL_TARIFF_PUBLISHER = 'HM Revenue & Customs (HMRC) — UK Trade Tariff (UK Global Tariff)';

/** The publisher's own API. */
export const UK_GLOBAL_TARIFF_API_BASE = 'https://www.trade-tariff.service.gov.uk/api/v2';

/** The date the figures were READ from the publisher. */
export const UK_GLOBAL_TARIFF_RETRIEVED_ON = '2026-12-11';

/** The standard UK VAT rate — declared once here, never retyped as 0.2. */
export const UK_STANDARD_VAT_RATE_PCT = 20;

export interface UkGlobalTariffRate {
  commodityCode: string;
  commodityDescription: string;
  category: string | null;
  thirdCountryDutyPct: number;
  preferenceDutyPct: Record<string, number>;
}

/** The action that turns an unclassified duty into a real one. */
export const DUTY_UNCLASSIFIED_REQUIRED_ACTION =
  'Record the goods’ commodity code (the 10-digit UK Global Tariff code, or at least the 8-digit ' +
  'subheading) on the product, then recalculate. Duty cannot be calculated from a heading alone ' +
  'because one heading commonly contains subheadings that carry different rates.';

/** Strip everything that is not a digit, so `3304.99.00.00` and `3304990000` agree. */
export function normaliseHsCode(raw: string | null | undefined): string {
  return String(raw ?? '').replace(/\D/g, '');
}

/** The measured rows — IDENTICAL to the platform owner's table (gated for equality). */
export const UK_GLOBAL_TARIFF_RATES: readonly UkGlobalTariffRate[] = [
  { commodityCode: '3304990000', commodityDescription: 'Other', category: 'Health & Personal Care', thirdCountryDutyPct: 0,
    preferenceDutyPct: { 'European Union': 0, CARIFORUM: 0, 'Eastern and Southern Africa States': 0, 'SADC EPA': 0, 'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0, 'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0 } },
  { commodityCode: '9403609000', commodityDescription: 'Other wooden furniture', category: 'Home', thirdCountryDutyPct: 0,
    preferenceDutyPct: { 'European Union': 0, CARIFORUM: 0, 'Eastern and Southern Africa States': 0, 'SADC EPA': 0, 'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0, 'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0 } },
  { commodityCode: '9503004100', commodityDescription: 'Stuffed', category: 'Baby', thirdCountryDutyPct: 4,
    preferenceDutyPct: { 'European Union': 0, CARIFORUM: 0, 'Eastern and Southern Africa States': 0, 'SADC EPA': 0, 'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0, 'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0 } },
  { commodityCode: '4820103000', commodityDescription: 'Notebooks, letter pads and memorandum pads', category: 'Office Products', thirdCountryDutyPct: 0,
    preferenceDutyPct: { 'European Union': 0, CARIFORUM: 0, 'Eastern and Southern Africa States': 0, 'SADC EPA': 0, 'Developing Countries Trading Scheme (DCTS) - Comprehensive Preferences': 0, 'CPTPP All Members': 0 } },
  { commodityCode: '8215201000', commodityDescription: 'Of stainless steel', category: 'Kitchen', thirdCountryDutyPct: 8,
    preferenceDutyPct: { 'European Union': 0, CARIFORUM: 0, 'Eastern and Southern Africa States': 0, 'SADC EPA': 0, 'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 2.9, 'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0 } },
  { commodityCode: '8518300090', commodityDescription: 'Other', category: 'Consumer Electronics', thirdCountryDutyPct: 0,
    preferenceDutyPct: { 'European Union': 0, CARIFORUM: 0, 'Eastern and Southern Africa States': 0, 'SADC EPA': 0, 'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0, 'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0 } },
  { commodityCode: '8708999790', commodityDescription: 'Other', category: 'Automotive', thirdCountryDutyPct: 2,
    preferenceDutyPct: { 'European Union': 0, CARIFORUM: 0, 'Eastern and Southern Africa States': 0, 'SADC EPA': 0, 'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0, 'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0 } },
  { commodityCode: '0901210000', commodityDescription: 'Not decaffeinated', category: 'Grocery', thirdCountryDutyPct: 6,
    preferenceDutyPct: { 'European Union': 0, CARIFORUM: 0, 'Eastern and Southern Africa States': 0, 'SADC EPA': 0, 'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 2.5, 'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0 } },
  { commodityCode: '6109902000', commodityDescription: 'Of wool or fine animal hair or man-made fibres', category: 'Apparel', thirdCountryDutyPct: 12,
    preferenceDutyPct: { 'European Union': 0, CARIFORUM: 0, 'Eastern and Southern Africa States': 0, 'SADC EPA': 0, 'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 9.6, 'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0 } },
  { commodityCode: '8471606000', commodityDescription: 'Keyboards', category: 'Personal Computer', thirdCountryDutyPct: 0,
    preferenceDutyPct: { 'European Union': 0, CARIFORUM: 0, 'Eastern and Southern Africa States': 0, 'SADC EPA': 0, 'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0, 'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0 } },
];

/** Find the measured row a supplied code resolves to, or say how it failed to. */
export function findTariffRow(rawHsCode: string | null | undefined):
  { kind: 'exact' | 'subheading' | 'heading' | 'none'; row: UkGlobalTariffRate | null } {
  const code = normaliseHsCode(rawHsCode);
  if (!code) return { kind: 'none', row: null };
  const exact = UK_GLOBAL_TARIFF_RATES.find((r) => r.commodityCode === code);
  if (exact) return { kind: 'exact', row: exact };
  if (code.length >= 8) {
    const sub = code.slice(0, 8);
    const bySub = UK_GLOBAL_TARIFF_RATES.find((r) => r.commodityCode.slice(0, 8) === sub);
    if (bySub) return { kind: 'subheading', row: bySub };
  }
  if (code.length >= 4) {
    const heading = code.slice(0, 4);
    if (UK_GLOBAL_TARIFF_RATES.some((r) => r.commodityCode.startsWith(heading))) return { kind: 'heading', row: null };
  }
  return { kind: 'none', row: null };
}

