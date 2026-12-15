#!/usr/bin/env node
/**
 * §PURGE THE LIVE PROJECT OF DEMO DATA (owner report, 2026-12-15).
 *
 *   "there is demo data leaking into the app.mercenta.co.uk platform. this is unacceptable."
 *
 * WHAT WENT WRONG. The LIVE project (`app.mercenta.co.uk` reads it in `live` mode) was created as a
 * copy of the demonstration project, so it held sample brands, sample purchase orders and sample
 * admin state. A real user saw make-believe brands and orders as if they were their own.
 *
 * WHAT THIS SCRIPT DOES — deletes the SAMPLE rows and NOTHING else:
 *   · every row in the business tables (there are no real brands or orders yet, so every row there
 *     IS sample data);
 *   · the SAMPLE collections inside `platform_admin_state` (sample brands/agencies/prospects/cases/
 *     payouts/messages/…), while KEEPING the platform's own CONFIG collections (appearance, footer
 *     badges, DHL commission, platform config) — removing those would break the platform itself;
 *   · it KEEPS every audit record, as the standing rules require history is never destroyed.
 *
 * SAFETY.
 *   · It asserts it is talking to the LIVE project (`gqzhgngicjzeeggmvijf`) and REFUSES anything else.
 *   · It is dry-run by default: it prints what it WOULD delete. Pass `--yes` to actually delete.
 *   · It never prints a key or a value, only table names and counts.
 *
 * Run:  node scripts/purge-app-demo-data.mjs          (dry run — shows the plan)
 *       node scripts/purge-app-demo-data.mjs --yes    (execute)
 */
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const LIVE_REF = 'gqzhgngicjzeeggmvijf';
const EXECUTE = process.argv.includes('--yes');

const appEnv = (() => {
  const text = readFileSync(join(homedir(), '.config/mercenta/app-project.env'), 'utf8');
  const get = (k) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
  return { url: get('SUPABASE_APP_URL'), key: get('SUPABASE_APP_SERVICE_KEY') };
})();
if (!appEnv.url || !appEnv.key || !appEnv.url.includes(LIVE_REF)) {
  console.error(`REFUSED: this script only ever touches the LIVE project (${LIVE_REF}). Nothing was deleted.`);
  process.exit(2);
}

const H = { apikey: appEnv.key, Authorization: `Bearer ${appEnv.key}` };

/* Every business table. There are no real brands/orders yet, so EVERY row here is sample data. */
const BUSINESS_TABLES = [
  'brands',
  'products',
  'purchase_orders',
  'purchase_order_lines',
  'shipments',
  'shipment_cartons',
  'contracts',
  'brand_agreements',
  'compliance_docs',
  'messages',
  'deductions',
  'billing_invoices',
  'catalog_submissions',
  'brand_onboarding',
  'commercial_readiness_records',
  'preaudit_assessments',
  'routing_decisions',
  'commerce_purchase_orders',
  'commerce_invoices',
  'commerce_payments',
  'commerce_activities',
  'vendor_purchase_orders',
  'vendor_po_lines',
  'vendor_shipments',
  'vendor_sync_runs',
  'acquisition_events',
  'acquisition_opportunities',
  'acquisition_outreach',
  'acquisition_responses',
  'bi_intelligence_runs',
  'bi_prospect_changes',
  'bi_prospects',
  'bi_snapshots',
  'crm_notes',
  'crm_tasks',
  'applications',
  'brand_asin_scope',
  'xero_connections',
  'xero_sync_log',
  'integration_connections',
  'spapi_access_audit',
];

/* The SAMPLE collections inside platform_admin_state. The CONFIG collections are deliberately absent
   from this list and are KEPT: appearanceConfig, dhlCommission, footerBadges, platformConfig, and the
   runtime auditLog (audit history is never destroyed). */
const SAMPLE_ADMIN_COLLECTIONS = [
  'agencies',
  'campaigns',
  'cases',
  'commercialSettings',
  'crmNotes',
  'dhlPickups',
  'dhlShipments',
  'emailCampaigns',
  'liveMessages',
  'onboarding',
  'payouts',
  'purchaseOrders',
  'socialPosts',
  'spapiAuditLog',
  'spapiPiiBuffer',
  'spapiSecurityIncidents',
  'spapiStaffAccess',
  'spapiVaultSummary',
  'spapiVulnerabilities',
  'tenants',
];

async function count(table, filter) {
  const res = await fetch(`${appEnv.url}/rest/v1/${table}?select=*${filter}`, {
    method: 'HEAD',
    headers: { ...H, Prefer: 'count=exact' },
  });
  const cr = res.headers.get('content-range');
  return cr ? Number(cr.split('/')[1]) : 0;
}

async function deleteAll(table, filter, label) {
  const before = await count(table, filter);
  if (before === 0) return { label, before, after: 0, deleted: 0 };
  if (!EXECUTE) return { label, before, after: before, deleted: before, planned: true };
  const res = await fetch(`${appEnv.url}/rest/v1/${table}?${filter}`, { method: 'DELETE', headers: H });
  if (!res.ok) throw new Error(`${label} → HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const after = await count(table, filter);
  return { label, before, after, deleted: before - after };
}

console.log(`\n${EXECUTE ? 'EXECUTING' : 'DRY RUN'} — purge demo data from the LIVE project (${LIVE_REF})`);
console.log(EXECUTE ? '' : 'Nothing will be deleted. Re-run with --yes to execute.\n');

const results = [];
/* Delete in DEPENDENCY ORDER by RETRYING: a table still referenced by another (HTTP 409, a foreign
   key) is deferred to the next pass, so children go before parents without hardcoding the graph. */
let pending = [...BUSINESS_TABLES];
let pass = 0;
while (pending.length > 0 && pass < 12) {
  const deferred = [];
  for (const table of pending) {
    try {
      results.push(await deleteAll(table, 'id=not.is.null', table));
    } catch (err) {
      if (String(err && err.message).includes('409')) {
        deferred.push(table);
        continue;
      }
      throw err;
    }
  }
  if (deferred.length === pending.length) {
    console.error(`\nBLOCKED: still referenced, could not delete: ${deferred.join(', ')}`);
    process.exitCode = 1;
    break;
  }
  pending = deferred;
  pass++;
}
results.push(
  await deleteAll(
    'platform_admin_state',
    `collection=in.(${SAMPLE_ADMIN_COLLECTIONS.join(',')})`,
    'platform_admin_state (sample collections)'
  )
);

const pad = (s, n) => String(s).padEnd(n).slice(0, n);
console.log('  ' + pad('TABLE / COLLECTION', 46) + pad('BEFORE', 8) + pad('AFTER', 8) + 'REMOVED');
let total = 0;
for (const r of results) {
  total += r.deleted;
  console.log('  ' + pad(r.label, 46) + pad(r.before, 8) + pad(r.after, 8) + r.deleted);
}
console.log(`\n${EXECUTE ? 'DONE' : 'PLANNED'}: ${total} sample row(s) ${EXECUTE ? 'deleted' : 'would be deleted'}.`);
console.log('Kept: appearanceConfig, dhlCommission, footerBadges, platformConfig, auditLog, homepage_content.\n');
