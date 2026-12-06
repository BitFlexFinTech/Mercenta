/**
 * §Stage 0.3q — `platform-dhl-pickup` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/dhl/pickup` (courier collection scheduling) was served only by the local Node server.
 * On the static host the DHL wizard's pickup step failed.
 *
 * THE WRITE (§Stage 0.3p pattern, reused). The pickup is written to the SAME store the reads serve:
 * collection `dhlPickups`, id = the confirmation number, so `/api/dhl/shipments` returns it
 * immediately; an AUDIT row is written for the same action (the business model requires every
 * important business event to be audited — the old server did not audit a pickup, so this is a
 * deliberate, model-required addition, stated plainly rather than hidden).
 *
 * DEFECT FIXED AT SOURCE. The server defaulted a NON-brand caller with no `brandId` to
 * `tenants[0].id` — silently scheduling a collection against a brand the caller never named. Here
 * a non-brand caller must name the brand (400 otherwise), and the server was corrected too.
 *
 * AUTHORISED + TENANT-SCOPED. The session token is REQUIRED (401 without). A `brand` can schedule
 * only against its OWN tenant (its token's tenant).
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

/** Copied VERBATIM from server/dhlApiProxy.ts → schedulePickup. */
function buildPickup(params: {
  waybillNumber?: string;
  brandId: string;
  brandName: string;
  collectionAddress: Record<string, unknown>;
  pickupDate: string;
  readyTime: string;
  closeTime: string;
  pieces: number;
  totalWeightKg: number;
  specialInstructions?: string;
}) {
  return {
    confirmationNumber: `CBG-${Math.floor(1000 + Math.random() * 8999)}-${Math.floor(1000 + Math.random() * 8999)}`,
    waybillNumber: params.waybillNumber,
    brandId: params.brandId,
    brandName: params.brandName,
    collectionAddress: params.collectionAddress,
    pickupDate: params.pickupDate,
    readyTime: params.readyTime || '09:30',
    closeTime: params.closeTime || '17:00',
    pieces: Math.max(1, params.pieces),
    totalWeightKg: Math.max(0.5, Number(params.totalWeightKg.toFixed(1))),
    specialInstructions: params.specialInstructions?.trim() || 'Standard commercial collection',
    createdAt: new Date().toISOString(),
    status: 'scheduled',
  };
}

/* ── Handler ─────────────────────────────────────────────────────────────────────────── */

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders() });
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);

  const limited = rateLimitGuard(req, 'platform-dhl-pickup', corsHeaders());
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
  const deleteRow = async (collection: string, id: string): Promise<void> => {
    await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.${collection}&id=eq.${encodeURIComponent(id)}`,
      { method: 'DELETE', headers: h }
    );
  };

  const tRes = await fetch(`${url}/rest/v1/platform_admin_state?select=payload&collection=eq.tenants`, {
    headers: h,
  });
  const tRows = tRes.ok ? ((await tRes.json()) as Array<{ payload?: unknown }>) : [];
  const tenants = tRows
    .map((r) => r.payload)
    .filter((p) => Boolean(p) && typeof p === 'object') as Record<string, any>[];

  // DEFECT FIX: a non-brand caller must NAME the brand (the server silently used tenants[0]).
  const targetBrandId =
    tier === 'brand' ? tenantId : typeof body?.brandId === 'string' ? body.brandId.trim() : '';
  if (!targetBrandId) {
    return tier === 'brand'
      ? json({ error: 'BRAND_TENANT_REQUIRED' }, 403)
      : json({ error: 'BRAND_ID_REQUIRED' }, 400);
  }

  const tenant = tenants.find((t) => t.id === targetBrandId);
  if (!tenant) return json({ error: 'TENANT_NOT_FOUND' }, 404);

  const selAddr =
    (tenant.collectionAddresses ?? []).find((a: any) => a.id === body?.collectionAddressId) ??
    (tenant.collectionAddresses ?? [])[0];
  const collectionAddress = body?.collectionAddress?.line1
    ? body.collectionAddress
    : selAddr
      ? {
          label: selAddr.label,
          company: selAddr.company,
          contactName: selAddr.contactName,
          contactPhone: selAddr.contactPhone,
          email: selAddr.contactEmail,
          line1: selAddr.addressLine1,
          city: selAddr.city,
          postcode: selAddr.postcode,
          countryCode: selAddr.countryCode,
        }
      : {
          company: tenant.name,
          line1: 'Brand Dispatch Dock',
          city: 'London',
          postcode: 'EC1V 2NX',
          countryCode: 'GB',
        };

  const pickup = buildPickup({
    waybillNumber: typeof body?.waybillNumber === 'string' ? body.waybillNumber.trim() : undefined,
    brandId: tenant.id,
    brandName: tenant.name,
    collectionAddress,
    pickupDate:
      typeof body?.pickupDate === 'string'
        ? body.pickupDate
        : new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
    readyTime: typeof body?.readyTime === 'string' ? body.readyTime : '09:30',
    closeTime: typeof body?.closeTime === 'string' ? body.closeTime : '17:00',
    pieces: Number(body?.pieces ?? 10),
    totalWeightKg: Number(body?.totalWeightKg ?? 45),
    specialInstructions:
      typeof body?.specialInstructions === 'string' ? body.specialInstructions : undefined,
  });

  const vertical = typeof tenant.vertical === 'string' && tenant.vertical ? tenant.vertical : 'core';

  // The write sequence, with the compensating rollback (§Stage 0.3p pattern).
  if (!(await putRow('dhlPickups', pickup.confirmationNumber, tenant.id, vertical, pickup))) {
    return json({ error: 'PICKUP_WRITE_FAILED — step "pickup"', simulated: true }, 500);
  }
  const audited = await putRow('auditLog', pickup.confirmationNumber, tenant.id, vertical, {
    actorId: String(claims.sub ?? ''),
    actorTier: tier,
    vertical,
    brandId: tenant.id,
    action: 'DHL_PICKUP_SCHEDULED',
    entityId: pickup.confirmationNumber,
    reason: `Scheduled DHL Express collection ${pickup.confirmationNumber} for ${tenant.name}${
      pickup.waybillNumber ? ` (waybill ${pickup.waybillNumber})` : ''
    }`,
    at: new Date().toISOString(),
  });
  if (!audited) {
    await deleteRow('dhlPickups', pickup.confirmationNumber);
    return json({ error: 'PICKUP_WRITE_FAILED — step "audit" (no partial pickup left)', simulated: true }, 500);
  }

  return json({ ok: true, pickup }, 200);
});

