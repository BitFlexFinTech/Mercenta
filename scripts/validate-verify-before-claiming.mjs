#!/usr/bin/env node
/**
 * §VERIFY BEFORE CLAIMING (2026-12-14, owner instruction) — GATE.
 *
 * WHY THIS GATE EXISTS. A session report claimed "the app project has a `products` table but no update
 * file in the repository creates it". That claim was FALSE (`supabase/migrations/003_create_products.sql`
 * creates it; the search that "proved" the defect used a pattern that could not match the file's
 * formatting, and its empty result was read as absence). The false finding reached the permanent record
 * and a migration was planned to fix drift that did not exist.
 *
 * The rule it produced — `.clinerules/verify-before-claiming.md` — cannot be enforced inside a chat, but
 * its INSTALLATION and its INTEGRITY can be. This gate fails if the rule is missing from either
 * repository, if the two copies differ, or if a required part has been deleted.
 *
 * A CHECK THAT FINDS NOTHING IS NOT EVIDENCE OF ABSENCE — so a missing platform repo FAILS this gate
 * rather than quietly skipping the cross-repo comparison.
 *
 * PROVE IT CAN FAIL: delete a required part from the rule (or remove the platform copy) → FAIL; restore
 * byte-identical.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PLATFORM = join(ROOT, '..', 'mercenta-frontend-v1');
const RULE = join('.clinerules', 'verify-before-claiming.md');

const REQUIRED = [
  'CLAIMS I CHECKED',
  'UNVERIFIED',
  'a check that finds nothing is not evidence of absence',
  'checked before it is said',
];

let checks = 0;
let failures = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

console.log('\n── §VERIFY-BEFORE-CLAIMING GATE ──');

const homePath = join(ROOT, RULE);
test('the rule exists in THIS repo', existsSync(homePath), RULE);
const home = existsSync(homePath) ? readFileSync(homePath, 'utf8') : '';
test('the rule is not empty (a read of nothing is a FAILURE)', home.length > 500, `${home.length} bytes`);
for (const part of REQUIRED) {
  test(`the rule keeps its required part: "${part}"`, home.includes(part));
}

/* Cross-repo: the rule must be installed in BOTH repositories. */
test(
  'the platform repo was FOUND (a check that finds nothing is not evidence of absence)',
  existsSync(PLATFORM),
  PLATFORM
);
if (existsSync(PLATFORM)) {
  const platPath = join(PLATFORM, RULE);
  test('the rule exists in the platform repo too', existsSync(platPath), RULE);
  if (existsSync(platPath)) {
    test(
      'the two copies are BYTE-IDENTICAL (one rule, two locations)',
      readFileSync(platPath, 'utf8') === home
    );
  }
}

console.log(
  `\n${failures === 0 ? 'VERIFY_BEFORE_CLAIMING_PASS' : 'VERIFY_BEFORE_CLAIMING_FAIL'} — ${checks - failures}/${checks} assertions`
);
process.exit(failures === 0 ? 0 : 1);
