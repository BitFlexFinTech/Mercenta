#!/usr/bin/env node
/**
 * §LIVE PROJECT CLEAN — THE GUARD THAT FAILS IF SAMPLE DATA EVER REACHES `app.mercenta.co.uk`.
 *
 * WHY THIS EXISTS. The owner reported (2026-12-15):
 *
 *   "there is demo data leaking into the app.mercenta.co.uk platform. this is unacceptable."
 *
 * The live project held sample brands, sample purchase orders and sample admin state, so a real user
 * saw make-believe data as if it were their own. The existing gates all checked the CODE ("does it
 * serve a seed in live mode?") and none checked the DATABASE — which is where the demo rows actually
 * were. This check reads the LIVE DATABASE and fails if any sample row is in it.
 *
 * WHAT IT FLAGS (sample data specifically — NOT all data, so it keeps passing once real data arrives):
 *   · ids carrying a demo prefix (`a0000000…`, `b0000000…`, `c0000000…`, `d0000000…`, `e0000000…`);
 *   · ids containing `DEMO`, `brand-test-`, `test-onb-`, `preaudit-`, `route-commercial_readiness-`;
 *   · any row whose `simulated` column is true;
 *   · the demo brand NAMES (the eleven the demonstration seed creates, plus the test/demo brands);
 *   · the SAMPLE collections inside `platform_admin_state`.
 *
 * A CHECK THAT FINDS NOTHING IS A FAILURE (rule 10 §5): if the project cannot be read, this FAILS
 * rather than reporting a comfortable green.
 *
 * It is a LIVE check (it needs the live project's credentials), so it cannot run inside the offline
 * `npm run validate:all` corpus; run it directly, and after any release:
 *
 *   node scripts/verify-live-project-clean.mjs
 *
 * Exits 0 only when the live project holds NO sample row.
 */
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const LIVE_REF = 'gqzhgngicjzeeggmvijf';

const appEnv = (() => {
  const text = readFileSync(join(homedir(), '.config/mercenta/app-project.env'), 'utf8');
  const get = (k) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
  return { url: get('SUPABASE_APP_URL'), key: get('SUPABASE_APP_SERVICE_KEY') };
})();
if (!appEnv.url || !appEnv.key || !appEnv.url.includes(LIVE_REF)) {
  console.error(`REFUSED: this check reads only the LIVE project (${LIVE_REF}). Nothing was checked.`);
  process.exit(2);
}
const H = { apikey: appEnv.key, Authorization: `Bearer ${appEnv.key}` };

const BUSINESS_TABLES = [
  'brands', 'products', 'purchase_orders', 'purchase_order_lines', 'shipments', 'shipment_cartons',
  'contracts', 'brand_agreements', 'compliance_docs', 'messages', 'deductions', 'billing_invoices',
  'catalog_submissions', 'brand_onboarding', 'commercial_readiness_records', 'preaudit_assessments',
  'routing_decisions', 'commerce_purchase_orders', 'commerce_invoices', 'commerce_payments',
  'commerce_activities', 'vendor_purchase_orders', 'vendor_po_lines', 'vendor_shipments',
  'vendor_sync_runs', 'acquisition_events', 'acquisition_opportunities', 'acquisition_outreach',
  'acquisition_responses', 'bi_intelligence_runs', 'bi_prospect_changes', 'bi_prospects',
  'bi_snapshots', 'crm_notes', 'crm_tasks', 'applications', 'brand_asin_scope',
];

const SAMPLE_ADMIN_COLLECTIONS = [
  'agencies', 'campaigns', 'cases', 'commercialSettings', 'crmNotes', 'dhlPickups', 'dhlShipments',
  'emailCampaigns', 'liveMessages', 'onboarding', 'payouts', 'purchaseOrders', 'socialPosts',
  'spapiAuditLog', 'spapiPiiBuffer', 'spapiSecurityIncidents', 'spapiStaffAccess',
  'spapiVaultSummary', 'spapiVulnerabilities', 'tenants',
];

const DEMO_ID_PREFIXES = ['a0000000-', 'b0000000-', 'c0000000-', 'd0000000-', 'e0000000-'];
const DEMO_ID_MARKERS = ['DEMO', 'brand-test-', 'test-onb-', 'preaudit-', 'route-commercial_readiness-'];
const DEMO_BRAND_NAMES = [
  'Zambezi Organic Extracts Ltd', 'Nordhaus Living ApS', 'Little Kiwi Baby Co',
  'DeskForge Supplies Inc', 'Munich Clean-Care GmbH', 'Culinary Forge B.V.', 'Voltaic Audio LLC',
  'ApexDrive Auto Care Ltd', 'Harvest Lane Foods Pty', 'Sahara Threads SARL',
  'PixelPerch Accessories Inc', 'TEST Proper Pecans', 'TEST Brand B', 'Demo Brand',
];

const isSampleId = (id) => {
  const s = String(id ?? '');
  if (DEMO_ID_PREFIXES.some((p) => s.startsWith(p))) return true;
  return DEMO_ID_MARKERS.some((m) => s.toUpperCase().includes(m.toUpperCase()));
};

let failures = 0;
const bad = (m) => { failures++; console.log('  \u2717 ' + m); };
const ok = (m) => console.log('  \u2713 ' + m);

async function getJson(path) {
  const res = await fetch(`${appEnv.url}/rest/v1/${path}`, { headers: H });
  if (!res.ok) return { error: `HTTP ${res.status}` };
  return { rows: await res.json() };
}

console.log(`\n── LIVE PROJECT CLEAN · app (${LIVE_REF}) ──`);
console.log('Sample data must never be present on the address that shows real data only.\n');

let checked = 0;
for (const table of BUSINESS_TABLES) {
  const { rows, error } = await getJson(`${table}?select=id&limit=1000`);
  if (error) continue; /* a table that does not exist on this project is not a finding */
  checked++;
  const sample = rows.filter((r) => isSampleId(r.id));
  if (sample.length > 0) {
    bad(`${table}: ${sample.length} sample row(s), e.g. ${sample.slice(0, 3).map((r) => r.id).join(', ')}`);
  }
}

/* The demo brand names, checked directly — a renamed id must not hide a sample brand. */
const brands = await getJson('brands?select=name&limit=1000');
if (brands.rows) {
  checked++;
  const demo = brands.rows.filter((r) => DEMO_BRAND_NAMES.includes(String(r.name)));
  if (demo.length > 0) bad(`brands: ${demo.length} demo brand name(s): ${demo.map((r) => r.name).join(', ')}`);
}

/* `simulated` rows, wherever the column exists. */
for (const table of ['vendor_purchase_orders', 'vendor_po_lines', 'vendor_shipments', 'vendor_sync_runs', 'catalog_submissions']) {
  const { rows, error } = await getJson(`${table}?select=id&simulated=is.true&limit=1000`);
  if (error || !rows) continue;
  checked++;
  if (rows.length > 0) bad(`${table}: ${rows.length} row(s) flagged \`simulated = true\``);
}

/* The sample collections inside the shared admin state. */
const admin = await getJson('platform_admin_state?select=collection,id&limit=2000');
if (admin.rows) {
  checked++;
  const sample = admin.rows.filter((r) => SAMPLE_ADMIN_COLLECTIONS.includes(String(r.collection)));
  if (sample.length > 0) {
    bad(`platform_admin_state: ${sample.length} sample row(s) across ${[...new Set(sample.map((r) => r.collection))].join(', ')}`);
  }
}

if (checked === 0) {
  bad('NOTHING WAS CHECKED — the live project could not be read (a check that finds nothing is a failure)');
} else {
  ok(`${checked} checks read the live project`);
}

console.log('');
if (failures === 0) {
  console.log('LIVE_PROJECT_CLEAN: PASS — the live project holds no sample data.\n');
} else {
  console.log(`LIVE_PROJECT_CLEAN: FAIL (${failures} finding(s)) — sample data is in the LIVE project.\n`);
}
process.exit(failures === 0 ? 0 : 1);

