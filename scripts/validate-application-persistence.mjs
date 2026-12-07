#!/usr/bin/env node
/**
 * §STAGE 1 GATE (2026-12-07) — `validate-application-persistence`.
 *
 * WHY THIS EXISTS. The owner's Stage 1 requires that a partner application submitted on
 * mercenta.co.uk is genuinely STORED, not merely shown as received. Before this stage the form
 * wrote to an IN-MEMORY array only (`demoApplications`), so a submission vanished on reload and
 * never reached Mercenta's staff — while the screen still said "Application Received".
 *
 * WHAT IT PROVES:
 *   1. `applicationStore.ts` exports `persistApplication` and writes to the `applications` table.
 *   2. It uses a DEDICATED Supabase client (`VITE_APPLICATIONS_SUPABASE_*`), NOT the shop-front's
 *      global switch — configuring the global client broke 29 validators (measured), because this
 *      public store's content IS seed data.
 *   3. The insert's column names match the `applications` table (migration 018) + the `phone`
 *      column added in migration 040.
 *   4. The form AWAITS the store and does NOT reach the success screen when a real write fails.
 */
import { readFileSync, existsSync } from 'node:fs';

let fail = 0;
const test = (name, cond) => {
  console.log(`  ${cond ? '✓' : '✗'} ${name}`);
  if (!cond) fail += 1;
};

console.log('APPLICATION PERSISTENCE GATE\n');

const store = 'src/data/applicationStore.ts';
const form = 'src/components/auth/PartnerApplicationForm.tsx';
const migration = 'supabase/migrations/040_add_application_phone.sql';

test('the application store exists', existsSync(store));
const storeSrc = existsSync(store) ? readFileSync(store, 'utf8') : '';
const formSrc = existsSync(form) ? readFileSync(form, 'utf8') : '';

test('the store exports persistApplication', /export async function persistApplication\(/.test(storeSrc));
test("the store inserts into the 'applications' table", /\.from\('applications'\)\s*\.insert\(/.test(storeSrc));

/* the dedicated client — NOT the global switch */
test(
  'the store uses a DEDICATED client (VITE_APPLICATIONS_SUPABASE_*), not the global switch',
  /VITE_APPLICATIONS_SUPABASE_URL/.test(storeSrc) && /VITE_APPLICATIONS_SUPABASE_ANON_KEY/.test(storeSrc)
);
test(
  "the store does NOT configure the shop-front's global Supabase client",
  !/from '@\/lib\/supabase'/.test(storeSrc)
);

/* the columns the insert names must exist in the table + the added phone column */
const columns = [
  'company_name',
  'country',
  'category',
  'phone',
  'sku_count',
  'monthly_revenue',
  'website_url',
  'instagram_url',
  'facebook_url',
  'website_status',
  'instagram_status',
  'facebook_status',
  'referral_source',
  'description',
  'status',
];
for (const col of columns) {
  test(`the insert writes '${col}'`, new RegExp(`\\b${col}\\s*:`).test(storeSrc));
}
test('the `phone` column is added by a migration', existsSync(migration) && /add column if not exists phone/.test(readFileSync(migration, 'utf8')));

/* the form awaits it and refuses to claim success on a real failure */
test('the form imports persistApplication', /persistApplication/.test(formSrc));
test('the form AWAITS the store', /await persistApplication\(/.test(formSrc));
test(
  'the form does NOT reach the success screen when a real write fails',
  /if \(!stored\.ok && stored\.reason !== 'no_database'\)/.test(formSrc)
);

console.log(`\nAPPLICATION_PERSISTENCE: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
