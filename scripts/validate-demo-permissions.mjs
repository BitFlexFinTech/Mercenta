#!/usr/bin/env node
/**
 * §STAGE 9 (2026-12-08) — THE DEMO DIRECTORY-PERMISSION GATE.
 *
 * WHY THIS EXISTS. `demo.mercenta.co.uk` served a BLANK PAGE for a day and the cause was NOT missing
 * files: every file was present on the host with the correct size, but `assets/` was mode **700**.
 * The web server runs as a different user, could not TRAVERSE the directory, and therefore answered
 * **404 for every file inside it** — `index-CIpbfmZO.js` included. The site's own bundle was there
 * and unservable.
 *
 * That failure mode is invisible to every source-level check and to every "does the file exist"
 * check. The audit script asks what the host SERVES, so it saw the 404s — but it reports them as
 * "missing", which is how the true cause was mis-diagnosed as deleted files for a whole session.
 *
 * This gate asks the question directly: CAN THE WEB SERVER WALK INTO EVERY DIRECTORY? A directory
 * whose "other" permissions lack `x` cannot be walked into, so everything under it is unservable no
 * matter how correct the files are.
 *
 * HOW IT GETS THE TRUTH. It reads a live SFTP listing of the demo root and each subdirectory, using
 * the demo key. It NEVER writes anything. For the mutation proof it will read a captured listing
 * from `DEMO_DIR_LISTING_FILE` instead, so the gate can be shown to fail without touching the host.
 */
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const DEMO_PATH = '/home/bitfempm/demo.mercenta.co.uk';
const DEMO_USER = 'bitfempm';
const DEMO_HOST = 'demo.mercenta.co.uk';
const DEMO_PORT = '21098';
const DEMO_KEY = `${process.env.HOME}/.ssh/mercenta_demo_ed25519`;

let failures = 0;
let checks = 0;
const test = (name, ok, detail) => {
  checks++;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) {
    failures++;
    if (detail !== undefined) console.log(`      ${String(detail).slice(0, 400)}`);
  }
};

/* ── the listing: live over SFTP, or a captured file for the mutation proof ─────────────── */
function liveListing(dir) {
  const batch = `ls -la ${dir}\n`;
  const out = execFileSync(
    'sftp',
    ['-i', DEMO_KEY, '-P', DEMO_PORT, '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes', '-b', '-',
     `${DEMO_USER}@${DEMO_HOST}`],
    { input: batch, encoding: 'utf8', timeout: 60_000 }
  );
  return out;
}

const captured = process.env.DEMO_DIR_LISTING_FILE;
let listing;
if (captured) {
  test('the captured listing file exists (mutation mode)', existsSync(captured), captured);
  listing = existsSync(captured) ? readFileSync(captured, 'utf8') : '';
} else {
  test('the demo SSH key exists', existsSync(DEMO_KEY), DEMO_KEY);
  try {
    listing = liveListing(DEMO_PATH);
    test('the live listing was retrieved', listing.length > 0, `${listing.length} bytes`);
  } catch (e) {
    listing = '';
    test('the live listing was retrieved', false, e instanceof Error ? e.message : String(e));
  }
}

/* ── parse every directory entry and check the "other" execute bit ──────────────────────── */
const dirs = listing
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l.startsWith('d') && !l.startsWith('drwx') === false || l.startsWith('d'))
  .map((l) => l.split(/\s+/))
  .filter((p) => p.length >= 9 && /^d[rwxsStT-]{9}$/.test(p[0]))
  .map((p) => ({ mode: p[0], name: p[p.length - 1] }))
  .filter((d) => d.name !== '.' && d.name !== '..');

test('the listing actually contained directories (a check that finds nothing is a FAILURE)', dirs.length > 0, `${dirs.length} found`);

/* A directory is traversable only if OTHERS have `x` (index 9 of the mode string). Without it the
   web server cannot enter, and everything inside is a 404. */
const notTraversable = dirs.filter((d) => d.mode[9] !== 'x');
test(
  'every directory is traversable by the web server (others have the x bit)',
  notTraversable.length === 0,
  notTraversable.length
    ? `NOT TRAVERSABLE (everything inside is 404): ${notTraversable.map((d) => `${d.name} (${d.mode})`).join(', ')}`
    : `${dirs.length} directories, all traversable`
);

/* The specific directories that were found at 700 and caused the outage. */
for (const name of ['assets', 'data', 'imagery', 'images', 'src']) {
  const d = dirs.find((x) => x.name === name);
  if (d) {
    test(`  ${name} is traversable`, d.mode[9] === 'x', `${d.mode}`);
  }
}

console.log(`\nDEMO_DIRECTORY_PERMISSIONS: ${failures === 0 ? 'PASS' : 'FAIL'} — ${checks} assertion(s), ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);
