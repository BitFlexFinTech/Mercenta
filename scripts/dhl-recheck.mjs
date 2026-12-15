#!/usr/bin/env node
/**
 * §R71 — ONE-COMMAND DHL RE-TEST. Run this the moment DHL answers the support pack.
 *
 *   node scripts/dhl-recheck.mjs
 *
 * WHAT IT DOES. Exercises the five MyDHL operations Mercenta uses, against DHL's
 * SANDBOX ONLY, and prints PASS/FAIL for each with DHL's own status/error code:
 *
 *   address   GET  /mydhlapi/test/address-validate
 *   rates     GET  /mydhlapi/test/rates?accountNumber=<outbound>
 *   tracking  GET  /mydhlapi/test/tracking?shipmentTrackingNumber=<unknown 10-digit>
 *   pickup    POST /mydhlapi/test/pickups
 *   booking   POST /mydhlapi/test/shipments     <-- THE ONE THAT SHOULD FLIP TO PASS
 *
 * The booking check is the whole point: today it returns error **8008** (DHL's
 * Cash / Free-of-Charge classification of account 238152931). When DHL enables API
 * booking, this check turns PASS and the script exits 0 — that is the signal to run
 * row R71's build half and flip the real-booking switch.
 *
 * SAFETY. It NEVER prints the key or secret, NEVER touches the production host, and
 * NEVER writes anything. It reads the DHL test credentials from
 * ~/.config/mercenta/dhl.env (key NAMES: DHL_API_KEY, DHL_API_SECRET,
 * DHL_ACCOUNT_NUMBER, DHL_ENVIRONMENT) — the same file the app's server uses.
 *
 * Nothing in the app posts a live booking: the real-booking switch is off
 * (`src/config/dhlAccounts.ts → isDhlRealBookingEnabled()`), pinned by
 * `scripts/validate-dhl-booking-switch.mjs`.
 */
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const ENV_PATH = join(homedir(), '.config', 'mercenta', 'dhl.env');
/** The SANDBOX base is HARD-CODED: this script can never reach a billable host. */
const BASE = 'https://express.api.dhl.com/mydhlapi/test';

function loadCreds() {
  let text;
  try {
    text = readFileSync(ENV_PATH, 'utf8');
  } catch {
    console.error(`BLOCKED — no credential file at ${ENV_PATH}. Nothing was called.`);
    process.exit(2);
  }
  const env = {};
  for (const line of text.split('\n')) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  const key = env.DHL_API_KEY;
  const secret = env.DHL_API_SECRET;
  const account = env.DHL_ACCOUNT_NUMBER || '238152931';
  if (!key || !secret) {
    console.error('BLOCKED — DHL_API_KEY / DHL_API_SECRET missing from the file. Nothing was called.');
    process.exit(2);
  }
  if ((env.DHL_ENVIRONMENT || '').toLowerCase() === 'production') {
    console.error('REFUSED — DHL_ENVIRONMENT is "production"; this re-test is SANDBOX ONLY. Nothing was called.');
    process.exit(2);
  }
  return { key, secret, account };
}

const authHeader = ({ key, secret }) => 'Basic ' + Buffer.from(`${key}:${secret}`).toString('base64');

async function call(label, path, init, creds) {
  const url = BASE + path;
  let status = 0;
  let body = null;
  try {
    const res = await fetch(url, {
      ...init,
      headers: { Authorization: authHeader(creds), 'Content-Type': 'application/json', ...(init?.headers || {}) },
    });
    status = res.status;
    const text = await res.text();
    try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 300) }; }
  } catch (err) {
    return { label, ok: false, status: 0, code: 'NETWORK', detail: String(err && err.message || err) };
  }
  const code = body?.reasons?.[0]?.code || body?.detail || body?.title || '';
  return { label, ok: status >= 200 && status < 300, status, code, detail: typeof code === 'string' ? code : JSON.stringify(code) };
}

function report(r, note) {
  const tag = r.ok ? 'PASS' : 'FAIL';
  console.log(`  [${tag}] ${r.label.padEnd(9)} HTTP ${r.status || '—'} ${r.code ? '· ' + r.code : ''}${note ? '  — ' + note : ''}`);
}

const creds = loadCreds();
const account = creds.account;
console.log('§R71 DHL RE-TEST (sandbox only) — account ' + account + ', key/secret never printed.\n');

// 1. address-validate
report(await call('address', '/address-validate?type=delivery&countryCode=GB&postalCode=SW1A1AA', { method: 'GET' }, creds));

// 2. rates (quotes must keep working — item 2c)
report(await call('rates', `/rates?accountNumber=${account}&originCountryCode=GB&originCityName=LONDON&destinationCountryCode=GB&destinationCityName=MANCHESTER&weight=1&length=10&width=10&height=10&plannedShippingDate=2026-12-20&isCustomsDeclarable=false&unitOfMeasurement=metric`, { method: 'GET' }, creds));

// 3. tracking (unknown waybill -> expect 404 "No Shipments Found" = route + auth OK)
report(await call('tracking', '/tracking?shipmentTrackingNumber=0000000000', { method: 'GET' }, creds), 'a 404 here is the EXPECTED honest answer');

// 4. pickup (proven to work: 201 with a dispatch confirmation)
const pickupBody = {
  plannedPickupDateAndTime: '2026-12-20T10:00:00GMT+00:00',
  closeTime: '18:00',
  location: 'business',
  accounts: [{ typeCode: 'shipper', number: account }],
  customerDetails: {
    shipperDetails: {
      postalAddress: { postalCode: 'SW1A1AA', cityName: 'LONDON', countryCode: 'GB' },
      contactInformation: { companyName: 'Mercenta Partners Ltd', fullName: 'Operations', phone: '+440000000000', email: 'ops@mercenta.co.uk' },
    },
  },
  shipmentDetails: [
    { productCode: 'N', isCustomsDeclarable: false, unitOfMeasurement: 'metric', packages: [{ weight: 1, dimensions: { length: 10, width: 10, height: 10 } }] },
  ],
};
report(await call('pickup', '/pickups', { method: 'POST', body: JSON.stringify(pickupBody) }, creds));

// 5. booking — THE ONE THAT MATTERS. 8008 today; PASS when DHL enables it.
const bookingBody = {
  plannedShippingDateAndTime: '2026-12-20T12:00:00GMT+00:00',
  pickup: { isRequested: false },
  productCode: 'N',
  accounts: [{ typeCode: 'shipper', number: account }],
  customerDetails: {
    shipperDetails: {
      postalAddress: { postalCode: 'SW1A1AA', cityName: 'LONDON', countryCode: 'GB' },
      contactInformation: { companyName: 'Mercenta Partners Ltd', fullName: 'Operations', phone: '+440000000000', email: 'ops@mercenta.co.uk' },
    },
    receiverDetails: {
      postalAddress: { postalCode: 'M11AA', cityName: 'MANCHESTER', countryCode: 'GB' },
      contactInformation: { companyName: 'Receiver Ltd', fullName: 'Receiving', phone: '+440000000000', email: 'recv@example.com' },
    },
  },
  content: {
    packages: [{ weight: 1, dimensions: { length: 10, width: 10, height: 10 } }],
    isCustomsDeclarable: false, description: 'goods', unitOfMeasurement: 'metric',
  },
};
const booking = await call('booking', '/shipments', { method: 'POST', body: JSON.stringify(bookingBody) }, creds);
report(booking, booking.ok ? 'DHL ACCEPTED A BOOKING — flip the switch and run R71' : 'expected 8008 until DHL enables the account');

console.log('');
if (booking.ok) {
  console.log('RESULT: DHL booking is ENABLED. Next: run row R71 (cargo data + live callers), then flip');
  console.log('        isDhlRealBookingEnabled() in src/config/dhlAccounts.ts and re-run validate-dhl-booking-switch.');
  process.exit(0);
}
console.log('RESULT: booking still REFUSED by DHL (' + (booking.code || 'no code') + '). Quotes/pickup/tracking unaffected.');
console.log('        Send docs/DHL_SUPPORT_PACK.md if not already sent. Nothing to change in our code.');
process.exit(1);
