#!/usr/bin/env node
/**
 * §THE CONTINUE PROTOCOL (2026-12-12, owner instruction) — GATE.
 *
 * WHY THIS EXISTS. The owner's words: "any new chat only needs the word 'continue'". That is only
 * true if the project's own records are complete and consistent — so this gate holds the RULE
 * (`.clinerules/continue-protocol.md`) and the SINGLE SOURCE OF TRUTH (`MASTER_TRACKER.md`) to their
 * contract, and refuses the exact defect the protocol was written for: a next step that points at
 * finished work, or at something nobody is tracking.
 *
 * WHAT IT CHECKS.
 *   A. THE RULE EXISTS and has lost none of its required parts.
 *   B. THE TRACKER HOLDS the REMAINING table and a machine-readable `NEXT STEP:` field.
 *   C. THE NEXT STEP NAMES A TRACKED TASK — and that task is NOT marked DONE.
 *   D. RULE 10 §5 — a read that finds NOTHING is a FAILURE: an unreadable tracker, an empty table or
 *      an absent field exits NON-ZERO rather than reporting a comfortable green.
 *
 * PROVE IT CAN FAIL: delete the `NEXT STEP:` field (or point it at a DONE task) → FAIL; then restore
 * the file byte-identical.
 *
 * Run: node scripts/validate-continue-protocol.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RULE = path.join(ROOT, '.clinerules/continue-protocol.md');
const TRACKER = path.join(ROOT, 'MASTER_TRACKER.md');

let failures = 0;
let checks = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

console.log('\n── §THE CONTINUE PROTOCOL ──');

/* ── A. THE RULE ────────────────────────────────────────────────────────────── */
test('the rule file exists (a read of nothing is a FAILURE)', existsSync(RULE), RULE);
const rule = existsSync(RULE) ? readFileSync(RULE, 'utf8') : '';
const REQUIRED = [
  'THE CONTINUE PROTOCOL',
  'the REMAINING table',
  'NEXT STEP:',
  'a task is NEVER dropped',
  'VERIFY the tracker against the git state',
];
const missing = REQUIRED.filter((m) => !rule.includes(m));
test(`the rule keeps all ${REQUIRED.length} required parts`, missing.length === 0, missing.join(' · '));
test('the rule names the four report blocks', ['(a) REMAINING', '(b) WHAT I DID THIS SESSION', '(c) NEXT STEP', '(d) NEEDS FROM YOU'].every((b) => rule.includes(b)));
test('the rule says the tracker is the SINGLE SOURCE OF TRUTH', /single source of truth/i.test(rule));
test('the rule requires the reply to BEGIN with the REMAINING table', /begin the reply with the remaining table/i.test(rule));

/* ── B. THE TRACKER ─────────────────────────────────────────────────────────── */
test('MASTER_TRACKER.md exists', existsSync(TRACKER), TRACKER);
const tracker = existsSync(TRACKER) ? readFileSync(TRACKER, 'utf8') : '';
test('the tracker holds the REMAINING table', /##\s*REMAINING\b/.test(tracker));
const stepMatch = tracker.match(/^NEXT STEP:\s*(.+)$/m);
test('the tracker holds a machine-readable `NEXT STEP:` field (a field of nothing is a FAILURE)', !!stepMatch && stepMatch[1].trim().length > 0);
const nextStep = stepMatch ? stepMatch[1].trim() : '';

/* ── C. THE NEXT STEP NAMES A TRACKED, UNFINISHED TASK ──────────────────────── */
const rows = [...tracker.matchAll(/^\|\s*(R\d+)\s*\|\s*(.+?)\s*\|\s*\*\*(.+?)\*\*/gm)].map((m) => ({
  id: m[1],
  task: m[2],
  status: m[3].trim(),
}));
test('the REMAINING table has rows (an empty table is a FAILURE)', rows.length >= 20, `${rows.length} row(s)`);

const done = new Set(rows.filter((r) => /^DONE/.test(r.status)).map((r) => r.id));
/* A task id is matched on a WORD BOUNDARY: a plain substring test made `R3` match inside `R35`, which
   would let the next step name the wrong task (or two tasks) and still pass. */
const namesTask = (id) => new RegExp(`(^|[^A-Za-z0-9])${id}([^0-9]|$)`).test(nextStep);
const named = rows.filter((r) => namesTask(r.id));
test('the NEXT STEP names a task that EXISTS in the REMAINING table', named.length > 0, `names: ${named.map((r) => r.id).join(', ') || '(none)'}`);
const namedDone = named.filter((r) => done.has(r.id));
test('the NEXT STEP does NOT name a task marked DONE (the stale-note defect)', namedDone.length === 0, namedDone.map((r) => `${r.id} is ${r.status}`).join(', '));
test('the NEXT STEP points at exactly ONE top open task', named.length === 1, `${named.length} named`);

console.log(`\n[continue-protocol] ${checks - failures}/${checks} checks pass · ${rows.length} tracked task(s) · ${done.size} done · next step names ${named.map((r) => r.id).join(', ') || 'nothing'}`);
console.log(`CONTINUE_PROTOCOL_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${checks})`}`);
process.exit(failures === 0 ? 0 : 1);
