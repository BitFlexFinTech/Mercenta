/**
 * §R59 — THE SCHEDULED VENDOR (1P) FEED SYNC — the Edge Function the pg_cron job calls.
 *
 * WHY THIS EXISTS
 * ---------------
 * Migration `050_vendor_sync_schedule.sql` schedules `public.trigger_vendor_sync()` once a
 * day; that wrapper posts here. This is the ONE server-side owner that fills the four
 * `vendor_*` tables (migration `049`) from the retail channel, so a brand's purchase orders
 * appear without a human pressing a button. There is NO worker, NO GitHub Actions job and
 * NO new service: this runs on the Supabase platform that already hosts every function.
 *
 * WHAT IT DOES, IN ORDER
 *   1. AUTHORISES — the caller must present the project's own SERVICE-ROLE key (that is
 *      what the `pg_cron` wrapper sends). Anything else is refused (401). Fail closed.
 *   2. READS the vendor feed through the SAME SDK-backed live caller the `spapi` proxy
 *      uses (`_shared/live/spapiLive.ts` → `createSpapiLiveCall`) — the transport is the
 *      approved open-source SDK, not hand-written code.
 *   3. ATTRIBUTES each purchase order to its brand from the DURABLE catalogue
 *      (`catalog_submissions`, migration 022 — `brand_id` + `sku`). A purchase order whose
 *      line matches NO catalogue product, or whose lines map to MORE THAN ONE brand, is
 *      REFUSED and counted — never filed against a guess. The refusal codes are the SAME
 *      ones the platform's canonical router uses.
 *   4. WRITES the purchase order, its lines, and ONE `vendor_sync_runs` row — IDEMPOTENTLY
 *      on the canonical text id (`vpo-<poNumber>` / `vpol-<poNumber>-<i>`), so a replay
 *      updates in place and cannot duplicate.
 *   5. FAILS CLOSED. A refused read is `failed`; a pull that refused ANY order is
 *      `partial`; only a clean pull is `ok`. A partial pull is never shown as complete.
 *
 * HONEST STATE. With no SP-API credential configured this function refuses (503) and writes
 * NOTHING — it never invents a purchase order. `simulated` is stamped on every row so a row
 * that could not have come from a live Amazon call can never be read as one.
 *
 * NOTHING IS DESTRUCTIVE: it only inserts or updates rows in the four `vendor_*` tables and
 * the run log. It never deletes, and it never touches another brand's rows — the brand it
 * writes under is DERIVED from the catalogue, never taken from the caller.
 */
import { createSpapiLiveCall, type SpapiLiveCredentials } from '../_shared/live/spapiLive.ts';
import { rateLimitGuard } from '../_shared/rateLimit.ts';

/** The channel this pull reads — the SAME string the platform's owner declares. */
export const VENDOR_SYNC_SOURCE = 'amazon_vendor_central';
/** The run log belongs to Mercenta operations, never to one brand. */
export const MERCENTA_OPS_TENANT = 'mercenta-ops';
/** UK marketplace, used when the environment does not name one. */
export const DEFAULT_MARKETPLACE_ID = 'A1F83G8C2ARO7P';
/** The SP-API window is at most 7 days; 6 keeps a margin. */
export const LOOKBACK_DAYS = 6;
/** How many catalogue rows are read per page. */
export const CATALOGUE_PAGE = 1000;

/**
 * The refusal vocabulary — IDENTICAL to the platform's canonical router
 * (`src/lib/commerce/channelPurchaseOrderIngestion.ts`). Pinned by the gate so the two
 * cannot drift.
 */
export const REFUSAL = {
  empty: 'CHANNEL_PO_EMPTY',
  notInCatalogue: 'CHANNEL_PO_LINE_NOT_IN_CATALOGUE',
  crossesTenants: 'CHANNEL_PO_CROSSES_TENANTS',
} as const;

export interface CatalogueEntry {
  brandId: string;
  sku: string;
}

/* ── PURE HELPERS (no network — the gate executes them) ────────────────────── */

/** The canonical purchase-order id. A replay upserts this row, never duplicates it. */
export function canonicalPoId(channelPoNumber: string): string {
  return `vpo-${channelPoNumber}`;
}

/** The canonical line id — the order number plus the line's index. */
export function canonicalLineId(channelPoNumber: string, index: number): string {
  return `vpol-${channelPoNumber}-${index}`;
}

/**
 * Attribute ONE channel purchase order to exactly one brand, from the catalogue.
 * Mirrors the platform's rule: match each line's vendor SKU; no match ⇒ refuse;
 * more than one brand ⇒ refuse. NEVER guesses.
 */
export function attributePurchaseOrder(
  order: { purchaseOrderId?: string; lines?: { vendorSku?: string }[] },
  catalogue: CatalogueEntry[]
): { ok: true; brandId: string } | { ok: false; code: string; detail: string } {
  const lines = order.lines ?? [];
  if (lines.length === 0) {
    return { ok: false, code: REFUSAL.empty, detail: String(order.purchaseOrderId ?? '') };
  }
  const brands = new Set<string>();
  for (const line of lines) {
    const sku = String(line.vendorSku ?? '').trim().toLowerCase();
    const match = catalogue.find((e) => e.sku.trim().toLowerCase() === sku);
    if (!match) {
      return {
        ok: false,
        code: REFUSAL.notInCatalogue,
        detail: `${order.purchaseOrderId ?? ''}:${line.vendorSku ?? ''}`,
      };
    }
    brands.add(match.brandId);
  }
  if (brands.size > 1) {
    return { ok: false, code: REFUSAL.crossesTenants, detail: [...brands].sort().join(',') };
  }
  return { ok: true, brandId: [...brands][0]! };
}

/** The `vendor_purchase_orders` row for one channel order. */
export function buildPoRow(order: Record<string, any>, brandId: string): Record<string, unknown> {
  return {
    id: canonicalPoId(String(order.purchaseOrderId ?? '')),
    tenant_id: brandId,
    brand_id: brandId,
    po_number: String(order.purchaseOrderId ?? ''),
    vendor_code: null,
    status: 'new',
    currency: 'GBP',
    ordered_amount: typeof order.poValue === 'number' ? order.poValue : null,
    order_date: order.orderDate || null,
    ship_window_start: order.shipWindowStart ?? null,
    ship_window_end: order.shipWindowEnd ?? null,
    delivery_window_start: order.deliveryWindowStart ?? null,
    delivery_window_end: order.deliveryWindowEnd ?? null,
    simulated: order.simulated === true,
    payload: order,
  };
}

/** The `vendor_po_lines` rows for one channel order. */
export function buildLineRows(
  order: Record<string, any>,
  brandId: string
): Record<string, unknown>[] {
  const poNumber = String(order.purchaseOrderId ?? '');
  return (order.lines ?? []).map((line: Record<string, any>, i: number) => ({
    id: canonicalLineId(poNumber, i),
    tenant_id: brandId,
    brand_id: brandId,
    po_id: canonicalPoId(poNumber),
    asin: line.asin ?? null,
    ean: null,
    vendor_sku: line.vendorSku ?? null,
    ordered_qty: line.quantity ?? null,
    accepted_qty: null,
    unit_cost: line.unitPrice ?? null,
    currency: 'GBP',
    status: 'pending',
    simulated: order.simulated === true,
    payload: line,
  }));
}

/* ── TRANSPORT ─────────────────────────────────────────────────────────────── */

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

/** Read the durable SKU → brand catalogue through the service role (paged). */
async function readCatalogue(
  url: string,
  service: string
): Promise<{ ok: true; entries: CatalogueEntry[] } | { ok: false; error: string }> {
  const entries: CatalogueEntry[] = [];
  for (let offset = 0; ; offset += CATALOGUE_PAGE) {
    const res = await fetch(
      `${url}/rest/v1/catalog_submissions?select=brand_id,sku&limit=${CATALOGUE_PAGE}&offset=${offset}`,
      { headers: { apikey: service, Authorization: `Bearer ${service}` } }
    );
    if (!res.ok) {
      return { ok: false, error: `CATALOGUE_READ_FAILED (HTTP ${res.status})` };
    }
    const page = (await res.json()) as { brand_id?: string; sku?: string }[];
    for (const row of page) {
      if (row.brand_id && row.sku) {
        entries.push({ brandId: String(row.brand_id), sku: String(row.sku) });
      }
    }
    if (page.length < CATALOGUE_PAGE) break;
  }
  return { ok: true, entries };
}

/** Idempotent upsert of ONE row, on its canonical `id`. */
async function upsertRow(
  url: string,
  service: string,
  table: string,
  row: Record<string, unknown>
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetch(`${url}/rest/v1/${table}?on_conflict=id`, {
    method: 'POST',
    headers: {
      apikey: service,
      Authorization: `Bearer ${service}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(row),
  });
  if (!res.ok) return { ok: false, error: `${table} HTTP ${res.status}` };
  return { ok: true };
}

/* ── THE HANDLER ───────────────────────────────────────────────────────────── */

/**
 * The whole pull, as ONE named function so it can be imported (and, where useful, called)
 * without a Deno runtime. `Deno.serve` is wired at the bottom of this file, guarded, so a
 * plain Node process can import this module and EXECUTE the pure helpers above.
 */
export async function handleVendorSync(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'vendor-sync', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !service) return json({ error: 'VENDOR_SYNC_SERVICE_UNAVAILABLE' }, 503);

  /* 1. AUTHORISE — the pg_cron wrapper presents the project's own service-role key. */
  const presented = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!presented || presented !== service) {
    return json({ error: 'VENDOR_SYNC_UNAUTHORIZED' }, 401);
  }

  /* 2. The live credential — server-side only. No credential ⇒ refuse, write nothing. */
  const clientId = denoEnv('SPAPI_CLIENT_ID') ?? '';
  const clientSecret = denoEnv('SPAPI_CLIENT_SECRET') ?? '';
  const refreshToken = denoEnv('SPAPI_REFRESH_TOKEN') ?? '';
  const marketplaceId = denoEnv('SPAPI_MARKETPLACE_ID') ?? DEFAULT_MARKETPLACE_ID;
  if (!clientId || !clientSecret || !refreshToken) {
    return json({ error: 'VENDOR_SYNC_CREDENTIALS_UNAVAILABLE' }, 503);
  }
  const credentials: SpapiLiveCredentials = { clientId, clientSecret, refreshToken, marketplaceId };

  const runId = `vsync-${new Date().toISOString()}`;
  const startedAt = new Date(Date.now() - LOOKBACK_DAYS * 24 * 3600 * 1000).toISOString();

  const writeRun = (status: string, counts: Record<string, number>, error?: string) =>
    upsertRow(url, service, 'vendor_sync_runs', {
      id: runId,
      tenant_id: MERCENTA_OPS_TENANT,
      source: VENDOR_SYNC_SOURCE,
      status,
      simulated: false,
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      counts,
      error: error ?? null,
      payload: { source: VENDOR_SYNC_SOURCE, counts },
    });

  /* 3. READ the vendor feed through the SDK-backed caller. */
  const call = createSpapiLiveCall(credentials);
  const read = await call(
    { id: 'spapi.purchaseOrders.read' } as never,
    {
      provider: 'spapi',
      method: 'GET',
      path: '/purchase-orders',
      query: { since: startedAt },
      secretRef: 'vault:amazon-sp-api',
      marketplaceId,
    } as never
  );
  const readBody = read.body as {
    ok?: boolean;
    purchaseOrders?: Record<string, any>[];
    error?: string;
  };
  if (read.status >= 400 || readBody.ok !== true) {
    const error = readBody.error ?? `HTTP ${read.status}`;
    await writeRun('failed', { polled: 0, written: 0, refused: 0 }, error);
    return json({ ok: false, runId, status: 'failed', error }, 502);
  }

  const orders = readBody.purchaseOrders ?? [];

  /* 4. The catalogue — the ONLY source of brand attribution. */
  const catalogue = await readCatalogue(url, service);
  if (!catalogue.ok) {
    await writeRun(
      'failed',
      { polled: orders.length, written: 0, refused: orders.length },
      catalogue.error
    );
    return json({ ok: false, runId, status: 'failed', error: catalogue.error }, 502);
  }

  /* 5. ATTRIBUTE + WRITE. A refused order is COUNTED, never guessed at. */
  let written = 0;
  let refused = 0;
  const refusals: { po: string; code: string; detail: string }[] = [];
  for (const order of orders) {
    const verdict = attributePurchaseOrder(order, catalogue.entries);
    if (!verdict.ok) {
      refused += 1;
      refusals.push({
        po: String(order.purchaseOrderId ?? ''),
        code: verdict.code,
        detail: verdict.detail,
      });
      continue;
    }
    const poWrite = await upsertRow(
      url,
      service,
      'vendor_purchase_orders',
      buildPoRow(order, verdict.brandId)
    );
    if (!poWrite.ok) {
      await writeRun('failed', { polled: orders.length, written, refused }, poWrite.error);
      return json({ ok: false, runId, status: 'failed', error: poWrite.error }, 502);
    }
    for (const line of buildLineRows(order, verdict.brandId)) {
      const lineWrite = await upsertRow(url, service, 'vendor_po_lines', line);
      if (!lineWrite.ok) {
        await writeRun('failed', { polled: orders.length, written, refused }, lineWrite.error);
        return json({ ok: false, runId, status: 'failed', error: lineWrite.error }, 502);
      }
    }
    written += 1;
  }

  const counts = { polled: orders.length, written, refused };
  /* A pull that refused ANYTHING is `partial` — honest, never called complete. */
  const status = refused > 0 ? 'partial' : 'ok';
  const runWrite = await writeRun(status, counts);
  if (!runWrite.ok) {
    return json({ ok: false, runId, status, error: runWrite.error }, 502);
  }

  return json({ ok: true, runId, status, counts, refusals: refusals.slice(0, 20) }, 200);
}

/**
 * `Deno.serve` runs ONLY where Deno exists. The guard keeps this module importable by a
 * plain Node process — the gate `scripts/validate-vendor-sync-schedule.mjs` imports it and
 * EXECUTES the pure helpers rather than reading them as text.
 */
if (typeof Deno !== 'undefined') Deno.serve(handleVendorSync);



