#!/usr/bin/env node
/**
 * §DECISION 3 (2026-12-14) — THE VENDOR-JOB REPORT.
 *
 * WHAT IT IS. The plain report the owner asked for: what the scheduled Amazon order-pull job
 * (`vendor-sync-0600-uk`, migration 050) has actually done — every recorded run, its state, when it
 * ran and what it refused. It reads the `vendor_sync_runs` rows the job itself writes, so the report
 * is evidence, not a summary of intent.
 *
 * READ-ONLY. It issues SELECTs only. It writes nothing, schedules nothing, and deploys nothing.
 *
 * SAFETY. It reads ONLY the `app` project — the project ref is asserted and any other project is
 * refused, so a report can never be mistaken for the demo/current project's state.
 *
 * WHAT THE REPORT SAYS ABOUT THE SCHEDULE ITSELF. The schedule lives in Postgres' own job table,
 * which the REST interface does not expose; the report therefore states the schedule from the
 * committed migration (the source of truth) and marks it "from the migration" rather than pretending
 * it read the live schedule. The RUNS below ARE read live.
 *
 * Run: node scripts/report-vendor-job.mjs
 * Exits non-zero if the newest run is `failed` (a real failure), so it doubles as a check.
 */
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_REF = 'gqzhgngicjzeeggmvijf';
const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

function appProject() {
  const text = readFileSync(join(homedir(), '.config/mercenta/app-project.env'), 'utf8');
  const get = (k) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
  const url = get('SUPABASE_APP_URL');
  const key = get('SUPABASE_APP_SERVICE_KEY');
  if (!url || !key) throw new Error('app-project.env is missing SUPABASE_APP_URL / SUPABASE_APP_SERVICE_KEY');
  if (!url.includes(APP_REF)) {
    throw new Error(`REFUSED: this report reads only the app project (${APP_REF}). ${url} is not it.`);
  }
  return { url, key };
}

/* The schedule, read from the COMMITTED migration — the source of truth, never retyped. */
function scheduleFacts() {
  let sql = '';
  try { sql = readFileSync(join(REPO, 'supabase/migrations/050_vendor_sync_schedule.sql'), 'utf8'); } catch { return null; }
  const job = /cron\.schedule\(\s*'([^']+)'\s*,\s*'([^']+)'/.exec(sql);
  return job ? { job: job[1], cron: job[2] } : null;
}

const { url, key } = appProject();
const res = await fetch(
  `${url}/rest/v1/vendor_sync_runs?select=id,status,started_at,finished_at,counts,error,simulated&order=started_at.desc&limit=20`,
  { headers: { apikey: key, Authorization: `Bearer ${key}` } }
);
if (!res.ok) {
  console.error(`Could not read vendor_sync_runs — HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  process.exit(1);
}
const runs = await res.json();

const sched = scheduleFacts();
console.log('\n── VENDOR ORDER-PULL JOB REPORT ──────────────────────────────────────────');
console.log(`Project        : app (${APP_REF})  [asserted]`);
console.log(`Schedule       : ${sched ? `${sched.job}  ·  cron "${sched.cron}" (06:00 UK daily)` : 'migration 050 not found'}  [from the committed migration]`);
console.log(`Runs recorded  : ${runs.length}`);
console.log('');

if (runs.length === 0) {
  console.log('No run has been recorded yet. The job records one row per pull once the');
  console.log('vendor-sync function is deployed; until then the table is empty.');
  console.log('──────────────────────────────────────────────────────────────────────────\n');
  process.exit(0);
}

const pad = (s, n) => String(s).padEnd(n).slice(0, n);
console.log('  ' + pad('WHEN', 22) + pad('STATUS', 9) + pad('POLLED', 7) + pad('WROTE', 6) + pad('REFUSED', 8) + 'DEMO');
for (const r of runs) {
  const c = r.counts ?? {};
  console.log('  ' + pad(r.started_at ?? '?', 22) + pad(r.status ?? '?', 9) +
    pad(c.polled ?? '-', 7) + pad(c.written ?? '-', 6) + pad(c.refused ?? '-', 8) + (r.simulated ? 'yes' : 'no'));
}
const failed = runs.filter((r) => r.status === 'failed');
if (failed.length) {
  console.log('\n  FAILED RUN(S):');
  for (const r of failed) console.log(`    ${r.started_at ?? '?'} — ${r.error ?? '(no reason recorded)'}`);
}
console.log('──────────────────────────────────────────────────────────────────────────');
console.log(`Newest run: ${runs[0].status}${runs[0].simulated ? ' (DEMO row)' : ''}\n`);

/* Doubles as a check: a newest run that FAILED is a real failure to surface. */
process.exit(runs[0].status === 'failed' && !runs[0].simulated ? 1 : 0);
