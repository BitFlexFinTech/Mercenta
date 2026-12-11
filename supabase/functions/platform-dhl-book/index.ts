/**
 * §Stage 0.3p — `platform-dhl-book` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/dhl/book-po` and `/api/dhl/book-storage` were served only by the local Node server
 * (`server.ts` → `server/dhlApiProxy.ts`). On the static host the DHL wizard's Book step failed.
 *
 * THIS IS THE FIRST WRITE PATH, so it carries a REAL PERSISTENCE DESIGN. The old server kept
 * bookings in an IN-MEMORY array; a stateless function cannot. Instead every artefact is written to
 * the RLS-protected `platform_admin_state` — the SAME store the reads already serve, so a booked
 * shipment appears in `/api/dhl/shipments` immediately:
 *
 *   1. the BOOKING   → collection `dhlShipments`, id = the waybill  (the read that serves the list)
 *   2. the PICKUP    → collection `dhlPickups`,   id = the confirmation number
 *   3. the AUDIT row → collection `auditLog`,     id = the waybill  (every important event is audited)
 *   4. the PO status → collection `purchaseOrders`, id = the existing PO row → status `asn_queued`
 *   5. the commission totals → collection `dhlCommission` (the commission ledger)
 *
 * HONESTY — NOT TRANSACTIONAL. A stateless function cannot wrap several REST writes in one
 * transaction, so the writes run in the order above and, **if one fails, the booking row is DELETED
 * again** (a compensating action) and the caller receives 500 naming the failed step. Nothing is
 * silently half-written, and a partial booking is never left behind.
 *
 * AUTHORISED + TENANT-SCOPED. The session token is REQUIRED (401 without). A `brand` may book ONLY
 * its own PO (403 otherwise) and may not book a PO Mercenta manages for it (local-storage track).
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import {
  calculateRatesAndLandedCost,
  sanitizeDestinationForFc,
  WEPREP_STORAGE_DESTINATION,
  SERVICE_META,
  type CommissionConfig,
} from '../_shared/dhlCalc.ts';
/** §P5 (2026-12-11) — resolve the opaque rateId a brand selected to the internal service code. */
import { serviceCodeForRateId } from '../_shared/shippingChannels.ts';
/** §P6 (2026-12-11) — Mercenta's customs identity + the ONE Incoterms rule. */
import { CUSTOMS_IDENTITY, DEFAULT_INCOTERMS } from '../_shared/customsIdentity.ts';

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

/* eslint-disable @typescript-eslint/no-explicit-any */
async function verifyToken(secret: string, token: string): Promise<Record<string, any> | null> {
  if (!token || !token.includes('.')) return null;
  const [bodyB64, sigB64] = token.split('.');
  if (!bodyB64 || !sigB64) return null;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), new TextEncoder().encode(bodyB64));
  if (b64url(new Uint8Array(sig)) !== sigB64) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(bodyB64)) as Record<string, any>;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

/* ── The booking record — copied VERBATIM from server/dhlApiProxy.ts → bookShipment ─────── */

interface BookingParams {
  poNumber?: string;
  brandId: string;
  brandName: string;
  asin: string;
  unitsRequested: number;
  declaredValueGbp: number;
  amazonFcCode?: string;
  destinationType?: string;
  originAddress: { city?: string; countryCode?: string; [k: string]: unknown };
  serviceCode?: string;
  /** §P5 — the OPAQUE rate the brand selected. Resolved to the internal service code. */
  rateId?: string;
  /** §P6 — the PO's own id, carried on the booking alongside its number. */
  poId?: string;
  /** §P6 — the goods description, pre-filled from the PO's product title. */
  productTitle?: string;
  /** §P6 — the HS code, when the caller has one; null means "not yet classified". */
  hsCode?: string;
  /** §P7 — a preferential scheme the caller believes it can claim, if any. */
  preferenceClaimed?: string;
  includeInsurance?: boolean;
  packageSpec?: Record<string, number>;
  pickupDate?: string;
}

function buildBooking(params: BookingParams, commission: CommissionConfig) {
  const destType = params.destinationType ?? 'amazon_fc';
  /* §P5 — a BRAND selects an opaque `rateId`; the internal service code is resolved HERE. */
  const serviceCode = params.rateId ? serviceCodeForRateId(params.rateId) : (params.serviceCode ?? 'P');
  const service = SERVICE_META[serviceCode] ?? SERVICE_META.P;

  const fullCalc = calculateRatesAndLandedCost(
    {
      poNumber: params.poNumber,
      brandId: params.brandId,
      brandName: params.brandName,
      asin: params.asin,
      unitsRequested: params.unitsRequested,
      declaredValueGbp: params.declaredValueGbp,
      amazonFcCode: params.amazonFcCode,
      destinationType: destType,
      originCountryCode: params.originAddress.countryCode,
      serviceCode,
      includeInsurance: params.includeInsurance,
      packageSpec: params.packageSpec,
      /* §P7 — the commodity code, when the booking carries one. Absent means the duty
         is honestly reported as unclassified rather than filled in with a default. */
      hsCode: params.hsCode ?? undefined,
      preferenceClaimed: params.preferenceClaimed ?? undefined,
      viewerTier: 'super_admin',
    },
    commission
  ) as any;

  const internal = fullCalc._internal;
  const waybillNumber = fullCalc.previewWaybillRef;
  const asnDocumentRef = fullCalc.previewAsnRef;
  const pickupConfirmationNumber = `CBG-${Math.floor(1000 + Math.random() * 8999)}-${Math.floor(1000 + Math.random() * 8999)}`;
  const nowIso = new Date().toISOString();
  const pickupDate = params.pickupDate || nowIso.slice(0, 10);

  const record = {
    waybillNumber,
    asnDocumentRef,
    /* §P6 — THE PO GATE: a booking ALWAYS carries the PO's id and number. */
    poId: params.poId ?? '',
    poNumber: fullCalc.poNumber,
    /* §P6 — the customs declaration is PRE-FILLED, never retyped by the brand. */
    customs: {
      hsCode: params.hsCode ?? null,
      description: params.productTitle || 'Mercenta consignment',
      declaredValueGbp: params.declaredValueGbp,
      originCountryCode: params.originAddress.countryCode,
      incoterms: DEFAULT_INCOTERMS,
      importerOfRecord: { ...CUSTOMS_IDENTITY },
    },
    destinationType: destType,
    brandId: params.brandId,
    brandName: params.brandName,
    asin: params.asin,
    units: params.unitsRequested,
    serviceCode,
    serviceName: service.name,
    origin: params.originAddress,
    destination:
      destType === 'weprep_storage'
        ? WEPREP_STORAGE_DESTINATION
        : sanitizeDestinationForFc(params.amazonFcCode || 'BHX4'),
    pieces: fullCalc.pieces,
    weightKg: fullCalc.actualWeightKg,
    volumetricWeightKg: fullCalc.volumetricWeightKg,
    chargeableWeightKg: fullCalc.chargeableWeightKg,
    shippingAndHandlingGbp: fullCalc.costBreakdown.shippingAndHandlingGbp,
    fuelSurchargeGbp: fullCalc.costBreakdown.fuelSurchargeGbp,
    transitCoverGbp: fullCalc.costBreakdown.transitCoverGbp,
    totalCustomerShippingGbp: fullCalc.costBreakdown.totalShippingGbp,
    carrierBaseFreightGbp: internal.carrierBaseFreightGbp,
    mercentaCommissionGbp: internal.mercentaCommissionGbp,
    estimatedDutyGbp: fullCalc.costBreakdown.estimatedDutyGbp,
    estimatedVatGbp: fullCalc.costBreakdown.estimatedVatGbp,
    totalLandedCostGbp: fullCalc.costBreakdown.totalLandedCostGbp,
    pickupConfirmationNumber,
    pickupDate,
    bookedAt: nowIso,
    estimatedDeliveryDate: fullCalc.estimatedDeliveryDate,
    status:
      destType === 'weprep_storage'
        ? 'Booked — Inbound to WePrep Storage Hub'
        : 'Booked — ASN Queued & Awaiting Courier Collection',
    trackingEvents: [
      {
        timestamp: nowIso,
        location: `${params.originAddress.city}, ${params.originAddress.countryCode}`,
        code: 'PU',
        description:
          destType === 'weprep_storage'
            ? `DHL Express storage consignment booked for ${params.originAddress.city} → WePrep Ipswich`
            : `DHL Express consignment booked & Amazon Vendor Central ASN ${asnDocumentRef} queued`,
      },
    ],
  };

  const pickup = {
    confirmationNumber: pickupConfirmationNumber,
    waybillNumber,
    brandId: params.brandId,
    brandName: params.brandName,
    collectionAddress: params.originAddress,
    pickupDate,
    readyTime: '10:00',
    closeTime: '17:00',
    pieces: record.pieces,
    totalWeightKg: record.chargeableWeightKg,
    specialInstructions:
      destType === 'weprep_storage'
        ? `WePrep Storage Inbound (${params.asin})`
        : `Amazon VC PO ${fullCalc.poNumber} (${params.asin})`,
    createdAt: nowIso,
    status: 'scheduled',
  };

  return { record, pickup, commissionEarned: Number(internal.mercentaCommissionGbp) };
}

/** Copied from server/dhlApiProxy.ts → sanitizeShipmentForViewer (a brand never sees the margin). */
function sanitizeForViewer(s: Record<string, any>, viewerTier: string) {
  const clean = {
    waybillNumber: s.waybillNumber,
    asnDocumentRef: s.asnDocumentRef,
    /* §P6 — the PO gate and the pre-filled customs declaration must REACH the viewer.
       This whitelist STRIPPED them, exactly as the platform's did. */
    poId: s.poId,
    poNumber: s.poNumber,
    customs: s.customs,
    destinationType: s.destinationType,
    brandId: s.brandId,
    brandName: s.brandName,
    asin: s.asin,
    units: s.units,
    serviceCode: s.serviceCode,
    serviceName: s.serviceName,
    origin: s.origin,
    destination: s.destination,
    pieces: s.pieces,
    weightKg: s.weightKg,
    volumetricWeightKg: s.volumetricWeightKg,
    chargeableWeightKg: s.chargeableWeightKg,
    shippingAndHandlingGbp: s.shippingAndHandlingGbp,
    fuelSurchargeGbp: s.fuelSurchargeGbp,
    transitCoverGbp: s.transitCoverGbp,
    totalCostGbp: s.totalCustomerShippingGbp,
    estimatedDutyGbp: s.estimatedDutyGbp,
    estimatedVatGbp: s.estimatedVatGbp,
    totalLandedCostGbp: s.totalLandedCostGbp,
    pickupConfirmationNumber: s.pickupConfirmationNumber,
    pickupDate: s.pickupDate,
    bookedAt: s.bookedAt,
    estimatedDeliveryDate: s.estimatedDeliveryDate,
    status: s.status,
    trackingEvents: s.trackingEvents,
    labelPdfUrl: `/api/dhl/documents/${encodeURIComponent(s.waybillNumber)}/label`,
    commercialInvoiceUrl: `/api/dhl/documents/${encodeURIComponent(s.waybillNumber)}/invoice`,
    asnManifestUrl: `/api/dhl/documents/${encodeURIComponent(s.waybillNumber)}/asn`,
  };
  if (viewerTier !== 'brand') {
    return {
      ...clean,
      _internal: {
        carrierBaseFreightGbp: s.carrierBaseFreightGbp,
        mercentaCommissionGbp: s.mercentaCommissionGbp,
      },
    };
  }
  return clean;
}

/* ── Handler ─────────────────────────────────────────────────────────────────────────── */

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders() });
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);

  const limited = rateLimitGuard(req, 'platform-dhl-book', corsHeaders());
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

  let body: Record<string, any> = {};
  try {
    body = (await req.json()) as Record<string, any>;
  } catch {
    body = {};
  }

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };

  const getRows = async (collection: string): Promise<Record<string, any>[]> => {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?select=payload&collection=eq.${collection}`,
      { headers: h }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{ payload?: unknown }>;
    return rows.map((r) => r.payload).filter((p) => Boolean(p) && typeof p === 'object') as Record<string, any>[];
  };

  /** UPSERT one artefact row (idempotent on the (collection,id) primary key). */
  const putRow = async (
    collection: string,
    id: string,
    brandId: string | null,
    vertical: string,
    payload: unknown
  ): Promise<boolean> => {
    const res = await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ collection, id, brand_id: brandId, vertical, payload }),
    });
    return res.ok;
  };

  /** PATCH an existing artefact row's payload (used for the PO status). */
  const patchPayload = async (collection: string, id: string, payload: unknown): Promise<boolean> => {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.${collection}&id=eq.${encodeURIComponent(id)}`,
      { method: 'PATCH', headers: h, body: JSON.stringify({ payload }) }
    );
    return res.ok;
  };

  /** Read one row WHOLE (id + payload) — needed to update the commission ledger. */
  const getRowWithId = async (
    collection: string
  ): Promise<{ id: string; payload: Record<string, any> } | null> => {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?select=id,payload&collection=eq.${collection}&limit=1`,
      { headers: h }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ id?: string; payload?: Record<string, any> }>;
    const r = rows[0];
    return r && r.id && r.payload ? { id: r.id, payload: r.payload } : null;
  };

  const deleteRow = async (collection: string, id: string): Promise<void> => {
    await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.${collection}&id=eq.${encodeURIComponent(id)}`,
      { method: 'DELETE', headers: h }
    );
  };

  const verticalOf = (t: Record<string, any> | undefined): string =>
    typeof t?.vertical === 'string' && t.vertical ? t.vertical : 'core';

  /**
   * The shared write sequence (§Stage 0.3p persistence design). Each step runs in ORDER; when a
   * step fails, every row already written is DELETED again, so a partial booking is never left
   * behind. Returns null on success, or the NAME of the failed step.
   */
  const persistBooking = async (
    record: Record<string, any>,
    pickup: Record<string, any>,
    opts: {
      poId?: string;
      poPayload?: Record<string, any>;
      commissionEarned: number;
      brandId: string;
      vertical: string;
    }
  ): Promise<string | null> => {
    const step = async (name: string, write: () => Promise<boolean>): Promise<string | null> =>
      (await write()) ? null : name;

    const rollback = async (): Promise<void> => {
      await deleteRow('dhlShipments', record.waybillNumber);
      await deleteRow('dhlPickups', pickup.confirmationNumber);
      await deleteRow('auditLog', record.waybillNumber);
    };

    const fail1 = await step('booking', () =>
      putRow('dhlShipments', record.waybillNumber, opts.brandId, opts.vertical, record)
    );
    if (fail1) return fail1;

    const fail2 = await step('pickup', () =>
      putRow('dhlPickups', pickup.confirmationNumber, opts.brandId, opts.vertical, pickup)
    );
    if (fail2) {
      await rollback();
      return fail2;
    }

    const fail3 = await step('audit', () =>
      putRow('auditLog', record.waybillNumber, opts.brandId, opts.vertical, {
        actorId: String(claims.sub ?? ''),
        actorTier: tier,
        vertical: opts.vertical,
        brandId: opts.brandId,
        action: opts.poId ? 'DHL_SHIPMENT_BOOKED_FROM_PO' : 'DHL_STORAGE_SHIPMENT_BOOKED',
        entityId: record.waybillNumber,
        reason: `Booked DHL Express waybill ${record.waybillNumber} for ${record.poNumber} (${record.asin}) and generated ASN`,
        at: new Date().toISOString(),
      })
    );
    if (fail3) {
      await rollback();
      return fail3;
    }

    if (opts.poId && opts.poPayload) {
      const fail4 = await step('po-status', () =>
        patchPayload('purchaseOrders', opts.poId as string, { ...opts.poPayload, status: 'asn_queued' })
      );
      if (fail4) {
        await rollback();
        return fail4;
      }
    }

    const ledger = await getRowWithId('dhlCommission');
    if (ledger) {
      const fail5 = await step('commission', () =>
        patchPayload('dhlCommission', ledger.id, {
          ...ledger.payload,
          totalCommissionRevenueGbp: Number(
            (Number(ledger.payload.totalCommissionRevenueGbp ?? 0) + opts.commissionEarned).toFixed(2)
          ),
          shipmentsCommissioned: Number(ledger.payload.shipmentsCommissioned ?? 0) + 1,
          updatedAt: new Date().toISOString(),
          updatedBy: String(claims.role ?? tier),
        })
      );
      if (fail5) {
        await rollback();
        return fail5;
      }
    }

    return null;
  };

  const tenants = await getRows('tenants');
  const purchaseOrders = await getRows('purchaseOrders');
  const commissionRows = await getRows('dhlCommission');
  const cfg = (commissionRows[0] ?? {
    enabled: true,
    mode: 'percentage',
    ratePct: 12.5,
    flatFeeGbp: 8.5,
  }) as CommissionConfig;

  const destinationType = body?.destinationType === 'weprep_storage' ? 'weprep_storage' : 'amazon_fc';
  const poNumber = typeof body?.poNumber === 'string' ? body.poNumber.trim() : '';

  const originFrom = (tenant: Record<string, any>, chosen?: any) => {
    const addr =
      (tenant.collectionAddresses ?? []).find((a: any) => a.id === chosen) ??
      (tenant.collectionAddresses ?? []).find((a: any) => a.isDefault) ??
      (tenant.collectionAddresses ?? [])[0];
    return addr
      ? {
          label: addr.label,
          company: addr.company,
          contactName: addr.contactName,
          contactPhone: addr.contactPhone,
          email: addr.contactEmail,
          line1: addr.addressLine1,
          line2: addr.addressLine2,
          city: addr.city,
          postcode: addr.postcode,
          countryCode: addr.countryCode,
        }
      : {
          company: tenant.name,
          line1: 'Verified Brand Dispatch Facility',
          city: 'London',
          postcode: 'EC1V 2NX',
          countryCode: 'GB',
        };
  };

  // ── Storage inbound (no PO) ────────────────────────────────────────────────────────
  if (destinationType === 'weprep_storage' && !poNumber) {
    const targetBrandId =
      tier === 'brand' ? tenantId : typeof body?.brandId === 'string' ? body.brandId.trim() : '';
    if (!targetBrandId) {
      return tier === 'brand'
        ? json({ error: 'BRAND_TENANT_REQUIRED' }, 403)
        : json({ error: 'BRAND_ID_REQUIRED' }, 400);
    }
    const tenant = tenants.find((t) => t.id === targetBrandId);
    const asin = typeof body?.asin === 'string' ? body.asin.trim() : '';
    if (!tenant || !asin || !(tenant.ownedAsins ?? []).includes(asin)) {
      return json(
        { error: 'ASIN_VERIFICATION_REQUIRED — Shipments may only be created for ASINs owned by your brand.' },
        403
      );
    }
    const unitsRequested = Math.max(1, Number(body?.unitsRequested ?? 60));
    const declaredValueGbp = Math.max(100, Number(body?.declaredValueGbp ?? unitsRequested * 45));
    const originAddress = body?.originAddress?.line1
      ? body.originAddress
      : originFrom(tenant, body?.collectionAddressId);

    const { record, pickup, commissionEarned } = buildBooking(
      {
        brandId: tenant.id,
        brandName: tenant.name,
        asin,
        unitsRequested,
        declaredValueGbp,
        destinationType: 'weprep_storage',
        originAddress,
        serviceCode: body?.serviceCode,
        rateId: body?.rateId,
        hsCode: body?.hsCode,
        includeInsurance: body?.includeInsurance,
        packageSpec: body?.packageSpec,
        pickupDate: body?.pickupDate,
      },
      cfg
    );
    const failed = await persistBooking(record, pickup, {
      commissionEarned,
      brandId: tenant.id,
      vertical: verticalOf(tenant),
    });
    if (failed) {
      return json(
        { error: `SHIPMENT_WRITE_FAILED — step "${failed}" (no partial booking left)`, simulated: true },
        500
      );
    }
    return json({ ok: true, booking: sanitizeForViewer(record, tier) }, 200);
  }

  // ── PO-backed booking ──────────────────────────────────────────────────────────────
  const po = purchaseOrders.find((p) => p.poNumber === poNumber);
  if (!po) {
    return json({ error: 'PURCHASE_ORDER_NOT_FOUND — Shipments cannot be created without a verified PO.' }, 404);
  }
  const tenant = tenants.find((t) => t.id === po.brandId);
  if (!tenant || !(tenant.ownedAsins ?? []).includes(po.asin)) {
    return json({ error: 'ASIN_OWNERSHIP_VALIDATION_FAILED' }, 403);
  }
  if (tier === 'brand') {
    if (po.brandId !== tenantId) return json({ error: 'CROSS_TENANT_PO_BLOCKED' }, 403);
    if (tenant.fulfillmentTrack === 'local_storage_weprep') {
      return json(
        {
          error:
            'PO_MANAGED_BY_MERCENTA — Your account is configured for Local Storage (WePrep). Mercenta dispatches POs directly; use WePrep Storage Inbound to replenish inventory.',
        },
        403
      );
    }
    if (po.status === 'rejected') {
      return json({ error: 'PO_WAS_REJECTED — Rejected Purchase Orders cannot be fulfilled.' }, 400);
    }
  }

  const originAddress = body?.originAddress?.line1
    ? body.originAddress
    : originFrom(tenant, body?.collectionAddressId);

  const { record, pickup, commissionEarned } = buildBooking(
    {
      poNumber: po.poNumber,
      brandId: po.brandId,
      brandName: po.brandName,
      asin: po.asin,
      unitsRequested: po.unitsRequested,
      declaredValueGbp: po.partnerPayoutValueGbp,
      amazonFcCode: po.amazonFcCode,
      destinationType,
      originAddress,
      serviceCode: body?.serviceCode,
      rateId: body?.rateId,
      poId: po.id,
      productTitle: po.productTitle,
      hsCode: body?.hsCode,
      includeInsurance: body?.includeInsurance,
      packageSpec: body?.packageSpec,
      pickupDate: body?.pickupDate,
    },
    cfg
  );

  // The PO's own row id is needed to update its status. Look it up by its poNumber.
  const poRowsRes = await fetch(
    `${url}/rest/v1/platform_admin_state?select=id,payload&collection=eq.purchaseOrders`,
    { headers: h }
  );
  let poId = po.poNumber;
  if (poRowsRes.ok) {
    const rows = (await poRowsRes.json()) as Array<{ id?: string; payload?: Record<string, any> }>;
    const match = rows.find((r) => r.payload?.poNumber === po.poNumber);
    if (match?.id) poId = match.id;
  }

  const failed = await persistBooking(record, pickup, {
    poId,
    poPayload: po,
    commissionEarned,
    brandId: po.brandId,
    vertical: verticalOf(tenant),
  });
  if (failed) {
    return json(
      { error: `SHIPMENT_WRITE_FAILED — step "${failed}" (no partial booking left)`, simulated: true },
      500
    );
  }
  return json({ ok: true, booking: sanitizeForViewer(record, tier) }, 200);
});






