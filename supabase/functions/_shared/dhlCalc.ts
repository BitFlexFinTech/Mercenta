/**
 * §Stage 0.3p — THE ONE OWNER of the DHL rate / landed-cost calculation.
 *
 * WHY THIS EXISTS. `/api/dhl/calculate-po` (Stage 0.3o) and `/api/dhl/book-po` + `/api/dhl/book-storage`
 * (Stage 0.3p) all need the SAME arithmetic. Until now the calculation lived inline inside
 * `platform-dhl-calculate-po`; the booking path needs it too, so it is extracted HERE — one source of
 * truth — and both functions import it (global rule `03-single-source-of-truth`). The constants and the
 * arithmetic are copied VERBATIM from the original `server/dhlApiProxy.ts` and proved byte-identical
 * against it (Stage 0.3o reference-parity check).
 */
/** §P5 (2026-12-11) — the white-label rate identity (mirror of the platform's owner). */
import { channelsWithService } from './shippingChannels.ts';

export const WEPREP_STORAGE_DESTINATION = {
  label: 'WePrep UK Storage Hub',
  company: 'WePrep UK Fulfilment & Storage Hub',
  contactName: 'WePrep Inbound Desk',
  contactPhone: '+44 1473 550 180',
  email: 'inbound@weprep-uk.co.uk',
  line1: 'Unit 4, Anglia Logistics Park',
  line2: 'Ransomes Europark',
  city: 'Ipswich',
  postcode: 'IP3 9SJ',
  countryCode: 'GB',
};

export const SERVICE_META: Record<
  string,
  { name: string; multiplier: number; transitDaysDomestic: number; transitDaysIntl: number }
> = {
  P: { name: 'DHL Express Worldwide (Priority)', multiplier: 1.0, transitDaysDomestic: 1, transitDaysIntl: 2 },
  Y: { name: 'DHL Express 12:00 (Timed Noon)', multiplier: 1.24, transitDaysDomestic: 1, transitDaysIntl: 2 },
  K: { name: 'DHL Express 9:00 (Early Morning)', multiplier: 1.48, transitDaysDomestic: 1, transitDaysIntl: 1 },
};

export function sanitizeDestinationForFc(amazonFcCode: string): Record<string, string> {
  const code = amazonFcCode.split(' ')[0] || 'BHX4';
  const fcLookup: Record<string, Record<string, string>> = {
    BHX4: { company: 'Amazon UK FC — BHX4 Coventry', contactName: 'Inbound Dock Control', contactPhone: '+44 24 7600 4100', line1: 'Plot 1, Lyons Park, Sayer Drive', city: 'Coventry', postcode: 'CV5 9PF', countryCode: 'GB' },
    LTN4: { company: 'Amazon UK FC — LTN4 Dunstable', contactName: 'Inbound Dock Control', contactPhone: '+44 1582 400 900', line1: 'Boscombe Road, Woodside Estate', city: 'Dunstable', postcode: 'LU5 4FE', countryCode: 'GB' },
    BRS1: { company: 'Amazon UK FC — BRS1 Bristol', contactName: 'Inbound Dock Control', contactPhone: '+44 117 300 5100', line1: 'Western Approach Distribution Park', city: 'Bristol', postcode: 'BS35 4DJ', countryCode: 'GB' },
    LCY2: { company: 'Amazon UK FC — LCY2 Tilbury', contactName: 'Inbound Dock Control', contactPhone: '+44 1375 300 200', line1: 'London Distribution Park, Windrush Way', city: 'Tilbury', postcode: 'RM18 7AN', countryCode: 'GB' },
    MAN1: { company: 'Amazon UK FC — MAN1 Manchester', contactName: 'Inbound Dock Control', contactPhone: '+44 161 900 4200', line1: 'Sunbank Lane, Ringway Airport', city: 'Manchester', postcode: 'M90 5AA', countryCode: 'GB' },
    EDI4: { company: 'Amazon UK FC — EDI4 Dunfermline', contactName: 'Inbound Dock Control', contactPhone: '+44 1383 600 400', line1: 'Amazon Way, Fife Leisure Park', city: 'Dunfermline', postcode: 'KY11 8ST', countryCode: 'GB' },
  };
  return (
    fcLookup[code] ?? {
      company: `Amazon UK FC — ${amazonFcCode}`,
      contactName: 'Inbound Dock Control',
      line1: 'Amazon UK Fulfilment Receiving Bay',
      city: 'Coventry',
      postcode: 'CV5 9PF',
      countryCode: 'GB',
    }
  );
}

export interface CommissionConfig {
  enabled: boolean;
  mode: string; // 'percentage' | 'flat_gbp' | 'percentage_plus_flat'
  ratePct: number;
  flatFeeGbp: number;
}

export function computeCommission(cfg: CommissionConfig, carrierBaseGbp: number): number {
  if (!cfg.enabled) return 0;
  const pctPart =
    cfg.mode === 'percentage' || cfg.mode === 'percentage_plus_flat'
      ? carrierBaseGbp * (cfg.ratePct / 100)
      : 0;
  const flatPart =
    cfg.mode === 'flat_gbp' || cfg.mode === 'percentage_plus_flat' ? cfg.flatFeeGbp : 0;
  return Number((pctPart + flatPart).toFixed(2));
}

export interface CalcParams {
  poNumber?: string;
  brandId: string;
  brandName: string;
  asin?: string;
  unitsRequested: number;
  declaredValueGbp: number;
  amazonFcCode?: string;
  destinationType?: string;
  originCountryCode?: string;
  serviceCode?: string;
  includeInsurance?: boolean;
  packageSpec?: Record<string, number>;
  viewerTier: string;
}

export function calculateRatesAndLandedCost(params: CalcParams, commissionConfig: CommissionConfig) {
  const destType = params.destinationType ?? 'amazon_fc';
  const serviceCode = params.serviceCode ?? 'P';
  const service = SERVICE_META[serviceCode] ?? SERVICE_META.P;

  const cartons = Math.max(1, params.packageSpec?.cartons ?? Math.ceil(params.unitsRequested / 6));
  const weightPerCarton = Math.max(
    0.5,
    params.packageSpec?.weightPerCartonKg ?? Number(((params.unitsRequested * 1.4) / cartons).toFixed(2))
  );
  const lengthCm = Math.max(10, params.packageSpec?.lengthCm ?? 40);
  const widthCm = Math.max(10, params.packageSpec?.widthCm ?? 30);
  const heightCm = Math.max(10, params.packageSpec?.heightCm ?? 25);

  const actualWeightKg = Number((cartons * weightPerCarton).toFixed(1));
  const volumetricWeightKg = Number((((lengthCm * widthCm * heightCm) / 5000) * cartons).toFixed(1));
  const chargeableWeightKg = Number(Math.max(actualWeightKg, volumetricWeightKg).toFixed(1));
  const volumetricCbm = Number((((lengthCm * widthCm * heightCm) / 1_000_000) * cartons).toFixed(3));

  const isCrossBorder = Boolean(
    params.originCountryCode && params.originCountryCode.toUpperCase() !== 'GB'
  );
  const transitDays = isCrossBorder ? service.transitDaysIntl : service.transitDaysDomestic;

  // Carrier underlying base rate
  const rawCarrierBase = (isCrossBorder ? 68.0 : 34.0) + chargeableWeightKg * 1.95 + cartons * 2.1;
  const carrierBaseFreightGbp = Number((rawCarrierBase * service.multiplier).toFixed(2));
  const commissionGbp = computeCommission(commissionConfig, carrierBaseFreightGbp);

  // Brand sees unified Shipping & Handling (carrier freight + Mercenta commission baked cleanly
  // without exposing commission or internal rate plans)
  const shippingAndHandlingGbp = Number((carrierBaseFreightGbp + commissionGbp).toFixed(2));
  const fuelSurchargeGbp = Number((carrierBaseFreightGbp * 0.145).toFixed(2));
  const transitCoverGbp =
    params.includeInsurance === false ? 0 : Number((params.declaredValueGbp * 0.0035).toFixed(2));
  const totalShippingGbp = Number(
    (shippingAndHandlingGbp + fuelSurchargeGbp + transitCoverGbp).toFixed(2)
  );

  const estimatedDutyGbp = isCrossBorder ? Number((params.declaredValueGbp * 0.045).toFixed(2)) : 0;
  const estimatedVatGbp = isCrossBorder
    ? Number(((params.declaredValueGbp + estimatedDutyGbp) * 0.2).toFixed(2))
    : 0;
  const totalLandedCostGbp = Number(
    (totalShippingGbp + estimatedDutyGbp + estimatedVatGbp).toFixed(2)
  );

  const destinationLabel =
    destType === 'weprep_storage'
      ? 'WePrep UK Storage Hub (Ipswich IP3 9SJ)'
      : params.amazonFcCode || 'BHX4 (Coventry UK)';

  /* §P5 (2026-12-11) — THE BRAND-FACING RATES ARE WHITE-LABELLED.
     Each rate is identified ONLY by a Mercenta `rateId` + `channelCode` + `channelName`;
     the carrier's own product code and product name are NOT in this payload. Sorted
     CHEAPEST FIRST, with the cheapest marked `bestRate`. */
  const rates = channelsWithService()
    .map((ch) => {
      const svc = SERVICE_META[ch.serviceCode];
      const cBase = Number((rawCarrierBase * svc.multiplier).toFixed(2));
      const comm = computeCommission(commissionConfig, cBase);
      const shipHandling = Number((cBase + comm).toFixed(2));
      const fuel = Number((cBase * 0.145).toFixed(2));
      const totalSvc = Number((shipHandling + fuel + transitCoverGbp).toFixed(2));
      const tDays = isCrossBorder ? svc.transitDaysIntl : svc.transitDaysDomestic;
      return {
        rateId: ch.rateId,
        channelCode: ch.channelCode,
        channelName: ch.channelName,
        transitDays: tDays,
        estimatedDeliveryDate: new Date(Date.now() + tDays * 86_400_000).toISOString().slice(0, 10),
        totalShippingGbp: totalSvc,
        cutoffTime: ch.serviceCode === 'K' ? '14:30 GMT' : ch.serviceCode === 'Y' ? '16:00 GMT' : '17:30 GMT',
      };
    })
    .sort((a, b) => a.totalShippingGbp - b.totalShippingGbp)
    .map((r, i) => ({ ...r, bestRate: i === 0 }));

  const baseResponse = {
    poNumber: params.poNumber || 'STORAGE-INBOUND',
    brandId: params.brandId,
    brandName: params.brandName,
    destinationType: destType,
    destinationLabel,
    destinationAddress:
      destType === 'weprep_storage'
        ? WEPREP_STORAGE_DESTINATION
        : sanitizeDestinationForFc(params.amazonFcCode || 'BHX4'),
    isCrossBorder,
    transitDays,
    estimatedDeliveryDate: new Date(Date.now() + transitDays * 86_400_000).toISOString().slice(0, 10),
    pieces: cartons,
    actualWeightKg,
    volumetricWeightKg,
    chargeableWeightKg,
    volumetricCbm,
    dimensionsCm: { length: lengthCm, width: widthCm, height: heightCm },
    costBreakdown: {
      shippingAndHandlingGbp,
      fuelSurchargeGbp,
      transitCoverGbp,
      totalShippingGbp,
      estimatedDutyGbp,
      estimatedVatGbp,
      totalLandedCostGbp,
    },
    /** §P5 — the brand-facing rate list: white-labelled, cheapest first, one Best Rate. */
    rates,
    /* §P5 — the preview reference is MERCENTA-branded. It used to read "DHL-…", a
       carrier token in a brand-facing payload the literal-token gate cannot see. */
    previewWaybillRef: `MER-${Math.floor(100000000 + Math.random() * 899999999)}`,
    previewAsnRef:
      destType === 'weprep_storage'
        ? `WPREP-IN-${params.brandId.toUpperCase().slice(0, 6)}-${Math.floor(1000 + Math.random() * 8999)}`
        : `ASN-VC-UK-${params.poNumber || 'PO'}-${Math.floor(1000 + Math.random() * 8999)}`,
  };

  /* A NON-BRAND viewer (Mercenta staff) ALSO gets the internal carrier detail. A BRAND
     never receives `productCode`, `productName`, `quoteServices` or `_internal`. */
  if (params.viewerTier !== 'brand') {
    return {
      ...baseResponse,
      productCode: serviceCode,
      productName: service.name,
      quoteServices: (['P', 'Y', 'K'] as string[]).map((code) => {
        const svc = SERVICE_META[code];
        const cBase = Number((rawCarrierBase * svc.multiplier).toFixed(2));
        const comm = computeCommission(commissionConfig, cBase);
        const shipHandling = Number((cBase + comm).toFixed(2));
        const fuel = Number((cBase * 0.145).toFixed(2));
        const totalSvc = Number((shipHandling + fuel + transitCoverGbp).toFixed(2));
        return {
          productCode: code,
          productName: svc.name,
          transitDays: isCrossBorder ? svc.transitDaysIntl : svc.transitDaysDomestic,
          estimatedDeliveryDate: new Date(
            Date.now() + (isCrossBorder ? svc.transitDaysIntl : svc.transitDaysDomestic) * 86_400_000
          )
            .toISOString()
            .slice(0, 10),
          totalShippingGbp: totalSvc,
          cutoffTime: code === 'K' ? '14:30 GMT' : code === 'Y' ? '16:00 GMT' : '17:30 GMT',
        };
      }),
      _internal: {
        carrierBaseFreightGbp,
        mercentaCommissionGbp: commissionGbp,
        commissionEnabled: commissionConfig.enabled,
        commissionMode: commissionConfig.mode,
        commissionRatePct: commissionConfig.ratePct,
        commissionFlatFeeGbp: commissionConfig.flatFeeGbp,
      },
    };
  }

  return baseResponse;
}

