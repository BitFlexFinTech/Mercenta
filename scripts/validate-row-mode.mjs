#!/usr/bin/env node
/**
 * §STAGE 0.4-A1 — GATE: EVERY TABLE HAS A DECIDED DATA MODE, AND THE MARKER MIGRATION IS ADDITIVE.
 *
 * WHY THIS EXISTS. `demo.mercenta.co.uk` and `app.mercenta.co.uk` are ONE build on ONE Supabase
 * project, so they share ONE database: a demonstration write could land in the rows the live site
 * reads (docs/TENANT_SECURITY_AUDIT.md §1.2). The owner chose Option A (2026-12-12) — a `mode`
 * marker on the state tables — and rejected a second Supabase project. This gate protects that
 * decision, and it exists BEFORE the marker is applied because the migration alone proves nothing:
 * a table could be silently forgotten, or the migration could be non-additive.
 *
 * WHAT IT CHECKS.
 *   A. DISCOVERED — every table the migrations CREATE is either MARKED by 048 or EXCLUDED by name in
 *      this gate WITH A REASON. A newly added table that nobody classified FAILS. (This is the
 *      invariant that stops the next table silently escaping the separation.)
 *   B. 048 MARKS each included table correctly: `ADD COLUMN IF NOT EXISTS mode … NOT NULL
 *      DEFAULT 'demo'` (the fail-closed default), a GUARDED CHECK admitting only 'demo'/'live', and an
 *      index — so the marker is usable and a bad value cannot be written.
 *   C. 048 IS ADDITIVE — no `DROP COLUMN`, no column retype, no `DROP TABLE`, no `DELETE FROM`, no
 *      `TRUNCATE`, no `DROP POLICY`. A separation that destroys data is not a separation.
 *   D. 048 DECLARES ITSELF PREPARATION-ONLY and names the remaining batches (A2–A5), so it cannot be
 *      applied by a reader who believes the work is finished.
 *   E. RULE 10 §5 — a check that finds NOTHING is a FAILURE: the discovery must return a real table
 *      set, or this exits non-zero rather than reporting a comfortable green.
 *
 * PROVE IT CAN FAIL: remove one table's `ALTER TABLE` block from 048 (or add a table to the
 * exclusions without a reason) → FAIL; then restore the file byte-identical.
 *
 * Run: node scripts/validate-row-mode.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MIG_DIR = path.join(ROOT, 'supabase/migrations');
const MARKER = path.join(MIG_DIR, '048_add_row_mode.sql');

let failures = 0;
let checks = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

/**
 * THE EXCLUSIONS — the tables that are ONE shared instance serving BOTH addresses, so a per-copy
 * marker would be wrong. Each MUST carry a reason; an unexplained exclusion is a FAILURE.
 */
const EXCLUDED = new Map([
  ['homepage_content', "the public marketing site's content — one shared instance"],
  ['platform_admin_state', 'the Super-Admin switch/config store — one shared instance'],
  ['integration_connections', 'credential records — shared infrastructure'],
  ['xero_connections', 'the Xero OAuth token store — shared infrastructure (the demo SIMULATES Xero)'],
]);

/**
 * THE OUT-OF-MARKER-SCOPE TABLES — a DISTINCT second category, NOT a second "shared
 * instance" entry. These are per-TENANT tables whose rows are already isolated by row
 * level security (`brand_id`/`tenant_id` = the signed-in brand), so a per-copy `mode`
 * column would be meaningless: they are not one shared instance, and they are not rows a
 * demonstration and the live site both read. Each MUST carry a reason; an unexplained
 * one is a FAILURE, exactly as for EXCLUDED.
 *
 * §SHELVED (owner decision, 2026-12-12): the row-mode marker route itself was shelved —
 * `app` got its OWN Supabase project instead — so NO new table is marked by 048. The
 * invariant this gate protects therefore survives in its general form: EVERY table the
 * migrations create must still be CLASSIFIED (marked, excluded, or listed here), so a
 * table can never silently escape the audit.
 */
const OUT_OF_MARKER_SCOPE = new Map([
  ['vendor_sync_runs', '§R51 — per-tenant sync-run log (RLS: tenant_id = the session tenant), app project; not a shared instance'],
  ['vendor_purchase_orders', '§R51 — per-tenant Amazon vendor PO (RLS: brand_id = the session tenant); not a shared instance'],
  ['vendor_po_lines', '§R51 — per-tenant Amazon vendor PO line (RLS: brand_id = the session tenant); not a shared instance'],
  ['vendor_shipments', '§R51 — per-tenant vendor shipment / ASN (RLS: brand_id = the session tenant); not a shared instance'],
]);

console.log('\n── §STAGE 0.4-A1 · THE ROW MODE MARKER ──');

test('the marker migration exists (a read of nothing is a FAILURE)', existsSync(MARKER), MARKER);
if (!existsSync(MARKER)) { console.log('\nROW_MODE_FAIL'); process.exit(1); }
const sql = readFileSync(MARKER, 'utf8');

/* ── A. DISCOVERY: every table the migrations create ───────────────────────── */
const created = new Set();
for (const f of readdirSync(MIG_DIR).filter((n) => n.endsWith('.sql'))) {
  const body = readFileSync(path.join(MIG_DIR, f), 'utf8');
  for (const m of body.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z_][a-z0-9_]*)/gi)) {
    created.add(m[1].toLowerCase());
  }
}
test('the table discovery is NOT vacuous (rule 10 §5)', created.size >= 30, `${created.size} tables found`);

const marked = new Set(
  [...sql.matchAll(/alter\s+table\s+(?:public\.)?([a-z_][a-z0-9_]*)\s+add\s+column\s+if\s+not\s+exists\s+mode\b/gi)]
    .map((m) => m[1].toLowerCase())
);

const unclassified = [...created]
  .filter((t) => !marked.has(t) && !EXCLUDED.has(t) && !OUT_OF_MARKER_SCOPE.has(t))
  .sort();
test(
  'every table the migrations create is MARKED by 048, EXCLUDED, or OUT-OF-MARKER-SCOPE with a reason',
  unclassified.length === 0,
  unclassified.length ? `unclassified: ${unclassified.join(', ')}` : ''
);
const excludedNoReason = [...EXCLUDED].filter(([, r]) => !r || r.trim().length < 8).map(([t]) => t);
test('every exclusion carries a real reason', excludedNoReason.length === 0, excludedNoReason.join(', '));
const outOfScopeNoReason = [...OUT_OF_MARKER_SCOPE].filter(([, r]) => !r || r.trim().length < 8).map(([t]) => t);
test('every out-of-marker-scope entry carries a real reason', outOfScopeNoReason.length === 0, outOfScopeNoReason.join(', '));
const markedButExcluded = [...marked].filter((t) => EXCLUDED.has(t) || OUT_OF_MARKER_SCOPE.has(t));
test('no excluded / out-of-scope table is also marked', markedButExcluded.length === 0, markedButExcluded.join(', '));

/* ── B. EACH MARKED TABLE IS MARKED CORRECTLY ──────────────────────────────── */
const perTable = (t) => {
  const col = new RegExp(
    `alter\\s+table\\s+(?:public\\.)?${t}\\s+add\\s+column\\s+if\\s+not\\s+exists\\s+mode\\s+text\\s+not\\s+null\\s+default\\s+'demo'\\s*;`,
    'i'
  );
  const check = new RegExp(
    `alter\\s+table\\s+(?:public\\.)?${t}\\s+add\\s+constraint\\s+${t}_mode_check\\s+check\\s*\\(\\s*mode\\s+in\\s*\\(\\s*'demo'\\s*,\\s*'live'\\s*\\)\\s*\\)`,
    'i'
  );
  const guard = new RegExp(`alter\\s+table\\s+(?:public\\.)?${t}\\s+drop\\s+constraint\\s+if\\s+exists\\s+${t}_mode_check`, 'i');
  const idx = new RegExp(`create\\s+index\\s+if\\s+not\\s+exists\\s+idx_${t}_mode\\s+on\\s+(?:public\\.)?${t}\\s*\\(\\s*mode\\s*\\)`, 'i');
  return { col: col.test(sql), check: check.test(sql), guard: guard.test(sql), idx: idx.test(sql) };
};
const badCol = [...marked].filter((t) => !perTable(t).col);
const badCheck = [...marked].filter((t) => !perTable(t).check);
const badGuard = [...marked].filter((t) => !perTable(t).guard);
const badIdx = [...marked].filter((t) => !perTable(t).idx);
test(`every marked table adds the column with the fail-closed DEFAULT 'demo' (${marked.size} tables)`, badCol.length === 0, badCol.join(', '));
test('every marked table has the GUARDED CHECK admitting only demo/live', badCheck.length === 0, badCheck.join(', '));
test('every CHECK is guarded with DROP CONSTRAINT IF EXISTS (a re-run is a no-op)', badGuard.length === 0, badGuard.join(', '));
test('every marked table has a mode index', badIdx.length === 0, badIdx.join(', '));

/* ── C. THE MIGRATION IS ADDITIVE ──────────────────────────────────────────── */
const banned = [
  [/\bdrop\s+column\b/i, 'DROP COLUMN'],
  [/\bdrop\s+table\b/i, 'DROP TABLE'],
  [/\bdelete\s+from\b/i, 'DELETE FROM'],
  [/\btruncate\b/i, 'TRUNCATE'],
  [/\bdrop\s+policy\b/i, 'DROP POLICY'],
  [/\balter\s+column\s+[a-z_]+\s+type\b/i, 'ALTER COLUMN … TYPE'],
];
const found = banned.filter(([re]) => re.test(sql)).map(([, label]) => label);
test('the migration destroys nothing (no drop/delete/truncate/retype)', found.length === 0, found.join(', '));

/* ── D. IT DECLARES ITSELF PREPARATION-ONLY ────────────────────────────────── */
test('048 states it is PREPARATION ONLY / NOT APPLIED', /PREPARATION ONLY/i.test(sql) && /NOT APPLIED/i.test(sql));
test('048 names the remaining batches A2 to A5', /0\.4-A2/.test(sql) && /0\.4-A5/.test(sql));

/* ── E. THE AUDIT EXCEPTION IS WRITTEN DOWN ────────────────────────────────── */
test('048 records that audit reads are NEVER filtered by mode', /never\s+filtered\s+by\s+mode/i.test(sql));

console.log(
  `\n[row-mode] ${checks - failures}/${checks} checks pass · ${marked.size} tables marked · ${EXCLUDED.size} excluded · ${OUT_OF_MARKER_SCOPE.size} out-of-marker-scope · ${created.size} tables discovered`
);
console.log(`ROW_MODE_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${checks})`}`);
process.exit(failures === 0 ? 0 : 1);

