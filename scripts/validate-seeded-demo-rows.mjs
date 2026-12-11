#!/usr/bin/env node
/**
 * §P9-UNBLOCK (2026-12-11) — GATE: NO SEEDED DEMO SHIPPING ROW CARRIES A CARRIER IDENTITY.
 *
 * WHY THIS EXISTS. The owner's carrier model is that the CARRIER BILLS MERCENTA and MERCENTA
 * BILLS THE BRAND, so a brand must never see a carrier name, waybill prefix, product code or
 * product name. Two SEEDED DEMO rows broke that and were plainly visible: the deployed
 * `platform-dhl-shipments` Edge Function returns the stored `platform_admin_state` payload
 * VERBATIM to a brand session, so the seeded bookings showed `waybillNumber: 'DHL-884102941'`
 * and `serviceName: 'DHL Express Worldwide (Priority)'` on the demo. Migration
 * `044_seed_mercenta_shipping_identity.sql` corrects them (033 and 016 are APPLIED history and
 * were never edited).
 *
 * WHAT IT PROVES — and why it is not a text grep.
 * A migration file is a HISTORICAL record: 033 legitimately still CONTAINS the old carrier
 * value, because it is the record of what was applied then. What matters is the state a
 * database ENDS UP in after every migration has run, so this gate evaluates the seed statements
 * IN FILENAME ORDER and keeps, for each seeded row, the values written by the LAST migration
 * that mentions it ("last writer wins" — exactly what the database does). Checking the raw text
 * would produce a permanent false failure on 033; checking only the newest file would miss a
 * carrier value introduced anywhere else. Both errors are avoided.
 *
 * THE SCOPE, STATED PLAINLY. It inspects the fields a viewer can receive: the stored payload of
 * the seeded `dhlShipments` / `dhlPickups` rows, and the `tracking` value of the seeded
 * `shipments` rows. It deliberately does NOT test a row's internal `id` (`'DHL-884102941'`):
 * every reader selects `payload`, so the id is never returned to any viewer, and changing a
 * primary-key value is a data-shape change the owner did not ask for.
 *
 * A CHECK THAT FINDS NOTHING IS A FAILURE (rule 10 §5): if the seed rows cannot be found, this
 * gate FAILS rather than reporting a comfortable green.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MIGRATIONS_DIR = join(ROOT, 'supabase/migrations');

let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);

/* The carrier tokens that must never reach a brand. Kept as WORDS so an unrelated substring
   (for example a brand name containing "ups") cannot trip the check. */
const CARRIER_WORDS = [/\bDHL\b/, /\bMyDHL\b/, /\bFedEx\b/, /\bFDX\b/, /\bPalletline\b/, /\bUPS\b/, /\bTNT\b/];
/* A carrier waybill/tracking PREFIX (what the owner's item is about). */
const CARRIER_PREFIX = /^(DHL|FDX|BAK|PAL|AMZ|UPS|TNT)-/i;
const MERCENTA_MARK = /^MER-|^Mercenta\b/;

const hasCarrier = (s) => CARRIER_WORDS.some((re) => re.test(s)) || CARRIER_PREFIX.test(s);

console.log('SEEDED DEMO SHIPPING ROWS — no carrier identity survives the migrations\n');

const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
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

for (const file of files) {
  const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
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
      }
    }
    if (/UPDATE\s+shipments/i.test(stmt)) {
      const uuid = stmt.match(/id\s*=\s*'(d0000000-0000-0000-0000-00000000000[0-9a-f])'/i);
      const set = stmt.match(/SET\s+tracking\s*=\s*'([^']+)'/i);
      if (uuid && set) note('shipments:' + uuid[1], file, [set[1]]);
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

/* ── 2. THE LAST WRITER OF EVERY ROW LEAVES NO CARRIER IDENTITY ─────────────── */
console.log('2. THE LAST MIGRATION TO WRITE EACH ROW LEAVES NO CARRIER IDENTITY');
const offenders = [];
for (const [key, { file, values }] of rows) {
  const bad = values.filter((v) => hasCarrier(v));
  if (bad.length) offenders.push(key + ' (last written by ' + file + ') → ' + bad.join(', '));
}
if (offenders.length) {
  fail(offenders.length + ' seeded row(s) still carry a carrier identity after every migration: ' + offenders.slice(0, 4).join(' | '));
} else pass('no seeded shipping row carries a carrier prefix, word, code or product name');
console.log('');

/* ── 3. THE MERCENTA IDENTITY IS PRESENT (the fix cannot be silently reverted) ─ */
console.log('3. THE MERCENTA IDENTITY IS PRESENT IN THE SEEDED ROWS');
const mercentaRows = [...rows.entries()].filter(([, v]) => v.values.some((x) => MERCENTA_MARK.test(x)));
if (mercentaRows.length < 10) {
  fail('only ' + mercentaRows.length + ' of ' + rows.size + ' seeded rows carry a Mercenta identity — the correction is missing or partial');
} else pass(mercentaRows.length + ' of ' + rows.size + ' seeded rows carry a Mercenta waybill/channel identity');

/* A correcting migration MUST be the LAST writer, and newer than the seed it corrects —
   otherwise the demo would silently fall back to the carrier value. */
const writerOrder = [...new Set([...rows.values()].map((v) => v.file))].sort();
const lastWriter = writerOrder[writerOrder.length - 1] ?? '';
const firstSeed = files.filter((f) => /seed/i.test(f))[0] ?? '';
if (!lastWriter) fail('no migration writes a seeded shipping row at all');
else if (!(lastWriter > firstSeed)) {
  fail('the newest migration writing a seeded shipping row (' + lastWriter + ') is not newer than the seed (' + firstSeed + ')');
} else pass('the correction is the last writer: ' + lastWriter + ', newer than the seed ' + firstSeed);
console.log('');

/* ── 4. THE CHECK IS MEASURED, NOT ASSERTED ─────────────────────────────────── */
console.log('4. THE CHECK IS MEASURED, NOT ASSERTED');
const measured = [...rows.values()].reduce((n, v) => n + v.values.length, 0);
if (measured < 14) fail('only ' + measured + ' seeded identity values were read — the parser has stopped matching the migrations');
else pass(measured + ' seeded identity values were read and tested');
console.log('');

console.log('SEEDED_DEMO_ROWS: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
process.exit(failures === 0 ? 0 : 1);
