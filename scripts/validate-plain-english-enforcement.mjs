#!/usr/bin/env node
/**
 * §PLAIN ENGLISH + RULES-APPLICATION — THE GATE THE RULES ALREADY CLAIMED.
 *
 * THE DEFECT THIS FIXES (found 2026-12-12, and recorded rather than hidden).
 * Two permanent rule files promised this gate and it did not exist anywhere in the repository:
 *   · `.clinerules/plain-english-responses.md` → "`scripts/validate-plain-english-enforcement.mjs`
 *     (`npm run validate:plain-english`) — fails the build if this rule is missing … or if the
 *     owner-facing summary is missing or contains unexplained jargon."
 *   · `.clinerules/project-state-contract.md` → "`npm run validate:rules-application` FAILS the build
 *     when the field is missing, when the mode is not one of the four, or when no specialist is named."
 *   · `scripts/check-plain-english.mjs` itself says: "`scripts/validate-plain-english-enforcement.mjs`
 *     fails the build if it does not [list the same words]."
 * A claim about the system that nothing checks is exactly the class `.clinerules/defect-remediation.md`
 * and global rule 10 forbid, and rule 10 §5 is explicit: **a check that finds nothing is a FAILURE** —
 * here there was no check at all, so the PLAIN SUMMARY and RULES APPLIED fields were unpoliced.
 *
 * WHAT IT CHECKS
 *   A. the rule file exists and still holds its HARD-STOP parts (a read of nothing is a FAILURE);
 *   B. the jargon list has ONE owner — the rule file must list exactly the words the checker bans;
 *   C. `PROJECT_STATUS.md` → `PLAIN SUMMARY (OWNER-FACING)` exists, is non-empty, and carries NO banned
 *      word used without an explanation, judged by the SAME checker (`findUnexplained`) — not a second,
 *      drifting copy of the rule;
 *   D. `PROJECT_STATUS.md` → `RULES APPLIED THIS SESSION` exists and names MODE (one of the four),
 *      EXPERTS and WHY — the §RULES APPLICATION claim, enforced by this one gate rather than by a
 *      second file (one owner, no duplicate rule);
 *   E. the two commands the rules name (`validate:plain-english`, `validate:rules-application`) really
 *      exist in `package.json` and both run THIS file — so the rules cannot promise a command that
 *      does not exist;
 *   F. the checker genuinely detects jargon in BOTH directions (it flags a bare word, and it accepts an
 *      explained one), so the judgement in C is exercised rather than assumed.
 *
 * PROVE IT CAN FAIL: delete the `PLAIN SUMMARY (OWNER-FACING)` row (or put a bare banned word in it,
 * e.g. "deploy") → FAIL; then restore `PROJECT_STATUS.md` byte-identical.
 *
 * Run: node scripts/validate-plain-english-enforcement.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { findUnexplained, BANNED_WITHOUT_EXPLANATION } from './check-plain-english.mjs';

const ROOT = process.cwd();
const RULE = path.join(ROOT, '.clinerules/plain-english-responses.md');
const STATUS = path.join(ROOT, 'PROJECT_STATUS.md');
const CHECKER = path.join(ROOT, 'scripts/check-plain-english.mjs');
const PKG = path.join(ROOT, 'package.json');
const THIS = 'scripts/validate-plain-english-enforcement.mjs';

let checks = 0;
let failures = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

console.log('\n── §PLAIN ENGLISH ENFORCEMENT + RULES APPLICATION ──');

/* ── A. THE RULE ────────────────────────────────────────────────────────────── */
test('the plain-English rule file exists (a read of nothing is a FAILURE)', existsSync(RULE), RULE);
test('the ONE jargon checker exists', existsSync(CHECKER), CHECKER);
test('PROJECT_STATUS.md exists', existsSync(STATUS), STATUS);
const rule = existsSync(RULE) ? readFileSync(RULE, 'utf8') : '';
const status = existsSync(STATUS) ? readFileSync(STATUS, 'utf8') : '';

const REQUIRED = [
  'PLAIN ENGLISH RESPONSES',
  'HARD STOP',
  'An unexplained technical word is a FAILED task',
  'OVERWRITES any brevity',
  'Mandatory check before sending ANY message',
  'Enforcement',
  THIS,
];
const missingRule = REQUIRED.filter((m) => !rule.includes(m));
test(`the rule keeps all ${REQUIRED.length} required parts (and names THIS gate)`,
  missingRule.length === 0, missingRule.join(' · '));

/* ── B. ONE JARGON LIST ─────────────────────────────────────────────────────── */
const absentFromRule = BANNED_WITHOUT_EXPLANATION.filter((w) => !new RegExp(w, 'i').test(rule));
test(`the rule lists every banned word the checker enforces (${BANNED_WITHOUT_EXPLANATION.length})`,
  absentFromRule.length === 0, absentFromRule.join(', '));

/* ── C. THE OWNER-FACING SUMMARY ────────────────────────────────────────────── */
const fieldOf = (name) =>
  (status.match(new RegExp(`^\\|\\s*\`${name}\`\\s*\\|\\s*([\\s\\S]*?)\\s*\\|$`, 'm')) || [])[1] || '';
const summary = fieldOf('PLAIN SUMMARY \\(OWNER-FACING\\)');
test('the resume state holds a non-empty `PLAIN SUMMARY (OWNER-FACING)` field (an absent field is a FAILURE)',
  summary.trim().length > 0, `${summary.length} chars`);
const flagged = summary.trim().length > 0 ? findUnexplained(summary) : [];
test('the plain summary uses NO banned word without an explanation in the same sentence',
  flagged.length === 0, flagged.map((h) => `${h.term} :: ${h.sentence}`).join(' | '));

/* ── D. RULES APPLIED THIS SESSION ──────────────────────────────────────────── */
const applied = fieldOf('RULES APPLIED THIS SESSION');
test('the resume state holds a non-empty `RULES APPLIED THIS SESSION` field', applied.trim().length > 0);
test('it names MODE, and the mode is one of the four',
  /\bMODE:\s*(QUESTION|ANALYZE|PLAN|IMPLEMENT)\b/.test(applied));
test('it names at least one EXPERT (a session that applies no rule is not evidence of applying them)',
  /\bEXPERTS:\s*\S/.test(applied));
test('it states WHY the mode and expert were chosen', /\bWHY:\s*\S/.test(applied));

/* ── E. THE COMMANDS THE RULES NAME MUST EXIST ──────────────────────────────── */
const pkg = existsSync(PKG) ? JSON.parse(readFileSync(PKG, 'utf8')) : { scripts: {} };
const s = pkg.scripts || {};
test('package.json registers `validate:plain-english` (the command the rule names)', Boolean(s['validate:plain-english']));
test('package.json registers `validate:rules-application` (the command the contract names)', Boolean(s['validate:rules-application']));
test('both registered commands run THIS one gate (one owner, no duplicate rule enforcement)',
  String(s['validate:plain-english'] || '').includes(THIS) && String(s['validate:rules-application'] || '').includes(THIS),
  `${s['validate:plain-english']} | ${s['validate:rules-application']}`);

/* ── F. THE JUDGE ITSELF WORKS IN BOTH DIRECTIONS ───────────────────────────── */
test('the checker FLAGS a banned word used bare (a judge that cannot fail proves nothing)',
  findUnexplained('We will deploy it on Friday.').length > 0);
test('the checker ACCEPTS the same word once it is explained in brackets',
  findUnexplained('We will deploy (put the built files on the live site) it on Friday.').length === 0);

console.log(`\n[plain-english] ${checks - failures}/${checks} checks pass`);
console.log(`PLAIN_ENGLISH_ENFORCEMENT_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${checks})`}`);
process.exit(failures === 0 ? 0 : 1);

