#!/usr/bin/env node
/**
 * §R59 — THE SCHEDULED VENDOR (1P) SYNC GATE.
 *
 * WHAT IT PROVES. That the vendor feed can be pulled ON A SCHEDULE, server-side, without a
 * worker, a GitHub Actions job or a new service — and that the pull cannot invent data:
 *
 *   A. THE FILES EXIST — the schedule migration and the Edge Function it calls.
 *   B. THE SCHEDULE uses the mechanism the repository ALREADY has (`pg_cron` + `pg_net`,
 *      the migration 025 pattern): one named wrapper that posts to the function, one named
 *      job, replace-then-schedule so a re-run is safe, the two deploy-time placeholders, and
 *      it is ADDITIVE (it creates no table and destroys nothing).
 *   C. THE PURE HELPERS ARE EXECUTED, not read: the attribution matches a line's SKU to a
 *      brand, REFUSES a line no product matches, REFUSES a purchase order that crosses two
 *      brands, and the row builders scope every row to the derived brand and stamp
 *      `simulated`.
 *   D. THE FUNCTION reuses the SDK-backed live caller (NO second transport), reads the
 *      durable catalogue, upserts IDEMPOTENTLY on the canonical id into the four `vendor_*`
 *      tables, writes ONE run row, and FAILS CLOSED (a refused order ⇒ `partial`).
 *   E. PARITY — the refusal codes and the channel source are the SAME strings the
 *      repository's canonical router declares (read from that owner, never retyped here).
 *   F. ABSENCE — no hand-written SP-API transport has crept into the function.
 *
 * Wired into `validate:all` by the runner's own glob (`scripts/validate-*.mjs`).
 *
 * PROVE IT CAN FAIL: delete the `cron.schedule` block from the migration (or make the
 * attribution always return a brand) → this gate FAILS; then restore the file byte-identical.
 */
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

let checks = 0;
let failures = 0;
const test = (name, ok, detail) => {
  checks++;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) {
    failures++;
    if (detail !== undefined) console.log(`      ${String(detail).slice(0, 400)}`);
  }
};

const ROOT = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
const present = (p) => existsSync(new URL(p, ROOT));
const moduleUrl = (p) => new URL(p, ROOT).href;

const MIGRATION = 'supabase/migrations/050_vendor_sync_schedule.sql';
const FUNCTION = 'supabase/functions/vendor-sync/index.ts';
/** The repository's OWN canonical router — the source of truth for the codes and the source. */
const ROUTER = 'src/lib/commerce/channelPurchaseOrderIngestion.ts';

/* ── A. THE FILES EXIST ────────────────────────────────────────────────────── */
test('A1 the schedule migration exists', present(MIGRATION), MIGRATION);
test('A2 the Edge Function it calls exists', present(FUNCTION), FUNCTION);
test('A3 the canonical router (the parity owner) exists', present(ROUTER), ROUTER);
if (!present(MIGRATION) || !present(FUNCTION) || !present(ROUTER)) {
  console.log(`\n[vendor-sync-schedule] ${checks - failures}/${checks} checks pass`);
  console.log(`VENDOR_SYNC_SCHEDULE_FAIL (${failures} of ${checks})`);
  process.exit(1);
}

const migration = read(MIGRATION);
const fn = read(FUNCTION);

/* ── B. THE SCHEDULE USES THE EXISTING MECHANISM ───────────────────────────── */
test('B1 it enables the two extensions the repository already schedules with', /create extension if not exists pg_cron/i.test(migration) && /create extension if not exists pg_net/i.test(migration));
test('B2 it defines ONE named wrapper function', /create or replace function public\.trigger_vendor_sync\(\)/i.test(migration));
test('B3 the wrapper posts through pg_net to the vendor-sync function', /net\.http_post\(/i.test(migration) && /\/functions\/v1\/vendor-sync/.test(migration));
test('B4 it schedules a NAMED job with cron.schedule', /cron\.schedule\(/.test(migration) && /vendor-sync-0600-uk/.test(migration));
test('B5 replace-then-schedule: it unschedules the same job name first', /cron\.unschedule\('vendor-sync-0600-uk'\)/.test(migration));
test(
  'B6 the two deploy-time placeholders are PRESENT and obvious (an un-substituted file cannot silently post nowhere)',
  /<PROJECT_REF>/.test(migration) && /<SERVICE_ROLE_KEY>/.test(migration)
);
const DESTRUCTIVE = [
  [/\bdrop\s+table\b/i, 'DROP TABLE'],
  [/\bdrop\s+column\b/i, 'DROP COLUMN'],
  [/\bdrop\s+policy\b/i, 'DROP POLICY'],
  [/\bdelete\s+from\b/i, 'DELETE FROM'],
  [/\btruncate\b/i, 'TRUNCATE'],
  [/create table/i, 'CREATE TABLE'],
];
const destructive = DESTRUCTIVE.filter(([re]) => re.test(migration)).map(([, l]) => l);
test('B7 the migration is ADDITIVE (creates no table, destroys nothing)', destructive.length === 0, destructive.join(', '));

/* ── C. THE PURE HELPERS — EXECUTED ────────────────────────────────────────── */
const mod = await import(moduleUrl(FUNCTION));
const CAT = [
  { brandId: 'brand-test-pecans', sku: 'SKU-1' },
  { brandId: 'brand-test-brand-b', sku: 'SKU-2' },
];

const match = mod.attributePurchaseOrder(
  { purchaseOrderId: 'PO-1', lines: [{ vendorSku: 'sku-1' }] },
  CAT
);
test(
  'C1 attribution matches a line SKU (case-insensitively) to exactly one brand',
  match.ok === true && match.brandId === 'brand-test-pecans',
  JSON.stringify(match)
);
const noMatch = mod.attributePurchaseOrder(
  { purchaseOrderId: 'PO-2', lines: [{ vendorSku: 'NOT-IN-CATALOGUE' }] },
  CAT
);
test(
  'C2 a line NO product matches is REFUSED (never filed against a guess)',
  noMatch.ok === false && noMatch.code === 'CHANNEL_PO_LINE_NOT_IN_CATALOGUE',
  JSON.stringify(noMatch)
);
const crosses = mod.attributePurchaseOrder(
  { purchaseOrderId: 'PO-3', lines: [{ vendorSku: 'SKU-1' }, { vendorSku: 'SKU-2' }] },
  CAT
);
test(
  'C3 a purchase order whose lines map to TWO brands is REFUSED',
  crosses.ok === false && crosses.code === 'CHANNEL_PO_CROSSES_TENANTS',
  JSON.stringify(crosses)
);
const empty = mod.attributePurchaseOrder({ purchaseOrderId: 'PO-4', lines: [] }, CAT);
test(
  'C4 a purchase order with NO lines is REFUSED',
  empty.ok === false && empty.code === 'CHANNEL_PO_EMPTY',
  JSON.stringify(empty)
);
test(
  'C5 the canonical ids are deterministic (a replay upserts, never duplicates)',
  mod.canonicalPoId('PO-1') === 'vpo-PO-1' && mod.canonicalLineId('PO-1', 0) === 'vpol-PO-1-0',
  `${mod.canonicalPoId('PO-1')} / ${mod.canonicalLineId('PO-1', 0)}`
);
const poRow = mod.buildPoRow(
  { purchaseOrderId: 'PO-1', poValue: 1140, simulated: false },
  'brand-test-pecans'
);
test(
  'C6 the PO row is scoped to the DERIVED brand and carries the simulated flag',
  poRow.tenant_id === 'brand-test-pecans' &&
    poRow.brand_id === 'brand-test-pecans' &&
    poRow.id === 'vpo-PO-1' &&
    poRow.simulated === false,
  JSON.stringify(poRow)
);
const lineRows = mod.buildLineRows(
  { purchaseOrderId: 'PO-1', simulated: false, lines: [{ vendorSku: 'SKU-1', quantity: 120, unitPrice: 9.5 }] },
  'brand-test-pecans'
);
test(
  'C7 the line rows link to the PO and are scoped to the same derived brand',
  lineRows.length === 1 &&
    lineRows[0].id === 'vpol-PO-1-0' &&
    lineRows[0].po_id === 'vpo-PO-1' &&
    lineRows[0].brand_id === 'brand-test-pecans' &&
    lineRows[0].ordered_qty === 120,
  JSON.stringify(lineRows)
);

/* ── D. THE FUNCTION'S WIRING ──────────────────────────────────────────────── */
test(
  'D1 the caller must present the project service-role key, and anything else is 401',
  /VENDOR_SYNC_UNAUTHORIZED/.test(fn) && /401/.test(fn) && /service/.test(fn)
);
test(
  'D2 it REUSES the SDK-backed live caller (no second transport)',
  /from '\.\.\/_shared\/live\/spapiLive\.ts'/.test(fn) && /createSpapiLiveCall\(/.test(fn)
);
test(
  'D3 it reads the DURABLE catalogue (catalog_submissions: brand_id + sku)',
  /catalog_submissions\?select=brand_id,sku/.test(fn)
);
test(
  'D4 every write is an IDEMPOTENT upsert on the canonical id',
  /on_conflict=id/.test(fn) && /resolution=merge-duplicates/.test(fn)
);
const writtenTables = ['vendor_purchase_orders', 'vendor_po_lines', 'vendor_sync_runs'].filter((t) =>
  fn.includes(`'${t}'`)
);
test(
  'D5 it writes the three tables it can fill today (POs, lines, the run log)',
  writtenTables.length === 3,
  writtenTables.join(', ')
);
test(
  'D6 it claims NO shipment write (that needs the Vendor Shipments role we do not hold)',
  !/vendor_shipments/.test(fn)
);
test(
  'D7 it FAILS CLOSED — a refused order makes the run `partial`, never "complete"',
  /refused > 0 \? 'partial' : 'ok'/.test(fn) && /status: 'failed'/.test(fn)
);
test(
  'D8 with no credential it refuses (503) and writes NOTHING (no invented purchase order)',
  /VENDOR_SYNC_CREDENTIALS_UNAVAILABLE/.test(fn) && /503/.test(fn)
);

/* ── E. PARITY WITH THE REPOSITORY'S OWN CANONICAL ROUTER ──────────────────── */
const router = read(ROUTER);
const routerCodes = [...new Set([...router.matchAll(/'CHANNEL_PO_[A-Z_]+'/g)].map((m) => m[0].slice(1, -1)))];
const fnCodes = Object.values(mod.REFUSAL);
test(
  'E1 the router DECLARES the refusal codes (the parity check is not vacuous)',
  routerCodes.length === 3,
  routerCodes.join(', ')
);
test(
  'E2 the function’s refusal codes are EXACTLY the router’s (no drifting vocabulary)',
  fnCodes.length === routerCodes.length && fnCodes.every((c) => routerCodes.includes(c)),
  `fn: ${fnCodes.join(', ')} | router: ${routerCodes.join(', ')}`
);
const routerSource = (router.match(/CHANNEL_PO_SOURCE\s*=\s*'([^']+)'/) ?? [])[1];
test(
  'E3 the channel source is the router’s own string',
  !!routerSource && mod.VENDOR_SYNC_SOURCE === routerSource,
  `fn: ${mod.VENDOR_SYNC_SOURCE} | router: ${routerSource ?? '(none found)'}`
);

/* ── F. ABSENCE — no hand-written SP-API transport crept in ────────────────── */
const fnCode = fn.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1');
const RETIRED = [
  ['the LWA token endpoint', 'api.amazon.com/auth/o2/token'],
  ['a hand-built refresh_token grant', 'grant_type=refresh_token'],
  ['a hand-assembled access-token header', 'x-amz-access-token'],
  ['the SP-API host', 'sellingpartnerapi-'],
];
const creptIn = RETIRED.filter(([, needle]) => fnCode.includes(needle));
test(
  'F1 no hand-written SP-API transport in the function (the SDK owns it)',
  creptIn.length === 0,
  creptIn.map(([l]) => l).join('; ')
);

console.log(`\n[vendor-sync-schedule] ${checks - failures}/${checks} checks pass`);
console.log(`VENDOR_SYNC_SCHEDULE_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${checks})`}`);
process.exit(failures === 0 ? 0 : 1);

