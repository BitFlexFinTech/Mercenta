/**
 * §R65 (2026-12-15) — THE REAL (LIVE) DHL CALLER, REPOINTED TO **MyDHL** (DHL Express).
 *
 * WHY IT WAS REPOINTED. The owner supplied DHL Express credentials on 2026-12-15. They are MyDHL
 * credentials — a KEY + SECRET **pair** — and this caller was written for a DIFFERENT DHL product
 * (the Shipment Tracking API on `api-eu.dhl.com` with a single `DHL-API-Key` header), which answers
 * **401** with them. So the old path could never have worked with these credentials. The wrong
 * product is now an ABSENCE GUARD in `scripts/validate-integration-proxy.mjs`.
 *
 * MEASURED on 2026-12-15 with the owner's test credentials (values never printed, only statuses):
 *   · GET https://express.api.dhl.com/mydhlapi/test/address-validate?type=delivery&countryCode=GB&postalCode=SW1A1AA
 *       → 200 {"address":[{"countryCode":"GB","postalCode":"SW1A1","cityName":"LONDON",…}]}
 *   · GET https://express.api.dhl.com/mydhlapi/test/tracking?shipmentTrackingNumber=0000000000
 *       → 404 {"detail":"No Shipments Found for shipmentTrackingNumber 0000000000",…}
 *   · GET …/mydhlapi/test/shipments?trackingNumber=… → 405 (that is the BOOKING path, not tracking)
 *   · GET …/mydhlapi/test/tracking (no parameter) → 400 naming `shipmentTrackingNumber` as mandatory
 *   · GET …/mydhlapi/test/tracking?shipmentTrackingNumber=SIM-UNKNOWN-0001
 *       → 400 "Parameters not having correct format:shipmentTrackingNumber (minLength=10, maxLength=11)"
 * So the host is `express.api.dhl.com`, the sandbox base is `/mydhlapi/test`, the tracking route is
 * `/tracking`, and the auth is `Authorization: Basic key:secret`. A tracking number must be 10–11
 * characters — DHL's OWN rule, so it is NOT re-implemented here: a number outside it comes back as a
 * 400 carrying DHL's exact message (`DHL_TRACKING_FAILED`), which is the honest outcome.
 *
 * ONE CONFIRMED OPERATION: `GET /tracking?shipmentTrackingNumber=…`. Booking (`POST /shipments`) and
 * pickup are NOT implemented live: a live MyDHL booking needs shipper/receiver addresses and
 * per-package weight + dimensions, and the shipment domain holds an origin label, a destination
 * label and a carton count — a live booking would have to invent the missing cargo facts. The route
 * manifest states that refusal, and simulation covers those routes fully in the meantime.
 *
 * HONEST STATUS — the host, the base path, the tracking route, the Basic auth and the 404 path are
 * MEASURED. A 200 tracking BODY has not been observed (no live waybill exists yet), so the
 * status→milestone mapping below remains DOCUMENTED, not observed. A status code it cannot map is a
 * STATED refusal (`DHL_STATUS_UNRECOGNISED`) that prints the raw channel code — it never guesses a
 * milestone.
 */
import type {
  ProxyLiveCall,
  ProxyLiveFetch,
  ProxyLiveResult,
  ProxyRequest,
  ProxyRoute,
} from '../proxyRoutes.ts';

export interface DhlLiveCredentials {
  /** MyDHL API key — the user half of `Authorization: Basic key:secret`. */
  apiKey: string;
  /** MyDHL API secret — the password half. REQUIRED: without it the caller refuses (no half credentials). */
  apiSecret?: string;
  /** DHL billing account number (non-secret operational metadata). */
  accountNumber?: string;
  /** `test` or `production`. DEFAULTS TO THE SANDBOX, so a missing value can never reach a billable host. */
  environment?: 'test' | 'production';
}

/** §R65 — the MyDHL host, MEASURED 2026-12-15. NOT `api-eu.dhl.com` (a different DHL product). */
export const DHL_MYDHL_HOST = 'https://express.api.dhl.com';
/** The sandbox base. The DEFAULT, so an unset environment cannot bill anything. */
export const DHL_MYDHL_SANDBOX_BASE = '/mydhlapi/test';
/** The production base. */
export const DHL_MYDHL_PRODUCTION_BASE = '/mydhlapi';
/** §R65 — the tracking route, MEASURED (the 400 named `shipmentTrackingNumber` as the mandatory parameter). */
export const DHL_TRACKING_PATH = '/tracking';

/** The base path for an environment. An unknown value falls back to the SANDBOX (fail closed). */
export function dhlBasePath(environment?: string): string {
  return environment === 'production' ? DHL_MYDHL_PRODUCTION_BASE : DHL_MYDHL_SANDBOX_BASE;
}

/** `Authorization: Basic base64(key:secret)`. Exported so the gate can assert the exact value. */
export function dhlBasicAuth(apiKey: string, apiSecret: string): string {
  return 'Basic ' + btoa(`${apiKey}:${apiSecret}`);
}

/**
 * DHL's own status codes → Mercenta's milestone vocabulary. Only codes this
 * platform can justify are listed; anything else is refused, not guessed.
 */
export const DHL_STATUS_CODE_MILESTONE: Record<string, string> = {
  'pre-transit': 'label_created',
  pret: 'label_created',
  transit: 'in_transit',
  forwarded: 'in_transit',
  delivered: 'delivered',
  dl: 'delivered',
};

function errorBody(code: string, detail: string, status = 502): ProxyLiveResult {
  return {
    status,
    body: { ok: false, simulated: false, mode: 'live', error: `${code} — ${detail}` },
  };
}

/**
 * Map a DHL tracking response onto the milestone contract. The LATEST event that
 * maps wins; the channel's own description text is passed through as the
 * exception reason; nothing is fabricated when no event maps.
 */
export function mapDhlTrackingResponse(payload: any): ProxyLiveResult {
  const shipment = Array.isArray(payload?.shipments) ? payload.shipments[0] : null;
  if (!shipment) {
    return errorBody(
      'DHL_TRACKING_NOT_FOUND',
      'the tracking API returned no shipment for that number',
      404
    );
  }

  const events: any[] = Array.isArray(shipment.events) ? shipment.events : [];
  /**
   * PREFERENCE, stated explicitly rather than left to "last write wins":
   * the top-level `status.statusCode` is DHL's OWN current status, so it decides
   * the milestone whenever it maps. Only when it does not map (or is absent) is
   * the LATEST event that maps used as the fallback. If neither maps, the response
   * is refused below — a milestone is never guessed.
   */
  const aggregateKey = String(shipment?.status?.statusCode ?? '').toLowerCase();
  let milestone: string | undefined = aggregateKey
    ? DHL_STATUS_CODE_MILESTONE[aggregateKey]
    : undefined;
  if (!milestone) {
    for (const event of events) {
      const key = String(event?.statusCode ?? '').toLowerCase();
      if (key && DHL_STATUS_CODE_MILESTONE[key]) milestone = DHL_STATUS_CODE_MILESTONE[key];
    }
  }
  if (!milestone) {
    const codes = [aggregateKey, ...events.map((e) => String(e?.statusCode ?? '').toLowerCase())]
      .filter(Boolean)
      .join(', ');
    return errorBody(
      'DHL_STATUS_UNRECOGNISED',
      `the tracking API returned status codes [${codes}], none of which this client maps. Refusing to guess a milestone.`,
      502
    );
  }

  const failureEvent = events.find(
    (e) => String(e?.statusCode ?? '').toLowerCase() === 'failure'
  );
  const estimated =
    shipment.estimatedTimeOfDelivery ??
    shipment.estimatedDeliveryTime ??
    shipment.estimatedDelivery;

  return {
    status: 200,
    body: {
      ok: true,
      simulated: false,
      mode: 'live',
      milestone,
      ...(estimated ? { estimatedDelivery: String(estimated) } : {}),
      ...(failureEvent
        ? {
            exception: true,
            exceptionReason: String(
              failureEvent?.status ?? failureEvent?.description ?? 'DHL reported a failure event'
            ),
          }
        : {}),
    },
  };
}

export function createDhlLiveCall(
  credentials: DhlLiveCredentials,
  fetchImpl: ProxyLiveFetch
): ProxyLiveCall {
  return async (route: ProxyRoute, request: ProxyRequest): Promise<ProxyLiveResult> => {
    if (route.id !== 'dhl.shipments.status') {
      return errorBody(
        'DHL_LIVE_OPERATION_NOT_IMPLEMENTED',
        `${route.id} has no live caller; the route manifest marks it unsupported, so this path is unreachable by design.`,
        503
      );
    }
    const waybill = request.path.split('/').filter(Boolean).pop() ?? '';
    /* §R65 — MyDHL authenticates with a PAIR (`Basic key:secret`). A key without its secret is a
       HALF credential: it can only 401, so it is refused here with a stated code instead of being
       sent. Fail closed, and never fall back to the retired single-key product. */
    if (!credentials.apiKey || !credentials.apiSecret) {
      return errorBody(
        'DHL_CREDENTIALS_INCOMPLETE',
        'MyDHL needs BOTH the API key and the API secret (Authorization: Basic key:secret); one of them is missing.',
        503
      );
    }
    const url =
      `${DHL_MYDHL_HOST}${dhlBasePath(credentials.environment)}${DHL_TRACKING_PATH}` +
      `?shipmentTrackingNumber=${encodeURIComponent(waybill)}`;
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Authorization: dhlBasicAuth(credentials.apiKey, credentials.apiSecret),
        Accept: 'application/json',
      },
    });
    const raw = await res.text();
    if (res.status === 404) {
      return errorBody(
        'DHL_TRACKING_NOT_FOUND',
        'the tracking API does not know that waybill number',
        404
      );
    }
    let payload: any;
    try {
      payload = JSON.parse(raw);
    } catch {
      return errorBody('DHL_TRACKING_UNREADABLE', 'the tracking API returned non-JSON', 502);
    }
    if (!res.ok) {
      return errorBody(
        'DHL_TRACKING_FAILED',
        `HTTP ${res.status} — ${JSON.stringify(payload).slice(0, 300)}`,
        res.status
      );
    }
    return mapDhlTrackingResponse(payload);
  };
}
