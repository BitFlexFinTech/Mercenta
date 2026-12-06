/**
 * §Stage 0.3o — `platform-dhl-calculate-po` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/dhl/calculate-po` (the DHL shipment quote: rate + landed-cost) was served only by
 * the local Node server (`server.ts` → `server/dhlApiProxy.ts`). On the static host the DHL
 * wizard's quote failed. §Stage 0.3o reproduces the calculation ON Supabase.
 *
 * FAITHFUL. `calculateRatesAndLandedCost`, `computeCommission`, `SERVICE_META`,
 * `sanitizeDestinationForFc` and `WEPREP_STORAGE_DESTINATION` are copied VERBATIM from
 * `server/dhlApiProxy.ts`. The commission config is read from the SAME `dhlCommission` row that
 * §Stage 0.3i seeded (one source of truth).
 *
 * AUTHORISED + TENANT-SCOPED. It VERIFIES the caller's session token (401 without). A `brand`
 * may calculate ONLY for its own PO / its own ASIN — a cross-tenant or unverified ASIN is
 * REFUSED (403), exactly as the server refuses it.
 *
 * HONESTY. It computes a quote from the platform's OWN fixture PO/tenant data; no provider call.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
  });
}

const denoEnv = (key: string): string | undefined =>
  typeof Deno !== 'undefined' ? Deno.env.get(key) : undefined;

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  return atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  );
  return crypto.subtle.importKey('raw', digest, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

async function verifyToken(secret: string, token: string): Promise<Record<string, unknown> | null> {
  if (!token || !token.includes('.')) return null;
  const [bodyB64, sigB64] = token.split('.');
  if (!bodyB64 || !sigB64) return null;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), new TextEncoder().encode(bodyB64));
  if (b64url(new Uint8Array(sig)) !== sigB64) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(bodyB64)) as Record<string, unknown>;
    if (typeof parsed.exp !== 'number' || (parsed.exp as number) < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

/* ── Constants copied VERBATIM from server/dhlApiProxy.ts ─────────────────────────────── */

const WEPREP_STORAGE_DESTINATION = {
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

const SERVICE_META: Record<string, { name: string; multiplier: number; transitDaysDomestic: number; transitDaysIntl: number }> = {
  P: { name: 'DHL Express Worldwide (Priority)', multiplier: 1.0, transitDaysDomestic: 1, transitDaysIntl: 2 },
  Y: { name: 'DHL Express 12:00 (Timed Noon)', multiplier: 1.24, transitDaysDomestic: 1, transitDaysIntl: 2 },
  K: { name: 'DHL Express 9:00 (Early Morning)', multiplier: 1.48, transitDaysDomestic: 1, transitDaysIntl: 1 },
};

function sanitizeDestinationForFc(amazonFcCode: string) {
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

/* ── Commission + calculation copied VERBATIM from server/dhlApiProxy.ts ───────────────── */

interface CommissionConfig {
  enabled: boolean;
  mode: string; // 'percentage' | 'flat_gbp' | 'percentage_plus_flat'
  ratePct: number;
  flatFeeGbp: number;
}

function computeCommission(cfg: CommissionConfig, carrierBaseGbp: number): number {
  if (!cfg.enabled) return 0;
  const pctPart =
    cfg.mode === 'percentage' || cfg.mode === 'percentage_plus_flat'
      ? carrierBaseGbp * (cfg.ratePct / 100)
      : 0;
  const flatPart =
    cfg.mode === 'flat_gbp' || cfg.mode === 'percentage_plus_flat' ? cfg.flatFeeGbp : 0;
  return Number((pctPart + flatPart).toFixed(2));
}

interface CalcParams {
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

function calculateRatesAndLandedCost(params: CalcParams, commissionConfig: CommissionConfig) {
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
    productCode: serviceCode,
    productName: service.name,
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
    previewWaybillRef: `DHL-${Math.floor(100000000 + Math.random() * 899999999)}`,
    previewAsnRef:
      destType === 'weprep_storage'
        ? `WPREP-IN-${params.brandId.toUpperCase().slice(0, 6)}-${Math.floor(1000 + Math.random() * 8999)}`
        : `ASN-VC-UK-${params.poNumber || 'PO'}-${Math.floor(1000 + Math.random() * 8999)}`,
  };

  if (params.viewerTier !== 'brand') {
    return {
      ...baseResponse,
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

/* ── Handler ─────────────────────────────────────────────────────────────────────────── */

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders() });
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);

  const limited = rateLimitGuard(req, 'platform-dhl-calculate-po', corsHeaders());
  if (limited) return limited;

  const rt = denoEnv('MERCENTA_SESSION_SECRET');
  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !service) return json({ error: 'SERVER_NOT_CONFIGURED' }, 500);

  const auth = req.headers.get('Authorization') ?? '';
  const token = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const claims = rt ? await verifyToken(rt, token) : null;
  if (!claims) return json({ error: 'UNAUTHORIZED' }, 401);

  const tier = String(claims.tier ?? '');
  const tenantId = String(claims.tenantId ?? '');

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const h = { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json' };
  const [tRes, poRes, cRes] = await Promise.all([
    fetch(`${url}/rest/v1/platform_admin_state?select=payload&collection=eq.tenants`, { headers: h }),
    fetch(`${url}/rest/v1/platform_admin_state?select=payload&collection=eq.purchaseOrders`, { headers: h }),
    fetch(`${url}/rest/v1/platform_admin_state?select=payload&collection=eq.dhlCommission`, { headers: h }),
  ]);
  const tRows = tRes.ok ? ((await tRes.json()) as Array<{ payload?: unknown }>) : [];
  const poRows = poRes.ok ? ((await poRes.json()) as Array<{ payload?: unknown }>) : [];
  const cRows = cRes.ok ? ((await cRes.json()) as Array<{ payload?: unknown }>) : [];
  /* eslint-disable @typescript-eslint/no-explicit-any */
  // DEFECT FIX (2026-12-06, `07-fix-defects-at-source`): `platform_admin_state` has
  // PRIMARY KEY (collection, id), so each ROW holds ONE item and `payload` is a single
  // OBJECT — NOT an array. Reading `rows[0].payload` as an array returned [] and every
  // PO/tenant lookup 404'd. Each row's payload is collected here, exactly as the working
  // reads do (`rows.map(r => r.payload)`).
  const toItems = (rows: Array<{ payload?: unknown }>): any[] =>
    rows.map((r) => r.payload).filter((p) => Boolean(p) && typeof p === 'object');
  const tenants = toItems(tRows);
  const purchaseOrders = toItems(poRows);
  const commissionRows = toItems(cRows);
  const cfg = (commissionRows[0] ?? {
    enabled: true,
    mode: 'percentage',
    ratePct: 12.5,
    flatFeeGbp: 8.5,
  }) as CommissionConfig;

  const destinationType = body?.destinationType === 'weprep_storage' ? 'weprep_storage' : 'amazon_fc';
  const poNumber = typeof body?.poNumber === 'string' ? body.poNumber.trim() : '';

  // ── Storage inbound (no PO) ────────────────────────────────────────────────────────
  if (destinationType === 'weprep_storage' && !poNumber) {
    const targetBrandId =
      tier === 'brand'
        ? tenantId
        : typeof body?.brandId === 'string'
          ? body.brandId.trim()
          : '';
    // DEFECT FIX (2026-12-06, `07-fix-defects-at-source`): the server's equivalent branch
    // `return`ed WITHOUT responding when a brand had no resolved tenant, hanging the request.
    // Here it is a clear 403 instead of a mirror of that defect.
    if (!targetBrandId) {
      return tier === 'brand'
        ? json({ error: 'BRAND_TENANT_REQUIRED' }, 403)
        : json({ error: 'BRAND_ID_REQUIRED' }, 400);
    }
    const tenant = tenants.find((t) => t.id === targetBrandId);
    const asin = typeof body?.asin === 'string' ? body.asin.trim() : '';
    if (!tenant || !asin || !(tenant.ownedAsins ?? []).includes(asin)) {
      return json(
        { error: 'ASIN_VERIFICATION_REQUIRED — Shipments may only be calculated for ASINs owned by your brand.' },
        403
      );
    }
    const unitsRequested = Math.max(1, Number(body?.unitsRequested ?? 60));
    const declaredValueGbp = Math.max(100, Number(body?.declaredValueGbp ?? unitsRequested * 45));
    const calculation = calculateRatesAndLandedCost(
      {
        brandId: tenant.id,
        brandName: tenant.name,
        asin,
        unitsRequested,
        declaredValueGbp,
        destinationType: 'weprep_storage',
        originCountryCode:
          (body?.originCountryCode as string) || tenant.collectionAddresses?.[0]?.countryCode || 'GB',
        serviceCode: body?.serviceCode as string | undefined,
        includeInsurance: body?.includeInsurance as boolean | undefined,
        packageSpec: body?.packageSpec as Record<string, number> | undefined,
        viewerTier: tier,
      },
      cfg
    );
    return json({ ok: true, calculation }, 200);
  }

  // ── PO-backed quote ────────────────────────────────────────────────────────────────
  const po = purchaseOrders.find((p) => p.poNumber === poNumber);
  if (!po) {
    return json({ error: 'PURCHASE_ORDER_NOT_FOUND — DHL shipment quotes require an active verified PO.' }, 404);
  }
  const tenant = tenants.find((t) => t.id === po.brandId);
  if (tier === 'brand' && tenantId) {
    if (po.brandId !== tenantId || !(tenant?.ownedAsins ?? []).includes(po.asin)) {
      return json({ error: 'CROSS_TENANT_OR_UNVERIFIED_ASIN_BLOCKED' }, 403);
    }
  }
  const calculation = calculateRatesAndLandedCost(
    {
      poNumber: po.poNumber,
      brandId: po.brandId,
      brandName: po.brandName,
      asin: po.asin,
      unitsRequested: po.unitsRequested,
      declaredValueGbp: po.partnerPayoutValueGbp,
      amazonFcCode: po.amazonFcCode,
      destinationType,
      originCountryCode:
        (body?.originCountryCode as string) || tenant?.collectionAddresses?.[0]?.countryCode || 'GB',
      serviceCode: body?.serviceCode as string | undefined,
      includeInsurance: body?.includeInsurance as boolean | undefined,
      packageSpec: body?.packageSpec as Record<string, number> | undefined,
      viewerTier: tier,
    },
    cfg
  );
  return json({ ok: true, calculation }, 200);
});
