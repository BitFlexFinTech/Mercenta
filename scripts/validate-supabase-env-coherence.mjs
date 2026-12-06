#!/usr/bin/env node
/**
 * §Stage 0.3o GATE (2026-12-06) — `validate-supabase-env-coherence`.
 *
 * WHY THIS EXISTS. On 2026-12-06 the homepage `.env` named project `jcjevaepsweoeiawfurr`
 * while its `SUPABASE_SECRET_KEY` was REJECTED by that project's REST API ("Unregistered API
 * key"): the file mixed a URL for one project with a key belonging to another (or to nothing),
 * and no check noticed. `.clinerules/operating-model.md` §13.4 recorded the key as "present".
 *
 * THE DEFECT CLASS: **a Supabase URL and a Supabase key that do not belong to the SAME
 * project.** This gate ends the whole class, not just the instance (global rule
 * `10-describers-must-match-reality` §"the owner never reports the same drift twice").
 *
 * HOW IT NEEDS NO NETWORK. A legacy Supabase JWT carries its own project in its payload
 * (`"ref"`) and its own role (`"role"`). Decoding that (no verification, no call) proves the
 * key and the URL describe the SAME project. A non-JWT key has no `ref`, so the gate then only
 * requires the URL to name a real project (and says so, rather than pretending to have checked).
 *
 * Usage: node scripts/validate-supabase-env-coherence.mjs [envPath]   (default: .env)
 */
import { readFileSync } from 'node:fs';

const ENV_PATH = process.argv[2] || '.env';
let pass = 0;
let fail = 0;
const check = (label, ok, detail) => {
  if (ok) {
    pass += 1;
    console.log(`  ✓ ${label}`);
  } else {
    fail += 1;
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
};

console.log(`SUPABASE ENV COHERENCE — ${ENV_PATH}\n`);

let text = '';
try {
  text = readFileSync(ENV_PATH, 'utf8');
} catch {
  console.log('  (no env file at this path — nothing to check)');
  console.log('\nSUPABASE_ENV_COHERENCE_PASS (no env file)');
  process.exit(0);
}

const read = (name) => {
  const line = text
    .split(/\r?\n/)
    .find((l) => new RegExp(`^\\s*${name}\\s*=`).test(l));
  if (!line) return '';
  return line.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, '');
};

const url = read('SUPABASE_URL');
const key = read('SUPABASE_SECRET_KEY');

check('the env file declares SUPABASE_URL', Boolean(url), 'missing');
check('the env file declares SUPABASE_SECRET_KEY', Boolean(key), 'missing');

/** The project reference a Supabase URL names: https://<ref>.supabase.co */
const urlRef = (() => {
  const m = url.match(/^https?:\/\/([a-z0-9]+)\.supabase\.(co|in)/i);
  return m ? m[1] : '';
})();
check('SUPABASE_URL names a Supabase project reference', Boolean(urlRef), url ? 'shape not recognised' : 'no url');

/** A legacy JWT's payload is `header.payload.signature`; base64url, no verification needed. */
const decodeJwtPayload = (token) => {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
  } catch {
    return null;
  }
};

const payload = decodeJwtPayload(key);
if (payload && typeof payload === 'object') {
  check(
    'the key is a service-role key',
    payload.role === 'service_role',
    payload.role ? `role=${String(payload.role)}` : 'no role claim'
  );
  if (typeof payload.ref === 'string' && payload.ref) {
    check(
      'THE KEY AND THE URL NAME THE SAME PROJECT (the defect this gate exists for)',
      payload.ref === urlRef,
      `url names ${urlRef || '?'}, key names ${payload.ref}`
    );
  } else {
    console.log('  · the key carries no `ref` claim; the same-project check is not applicable to it');
  }
} else {
  console.log('  · the key is not a legacy JWT (new-format key); the same-project check is not applicable to it');
}

console.log(`\nSUPABASE ENV COHERENCE: ${pass} PASS / ${fail} FAIL`);
console.log(fail === 0 ? 'SUPABASE_ENV_COHERENCE_PASS' : 'SUPABASE_ENV_COHERENCE_FAIL');
process.exit(fail === 0 ? 0 : 1);
