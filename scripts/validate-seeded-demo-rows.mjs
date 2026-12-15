#!/usr/bin/env node
/**
 * §CORRECTION (2026-12-12) — GATE: THE SEEDED DEMO SHIPPING ROWS NAME THE CARRIER, AND
 * CARRY NO COMMERCIAL BACK END.
 *
 * WHY THIS EXISTS, AND WHY IT REVERSED. The owner corrected the concealment rule:
 *
 *   "Brands SHOULD see which carrier is shipping their goods (carrier name, service name,
 *    tracking number, waybill). What brands must NEVER see is the commercial back end:
 *    Mercenta's carrier account numbers and billing group (238152931, 1005267648), the
 *    raw carrier cost, negotiated rates, discounts, the commission percentage or margin,
 *    EasyPost and its IDs (ca_, shp_, rate_, label URLs), and carrier credit terms such as
 *    'DHL Express Credit Account' or Net-30. The brand sees Mercenta's final Freight Rate
 *    under a Mercenta billing reference."
 *
 * So this gate now checks BOTH halves, and the first half is the opposite of what it
 * checked before: the seeded rows must NAME the carrier (they are the rows a brand reads
 * through `platform-dhl-shipments`, which returns the stored payload VERBATIM), and they
 * must carry no back-end value. Migration `045_restore_carrier_shipping_identity.sql`
 * restores the carrier identity that `044` had removed, in exactly the rows 044 changed;
 * 033 and 016 are APPLIED history and were never edited.
 *
 * WHAT IT PROVES — and why it is not a text grep.
 * A migration file is a HISTORICAL record: 033 legitimately still CONTAINS the Mercenta
 * value it wrote, because it is the record of what was applied then. What matters is the
 * state a database ENDS UP in after every migration has run, so this gate evaluates the
 * seed statements IN FILENAME ORDER and keeps, for each seeded row, the values written by
 * the LAST migration that mentions it ("last writer wins" — exactly what the database
 * does). Checking the raw text would produce a permanent false failure on the seed;
 * checking only the newest file would miss a back-end value introduced anywhere else.
 *
 * THE SCOPE, STATED PLAINLY. It inspects the fields a viewer can receive: the stored
 * payload of the seeded `dhlShipments` / `dhlPickups` rows, and the `tracking` value of the
 * seeded `shipments` rows. It deliberately does NOT test a row's internal `id`
 * (`'DHL-884102941'`): every reader selects `payload`, so the id is never returned to any
 * viewer, and changing a primary-key value is a data-shape change the owner did not ask for.
 *
 * A CHECK THAT FINDS NOTHING IS A FAILURE (rule 10 §5): if the seed rows cannot be found,
 * this gate FAILS rather than reporting a comfortable green.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MIGRATIONS_DIR = join(ROOT, 'supabase/migrations');
/**
 * §DEMO-SEED MOVE (2026-12-15) — REPOINTED, NOT WEAKENED.
 *
 * The demonstration seed used to BE a migration (`supabase/migrations/016_seed_demo_data.sql`). A
 * migration is applied to EVERY project, so it leaked 11 fake brands and 22 fake purchase orders
 * into the LIVE project `app.mercenta.co.uk` reads. The seed now lives in `supabase/demo-seed/` and
 * is applied ONLY to the demonstration project.
 *
 * This gate's contract is unchanged — it still evaluates the state a database ENDS UP in, by reading
 * every seed statement in FILENAME order and keeping the last writer for each row. It now reads BOTH
 * directories, so `016_seed_demo_data.sql` (in `demo-seed/`) still sorts between 015 and 017 and the
 * later files that correct a row (033x in `demo-seed/`; 036 and 045x) still win. §R68 (2026-12-15)
 * moved the remaining fixture seeds out of the migration chain too (032x/033x/034x/037x/044x/045x/
 * 046x now live in `demo-seed/`, and the migration files of those numbers are inert tombstones), so
 * the ordering this gate depends on is the filename order ACROSS BOTH directories. Nothing about
 * what it proves changed.
 */
const DEMO_SEED_DIR = join(ROOT, 'supabase/demo-seed');

let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);

console.log('SEEDED DEMO SHIPPING ROWS — carrier identity present, no commercial back end\n');

const sqlFilesIn = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith('.sql'))
        .map((f) => ({ f, dir }))
    : [];
/* Filename order ACROSS both directories — the order a database would run them in. */
const files = [...sqlFilesIn(MIGRATIONS_DIR), ...sqlFilesIn(DEMO_SEED_DIR)].sort((a, b) =>
  a.f.localeCompare(b.f)
);
if (files.length === 0) {
  fail('no migrations found — a check that finds nothing is a FAILURE, not a pass');
}

/**
 * Read every migration, in filename order, and collect the identity a viewer could receive for
 * each seeded shipping row. Row keys: the `platform_admin_state` row id, or the `shipments` uuid.
 */
const rows = new Map(); // key → { file, values: string[] }
const note = (key, file, values) => rows.set(key, { file, values });
const IDENTITY_PATTERNS = [
  /\\?"waybillNumber\\?"\s*[:=,]?\s*\\?"([^"\\]+)\\?"/g,
  /'waybillNumber',\s*'([^']*)'/g,
  /\\?"serviceCode\\?"\s*[:=,]?\s*\\?"([^"\\]+)\\?"/g,
  /'serviceCode',\s*'([^']*)'/g,
  /\\?"serviceName\\?"\s*[:=,]?\s*\\?"([^"\\]+)\\?"/g,
  /'serviceName',\s*'([^']*)'/g,
];

/* Every statement that WRITES a seeded shipping row, kept whole, so the back-end scan in
   section 3 can read the ENTIRE payload. §CORRECTION (2026-12-12): the first version of
   this gate scanned only the extracted identity fields, so a planted `accountNumber` inside
   the same jsonb payload was invisible and the gate still reported PASS. Measuring the whole
   statement is what makes section 3 mean what it says. */
const seedStatements = [];

/**
 * A SQL COMMENT IS NOT STORED DATA. A migration legitimately NAMES the account numbers while
 * explaining the rule (this very file's sibling does), so comments are removed before the
 * back-end scan — otherwise the rule text would fail the rule.
 */
function stripSqlComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ');
}

for (const { f: file, dir } of files) {
  const sql = readFileSync(join(dir, file), 'utf8');
  for (const stmt of sql.split(';')) {  /* statement boundaries; $json$ payloads carry no ';' */

    /* ── a platform_admin_state shipping row: key it COLLECTION:ID ──
       The id must come from the row's OWN identity — an INSERT's second literal, or an
       UPDATE's `WHERE … id = '…'` — never from the first id-looking literal in the statement.
       Reading the first literal keyed an UPDATE by the value it WRITES ('MER-…'), so a row and
       its own correction looked like two different rows and the carrier value appeared to
       survive. That defect was found by running this gate, and is fixed here. */
    if (/'(dhlShipments|dhlPickups)'/.test(stmt)) {
      const collection = stmt.match(/'(dhlShipments|dhlPickups)'/)[1];
      const idm = stmt.match(/id\s*=\s*'([^']+)'/) || stmt.match(/'(?:dhlShipments|dhlPickups)'\s*,\s*'([^']+)'/);
      if (idm) {
        const values = [];
        for (const re of IDENTITY_PATTERNS) {
          let m;
          while ((m = re.exec(stmt)) !== null) values.push(m[1]);
        }
        if (values.length) note(collection + ':' + idm[1], file, values);
        seedStatements.push({ key: collection + ':' + idm[1], file, text: stripSqlComments(stmt) });
      }
    }

    /* ── a public.shipments row: the tracking value, per uuid ── */
    if (/INSERT INTO shipments/i.test(stmt)) {
      const uuidRe = /'(d0000000-0000-0000-0000-00000000000[0-9a-f])'/gi;
      let u;
      while ((u = uuidRe.exec(stmt)) !== null) {
        const close = stmt.indexOf(')', u.index);
        const tuple = close === -1 ? stmt.slice(u.index) : stmt.slice(u.index, close + 1);
        const t = tuple.match(/'(?:DHL|FDX|BAK|PAL|AMZ|UPS|TNT|MER)-[A-Z0-9-]+'/);
        if (t) note('shipments:' + u[1], file, [t[0].replace(/'/g, '')]);
        seedStatements.push({ key: 'shipments:' + u[1], file, text: stripSqlComments(stmt) });
      }
    }
    if (/UPDATE\s+shipments/i.test(stmt)) {
      const uuid = stmt.match(/id\s*=\s*'(d0000000-0000-0000-0000-00000000000[0-9a-f])'/i);
      const set = stmt.match(/SET\s+tracking\s*=\s*'([^']+)'/i);
      if (uuid && set) note('shipments:' + uuid[1], file, [set[1]]);
      if (uuid) seedStatements.push({ key: 'shipments:' + uuid[1], file, text: stripSqlComments(stmt) });
    }
  }
}

/* ── 1. THE SEED ROWS MUST BE FOUND ─────────────────────────────────────────── */
const bookingRows = [...rows.keys()].filter((k) => /^dhl(Shipments|Pickups):/.test(k));
const shipmentRows = [...rows.keys()].filter((k) => /^shipments:/.test(k));
console.log('1. THE SEEDED ROWS ARE FOUND');
if (bookingRows.length < 3) {
  fail('expected at least 3 seeded shipping rows (2 bookings + 1 pickup), found ' + bookingRows.length + ' — a check that finds nothing is a FAILURE');
} else pass(bookingRows.length + ' seeded shipping rows resolved from ' + files.length + ' migrations');
if (shipmentRows.length < 7) {
  fail('expected at least 7 seeded shipments rows, found ' + shipmentRows.length);
} else pass(shipmentRows.length + ' seeded shipments rows resolved');
console.log('');

/* ── 2. THE CARRIER IDENTITY IS PRESENT (the owner's correction, 2026-12-12) ───
   A brand SHOULD see which carrier is shipping its goods. The LAST migration to write a
   row therefore has to leave the carrier's own waybill prefix and (for a booking) the
   carrier's own service name. Every seeded `shipments` row also carries a `carrier`
   column, so the tracking prefix has to agree with it. */
console.log('2. THE CARRIER IDENTITY IS PRESENT IN THE SEEDED ROWS');
const CARRIER_PREFIX = /^(DHL|FDX|BAK|PAL|AMZ|UPS|TNT)-/i;
const CARRIER_WORD = /\b(?:DHL|FedEx|Palletline|UPS|TNT)\b/i;
const bookingMissing = [];
const shipMissing = [];
for (const [key, { file, values }] of rows) {
  if (/^shipments:/.test(key)) {
    if (!values.some((v) => CARRIER_PREFIX.test(v))) shipMissing.push(key + ' (last written by ' + file + ') → ' + values.join(', '));
    continue;
  }
  if (!values.some((v) => CARRIER_PREFIX.test(v))) { bookingMissing.push(key + ' (last written by ' + file + ') → no carrier waybill prefix'); continue; }
  /* A dhlShipments row must also name the carrier's SERVICE. The pickup row carries only
     a waybill, so it is exempt by KIND, not by exception. */
  if (/^dhlShipments:/.test(key) && !values.some((v) => CARRIER_WORD.test(v))) {
    bookingMissing.push(key + ' (last written by ' + file + ') → no carrier service name');
  }
}
if (bookingMissing.length) fail(bookingMissing.length + ' seeded booking row(s) do not name the carrier: ' + bookingMissing.slice(0, 4).join(' | '));
else pass('every seeded booking row names the carrier (waybill prefix, plus the service name where it is a booking)');
if (shipMissing.length) fail(shipMissing.length + ' seeded shipment row(s) carry no carrier tracking prefix: ' + shipMissing.slice(0, 4).join(' | '));
else pass('every seeded shipment tracking number carries its carrier prefix');
/* The Mercenta reference must NOT be used as a carrier waybill. */
const mercentaWaybills = [...rows.entries()].filter(([k, v]) => /^dhl/.test(k) && v.values.some((x) => /^MER-/.test(x)));
if (mercentaWaybills.length) {
  fail(mercentaWaybills.length + ' seeded booking row(s) still use the Mercenta reference (MER-) as a carrier waybill — MER- is a BILLING reference, not a waybill');
} else pass('no seeded booking uses the Mercenta billing reference as a carrier waybill');
console.log('');
/*TAIL*/
/* ── 3. NO COMMERCIAL BACK END SURVIVES INTO A SEEDED ROW ─────────────────────
   The half that must never regress: the carrier account numbers, the billing group,
   EasyPost and its ids, carrier credit terms, the raw carrier cost and the shipping
   commission/margin are the ONE thing a brand must never be able to read. */
console.log('3. NO COMMERCIAL BACK END SURVIVES INTO A SEEDED ROW');
const BACK_END = [
  ['CARRIER-ACCOUNT', /\b238152931\b/g],
  ['BILLING-GROUP', /\b1005267648\b/g],
  ['EASYPOST', /\beasypost\b/gi],
  ['EASYPOST-ID', /\b(?:ca|shp|rate)_[A-Za-z0-9]/g],
  ['CARRIER-CREDIT', /\b(?:DHL|FedEx|Palletline|UPS|carrier)\b[^\n]{0,32}\bcredit account\b|\bNet[ -]?30\b/gi],
  ['RAW-COST-OR-COMMISSION', /\b(?:carrierCostGbp|carrierBaseFreightGbp|rawCarrierBase|carrierInvoiceCost|carrierCostPrice|mercentaCommissionGbp|commissionRatePct|SHIPPING_COMMISSION_PCT)\b/g],
];
const backEndHits = [];
/* §CORRECTION (2026-12-12) — MODEL THE REMOVAL. A back-end value written by an early seed and
   then DELETED by a later migration is no longer exposed; without this the gate would report a
   leak the database no longer has (migration 046 strips exactly these keys from the seeded
   bookings). "A later migration removes this key" is read from its own SQL, never assumed. */
const removals = [];
for (const { f: file, dir } of files) {
  const sql = stripSqlComments(readFileSync(join(dir, file), 'utf8'));
  /* A REMOVAL is `payload - 'key'`, and keys CHAIN: `payload - 'a' - 'b'`. Reading only the
     first would let the second key look un-removed (it did, on the first run of this scan). */
  let at = sql.indexOf('payload');
  while (at !== -1) {
    for (const m of sql.slice(at, at + 160).matchAll(/-\s*'([A-Za-z0-9_]+)'/g)) removals.push({ key: m[1], file });
    at = sql.indexOf('payload', at + 1);
  }
}
let strippedLater = 0;
/* Scan the WHOLE statement text (comments already stripped), not only the extracted identity
   fields: a back-end value can sit in the same jsonb payload beside the waybill and would
   otherwise be invisible — exactly the hole that let a planted account number pass. */
for (const { key, file, text } of seedStatements) {
  for (const [id, re] of BACK_END) {
    /* EVERY match, not just the first: a statement can carry several back-end keys and a
       single `match()` would let the second one hide behind the first. */
    for (const m of text.matchAll(re)) {
      if (removals.some((r) => r.key === m[0] && r.file > file)) { strippedLater++; continue; }
      backEndHits.push(key + ' → ' + id + ' (' + m[0] + ') in ' + file);
    }
  }
}
if (backEndHits.length) fail(backEndHits.length + ' seeded row statement(s) carry a commercial back-end value: ' + backEndHits.slice(0, 4).join(' | '));
else pass('no seeded row statement carries a carrier account number, billing group, EasyPost id, carrier credit term, raw cost or shipping commission');
if (strippedLater > 0) pass(strippedLater + ' back-end key(s) written by an early seed are REMOVED by a later migration (measured, not assumed)');
if (seedStatements.length === 0) fail('no seeded row statement was measured — a check that finds nothing is a FAILURE');
console.log('');

/* ── 4. THE CARRIER-IDENTITY CORRECTION IS THE LAST WRITER ────────────────────
   If a LATER migration went back to the Mercenta identity, the deployed demo would
   silently contradict the owner's instruction, so the ordering is asserted. */
console.log('4. THE CARRIER-IDENTITY CORRECTION IS THE LAST WRITER');
const writerOrder = [...new Set([...rows.values()].map((v) => v.file))].sort();
const lastWriter = writerOrder[writerOrder.length - 1] ?? '';
const firstSeed = files.filter((f) => /seed/i.test(f))[0] ?? '';
if (!lastWriter) fail('no migration writes a seeded shipping row at all');
else if (!(lastWriter > firstSeed)) {
  fail('the newest migration writing a seeded shipping row (' + lastWriter + ') is not newer than the seed (' + firstSeed + ')');
} else pass('the correction is the last writer: ' + lastWriter + ', newer than the seed ' + firstSeed);
console.log('');

/* ── 5. THE CHECK IS MEASURED, NOT ASSERTED ─────────────────────────────────── */
console.log('5. THE CHECK IS MEASURED, NOT ASSERTED');
const measured = [...rows.values()].reduce((n, v) => n + v.values.length, 0);
if (measured < 14) fail('only ' + measured + ' seeded identity values were read — the parser has stopped matching the migrations');
else pass(measured + ' seeded identity values were read and tested');
console.log('');

console.log('SEEDED_DEMO_ROWS: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
process.exit(failures === 0 ? 0 : 1);
