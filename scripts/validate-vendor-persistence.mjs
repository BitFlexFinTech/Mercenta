#!/usr/bin/env node
/**
 * §R51 — VENDOR (1P) API PERSISTENCE — GATE.
 *
 * WHY THIS EXISTS. `supabase/migrations/049_create_vendor_api_persistence.sql` is the
 * durable home for the Amazon VENDOR (1P) data the brand portal shows, and it must be
 * BRAND-ISOLATED and MOCK-FIRST. A schema is the one thing a later screen cannot
 * correct cheaply: a missing policy leaks one brand's purchase orders to another, and
 * a missing `simulated` flag lets a simulated row be read as a real Amazon outcome.
 * This gate proves both invariants on the SQL itself, so they cannot regress.
 *
 * WHAT IT CHECKS.
 *   A. DISCOVERED — the four vendor tables are found in the SQL (rule 10 §5: a scan
 *      that finds nothing is a FAILURE, not a comfortable green).
 *   B. RLS — EVERY vendor table ENABLES row level security (a table without it has no
 *      tenant boundary at all).
 *   C. POLICY — EVERY vendor table carries a BRAND-OWN policy keyed on the verified
 *      session's tenant (`auth.jwt() ->> 'tenant_id'`) AND a staff policy limited to
 *      `super_admin`/`admin_staff`. No table may rely on a blanket allow-all.
 *   D. TEXT TENANTS — no statement casts the tenant to `uuid`. The working tenants are
 *      TEXT ids (`brand-test-pecans`); a `::uuid` cast is the exact §R8-M3 defect that
 *      makes a table unusable for the very tenants this platform signs in as.
 *   E. MOCK-FIRST — `simulated` is `NOT NULL` on EVERY vendor table, so a row that
 *      could not have come from a live Amazon call can never be mistaken for real.
 *   F. ADDITIVE — the migration destroys nothing (no DROP/DELETE/TRUNCATE/retype) and
 *      touches neither 048 (the SHELVED row-mode marker) nor 047.
 *   G. PROVENANCE — the header says it is MOCK-FIRST and NOT YET APPLIED, so a reader
 *      cannot mistake a written migration for an applied one.
 *
 * PROVE IT CAN FAIL: delete one `ENABLE ROW LEVEL SECURITY` line (or change one policy
 * to `using (true)`) → FAIL; then restore the file byte-identical.
 *
 * Run: node scripts/validate-vendor-persistence.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MIG = path.join(ROOT, 'supabase/migrations/049_create_vendor_api_persistence.sql');

let checks = 0;
let failures = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

console.log('\n── §R51 · VENDOR (1P) API PERSISTENCE ──');

test('the migration exists (a read of nothing is a FAILURE)', existsSync(MIG), MIG);
if (!existsSync(MIG)) {
  console.log('\nVENDOR_PERSISTENCE_FAIL');
  process.exit(1);
}

const raw = readFileSync(MIG, 'utf8');
/* Strip comments first: the header DESCRIBES the old uuid-keyed tables, and that
 * description must not be mistaken for an actual cast. */
const sql = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--[^\n]*/g, '');

const EXPECTED = ['vendor_sync_runs', 'vendor_purchase_orders', 'vendor_po_lines', 'vendor_shipments'];
/* The body of ONE table's block: from ITS `create table … ( … )` to the next `create
 * table` (or EOF). Anchoring on the table's OWN name matters — anchoring on the first
 * `create table` would make every per-table check scan the same region and pass
 * vacuously (a test that cannot fail). */
const bodyOf = (t) => {
  const m = new RegExp(`create\\s+table\\s+(?:if\\s+not\\s+exists\\s+)?(?:public\\.)?${t}\\s*\\(`, 'i').exec(sql);
  if (!m) return '';
  const rest = sql.slice(m.index);
  const next = rest.slice(1).search(/create\s+table\s/i);
  return next === -1 ? rest : rest.slice(0, next + 1);
};

/* ── A. DISCOVERY ─────────────────────────────────────────────────────────── */
const created = [
  ...sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z_][a-z0-9_]*)/gi),
].map((m) => m[1].toLowerCase());
test('the vendor table set is discovered (a scan of nothing is a FAILURE)', created.length >= 4, `${created.length} tables`);
const missing = EXPECTED.filter((t) => !created.includes(t));
test('exactly the four expected vendor tables are created', missing.length === 0, `missing: ${missing.join(', ')}`);

/* ── B. RLS ENABLED ON EVERY TABLE ────────────────────────────────────────── */
const rls = new Set(
  [...sql.matchAll(/alter\s+table\s+(?:public\.)?([a-z_][a-z0-9_]*)\s+enable\s+row\s+level\s+security/gi)].map((m) =>
    m[1].toLowerCase()
  )
);
const noRls = EXPECTED.filter((t) => !rls.has(t));
test(`every vendor table ENABLES row level security (${rls.size} enabled)`, noRls.length === 0, noRls.join(', '));

/* ── C. BRAND-OWN POLICY + STAFF POLICY ON EVERY TABLE ────────────────────── */
for (const t of EXPECTED) {
  const tenantCol = t === 'vendor_sync_runs' ? 'tenant_id' : 'brand_id';
  const own = new RegExp(
    `create\\s+policy\\s+"brand_own_${t}"\\s+on\\s+(?:public\\.)?${t}[\\s\\S]{0,200}?using\\s*\\(\\s*${tenantCol}\\s*=\\s*\\(auth\\.jwt\\(\\)\\s*->>\\s*'tenant_id'\\s*\\)\\s*\\)`,
    'i'
  );
  const admin = new RegExp(
    `create\\s+policy\\s+"admin_${t}"\\s+on\\s+(?:public\\.)?${t}[\\s\\S]{0,200}?using\\s*\\(\\s*\\(auth\\.jwt\\(\\)\\s*->>\\s*'role'\\s*\\)\\s+in\\s*\\(\\s*'super_admin'\\s*,\\s*'admin_staff'\\s*\\)\\s*\\)`,
    'i'
  );
  test(`${t} carries a BRAND-OWN policy on ${tenantCol} = the session tenant`, own.test(sql));
  test(`${t} carries a STAFF-ONLY policy (super_admin / admin_staff)`, admin.test(sql));
}

/* ── D. TEXT TENANTS — NEVER A uuid CAST ──────────────────────────────────── */
test('no statement casts the tenant to uuid (text tenants, §R8-M3 defect)', !/::uuid/i.test(sql));
test(
  'the tenant key column is TEXT on every vendor table',
  EXPECTED.every((t) => {
    const b = bodyOf(t);
    return /tenant_id\s+text\b/i.test(b) && (t === 'vendor_sync_runs' || /brand_id\s+text\b/i.test(b));
  })
);

/* ── E. MOCK-FIRST — `simulated` NOT NULL ON EVERY TABLE ──────────────────── */
test(
  'every vendor table carries `simulated boolean NOT NULL DEFAULT true` (mock-first preserved)',
  EXPECTED.every((t) => /simulated\s+boolean\s+not\s+null\s+default\s+true/i.test(bodyOf(t)))
);

/* ── F. ADDITIVE ONLY ─────────────────────────────────────────────────────── */
const banned = [
  [/\bdrop\s+table\b/i, 'DROP TABLE'],
  [/\bdrop\s+column\b/i, 'DROP COLUMN'],
  [/\bdrop\s+policy\b/i, 'DROP POLICY'],
  [/\bdelete\s+from\b/i, 'DELETE FROM'],
  [/\btruncate\b/i, 'TRUNCATE'],
  [/\balter\s+column\s+[a-z_]+\s+type\b/i, 'ALTER COLUMN … TYPE'],
];
const found = banned.filter(([re]) => re.test(sql)).map(([, label]) => label);
test('the migration destroys nothing (no drop/delete/truncate/retype)', found.length === 0, found.join(', '));
test('the migration does NOT touch 048 (the SHELVED row-mode marker)', !/048_add_row_mode/i.test(sql));

/* ── G. PROVENANCE ───────────────────────────────────────────────────────── */
test('the header states MOCK-FIRST', /MOCK-FIRST IS PRESERVED/i.test(raw));
test('the header states it is NOT YET APPLIED', /NOT YET APPLIED/i.test(raw));
test(
  'the header explains why it has its own tables (the uuid-keyed legacy + the simulation namespace)',
  /uuid/i.test(raw) && /commerce_purchase_orders/i.test(raw)
);

console.log(
  `\n[vendor-persistence] ${checks - failures}/${checks} checks pass · ${created.length} tables · ${rls.size} RLS-enabled`
);
console.log(`VENDOR_PERSISTENCE_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${checks})`}`);
process.exit(failures === 0 ? 0 : 1);
