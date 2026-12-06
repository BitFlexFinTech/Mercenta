/**
 * §Stage 0.3k — `platform-dhl-track` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/dhl/track/:waybill` was served only by the local Node server
 * (`server/dhlApiProxy.ts`, in-memory). On the static host the tracking view could not load.
 * §Stage 0.3k moves it onto Supabase.
 *
 * AUTHORISED + TENANT-SCOPED. It VERIFIES the caller's session token (HMAC with the SAME
 * `MERCENTA_SESSION_SECRET`); a token-less call is 401. A `brand` session may see ONLY its own
 * shipment — a cross-tenant waybill is REFUSED (403), exactly as the server refuses it.
 *
 * SANITISED. It returns the SAME whitelist the server returns; only a NON-brand viewer also
 * receives `_internal` (carrier base freight + Mercenta commission). A brand never sees the
 * carrier cost or Mercenta's commission on its own shipment.
 *
 * HONESTY. It reads the platform's OWN fixture shipment; it invents nothing and makes no
 * provider call.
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

/** Mirrors `dhlProxy.sanitizeShipmentForViewer` — the SAME whitelist, verbatim. */
function sanitizeForViewer(s: Record<string, unknown>, viewerTier: string): Record<string, unknown> {
  const wb = String(s.waybillNumber ?? '');
  const clean: Record<string, unknown> = {
    waybillNumber: s.waybillNumber,
    asnDocumentRef: s.asnDocumentRef,
    poNumber: s.poNumber,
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
    labelPdfUrl: `/api/dhl/documents/${encodeURIComponent(wb)}/label`,
    commercialInvoiceUrl: `/api/dhl/documents/${encodeURIComponent(wb)}/invoice`,
    asnManifestUrl: `/api/dhl/documents/${encodeURIComponent(wb)}/asn`,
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-dhl-track', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !serviceKey) return json({ error: 'TRACK_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'TRACK_SESSION_SECRET_UNCONFIGURED' }, 503);

  const authHeader = req.headers.get('authorization') ?? '';
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const session = await verifyToken(secret, bearer);
  if (!session) return json({ error: 'TRACK_UNAUTHORIZED' }, 401);

  const waybill = (new URL(req.url).searchParams.get('waybill') ?? '').trim();
  if (!waybill) return json({ error: 'WAYBILL_REQUIRED' }, 400);

  try {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.dhlShipments&select=payload`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) return json({ ok: false, error: 'TRACK_READ_FAILED', status: res.status }, 502);
    const rows = (await res.json()) as { payload: Record<string, unknown> }[];
    const wanted = waybill.toLowerCase();
    const found = rows
      .map((r) => r.payload)
      .find((s) => String(s.waybillNumber ?? '').toLowerCase() === wanted);
    if (!found) return json({ error: 'WAYBILL_NOT_FOUND' }, 404);
    if (session.tier === 'brand' && found.brandId !== session.tenantId) {
      return json({ error: 'CROSS_TENANT_WAYBILL_BLOCKED' }, 403);
    }
    return json({ ok: true, shipment: sanitizeForViewer(found, String(session.tier)) }, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'TRACK_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});

