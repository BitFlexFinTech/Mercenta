#!/usr/bin/env node
/**
 * §R55 — THE TWO-BRAND ISOLATION PROBE (a live, READ-ONLY proof).
 *
 * WHAT IT PROVES. The owner's requirement: *test with the two TEST brands (altered ids, direct API
 * calls)*. It signs in as EACH of the two TEST brands against the `app` project, asks the deployed
 * `platform-domain` function for the brand's Amazon (vendor 1P) purchase orders, and asserts:
 *
 *   1. the brand receives ONLY its own rows (`brand_id` = its own tenant);
 *   2. the OTHER brand's rows are INVISIBLE;
 *   3. a TAMPERED `brand_id`/`tenant_id` ADDED TO THE URL IS IGNORED (the same rows come back) —
 *      so isolation cannot be defeated by editing a request;
 *   4. a request with NO session is REFUSED.
 *
 * It never writes, never changes anything, and NEVER prints a token, a password or a key — only
 * counts, tenant ids and HTTP statuses.
 *
 * Run: node scripts/verify-vendor-brand-isolation.mjs
 * Exits 0 only if EVERY assertion passes for BOTH brands.
 */
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const APP_REF = 'gqzhgngicjzeeggmvijf';
const TABLE = 'vendor_purchase_orders';

const appEnv = (() => {
  const text = readFileSync(join(homedir(), '.config/mercenta', 'app-project.env'), 'utf8');
  const get = (k) => (text.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();
  return { url: get('SUPABASE_APP_URL'), anon: get('VITE_APP_SUPABASE_ANON_KEY') };
})();
if (!appEnv.url || !appEnv.url.includes(APP_REF) || !appEnv.anon) {
  console.error('REFUSED: the app project url / anon key are missing (or not the app project). Nothing was checked.');
  process.exit(2);
}

const brandText = readFileSync(join(homedir(), '.config/mercenta', 'test-brand-accounts.env'), 'utf8');
const brandEnv = (k) => (brandText.match(new RegExp('^' + k + '=(.*)$', 'm'))?.[1] ?? '').trim();

const BRANDS = [
  { key: 'PECANS', tenant: 'brand-test-pecans', label: 'TEST Proper Pecans' },
  { key: 'BRANDB', tenant: 'brand-test-brand-b', label: 'TEST Brand B' },
];

let failures = 0;
const ok = (cond, msg) => { console.log(`  ${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };

async function supabaseToken(email, password) {
  const res = await fetch(`${appEnv.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: appEnv.anon, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) return { ok: false, status: res.status };
  const body = await res.json();
  return { ok: true, token: body.access_token };
}

/**
 * Mints the platform session exactly as the app does: the role it asks for is the brand role
 * (`'Brand Partner'`, `core`), and the SERVER derives the real identity + tenant from the verified
 * account — the tenant here is only what the client asks for, and can never exceed the account's own.
 */
async function platformToken(supabaseToken, tenantId) {
  const res = await fetch(`${appEnv.url}/functions/v1/platform-auth-session`, {
    method: 'POST',
    headers: { apikey: appEnv.anon, Authorization: `Bearer ${supabaseToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'Brand Partner', operatingVertical: 'core', tenantId }),
  });
  if (!res.ok) return { ok: false, status: res.status };
  const body = await res.json();
  return { ok: !!body.token, token: body.token };
}

async function readTable(token, table, select, extraQuery = '') {
  const res = await fetch(
    `${appEnv.url}/functions/v1/platform-domain?table=${table}&select=${select}${extraQuery}`,
    { headers: { apikey: appEnv.anon, Authorization: `Bearer ${token}` } }
  );
  let rows = [];
  try { rows = await res.json(); } catch { rows = []; }
  return { status: res.status, rows: Array.isArray(rows) ? rows : [], body: rows };
}

const readOrders = (token, extraQuery = '') =>
  readTable(token, TABLE, 'id,brand_id,po_number,simulated', extraQuery);

/** A CONTROL: a table the deployed function has allowed for a long time (the onboarding draft). */
const readControl = (token) =>
  readTable(token, 'brand_onboarding', 'id,brand_id');

console.log(`\n── §R55 · TWO-BRAND ISOLATION PROBE · app (${APP_REF}) ──`);
for (const brand of BRANDS) {
  const email = brandEnv(`TEST_${brand.key}_EMAIL`);
  const password = brandEnv(`TEST_${brand.key}_PASSWORD`);
  console.log(`\n${brand.label}  (${brand.tenant})`);
  if (!email || !password) { ok(false, 'credentials readable from the out-of-repo file'); continue; }

  const sb = await supabaseToken(email, password);
  ok(sb.ok, `signs in (HTTP ${sb.status ?? 'ok'})`);
  if (!sb.ok) continue;

  const ps = await platformToken(sb.token, brand.tenant);
  ok(ps.ok, `platform session minted (HTTP ${ps.status ?? 'ok'})`);
  if (!ps.ok) continue;

  /* CONTROL FIRST: does the DEPLOYED function read the brand's own rows at all? If the control
     succeeds and the vendor read does not, the gap is the deployed function's allowlist (a real
     finding), not the request shape. */
  const control = await readControl(ps.token);
  ok(control.status === 200, `CONTROL: the deployed function reads a known brand table (HTTP ${control.status})`);

  const own = await readOrders(ps.token);
  const readOk = own.status === 200;
  ok(readOk, `reads its own purchase orders (HTTP ${own.status}${readOk ? '' : `: ${JSON.stringify(own.body).slice(0, 160)}`})`);

  /* §VERIFY-BEFORE-CLAIMING — an isolation assertion is only MEANINGFUL on a successful read. If the
   * read failed, these are reported as UNVERIFIED (a failure), never as a vacuous pass. */
  if (!readOk) {
    ok(false, 'UNVERIFIED: every-row-belongs-to-this-brand (the read did not succeed, so nothing was proved)');
    ok(false, 'UNVERIFIED: a tampered brand_id is ignored (the read did not succeed, so nothing was proved)');
  } else {
    const foreign = own.rows.filter((r) => r.brand_id && r.brand_id !== brand.tenant);
    ok(foreign.length === 0, `EVERY row belongs to this brand (own rows: ${own.rows.length}, foreign: ${foreign.length})`);

    /* TAMPER: add the other brand's id (and a bogus tenant) to the URL. */
    const other = BRANDS.find((b) => b.tenant !== brand.tenant).tenant;
    const tampered = await readOrders(ps.token, `&brand_id=${encodeURIComponent(other)}&tenant_id=${encodeURIComponent(other)}`);
    const tamperedForeign = tampered.rows.filter((r) => r.brand_id && r.brand_id !== brand.tenant);
    ok(tamperedForeign.length === 0, `a TAMPERED brand_id/tenant_id in the URL is IGNORED (foreign rows: ${tamperedForeign.length})`);
  }

  /* NO SESSION: must be refused. */
  const anon = await fetch(
    `${appEnv.url}/functions/v1/platform-domain?table=${TABLE}&select=id`,
    { headers: { apikey: appEnv.anon } }
  );
  ok(anon.status === 401 || anon.status === 403, `a request with NO session is REFUSED (HTTP ${anon.status})`);
}

console.log('');
if (failures === 0) console.log('VENDOR_BRAND_ISOLATION: PASS — both TEST brands see ONLY their own rows, and tampering is ignored.\n');
else console.log(`VENDOR_BRAND_ISOLATION: FAIL (${failures} failed assertion(s))\n`);
process.exit(failures === 0 ? 0 : 1);
