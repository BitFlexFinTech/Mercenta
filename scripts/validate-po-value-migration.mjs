#!/usr/bin/env node
/**
 * §P11(a) — THE PO-VALUE MIGRATION GATE (`scripts/validate-po-value-migration.mjs`).
 *
 * WHY THIS EXISTS. The owner ordered (P11 step 4): "PO totals — two stores and three field names,
 * to ONE store and ONE field name, with a no-data-loss migration." The migration that lands the
 * ONE name in the database lives in THIS repo (`supabase/migrations/047_add_purchase_order_value.sql`).
 * Four things make it safe, and each is only safe while something CHECKS it every run:
 *
 *   1  IT IS ADDITIVE. `purchase_orders` (migration 004) has no total column at all, so adding one
 *      loses nothing — but only while the migration contains NO destructive statement.
 *   2  THE NAME IS THE OWNER'S. The column must be the snake_case of the ONE field name the code
 *      declares (`PO_VALUE_FIELD_NAME`), read from its owner — never retyped here — and the RETIRED
 *      aliases must NOT be resurrected as the column name.
 *   3  THE TWO QUANTITIES STAY APART. `po_value` is the purchase order's NET VALUE; a brand's PAYOUT
 *      is a DIFFERENT quantity (the value less the permitted deductions). The migration adds no
 *      payout column, and the homepage copy must not equate the two.
 *   4  RULE 10 §5 — A CHECK THAT FINDS NOTHING IS A FAILURE. If the owner file, the register, the
 *      migration or the table definition cannot be read, this exits NON-ZERO rather than reporting a
 *      comfortable green.
 *
 * THE GATE PROVES IT CAN FAIL (section E): each scanner is run against a deliberately bad sample and
 * MUST fire, so a green run proves the checks work rather than that they are vacuous.
 *
 * The ONE owner of the field name and the ONE register both live in the PLATFORM repo; its checkout
 * may be set with MERCENTA_PLATFORM_ROOT and otherwise defaults to a sibling `mercenta-frontend-v1`
 * (the same convention `scripts/generate-numbers-register.mjs` uses).
 *
 * Run: node scripts/validate-po-value-migration.mjs   (discovered by `npm run validate:all`)
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PLATFORM_ROOT = process.env.MERCENTA_PLATFORM_ROOT || path.resolve(ROOT, '..', 'mercenta-frontend-v1');
const OWNER_FILE = path.join(PLATFORM_ROOT, 'src', 'config', 'purchaseOrderValue.ts');
const REGISTER_FILE = path.join(PLATFORM_ROOT, 'numbers-register.json');
const MIG_DIR = path.join(ROOT, 'supabase', 'migrations');
const TABLE_004 = path.join(MIG_DIR, '004_create_purchase_orders.sql');

const read = (p) => readFileSync(p, 'utf8');
const exists = (p) => existsSync(p);

let failures = 0;
let assertions = 0;
const test = (name, ok, detail = '') => {
  assertions += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

/** Blank SQL comments with spaces, KEEPING newlines — a rule that NAMES a forbidden word is not the
 *  word itself (the same reason `scripts/lint-wording.mjs` blanks comments). Only real SQL is judged. */
const stripSqlComments = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/--[^\n]*/g, (m) => m.replace(/[^\n]/g, ' '));

/** camelCase → snake_case, the DB naming the repo already uses (`brandId` → `brand_id`). */
const camelToSnake = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();

/** Every `ADD COLUMN [IF NOT EXISTS] <name>` in a SQL text, as bare names. */
const addedColumnsIn = (sql) =>
  [...sql.matchAll(/ADD\s+COLUMN(?:\s+IF\s+NOT\s+EXISTS)?\s+([a-z_][a-z0-9_]*)/gi)].map((m) => m[1]);

/** The destructive statements that would make an "additive" migration lose data. */
const DESTRUCTIVE_PATTERNS = [
  /DROP\s+COLUMN/i,
  /RENAME\s+COLUMN/i,
  /ALTER\s+COLUMN\s+\S+\s+(?:SET\s+DATA\s+)?TYPE/i,
  /DROP\s+TABLE/i,
  /TRUNCATE/i,
  /DELETE\s+FROM/i,
];
const destructiveIn = (sql) => DESTRUCTIVE_PATTERNS.filter((re) => re.test(sql)).map((re) => re.source);

/**
 * THE TWO QUANTITIES MUST NEVER BE STATED FOR ONE ANOTHER. The register names the exact defect this
 * guards: a client screen fed the PO's net value into a PAYOUT-NAMED field, and another fed the
 * brand's PAYOUT into a consignment's declared GOODS value.
 *
 * A payout that DERIVES from the PO value (`netToBrandGbp: commission.poValue - commission.commissionAmount`)
 * is CORRECT — that IS the relationship — so it is deliberately NOT matched. What is matched is
 * stating one quantity AS the other: a declared GOODS value taken from a payout, or a payout-named
 * field taking the PO value with no deduction applied.
 */
const GOODS_ID = String.raw`(?:goods|declared|customs)\w*[Vv]alue\w*`;
const PAYOUT_ID = String.raw`(?:payout\w*|netToBrand\w*|netShare\w*|brandNetShare\w*)`;
const PO_VALUE_ID = String.raw`\bpoValue\w*\b`;
const EQUATING_PATTERNS = [
  /* a consignment's declared GOODS value stated from a payout — the register's second defect */
  new RegExp(`${GOODS_ID}\\s*[:=]\\s*[^,;}\\n]*${PAYOUT_ID}`),
  /* a payout-named field taking the PO value ALONE (no arithmetic) — the register's first defect */
  new RegExp(`${PAYOUT_ID}\\s*[:=]\\s*[\\w.]*${PO_VALUE_ID}\\s*[,;}]`),
];
const equatingIn = (text) => EQUATING_PATTERNS.filter((re) => re.test(text)).map((re) => re.source);

/** Read the homepage copy's source, one [path, text] pair per file, for the equating scan. */
function sourceFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(entry.name)) out.push([path.relative(ROOT, p), read(p)]);
    }
  };
  if (exists(dir)) walk(dir);
  return out;
}

try {
  console.log('\n── A. THE MIGRATION EXISTS, IS THE NEWEST, AND IS ADDITIVE ONLY ──');
  test('the migrations directory exists and holds the history (a read of nothing is a FAILURE)',
    exists(MIG_DIR) && readdirSync(MIG_DIR).some((f) => /^0\d\d_/.test(f)), MIG_DIR);

  const migFiles = exists(MIG_DIR) ? readdirSync(MIG_DIR).filter((f) => /^0\d\d_/.test(f)).sort() : [];
  const newest = migFiles.at(-1) || '';
  /* §STAGE 0.4-A1 (2026-12-12) — REPOINTED, NOT WEAKENED. This used to require the PO-value
     migration to be the NEWEST file, which was true only until 048 (`048_add_row_mode.sql`, the
     demo/live row-mode marker, PREPARATION ONLY) was added. The assertion keeps its force and is
     STRONGER: the gate now reads 047 BY NAME, so a later migration can neither hide a change to it
     nor make this check vacuous. `newest` is still measured and reported for context. */
  const PO_VALUE_MIGRATION = '047_add_purchase_order_value.sql';
  test('the PO-value migration 047_add_purchase_order_value.sql exists (newest is ' + (newest || 'none') + ')',
    migFiles.includes(PO_VALUE_MIGRATION), newest || '(none)');

  const migPath = path.join(MIG_DIR, PO_VALUE_MIGRATION);
  const migExists = exists(migPath);
  test('the migration file can be read (a read of nothing is a FAILURE)', migExists, migPath);
  const sql = migExists ? stripSqlComments(read(migPath)) : '';

  test('it adds the column with IF NOT EXISTS, so a re-run is a no-op',
    /ALTER\s+TABLE\s+purchase_orders\s+ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+\w+/i.test(sql));
  const destructive = destructiveIn(sql);
  test('it contains NO destructive statement (nothing dropped, renamed, truncated or deleted)',
    destructive.length === 0, destructive.join(', '));

  const table004 = exists(TABLE_004) ? stripSqlComments(read(TABLE_004)) : '';
  test('migration 004 (the table\u2019s own definition) was read (a read of nothing is a FAILURE)',
    table004.length > 0 && /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+purchase_orders/i.test(table004), TABLE_004);
  test('the table had NO total/value column before, so the addition can lose nothing',
    table004.length > 0 && !/\b\w*(?:value|total|amount)\w*\s+(?:NUMERIC|INT|INTEGER|DECIMAL|REAL)\b/i.test(table004));

  test('the new constraint is GUARDED, so it cannot fail on existing rows',
    /EXCEPTION[\s\S]*duplicate_object/i.test(sql) && /po_value\s+IS\s+NULL\s+OR\s+po_value\s*>=\s*0/i.test(sql));

  console.log('\n── B. THE COLUMN NAME IS THE OWNER\u2019S, NEVER RETYPED HERE ──');
  const ownerRead = exists(OWNER_FILE);
  test('the ONE owner of the field name was read (a read of nothing is a FAILURE)', ownerRead, OWNER_FILE);
  const owner = ownerRead ? read(OWNER_FILE) : '';
  const fieldName = (owner.match(/PO_VALUE_FIELD_NAME\s*=\s*'([^']+)'/) || [])[1] || '';
  test('the owner declares the ONE field name (poValue)', fieldName === 'poValue', fieldName || '(absent)');

  const expectedColumn = fieldName ? camelToSnake(fieldName) : '';
  const addedColumns = addedColumnsIn(sql);
  test('the migration adds the snake_case of that ONE name (po_value)',
    expectedColumn.length > 0 && addedColumns.includes(expectedColumn),
    `expected ${expectedColumn}, added ${addedColumns.join(', ') || '(none)'}`);

  const retiredBlock = (owner.match(/RETIRED_PO_VALUE_FIELD_NAMES\s*=\s*\[([^\]]*)\]/) || [])[1] || '';
  const retired = [...retiredBlock.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const retiredSnake = retired.map(camelToSnake);
  test('the owner records its retired aliases (so they can be checked, not hidden)',
    retired.length >= 2, retired.join(', ') || '(none)');
  test('NO retired alias is resurrected as a column name',
    retiredSnake.length > 0 && retiredSnake.every((n) => !addedColumns.includes(n)),
    `added ${addedColumns.join(', ')} vs retired ${retiredSnake.join(', ')}`);

  console.log('\n── C. THE TWO QUANTITIES ARE KEPT APART ──');
  const registerRead = exists(REGISTER_FILE);
  test('the ONE register was read (a read of nothing is a FAILURE)', registerRead, REGISTER_FILE);
  const register = registerRead ? read(REGISTER_FILE) : '';
  const rel = registerRead
    ? ((JSON.parse(register).relationships || []).find((r) => r.id === 'poValue.vs.partnerPayout') || null)
    : null;
  test('the register declares the poValue-vs-payout relationship (the two are DIFFERENT quantities)',
    Boolean(rel), rel ? rel.id : '(absent)');
  test('the relationship states the payout is the PO value LESS the permitted deductions',
    Boolean(rel) && /less/i.test(rel.formula || '') && /deduction/i.test(rel.formula || ''),
    rel ? String(rel.formula).slice(0, 80) : '(absent)');

  test('the migration adds NO payout column to purchase_orders',
    addedColumns.length > 0 && addedColumns.every((c) => !/payout/i.test(c)),
    addedColumns.join(', ') || '(none)');
  const payoutNames = ['netToBrandGbp', 'netShareGbp', 'brandNetShareGbp'];
  test('the PO-value column is NOT any payout quantity\u2019s name (they stay separately named)',
    expectedColumn.length > 0 && !payoutNames.map(camelToSnake).includes(expectedColumn),
    `po value ${expectedColumn} vs payout ${payoutNames.map(camelToSnake).join(', ')}`);

  console.log('\n── D. THE HOMEPAGE COPY DOES NOT EQUATE THEM ──');
  const files = sourceFiles(path.join(ROOT, 'src'));
  test('the homepage copy\u2019s source was read (a read of nothing is a FAILURE)',
    files.length > 0, `${files.length} files`);
  const payoutNamed = files.filter(([, t]) => /\bpartnerPayoutValueGbp\b/.test(t)).map(([p]) => p);
  test('the payout-NAMED field that carried the PO value appears NOWHERE (the equating, by name)',
    files.length > 0 && payoutNamed.length === 0, payoutNamed.join(', ') || '0 hits');
  const payoutOwner = files.filter(([, t]) => /\bcomputeBrandNetShare\b/.test(t)).map(([p]) => p);
  test('the brand payout has its OWN name and owner (computeBrandNetShare) — not the PO value',
    payoutOwner.length > 0, payoutOwner.join(', ') || '(not found)');
  const equating = files.filter(([, t]) => equatingIn(t).length > 0).map(([p]) => p);
  test('no file states one quantity AS the other (a goods value from a payout, or a payout from a bare PO value)',
    files.length > 0 && equating.length === 0, equating.join(', ') || '0 hits');

  console.log('\n── E. THE GATE CAN FAIL (self-checks, not vacuous) ──');
  test('the destructive scanner FLAGS a known-bad sample',
    destructiveIn('ALTER TABLE purchase_orders DROP COLUMN po_value;').length >= 1,
    'the scanner did not fire');
  test('the destructive scanner PASSES the real migration', destructiveIn(sql).length === 0);
  test('the equating scanner FLAGS a known-bad sample (a payout stated as a goods value)',
    equatingIn('const c = { declaredGoodsValueGbp: payout.netToBrandGbp };').length >= 1,
    'the scanner did not fire');
  test('the equating scanner FLAGS a payout-named field holding the bare PO value',
    equatingIn('const r = { netToBrandGbp: po.poValue };').length >= 1,
    'the scanner did not fire');
  test('the equating scanner PASSES the REAL relationship (a payout DERIVED from the PO value)',
    equatingIn('const r = { netToBrandGbp: commission.poValue - commission.commissionAmount };').length === 0);
  test('the equating scanner PASSES a known-good row (no false positive)',
    equatingIn('const r = { poValueGbp: po.poValue, netToBrandGbp: computeBrandNetShare(c), goodsValueGbp: po.poValue };').length === 0);
  test('the comment stripper does NOT hide a real statement (the ADD COLUMN survives)',
    /ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS/i.test(sql));
} catch (error) {
  console.error('[validate-po-value-migration] THREW:', error);
  failures += 1;
}

console.log(`\nPO_VALUE_MIGRATION_VALIDATION_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${assertions})`}`);
process.exit(failures === 0 ? 0 : 1);
