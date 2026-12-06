/**
 * §Stage 0.3d — `platform-collection-addresses` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/dhl/collection-addresses` was served only by the local Node server
 * (`server.ts` → `server/platformState.ts`, in-memory). On the static host there is no
 * server, so the DHL wizard / Brand CRM (which read the collection addresses) errored.
 * §Stage 0.3d moves that read onto Supabase, mirroring the earlier platform functions.
 *
 * HOW IT IS SECURE. The source rows live in `platform_admin_state` (RLS; no blanket
 * allow-all), so the browser publishable key CANNOT read them; this function reads with
 * the SERVICE key (auto-provided to every Edge Function).
 *
 * NO NEW DATA. The addresses are ALREADY carried inside each `tenants` payload
 * (§Stage 0.3b seed) — this function simply flattens `collectionAddresses`, optionally
 * filtered by `?brandId`. Nothing is invented and no provider call is made.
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

/* §Stage 0.3r — the session check the server always had (`requireAuth`) but this read did NOT.
   Without it, per-tenant contact details (names, phone numbers, emails) were readable by anyone
   who knew the function’s URL. Fixed here, and the write methods below share the same check. */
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


Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-collection-addresses', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !serviceKey) return json({ ok: false, error: 'ADDRESSES_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ ok: false, error: 'ADDRESSES_SESSION_SECRET_UNCONFIGURED' }, 503);

  const authHeader = req.headers.get('authorization') ?? '';
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const session = await verifyToken(secret, bearer);
  if (!session) return json({ ok: false, error: 'ADDRESSES_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  const tenantId = String(session.tenantId ?? '');

  const h: Record<string, string> = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };
  const q = new URL(req.url).searchParams;

  /** The tenant's own ROW (id + payload) — the write target. */
  const tenantRow = async (
    id: string
  ): Promise<{ rowId: string; payload: Record<string, any> } | null> => {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.tenants&select=id,payload`,
      { headers: h }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ id?: string; payload?: Record<string, any> }>;
    const m = rows.find((r) => r.payload?.id === id);
    return m && m.id && m.payload ? { rowId: m.id, payload: m.payload } : null;
  };

  const audit = async (
    brandId: string,
    vertical: string,
    action: string,
    entityId: string,
    reason: string
  ) => {
    await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'auditLog',
        id: `${entityId}-${Date.now()}`,
        brand_id: brandId,
        vertical,
        payload: {
          actorId: String(session.sub ?? ''),
          actorTier: tier,
          vertical,
          brandId,
          action,
          entityId,
          reason,
          at: new Date().toISOString(),
        },
      }),
    });
  };


  try {
    // ── READ ─────────────────────────────────────────────────────────────────────────
    if (req.method === 'GET') {
      const requested = tier === 'brand' ? tenantId : (q.get('brandId') ?? '').trim();
      if (tier === 'brand' && !tenantId) return json({ ok: false, error: 'BRAND_TENANT_REQUIRED' }, 403);
      if (tier !== 'brand' && !requested) {
        const res = await fetch(
          `${url}/rest/v1/platform_admin_state?collection=eq.tenants&select=payload`,
          { headers: h }
        );
        if (!res.ok) return json({ ok: false, error: 'ADDRESSES_READ_FAILED', status: res.status }, 502);
        const rows = (await res.json()) as Array<{ payload?: { collectionAddresses?: unknown[] } }>;
        const addresses = rows.flatMap((r) =>
          Array.isArray(r.payload?.collectionAddresses) ? (r.payload!.collectionAddresses as unknown[]) : []
        );
        return json({ ok: true, addresses }, 200);
      }
      const row = await tenantRow(requested);
      return json({ ok: true, addresses: row?.payload.collectionAddresses ?? [] }, 200);
    }

    // ── resolve the target brand (a brand is pinned to its OWN tenant; an admin must name it) ──
    const body: Record<string, any> =
      req.method === 'POST' ? ((await req.json()) as Record<string, any>) : {};
    const targetBrandId =
      tier === 'brand'
        ? tenantId
        : typeof body?.brandId === 'string'
          ? body.brandId.trim()
          : (q.get('brandId') ?? '').trim();
    if (!targetBrandId) {
      return tier === 'brand'
        ? json({ ok: false, error: 'BRAND_TENANT_REQUIRED' }, 403)
        : json({ ok: false, error: 'BRAND_ID_REQUIRED' }, 400);
    }

    const row = await tenantRow(targetBrandId);
    if (!row) return json({ ok: false, error: 'TENANT_NOT_FOUND' }, 404);
    const existing: Record<string, any>[] = Array.isArray(row.payload.collectionAddresses)
      ? row.payload.collectionAddresses
      : [];
    const vertical = typeof row.payload.vertical === 'string' ? row.payload.vertical : 'core';
    const patch = async (next: Record<string, any>[]): Promise<boolean> =>
      (
        await fetch(
          `${url}/rest/v1/platform_admin_state?collection=eq.tenants&id=eq.${encodeURIComponent(row.rowId)}`,
          { method: 'PATCH', headers: h, body: JSON.stringify({ payload: { ...row.payload, collectionAddresses: next } }) }
        )
      ).ok;

    // ── ADD ──────────────────────────────────────────────────────────────────────────
    if (req.method === 'POST') {
      const label = typeof body.label === 'string' ? body.label.trim() : '';
      const company = typeof body.company === 'string' ? body.company.trim() : '';
      const addressLine1 = typeof body.addressLine1 === 'string' ? body.addressLine1.trim() : '';
      const city = typeof body.city === 'string' ? body.city.trim() : '';
      const postcode = typeof body.postcode === 'string' ? body.postcode.trim() : '';
      const countryCode = typeof body.countryCode === 'string' ? body.countryCode.trim().toUpperCase() : 'GB';
      if (!label || !company || !addressLine1 || !city || !postcode) {
        return json({ ok: false, error: 'COMPLETE_COLLECTION_ADDRESS_REQUIRED' }, 400);
      }
      const isDefault = Boolean(body.isDefault);
      const next = isDefault ? existing.map((a) => ({ ...a, isDefault: false })) : existing.slice();
      const created = {
        label,
        company,
        contactName: typeof body.contactName === 'string' ? body.contactName.trim() : 'Logistics Desk',
        contactPhone: typeof body.contactPhone === 'string' ? body.contactPhone.trim() : '',
        contactEmail: typeof body.contactEmail === 'string' ? body.contactEmail.trim() : '',
        addressLine1,
        addressLine2: typeof body.addressLine2 === 'string' ? body.addressLine2.trim() : undefined,
        city,
        postcode,
        countryCode,
        id: `addr-${Date.now()}`,
        brandId: targetBrandId,
        isDefault: isDefault || next.length === 0,
      };
      next.push(created);
      if (!(await patch(next))) return json({ ok: false, error: 'ADDRESS_WRITE_FAILED' }, 500);
      await audit(targetBrandId, vertical, 'COLLECTION_ADDRESS_SAVED', created.id,
        `Saved pre-verified collection address "${created.label}" (${created.city}, ${created.countryCode})`);
      return json({ ok: true, address: created }, 200);
    }

    // ── REMOVE ───────────────────────────────────────────────────────────────────────
    if (req.method === 'DELETE') {
      const addressId = (q.get('addressId') ?? '').trim();
      if (!addressId) return json({ ok: false, error: 'ADDRESS_ID_REQUIRED' }, 400);
      const kept = existing.filter((a) => a.id !== addressId);
      if (kept.length === existing.length) {
        return json({ ok: false, error: 'COLLECTION_ADDRESS_NOT_FOUND' }, 404);
      }
      if (kept.length > 0 && !kept.some((a) => a.isDefault)) kept[0] = { ...kept[0], isDefault: true };
      if (!(await patch(kept))) return json({ ok: false, error: 'ADDRESS_WRITE_FAILED' }, 500);
      await audit(targetBrandId, vertical, 'COLLECTION_ADDRESS_REMOVED', addressId,
        `Removed pre-verified collection address ${addressId}`);
      return json({ ok: true }, 200);
    }

    return json({ ok: false, error: 'METHOD_NOT_ALLOWED' }, 405);
  } catch (err) {
    return json(
      { ok: false, error: 'ADDRESSES_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});
