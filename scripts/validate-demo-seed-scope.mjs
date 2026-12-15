#!/usr/bin/env node
/**
 * §DEMO-SEED SCOPE — A GATE THAT FAILS WHEN DEMO DATA IS SHIPPED AS A MIGRATION.
 *
 * WHY THIS EXISTS. The owner reported it (2026-12-15):
 *
 *   "there is demo data leaking into the app.mercenta.co.uk platform. this is unacceptable."
 *
 * The cause was structural, not a slip: the demonstration dataset was a MIGRATION
 * (`supabase/migrations/016_seed_demo_data.sql`). A migration is applied to EVERY project built from
 * this repository — including the LIVE project that `app.mercenta.co.uk` reads — so 11 fake brands
 * and 22 fake purchase orders appeared to a real user as if they were their own data. Every existing
 * gate missed it, because they all checked the CODE (does it serve a seed in live mode?) and none
 * checked what the DATABASE was seeded with.
 *
 * WHAT IT PROVES.
 *   1. NO migration inserts demo business rows. The demonstration data lives in
 *      `supabase/demo-seed/` and is applied only to the demonstration project.
 *   2. The demonstration seed STILL EXISTS and still contains the demo brands — so a future session
 *      cannot "fix" this by quietly deleting the demonstration data.
 *   3. The runner that applies it exists and REFUSES the live project by name.
 *
 * A CHECK THAT FINDS NOTHING IS A FAILURE (rule 10 §5): if the demo-seed directory is missing or
 * empty, this FAILS rather than reporting a comfortable green.
 *
 * The check is by CONTENT, not by filename, so renaming a file cannot slip past it. CONFIG seeds
 * (platform appearance, DHL commission, footer badges) are NOT demo business data and stay allowed —
 * this gate names the demo business tables explicitly.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MIGRATIONS_DIR = join(ROOT, 'supabase', 'migrations');
const DEMO_SEED_DIR = join(ROOT, 'supabase', 'demo-seed');
const DEMO_SEED_RUNNER = join(ROOT, 'scripts', 'seed-demo-project.sh');
const LIVE_REF = 'gqzhgngicjzeeggmvijf';

let failures = 0;
const fail = (m) => {
  failures++;
  console.log('  \u2717 ' + m);
};
const pass = (m) => console.log('  \u2713 ' + m);

console.log('DEMO-SEED SCOPE — demo data must never be shipped as a migration\n');

/* The tables a real user would see as THEIR OWN business data. A demo row here is a demo row in
   production. (Config/admin state is deliberately NOT in this list.) */
const DEMO_BUSINESS_TABLES = [
  'brands',
  'products',
  'purchase_orders',
  'purchase_order_lines',
  'shipments',
  'shipment_cartons',
  'contracts',
  'compliance_docs',
  'messages',
  'deductions',
  'billing_invoices',
  'catalog_submissions',
];

const insertRe = (table) => new RegExp('INSERT\\s+INTO\\s+(?:public\\.)?' + table + '\\s*[\\(\\s]', 'i');

/** Strip SQL comments so rule text that NAMES a table is not mistaken for an insert. */
function stripSqlComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

/**
 * Strip DOLLAR-QUOTED bodies (`$$ … $$` / `$tag$ … $tag$`). A `create function … as $$ … $$` body
 * legitimately contains `insert into public.products …` as APPLICATION LOGIC (migration 024's
 * `import_catalog_batch` does exactly that) — that is not a seed and must not be flagged. A SEED is a
 * top-level statement, which is what remains after the bodies are removed.
 */
function stripDollarBodies(src) {
  return src.replace(/\$([A-Za-z_]*)\$[\s\S]*?\$\1\$/g, ' ');
}

/** The text a SEED check should read: no comments, no function bodies. */
const seedScanText = (src) => stripSqlComments(stripDollarBodies(src));

/* ── 1. NO MIGRATION INSERTS DEMO BUSINESS ROWS ─────────────────────────────── */
console.log('1. NO MIGRATION INSERTS DEMO BUSINESS ROWS');
if (!existsSync(MIGRATIONS_DIR)) {
  fail('supabase/migrations/ does not exist — a check that finds nothing is a FAILURE, not a pass');
} else {
  const migrationFiles = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql'));
  if (migrationFiles.length === 0) {
    fail('no migration files found — a check that finds nothing is a FAILURE, not a pass');
  }
  let offenders = 0;
  for (const file of migrationFiles) {
    const sql = seedScanText(readFileSync(join(MIGRATIONS_DIR, file), 'utf8'));
    for (const table of DEMO_BUSINESS_TABLES) {
      if (insertRe(table).test(sql)) {
        offenders++;
        fail(
          `supabase/migrations/${file} INSERTS demo business rows into \`${table}\` — a migration ` +
            'reaches EVERY project, so this leaks sample data into the LIVE platform. Demonstration ' +
            'data belongs in supabase/demo-seed/ (applied by scripts/seed-demo-project.sh).'
        );
      }
    }
  }
  if (offenders === 0) {
    pass(`none of ${migrationFiles.length} migrations insert demo business rows`);
  }
}

/* ── 2. THE DEMONSTRATION SEED STILL EXISTS, WITH THE DEMO BRANDS ───────────── */
console.log('2. THE DEMONSTRATION SEED STILL EXISTS');
if (!existsSync(DEMO_SEED_DIR)) {
  fail('supabase/demo-seed/ does not exist — the demonstration data has been deleted, not relocated');
} else {
  const seedFiles = readdirSync(DEMO_SEED_DIR).filter((f) => f.endsWith('.sql'));
  if (seedFiles.length === 0) {
    fail('supabase/demo-seed/ holds no .sql seed — the demonstration data is gone');
  } else {
    pass(`supabase/demo-seed/ holds ${seedFiles.length} seed file(s)`);
    const brandsSeed = seedFiles.find((f) => insertRe('brands').test(stripSqlComments(readFileSync(join(DEMO_SEED_DIR, f), 'utf8'))));
    if (!brandsSeed) {
      fail('the demonstration seed no longer inserts demo brands — the demo dataset was deleted');
    } else {
      pass(`the demonstration seed still inserts demo brands (${brandsSeed})`);
    }
  }
}

/* ── 3. THE RUNNER REFUSES THE LIVE PROJECT BY NAME ─────────────────────────── */
console.log('3. THE DEMO-SEED RUNNER REFUSES THE LIVE PROJECT');
if (!existsSync(DEMO_SEED_RUNNER)) {
  fail('scripts/seed-demo-project.sh is missing — nothing applies the demonstration seed safely');
} else {
  const runner = readFileSync(DEMO_SEED_RUNNER, 'utf8');
  if (!runner.includes(LIVE_REF)) {
    fail(`the runner does not name the LIVE project (${LIVE_REF}) — it cannot refuse it`);
  } else {
    pass('the runner names the LIVE project and refuses it');
  }
  if (!/REFUSING/.test(runner)) {
    fail('the runner has no refusal path');
  } else {
    pass('the runner has an explicit refusal path');
  }
}

/* ── 4. THE LIVE-PATH GUARD REFUSES THE DEMO FIXTURES ───────────────────────── */
console.log('4. THE LIVE-PATH GUARD REFUSES THE DEMO FIXTURES');
const GUARD = join(ROOT, 'scripts', 'apply-app-migration.sh');
if (!existsSync(GUARD)) {
  fail('scripts/apply-app-migration.sh is missing — the LIVE path has no demo-data guard');
} else {
  const guard = readFileSync(GUARD, 'utf8');
  if (!/platform_admin_state/.test(guard)) {
    fail('the live-path guard does not mention platform_admin_state — the admin fixtures are unguarded');
  } else {
    pass('the live-path guard covers the platform_admin_state fixtures');
  }
  if (!/brands\|products\|purchase_orders/.test(guard)) {
    fail('the live-path guard no longer lists the demo business tables');
  } else {
    pass('the live-path guard lists the demo business tables');
  }
  if (!/REFUSING/.test(guard)) {
    fail('the live-path guard has no refusal path');
  } else {
    pass('the live-path guard has an explicit refusal path');
  }
}

/* ── 5. NO MIGRATION SEEDS A DEMONSTRATION platform_admin_state COLLECTION ───── */
/* §R68 (2026-12-15). Section 1 covers the demo BUSINESS TABLES. This section covers the other half
   of the same leak: the platform's own admin state. Migrations 032/033/034/037 seeded the platform's
   DEMONSTRATION fixtures (sample tenants, orders, cases, payouts, messages, agencies, DHL bookings,
   marketing posts, SP-API governance) into `platform_admin_state`, and 044/045/046 corrected those
   seeded rows. A migration reaches EVERY project, so those fixtures were a route into the LIVE
   project. They now live in `supabase/demo-seed/` and the six files above are inert tombstones.

   CONFIG seeds are NOT demo data and stay allowed in migrations (035 `platformConfig`,
   036 `dhlCommission`, 038 `appearanceConfig`, 039 `footerBadges`) — the platform needs a
   default configuration row in every project. The check therefore names the DEMONSTRATION
   collections only, and FAILS when one of them is seeded by a migration. */
console.log('5. NO MIGRATION SEEDS A DEMONSTRATION platform_admin_state COLLECTION');
const DEMO_ADMIN_COLLECTIONS = [
  'agencies',
  'tenants',
  'onboarding',
  'cases',
  'liveMessages',
  'purchaseOrders',
  'campaigns',
  'payouts',
  'crmNotes',
  'commercialSettings',
  'dhlShipments',
  'dhlPickups',
  'socialPosts',
  'emailCampaigns',
  'spapiVaultSummary',
  'spapiStaffAccess',
  'spapiSecurityIncidents',
  'spapiVulnerabilities',
  'spapiPiiBuffer',
  'spapiAuditLog',
];
const insertsPas = (src) => /INSERT\s+INTO\s+(?:public\.)?platform_admin_state/i.test(seedScanText(src));
const collectionsSeeded = (src) => {
  const text = seedScanText(src);
  return DEMO_ADMIN_COLLECTIONS.filter((c) => new RegExp("\\('" + c + "'").test(text));
};
if (!existsSync(MIGRATIONS_DIR)) {
  fail('supabase/migrations/ does not exist — a check that finds nothing is a FAILURE, not a pass');
} else {
  const migrationFiles = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql'));
  if (migrationFiles.length === 0) {
    fail('no migration files found — a check that finds nothing is a FAILURE, not a pass');
  }
  let pasOffenders = 0;
  let pasSawAnInsert = 0;
  for (const file of migrationFiles) {
    const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
    if (!insertsPas(sql)) continue;
    pasSawAnInsert++;
    const seeded = collectionsSeeded(sql);
    if (seeded.length > 0) {
      pasOffenders++;
      fail(
        `supabase/migrations/${file} seeds DEMONSTRATION collections into \`platform_admin_state\` ` +
          `(${seeded.join(', ')}) — a migration reaches EVERY project, so this leaks sample data into ` +
          'the LIVE platform. These fixtures belong in supabase/demo-seed/ ' +
          '(applied by scripts/seed-demo-project.sh).'
      );
    }
  }
  if (pasSawAnInsert === 0) {
    fail(
      'no migration inserts into platform_admin_state at all — the scan matched nothing, which is a ' +
        'FAILURE (a check that finds nothing proves nothing). The config seeds (035/036/038/039) ' +
        'must still be seen, or this gate has stopped reading.'
    );
  } else if (pasOffenders === 0) {
    pass(
      `${pasSawAnInsert} migration(s) seed platform_admin_state, none of them a demonstration collection ` +
        '(config seeds only)'
    );
  }
}

/* ── 5b. THE DEMONSTRATION FIXTURES WERE MOVED, NOT DELETED ──────────────────── */
/* Removing demo rows out of the migration chain must not become a quiet way to DELETE the
   demonstration dataset. Every collection that used to be seeded must still exist somewhere in
   `supabase/demo-seed/`. */
console.log('5b. THE RELOCATED DEMONSTRATION FIXTURES STILL EXIST');
if (!existsSync(DEMO_SEED_DIR)) {
  fail('supabase/demo-seed/ does not exist — the demonstration fixtures were deleted, not relocated');
} else {
  const seedSql = readdirSync(DEMO_SEED_DIR)
    .filter((f) => f.endsWith('.sql'))
    .map((f) => readFileSync(join(DEMO_SEED_DIR, f), 'utf8'))
    .join('\n');
  const missing = DEMO_ADMIN_COLLECTIONS.filter((c) => !new RegExp("\\('" + c + "'").test(seedSql));
  if (missing.length > 0) {
    fail(
      `the demonstration seed no longer contains: ${missing.join(', ')} — the fixtures were deleted, ` +
        'not relocated. A future session must not "fix" a leak by destroying the demonstration data.'
    );
  } else {
    pass(`all ${DEMO_ADMIN_COLLECTIONS.length} demonstration collections are present in supabase/demo-seed/`);
  }
}

console.log('');
if (failures === 0) {
  console.log('DEMO_SEED_SCOPE: PASS — no migration ships demo data, and the demo seed is demo-only.\n');
} else {
  console.log(`DEMO_SEED_SCOPE: FAIL (${failures} failed check(s))\n`);
}
process.exit(failures === 0 ? 0 : 1);

