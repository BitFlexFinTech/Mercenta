#!/usr/bin/env node
/**
 * §STAGE 4 GATE (2026-12-08) — `validate-domain-allowlist`.
 *
 * THE DEFECT THIS EXISTS FOR. `platform-domain` (the Stage 3 read seam: no browser reads a platform
 * table directly) holds an `ALLOWED_TABLES` allowlist. The platform's read seam asks it for a table
 * on every visit. If the client asks for a table that EXISTS but is NOT on the allowlist, the
 * function correctly refuses (403 `DOMAIN_TABLE_NOT_ALLOWED`) and the screen **silently falls back to
 * seed data — forever**, while every source-level check stays green. That is exactly what happened to
 * `shipments`: real table (`006_create_shipments.sql`, brand-scoped), absent from the allowlist, so
 * every shipments read was refused and seeded. The Stage 4 deployed click-through found it only
 * because it asserts ZERO failed requests.
 *
 * WHY A GATE AND NOT A ONE-LINE FIX. Fixing the instance leaves the class: the next table added to
 * the client seam would drift the same way and fail the same silent way. This gate compares the two
 * owners and fails on ANY such table.
 *
 * THE OWNERS IT READS (never a hand-typed list):
 *   · WHICH TABLES EXIST      → `supabase/migrations/*.sql` (`CREATE TABLE` statements)
 *   · WHAT THE CLIENT ASKS FOR → the platform repo's `src/data/api.ts` read seam
 *                                (`queryOrSeed` / `paginatedQueryOrSeed` / `readDomainTable`)
 *   · WHAT IS ALLOWED          → `supabase/functions/platform-domain/index.ts` → `ALLOWED_TABLES`
 *
 * A table the client asks for that does NOT exist in the migrations is NOT a failure — refusing it is
 * correct. It is REPORTED, so the noise is visible rather than mysterious.
 *
 * FAILS LOUDLY if any of the three owners cannot be found: a check that finds nothing is a FAILURE,
 * not a pass.
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => p.replace(ROOT + '/', '');

/* The platform repo is a SIBLING of this one. It holds the client seam this function serves. */
const PLATFORM = resolve(ROOT, '..', 'mercenta-frontend-v1');
const CLIENT = resolve(PLATFORM, 'src/data/api.ts');
const FUNCTION = resolve(ROOT, 'supabase/functions/platform-domain/index.ts');
const MIGRATIONS = resolve(ROOT, 'supabase/migrations');

let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`  ${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) fail += 1;
};

console.log('DOMAIN-ALLOWLIST GATE\n');

/* ── OWNER 1 — WHICH TABLES EXIST (the migrations) ──────────────────────────────────────────── */
const migrationFiles = existsSync(MIGRATIONS)
  ? readdirSync(MIGRATIONS)
      .filter((f) => f.endsWith('.sql'))
      .map((f) => join(MIGRATIONS, f))
      .sort()
  : [];

const existingTables = new Set();
for (const file of migrationFiles) {
  const sql = readFileSync(file, 'utf8');
  for (const m of sql.matchAll(/create\s+table(?:\s+if\s+not\s+exists)?\s+(?:public\.)?([a-z_][a-z0-9_]*)/gi)) {
    existingTables.add(m[1].toLowerCase());
  }
}

/* ── OWNER 2 — WHAT THE CLIENT ASKS FOR (the platform's read seam) ──────────────────────────── */
const clientSrc = existsSync(CLIENT) ? readFileSync(CLIENT, 'utf8') : '';
const askedFor = new Set();
for (const m of clientSrc.matchAll(
  /\b(?:queryOrSeed|paginatedQueryOrSeed|readDomainTable)\s*(?:<[^>]*>)?\s*\(\s*['"`]([a-z_][a-z0-9_]*)['"`]/g
)) {
  askedFor.add(m[1].toLowerCase());
}

/* ── OWNER 3 — WHAT IS ALLOWED (the function) ───────────────────────────────────────────────── */
const fnSrc = existsSync(FUNCTION) ? readFileSync(FUNCTION, 'utf8') : '';
const allowedBlock = fnSrc.match(/const\s+ALLOWED_TABLES\s*:\s*Record<[^>]*>\s*=\s*\{([\s\S]*?)\n\};/);
const allowed = new Set();
if (allowedBlock) {
  for (const m of allowedBlock[1].matchAll(/^\s*([a-z_][a-z0-9_]*)\s*:/gm)) allowed.add(m[1].toLowerCase());
}

/* ── DISCOVERY MUST NOT COME BACK EMPTY ─────────────────────────────────────────────────────── */
check('discovery found the migration files', migrationFiles.length > 0, `${migrationFiles.length} .sql`);
check('discovery found existing tables', existingTables.size > 0, `${existingTables.size} tables`);
check('discovery found the client read seam', askedFor.size > 0, `${rel(CLIENT)} — ${askedFor.size} tables asked for`);
check('discovery found the allowlist', allowed.size > 0, `${rel(FUNCTION)} — ${allowed.size} tables allowed`);

/* ── THE CLASS CHECK: every asked-for table that EXISTS must be allowed ─────────────────────── */
const missing = [...askedFor].filter((t) => existingTables.has(t) && !allowed.has(t)).sort();
const nonExistent = [...askedFor].filter((t) => !existingTables.has(t)).sort();

check(
  'every table the read seam asks for that EXISTS is on the allowlist',
  missing.length === 0,
  missing.length
    ? `MISSING → ${missing.join(', ')} (each 403s and SILENTLY falls back to seed)`
    : 'no drift'
);

console.log(
  `  · asked for but NOT a real table (the 403 refusal is CORRECT, reported so the noise is visible): ${
    nonExistent.join(', ') || '(none)'
  }`
);
console.log(`  · allowlist covers ${allowed.size} table(s); the seam asks for ${askedFor.size}`);

console.log(`\nDOMAIN_ALLOWLIST: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
