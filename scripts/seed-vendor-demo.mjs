#!/usr/bin/env node
/**
 * §DEMO SEED — the vendor (1P) data a brand can actually LOOK AT.
 *
 * WHY THIS EXISTS. The owner's instruction (2026-12-14): *"We don't have any real brands or sku's but
 * you should be able to wire everything using seed data."* The scheduled sync fills the four `vendor_*`
 * tables from Amazon; with no purchase orders at Amazon yet, those tables would be empty and the brand
 * screen would have nothing to show. This script writes an UNMISTAKABLE demo set so the whole chain is
 * visible end to end.
 *
 * THE RULES IT OBEYS (they are the point of the script, not decoration):
 *   · every row it writes is stamped `simulated: true`, so it can NEVER be read as a real Amazon
 *     outcome, and the brand screen LABELS it as demo;
 *   · it writes ONLY to the `app` project — the project ref is asserted, and the current/demo project
 *     is refused;
 *   · it is IDEMPOTENT: every row has a canonical id, so re-running it updates in place;
 *   · it writes NOTHING that claims to be live, and it invents no real brand, SKU or money.
 *
 * It seeds BOTH halves of the chain:
 *   1. the CATALOGUE (`catalog_submissions`: brand_id + sku) — the list that decides which brand an
 *      order belongs to, which the scheduled sync reads;
 *   2. the ORDERS (`vendor_purchase_orders` + `vendor_po_lines` + one `vendor_sync_runs` row).
 *
 * Run: node scripts/seed-vendor-demo.mjs
 */
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const APP_REF = 'gqzhgngicjzeeggmvijf';
const OPS_TENANT = 'mercenta-ops';
const SOURCE = 'amazon_vendor_central';
const DEMO_NOTE = 'DEMO — seeded for display only; NOT a real Amazon order.';

function appProject() {
  const text = readFileSync(join(homedir(), '.config/mercenta/app-project.env'), 'utf8');
  const get = (k) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
  const url = get('SUPABASE_APP_URL');
  const key = get('SUPABASE_APP_SERVICE_KEY');
  if (!url || !key) throw new Error('app-project.env is missing SUPABASE_APP_URL / SUPABASE_APP_SERVICE_KEY');
  if (!url.includes(APP_REF)) {
    throw new Error(`REFUSED: this is not the app project (${APP_REF}). Nothing was written.`);
  }
  return { url, key };
}

const { url, key } = appProject();
const H = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json',
  Prefer: 'resolution=merge-duplicates,return=minimal',
};

async function upsert(table, rows) {
  const res = await fetch(`${url}/rest/v1/${table}?on_conflict=id`, {
    method: 'POST',
    headers: H,
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`${table} → HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  console.log(`  ✓ ${table}: ${rows.length} row(s)`);
}

/** The two TEST brands (R44) and the demo products the catalogue will map to them. */
const BRANDS = [
  { brandId: 'brand-test-pecans', name: 'TEST Proper Pecans', skus: ['DEMO-PECAN-500G', 'DEMO-PECAN-1KG'] },
  { brandId: 'brand-test-brand-b', name: 'TEST Brand B', skus: ['DEMO-BRANDB-01', 'DEMO-BRANDB-02'] },
];

const catalogue = [];
const pos = [];
const lines = [];
let seq = 0;

for (const brand of BRANDS) {
  brand.skus.forEach((sku, i) => {
    catalogue.push({
      id: `sub-${brand.brandId}-${sku}`,
      tenant_id: brand.brandId,
      brand_id: brand.brandId,
      product_id: `prod-${brand.brandId}-${i + 1}`,
      sku,
      status: 'live',
      submission_id: `DEMO-SUB-${brand.brandId}-${i + 1}`,
      simulated: true,
      payload: { demo: true, note: DEMO_NOTE, sku },
    });
  });

  /* Two demo purchase orders per brand, each with both of that brand's SKUs on it. */
  for (let n = 1; n <= 2; n += 1) {
    seq += 1;
    const poNumber = `DEMO-PO-${brand.brandId.replace('brand-test-', '').toUpperCase()}-${n}`;
    const poId = `vpo-${poNumber}`;
    const orderDate = `2026-12-0${n}`;
    pos.push({
      id: poId,
      tenant_id: brand.brandId,
      brand_id: brand.brandId,
      po_number: poNumber,
      vendor_code: null,
      status: n === 1 ? 'new' : 'acknowledged',
      currency: 'GBP',
      ordered_amount: brand.skus.length * 120 * 9.5,
      order_date: orderDate,
      ship_window_start: '2026-12-10',
      ship_window_end: '2026-12-14',
      delivery_window_start: '2026-12-18',
      delivery_window_end: '2026-12-24',
      simulated: true,
      payload: { demo: true, note: DEMO_NOTE, purchaseOrderId: poNumber, poValue: brand.skus.length * 120 * 9.5, orderDate, simulated: true },
    });
    brand.skus.forEach((sku, i) => {
      lines.push({
        id: `vpol-${poNumber}-${i}`,
        tenant_id: brand.brandId,
        brand_id: brand.brandId,
        po_id: poId,
        asin: null,
        ean: null,
        vendor_sku: sku,
        ordered_qty: 120,
        accepted_qty: null,
        unit_cost: 9.5,
        currency: 'GBP',
        status: 'pending',
        simulated: true,
        payload: { demo: true, note: DEMO_NOTE, vendorSku: sku, quantity: 120, unitPrice: 9.5 },
      });
    });
  }
}

const run = [
  {
    id: 'vsync-DEMO-SEED',
    tenant_id: OPS_TENANT,
    source: SOURCE,
    status: 'ok',
    simulated: true,
    started_at: new Date().toISOString(),
    finished_at: new Date().toISOString(),
    counts: { polled: pos.length, written: pos.length, refused: 0 },
    error: null,
    payload: { demo: true, note: DEMO_NOTE, source: SOURCE },
  },
];

console.log(`\nSeeding DEMO vendor data into the app project (${APP_REF}) — every row is simulated.`);
await upsert('catalog_submissions', catalogue);
await upsert('vendor_purchase_orders', pos);
await upsert('vendor_po_lines', lines);
await upsert('vendor_sync_runs', run);
console.log(`\nDONE — ${catalogue.length} catalogue row(s), ${pos.length} order(s), ${lines.length} line(s), 1 run row.`);
console.log('All rows carry simulated=true. They are DEMO data and are never presented as live Amazon outcomes.\n');
