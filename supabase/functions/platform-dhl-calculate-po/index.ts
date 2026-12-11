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

import {
  calculateRatesAndLandedCost,
  type CommissionConfig,
} from '../_shared/dhlCalc.ts';

/* §Stage 0.3p — the constants and the arithmetic are NOT repeated here: they have ONE owner,
   `_shared/dhlCalc.ts`, which this function imports (global rule 03-single-source-of-truth). */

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
        /* §P7 — the commodity code, when the caller knows it. Absent means the duty is
           honestly reported as unclassified rather than filled in with a default. */
        hsCode: typeof body?.hsCode === 'string' ? body.hsCode : undefined,
        preferenceClaimed: typeof body?.preferenceClaimed === 'string' ? body.preferenceClaimed : undefined,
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
      /* §P7 — the commodity code, when the caller knows it (see the note above). */
      hsCode: typeof body?.hsCode === 'string' ? body.hsCode : undefined,
      preferenceClaimed: typeof body?.preferenceClaimed === 'string' ? body.preferenceClaimed : undefined,
      viewerTier: tier,
    },
    cfg
  );
  return json({ ok: true, calculation }, 200);
});
