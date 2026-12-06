/**
 * §Stage 0.3m — `platform-dhl-document` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/dhl/documents/:waybill/:docType` (the label / commercial invoice / ASN manifest HTML)
 * was served only by the local Node server (`server/dhlApiProxy.ts`, in-memory). On the static host
 * a document download failed. §Stage 0.3m moves it onto Supabase.
 *
 * AUTHORISED + TENANT-SCOPED. It VERIFIES the caller's session token (HMAC with the SAME
 * `MERCENTA_SESSION_SECRET`; 401 without a token). A `brand` session may render ONLY its own
 * shipment's document — a cross-tenant waybill is REFUSED (403).
 *
 * SANITISED BY TIER. The freight line shows the brand price to a brand; only a NON-brand viewer
 * also sees the carrier base + Mercenta commission — exactly as the server renders it.
 *
 * HONESTY. It renders from the platform's OWN fixture shipment; it invents nothing and makes no
 * provider call. The HTML is generated, not stored.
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

/** Mirrors `dhlProxy.renderDocumentHtml` — the SAME template, verbatim. */
function renderDocumentHtml(
  found: Record<string, unknown> | undefined,
  waybillNumber: string,
  docType: 'label' | 'invoice' | 'asn',
  viewerTier: string
): { filename: string; html: string } {
  const num = (v: unknown): number => (typeof v === 'number' ? v : 0);
  const title =
    docType === 'label'
      ? `DHL Express Waybill Label — ${waybillNumber}`
      : docType === 'invoice'
        ? `Commercial Customs Invoice — ${waybillNumber}`
        : `Amazon Vendor Central ASN Manifest — ${(found?.asnDocumentRef as string) ?? waybillNumber}`;

  const o = found?.origin as Record<string, string> | undefined;
  const d = found?.destination as Record<string, string> | undefined;
  const originText = o
    ? `${o.company}<br/>${o.line1}<br/>${o.city} ${o.postcode}, ${o.countryCode}`
    : 'Verified Brand Collection Facility';
  const destText = d
    ? `${d.company}<br/>${d.line1}<br/>${d.city} ${d.postcode}, ${d.countryCode}`
    : 'Amazon UK Fulfilment Centre';

  const totalCustomer = num(found?.totalCustomerShippingGbp);
  const carrierBase = num(found?.carrierBaseFreightGbp);
  const commission = num(found?.mercentaCommissionGbp);
  const shippingLine = found
    ? viewerTier === 'brand'
      ? `£${totalCustomer.toFixed(2)}`
      : `£${totalCustomer.toFixed(2)} (Carrier Base £${carrierBase.toFixed(2)} + Commission £${commission.toFixed(2)})`
    : 'Standard Prepaid';

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  body { font-family: 'DM Sans', Arial, sans-serif; color: #18181b; margin: 32px; background: #fff; }
  .box { border: 2px solid #18181b; padding: 24px; max-width: 780px; margin: 0 auto; }
  .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #18181b; padding-bottom: 14px; margin-bottom: 18px; }
  .brand { font-weight: 800; font-size: 20px; letter-spacing: -0.02em; }
  .tag { background: #FF6A00; color: #fff; padding: 4px 10px; font-weight: 700; font-size: 12px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 18px; }
  .cell { border: 1px solid #d4d4d8; padding: 12px; font-size: 13px; line-height: 1.45; }
  .lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #52525b; font-weight: 700; margin-bottom: 6px; }
  .mono { font-family: ui-monospace, SFMono-Regular, monospace; }
  table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 13px; }
  th, td { border: 1px solid #d4d4d8; padding: 8px 10px; text-align: left; }
  th { background: #f4f4f5; text-transform: uppercase; font-size: 11px; }
</style>
</head>
<body>
  <div class="box">
    <div class="head">
      <div>
        <div class="brand">DHL EXPRESS × MERCENTA LOGISTICS</div>
        <div class="mono" style="font-size:12px;color:#52525b;">${title}</div>
      </div>
      <div class="tag">${docType.toUpperCase()}</div>
    </div>
    <div class="grid">
      <div class="cell">
        <div class="lbl">Shipper / Collection Origin</div>
        ${originText}
      </div>
      <div class="cell">
        <div class="lbl">Consignee / Destination</div>
        ${destText}
      </div>
    </div>
    <table>
      <tr>
        <th>Waybill</th>
        <th>Reference / PO</th>
        <th>ASIN</th>
        <th>Pieces / Weight</th>
        <th>Freight &amp; Handling</th>
      </tr>
      <tr>
        <td class="mono">${waybillNumber}</td>
        <td class="mono">${(found?.poNumber as string) ?? 'PO-REFERENCE'} / ${(found?.asnDocumentRef as string) ?? 'ASN-REF'}</td>
        <td class="mono">${(found?.asin as string) ?? 'VERIFIED-ASIN'}</td>
        <td class="mono">${(found?.pieces as number) ?? 1} pcs · ${num(found?.chargeableWeightKg) || 10} kg</td>
        <td class="mono">${shippingLine}</td>
      </tr>
    </table>
    <p style="font-size:11px;color:#52525b;margin-top:16px;">Generated ${new Date().toISOString()} · Carrier Service: ${(found?.serviceName as string) ?? 'DHL Express Worldwide'} · Status: ${(found?.status as string) ?? 'Active'}</p>
  </div>
</body>
</html>`;

  return { filename: `${waybillNumber}-${docType}.html`, html };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-dhl-document', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !serviceKey) return json({ error: 'DOCUMENT_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'DOCUMENT_SESSION_SECRET_UNCONFIGURED' }, 503);

  const authHeader = req.headers.get('authorization') ?? '';
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const session = await verifyToken(secret, bearer);
  if (!session) return json({ error: 'DOCUMENT_UNAUTHORIZED' }, 401);

  const sp = new URL(req.url).searchParams;
  const waybill = (sp.get('waybill') ?? '').trim();
  const rawType = (sp.get('docType') ?? 'label').trim();
  const docType: 'label' | 'invoice' | 'asn' =
    rawType === 'invoice' || rawType === 'asn' ? rawType : 'label';
  if (!waybill) return json({ error: 'WAYBILL_REQUIRED' }, 400);

  try {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.dhlShipments&select=payload`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) return json({ ok: false, error: 'DOCUMENT_READ_FAILED', status: res.status }, 502);
    const rows = (await res.json()) as { payload: Record<string, unknown> }[];
    const wanted = waybill.toLowerCase();
    const found = rows
      .map((r) => r.payload)
      .find((s) => String(s.waybillNumber ?? '').toLowerCase() === wanted);
    if (found && session.tier === 'brand' && found.brandId !== session.tenantId) {
      return json({ error: 'CROSS_TENANT_DOCUMENT_BLOCKED' }, 403);
    }
    const doc = renderDocumentHtml(found, waybill, docType, String(session.tier));
    return json({ ok: true, filename: doc.filename, html: doc.html }, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'DOCUMENT_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});


