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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-collection-addresses', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const serviceKey = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    return json({ ok: false, error: 'ADDRESSES_SERVICE_UNAVAILABLE' }, 503);
  }

  try {
    const brandId = new URL(req.url).searchParams.get('brandId') ?? '';
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.tenants&select=payload`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!res.ok) {
      return json({ ok: false, error: 'ADDRESSES_READ_FAILED', status: res.status }, 502);
    }
    const rows = (await res.json()) as { payload?: { collectionAddresses?: unknown[] } }[];
    let addresses = rows.flatMap((r) =>
      Array.isArray(r.payload?.collectionAddresses) ? r.payload.collectionAddresses : []
    );
    if (brandId) {
      addresses = addresses.filter((a) => (a as { brandId?: string }).brandId === brandId);
    }
    return json({ ok: true, addresses }, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'ADDRESSES_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});
