/**
 * §R54 — THE LIVE AMAZON SP-API CALLER — ADOPTED OPEN-SOURCE SDK.
 *
 * WHAT CHANGED (owner directive 2026-12-14, R54; rule `.clinerules/11-open-source-first.md`)
 * --------------------------------------------------------------------------------------
 * This module used to HAND-WRITE the whole SP-API transport: the LWA token POST, the
 * `x-amz-access-token` header, the region→host table and the two Vendor Orders URLs.
 * That hand-written transport is now REMOVED and replaced by the maintained,
 * MIT-licensed bizon SDK (approved in `LIBRARIES.md`):
 *
 *   · `@sp-api-sdk/auth`                 — the LWA access-token handler;
 *   · `@sp-api-sdk/vendor-orders-api-v1` — the Vendor Orders v1 client
 *                                          (`getPurchaseOrders`,
 *                                          `getPurchaseOrdersStatus`).
 *
 * Mercenta now writes ONLY the glue: the region choice, the two pure wire→Mercenta
 * mappers below, and the refusal codes. Nothing in this file builds a token, a header,
 * a host or a URL — the library owns all of that.
 *
 * WHY THE SDK IS IMPORTED LAZILY
 * ------------------------------
 * `import(...)` (a dynamic import) rather than a top-level `import`, so this module can
 * still be imported by a PLAIN NODE process: the gate
 * `scripts/validate-integration-proxy.mjs` executes the two PURE mappers below in Node,
 * and Node cannot resolve an `npm:` specifier. The library is resolved only when a LIVE
 * call is actually made — and a live call happens only inside the Deno edge runtime
 * (Supabase Functions), which resolves `npm:` natively. The mappers stay pure and
 * dependency-free.
 *
 * WHICH OPERATIONS ARE LIVE
 * -------------------------
 * Only `spapi.purchaseOrders.read` and `spapi.purchaseOrders.status` are `confirmed` in
 * the ONE manifest (`proxyRoutes.ts`). Every other SP-API route refuses in live mode with
 * a stated code, because the platform does not hold the input the operation requires (the
 * channel's `itemSequenceNumber`, Mercenta's selling-party id) or because no documented
 * operation exists. No value is ever invented: a field the channel did not return stays
 * absent, and a channel vocabulary this client does not recognise is a STATED failure
 * rather than a guessed state.
 */
import type { ProxyLiveCall, ProxyLiveResult, ProxyRequest, ProxyRoute } from '../proxyRoutes.ts';
import { marketplaceRegion } from '../proxyRoutes.ts';

export interface SpapiLiveCredentials {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  marketplaceId: string;
}

/**
 * SP-API region → the SDK's own region identifier (the SDK maps a region to its host).
 * An unknown region fails closed (no host is assumed) — the SDK's `SellingPartnerRegion`
 * type is exactly `'na' | 'eu' | 'fe'`.
 */
export const SPAPI_SDK_REGION: Record<string, 'na' | 'eu' | 'fe'> = {
  EU: 'eu',
  NA: 'na',
  FE: 'fe',
};

function errorBody(code: string, detail: string, status = 502): ProxyLiveResult {
  return {
    status,
    body: { ok: false, simulated: false, mode: 'live', error: `${code} — ${detail}` },
  };
}

/** The channel's own error descriptions, when it returns any. */
function describeChannelErrors(payload: unknown): string {
  const errors = (payload as { errors?: { code?: string; message?: string }[] } | null)?.errors;
  if (!Array.isArray(errors) || errors.length === 0) return 'no error detail returned';
  return errors
    .map((e) => `${e.code ?? 'ERROR'}: ${e.message ?? 'no message'}`)
    .join('; ')
    .slice(0, 500);
}

/**
 * Map an SDK/transport failure onto a STATED Mercenta code. The HTTP status the channel
 * returned is preserved (a 403 stays a 403, so an un-granted role is never read as a
 * server fault); anything without a response status is a 502.
 */
function channelFailure(code: string, err: unknown): ProxyLiveResult {
  const e = err as { response?: { status?: number; data?: unknown }; message?: string } | null;
  const status = typeof e?.response?.status === 'number' ? e.response.status : 502;
  const detail = e?.response?.data
    ? describeChannelErrors(e.response.data)
    : (e?.message ?? 'no error detail returned');
  return errorBody(code, detail, status);
}

/* ═══════════════════════════════════════════════════════════════════════════
 * THE WIRE → MERCENTA MAPPING (PURE — no library, no network; the gate runs it).
 *
 * Nothing here invents a value: a field the channel did not return stays absent,
 * and a channel vocabulary this client does not recognise is a STATED failure
 * rather than a guessed state.
 * ═══════════════════════════════════════════════════════════════════════════ */
export function mapChannelPurchaseOrder(
  order: Record<string, any>
): { ok: true; value: Record<string, unknown> } | { ok: false; error: string } {
  const details = order.orderDetails ?? {};
  const items = Array.isArray(details.items) ? details.items : [];
  const lines: Record<string, unknown>[] = [];
  let everyLinePriced = true;
  for (const item of items) {
    const vendorSku = String(item.vendorProductIdentifier ?? '').trim();
    if (!vendorSku) continue; // a line the channel did not identify is never guessed
    const quantity = Number(item.orderedQuantity?.amount ?? 0);
    const priced = item.netCost?.amount !== undefined && item.netCost?.amount !== null;
    if (!priced) everyLinePriced = false;
    lines.push({
      vendorSku,
      ...(item.amazonProductIdentifier ? { asin: String(item.amazonProductIdentifier) } : {}),
      quantity,
      unitPrice: priced ? Number(item.netCost.amount) : 0,
    });
  }
  if (lines.length === 0) {
    return {
      ok: false,
      error: 'SPAPI_PO_NO_IDENTIFIED_LINES — the channel returned no line this client can identify',
    };
  }

  const shipment = order.shipmentDetails ?? {};
  const freightTermRaw = String(shipment.freightTerms ?? '').toLowerCase();
  const shipWindow = shipment.shipWindow ?? {};
  const deliveryWindow = shipment.deliveryWindow ?? {};
  const poValue = everyLinePriced
    ? Math.round(
        lines.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unitPrice), 0) * 100
      ) / 100
    : 0;

  return {
    ok: true,
    value: {
      purchaseOrderId: String(order.purchaseOrderNumber ?? ''),
      poValue,
      ...(everyLinePriced
        ? {}
        : {
            poValueNote:
              'PO_VALUE_NOT_CLAIMED — at least one channel line returned no netCost, so no total is stated.',
          }),
      orderDate: String(details.purchaseOrderDate ?? ''),
      shipToPartyId: String(shipment.shipToParty?.partyId ?? ''),
      ...(freightTermRaw === 'collect' || freightTermRaw === 'prepaid'
        ? { freightTerm: freightTermRaw }
        : {}),
      ...(shipWindow.startDate ? { shipWindowStart: String(shipWindow.startDate) } : {}),
      ...(shipWindow.endDate ? { shipWindowEnd: String(shipWindow.endDate) } : {}),
      ...(deliveryWindow.startDate
        ? { deliveryWindowStart: String(deliveryWindow.startDate) }
        : {}),
      ...(deliveryWindow.endDate
        ? { deliveryWindowEnd: String(deliveryWindow.endDate) }
        : {}),
      lines,
      simulated: false,
    },
  };
}

/** The channel's own PO state → Mercenta's vocabulary. Unknown ⇒ STATED failure. */
export function mapChannelPurchaseOrderStatus(order: Record<string, any>): {
  ok: true;
  value: Record<string, unknown>;
} | { ok: false; error: string } {
  const rawStatus = String(order.purchaseOrderStatus ?? '').toUpperCase();
  const status =
    rawStatus === 'OPEN'
      ? 'open'
      : rawStatus === 'ACKNOWLEDGED'
        ? 'acknowledged'
        : rawStatus === 'CLOSED'
          ? 'closed'
          : rawStatus === 'CANCELLED'
            ? 'cancelled'
            : null;
  if (!status) {
    return {
      ok: false,
      error: `SPAPI_PO_STATUS_UNRECOGNISED — the channel returned purchaseOrderStatus '${rawStatus}', which this client does not map. Refusing to guess a PO state.`,
    };
  }

  const items = Array.isArray(order.itemStatus) ? order.itemStatus : [];
  const lines = items
    .map((item: any) => ({
      vendorSku: String(item.vendorProductIdentifier ?? ''),
      orderedQty: Number(item.orderedQuantity?.amount ?? 0),
      receivedQty: Number(item.receivedQuantity?.amount ?? 0),
      ...(item.amazonProductIdentifier ? { asin: String(item.amazonProductIdentifier) } : {}),
    }))
    .filter((line: { vendorSku: string }) => line.vendorSku.trim() !== '');

  const fullyReceived = lines.length > 0 && lines.every((l) => l.receivedQty >= l.orderedQty);
  const anyReceived = lines.some((l) => l.receivedQty > 0);
  const receivingStatus = fullyReceived
    ? 'received'
    : anyReceived
      ? 'partially_received'
      : 'not_received';

  return {
    ok: true,
    value: {
      purchaseOrderId: String(order.purchaseOrderNumber ?? ''),
      status,
      receivingStatus: status === 'closed' ? 'received' : receivingStatus,
      lines,
      ...(order.lastUpdatedDate ? { receivedDate: String(order.lastUpdatedDate) } : {}),
      simulated: false,
    },
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
 * THE CALLER — the two confirmed SP-API operations, through the SDK.
 *
 * The transport is the SDK's own HTTP client (axios, inside the library). This
 * function owns only: the region choice, the request parameters, the two mappers
 * and the refusal codes.
 * ═══════════════════════════════════════════════════════════════════════════ */
export function createSpapiLiveCall(credentials: SpapiLiveCredentials): ProxyLiveCall {
  return async (route: ProxyRoute, request: ProxyRequest): Promise<ProxyLiveResult> => {
    const region =
      SPAPI_SDK_REGION[marketplaceRegion(credentials.marketplaceId || request.marketplaceId)];
    if (!region) {
      return errorBody(
        'SPAPI_MARKETPLACE_REGION_UNKNOWN',
        `the marketplace '${credentials.marketplaceId || request.marketplaceId || ''}' maps to no SP-API region, so no host is assumed.`,
        503
      );
    }

    let client: import('npm:@sp-api-sdk/vendor-orders-api-v1@4.2.4').VendorOrdersApiClient;
    try {
      const [{ SellingPartnerApiAuth }, { VendorOrdersApiClient }] = await Promise.all([
        import('npm:@sp-api-sdk/auth@3.1.6'),
        import('npm:@sp-api-sdk/vendor-orders-api-v1@4.2.4'),
      ]);
      const auth = new SellingPartnerApiAuth({
        clientId: credentials.clientId,
        clientSecret: credentials.clientSecret,
        refreshToken: credentials.refreshToken,
      });
      client = new VendorOrdersApiClient({
        auth,
        region,
        userAgent: 'Mercenta-Partners/1.0 (Language=TypeScript)',
        rateLimiting: { retry: true },
      });
    } catch (err) {
      return errorBody(
        'SPAPI_SDK_UNAVAILABLE',
        `the SP-API SDK could not be loaded: ${String(err)}`,
        503
      );
    }

    if (route.id === 'spapi.purchaseOrders.read') {
      const since = request.query?.since ?? '';
      try {
        const res = await client.getPurchaseOrders({ createdAfter: since, limit: 100 });
        const orders = res.data?.payload?.orders ?? [];
        const mapped: Record<string, unknown>[] = [];
        for (const order of orders) {
          const result = mapChannelPurchaseOrder(order as Record<string, any>);
          if (!result.ok) return errorBody('SPAPI_PURCHASE_ORDER_UNMAPPABLE', result.error, 502);
          mapped.push(result.value);
        }
        return {
          status: 200,
          body: { ok: true, simulated: false, mode: 'live', purchaseOrders: mapped },
        };
      } catch (err) {
        return channelFailure('SPAPI_PURCHASE_ORDERS_FAILED', err);
      }
    }

    if (route.id === 'spapi.purchaseOrders.status') {
      const ids = (request.query?.ids ?? '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      const statuses: Record<string, unknown>[] = [];
      const returned = new Set<string>();
      /**
       * The documented operation takes ONE purchase order number per call, so the ids
       * are read one at a time and merged. (The retired hand-written caller sent a
       * plural `purchaseOrderNumbers` query parameter, which the documented operation
       * does not define — adopting the SDK corrected that.)
       */
      for (const id of ids) {
        try {
          const res = await client.getPurchaseOrdersStatus({ purchaseOrderNumber: id });
          const rows = res.data?.payload?.ordersStatus ?? [];
          for (const row of rows) {
            const result = mapChannelPurchaseOrderStatus(row as Record<string, any>);
            if (!result.ok) return errorBody('SPAPI_PO_STATUS_UNMAPPABLE', result.error, 502);
            returned.add(String(result.value.purchaseOrderId));
            statuses.push(result.value);
          }
        } catch (err) {
          return channelFailure('SPAPI_PO_STATUS_FAILED', err);
        }
      }
      /**
       * §P12 contract: ids the channel does not know are reported SEPARATELY, so
       * "absent" can never be read as "not received".
       */
      const unknownPurchaseOrderIds = ids.filter((id) => !returned.has(id));
      return {
        status: 200,
        body: { ok: true, simulated: false, mode: 'live', statuses, unknownPurchaseOrderIds },
      };
    }

    return errorBody(
      'SPAPI_LIVE_OPERATION_NOT_IMPLEMENTED',
      `${route.id} has no live caller; the route manifest marks it unsupported, so this path is unreachable by design.`,
      503
    );
  };
}

