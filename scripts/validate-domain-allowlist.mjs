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
 *                              AND the platform repo's domain-persistence port
 *                                (`src/data/domainRepository.ts` → `DOMAIN_TABLES`)
 *   · WHAT IS ALLOWED          → `supabase/functions/platform-domain/index.ts` → `ALLOWED_TABLES`
 *   · WHAT MAY BE WRITTEN      → the same file → `WRITE_TABLES`, which must EQUAL the port's
 *                                `DOMAIN_TABLES` — checked in BOTH directions, so neither list drifts
 *
 * §STAGE 5 (2026-12-08) — WHY THE PORT WAS ADDED AS AN OWNER. This gate only scanned `api.ts`
 * STRING LITERALS, so it could not see the port's tables at all: `domainRepository.select()` and
 * `.upsert()` pass a VARIABLE. The four `commerce_*` tables were therefore missing from the allowlist
 * — real tables (`023_create_commerce_persistence.sql`), asked for on every visit, refused 403 and
 * SILENTLY seeded — and this gate stayed GREEN while that happened. Reading the port's `DOMAIN_TABLES`
 * closes the hole for the whole class, not just for the instance.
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

/**
 * §STAGE 5 DEFECT FIX (2026-12-08) — STRIP COMMENTS BEFORE PARSING.
 *
 * This gate parsed the function's `ALLOWED_TABLES` block as raw text, and a COMMENT LINE inside it
 * began `scoped: \`idx_shipments_brand_id …\`` (the note added with the `shipments` fix). The key
 * pattern therefore read `scoped` as a TABLE NAME and added it to the allowed set — a false entry that
 * made every count this gate printed slightly wrong. Parsing code, never prose, removes the whole
 * class of false entry (and the mirror-image risk of a comment hiding a real one).
 */
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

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

/* ── OWNER 2b — WHAT THE DOMAIN PERSISTENCE PORT ASKS FOR (§STAGE 5) ────────────────────────── */
/* `domainRepository.ts` passes a VARIABLE to the read/write seam, so the literal scan above cannot
   see its tables. Its `DOMAIN_TABLES` map is their owner. */
const PORT = resolve(PLATFORM, 'src/data/domainRepository.ts');
const portSrc = stripComments(existsSync(PORT) ? readFileSync(PORT, 'utf8') : '');
const portBlock = portSrc.match(/export\s+const\s+DOMAIN_TABLES\s*=\s*\{([\s\S]*?)\n\}\s*as\s+const/);
const portTables = new Set();
if (portBlock) {
  for (const m of portBlock[1].matchAll(/^\s*[A-Za-z_][A-Za-z0-9_]*\s*:\s*'([a-z_][a-z0-9_]*)'/gm)) {
    portTables.add(m[1].toLowerCase());
    askedFor.add(m[1].toLowerCase());
  }
}

/* ── OWNER 3 — WHAT IS ALLOWED (the function) ───────────────────────────────────────────────── */
const fnSrc = stripComments(existsSync(FUNCTION) ? readFileSync(FUNCTION, 'utf8') : '');
const allowedBlock = fnSrc.match(/const\s+ALLOWED_TABLES\s*:\s*Record<[^>]*>\s*=\s*\{([\s\S]*?)\n\};/);
const allowed = new Set();
if (allowedBlock) {
  for (const m of allowedBlock[1].matchAll(/^\s*([a-z_][a-z0-9_]*)\s*:/gm)) allowed.add(m[1].toLowerCase());
}

/* ── OWNER 3b — WHAT MAY BE WRITTEN (the function, §STAGE 5) ────────────────────────────────── */
const writeBlock = fnSrc.match(/const\s+WRITE_TABLES\s*=\s*new\s+Set<string>\(\[([\s\S]*?)\n\]\);/);
const writable = new Set();
if (writeBlock) {
  for (const m of writeBlock[1].matchAll(/'([a-z_][a-z0-9_]*)'/g)) writable.add(m[1].toLowerCase());
}

/* ── DISCOVERY MUST NOT COME BACK EMPTY ─────────────────────────────────────────────────────── */
check('discovery found the migration files', migrationFiles.length > 0, `${migrationFiles.length} .sql`);
check('discovery found existing tables', existingTables.size > 0, `${existingTables.size} tables`);
check('discovery found the client read seam', askedFor.size > 0, `${rel(CLIENT)} — ${askedFor.size} tables asked for`);
check('discovery found the allowlist', allowed.size > 0, `${rel(FUNCTION)} — ${allowed.size} tables allowed`);
check('discovery found the domain persistence port', portTables.size > 0, `${rel(PORT)} — ${portTables.size} domain tables`);
check('discovery found the writable set', writable.size > 0, `${rel(FUNCTION)} — ${writable.size} tables writable`);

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

/* ── THE PERSISTENCE SURFACE MUST EXIST: every table the PORT writes is created by a migration ── */
/* The class check above catches "the client asks for a table the allowlist omits". This catches the
   other half: "the port persists to a table no migration creates". (Other allowlist entries that no
   migration creates — `ad_campaigns` and friends — are PRE-EXISTING and are already reported as known
   noise by the block below, so this check is scoped to the tables the persistence port depends on.) */
const notCreated = [...portTables].filter((t) => !existingTables.has(t)).sort();
check(
  'every table the persistence port writes is created by a migration',
  notCreated.length === 0,
  notCreated.length ? `NO MIGRATION CREATES → ${notCreated.join(', ')}` : 'no drift'
);

/* ── §STAGE 5 — THE WRITE PIN: the function's WRITE_TABLES must EQUAL the port's DOMAIN_TABLES ─── */
/* Checked in BOTH directions, so the write surface can neither be narrower than the port (which would
   refuse a legitimate write) nor wider (which would make this function a general-purpose writer of
   tables the port does not own). */
const notWritable = [...portTables].filter((t) => !writable.has(t)).sort();
const notInPort = [...writable].filter((t) => !portTables.has(t)).sort();
check(
  'every table the port persists is declared WRITABLE by the function',
  notWritable.length === 0,
  notWritable.length ? `NOT WRITABLE → ${notWritable.join(', ')} (each write is refused 403)` : 'no drift'
);
check(
  'the function writes ONLY the tables the port persists',
  notInPort.length === 0,
  notInPort.length ? `UNEXPECTED → ${notInPort.join(', ')} (a wider write surface than the port)` : 'no drift'
);

console.log(
  `  · asked for but NOT a real table (the 403 refusal is CORRECT, reported so the noise is visible): ${
    nonExistent.join(', ') || '(none)'
  }`
);
console.log(
  `  · allowlist covers ${allowed.size} table(s); the seam asks for ${askedFor.size} (of which ${portTables.size} come from the domain port)`
);
console.log(`  · the function may WRITE ${writable.size} table(s) — pinned to the port's own tables above`);

console.log(`\nDOMAIN_ALLOWLIST: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
