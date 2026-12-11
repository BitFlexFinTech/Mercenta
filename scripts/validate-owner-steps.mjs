#!/usr/bin/env node
/**
 * §OWNER DIRECTIVE STEPS — GATE: THE RESUME STATE MUST NOT NAME A FINISHED TASK AS NEXT.
 *
 * WHY THIS EXISTS — the defect that cost a whole session. The owner says `continue`; the assistant
 * reads `PROJECT_STATUS.md → CURRENT RESUME STATE` and does the `NEXT TASK`. On 2026-12-12 that field
 * still said **"STEP B3 — Super-Admin-editable rates"** although the platform had BUILT B3 the same
 * day (commit `e4f892b`, `§FREIGHT RATE EDITABLE`, recorded in the platform's own `PROJECT_STATUS.md`).
 * Nothing compared the two records, so "continue" pointed at finished work and a full discovery pass
 * was spent proving it was finished. **A stale resume state is not a cosmetic problem: it is a false
 * statement about the product, and it wastes the owner's money.**
 *
 * WHAT IT CHECKS. The `§OWNER DIRECTIVE STEPS` table (machine-readable, in `PROJECT_STATUS.md`) against
 * the `NEXT TASK` field beside it:
 *   1. the table exists and lists the owner's steps B1..B6 — a table of nothing is a FAILURE;
 *   2. every state is one of DONE / NEXT / NOT STARTED / BLOCKED;
 *   3. EXACTLY ONE step is NEXT, and it is the FIRST step that is neither DONE nor BLOCKED;
 *   4. the `NEXT TASK` field names that step, and names it FIRST — the bolded `**STEP B<n>**` token
 *      appears exactly once and is the NEXT step;
 *   5. NO step marked DONE is presented as the task (this is the exact defect that happened);
 *   6. a step marked DONE is not also marked NEXT.
 *
 * RULE 10 §5 — A CHECK THAT FINDS NOTHING IS A FAILURE. If the table, the field or a state cannot be
 * read, this exits NON-ZERO rather than reporting a comfortable green.
 *
 * PROVE IT CAN FAIL: mark B3 as `NEXT` again in the table and put `**STEP B3**` back at the head of the
 * `NEXT TASK` field (this gate must FAIL); then restore the file byte-identical.
 *
 * Run: node scripts/validate-owner-steps.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const STATUS = path.join(ROOT, 'PROJECT_STATUS.md');

let failures = 0;
let assertions = 0;
const test = (name, ok, detail = '') => {
  assertions += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

/** The owner's steps, in the order the directive lists them. */
const STEPS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6'];
const STATES = ['DONE', 'NEXT', 'NOT STARTED', 'BLOCKED'];

console.log('\n── §OWNER DIRECTIVE STEPS vs THE RESUME STATE ──');
test('PROJECT_STATUS.md can be read (a read of nothing is a FAILURE)', existsSync(STATUS), STATUS);
const src = existsSync(STATUS) ? readFileSync(STATUS, 'utf8') : '';

/* The table rows: | B<n> | STATE | what it is | */
const rows = [...src.matchAll(/^\|\s*(B\d)\s*\|\s*([A-Z][A-Z ]*?)\s*\|/gm)]
  .map((m) => ({ step: m[1], state: m[2].trim() }));
const byStep = new Map(rows.map((r) => [r.step, r.state]));

test('the §OWNER DIRECTIVE STEPS table exists and lists every step (a table of nothing is a FAILURE)',
  STEPS.every((s) => byStep.has(s)), `found ${[...byStep.keys()].join(', ') || '(none)'}`);
test('the table lists exactly the owner\u2019s steps, B1..B6',
  rows.length === STEPS.length && STEPS.every((s) => byStep.has(s)), `${rows.length} rows`);

const badState = rows.filter((r) => !STATES.includes(r.state));
test('every step\u2019s state is one of DONE / NEXT / NOT STARTED / BLOCKED',
  badState.length === 0, badState.map((r) => `${r.step}=${r.state}`).join(', '));

const nextSteps = rows.filter((r) => r.state === 'NEXT').map((r) => r.step);
test('EXACTLY ONE step is marked NEXT', nextSteps.length === 1, nextSteps.join(', ') || '(none)');
test('no step appears twice in the table', new Set(rows.map((r) => r.step)).size === rows.length,
  `${rows.length} rows, ${new Set(rows.map((r) => r.step)).size} distinct steps`);

/* The FIRST step that is neither DONE nor BLOCKED must be the NEXT one. */
const firstOpen = STEPS.find((s) => byStep.get(s) !== 'DONE' && byStep.get(s) !== 'BLOCKED');
test('the NEXT step is the FIRST step that is neither DONE nor BLOCKED',
  nextSteps.length === 1 && nextSteps[0] === firstOpen, `first open ${firstOpen}, next ${nextSteps.join(', ')}`);

/* The resume state's NEXT TASK field. */
const field = (src.match(/^\|\s*`NEXT TASK`\s*\|\s*([\s\S]*?)\s*\|$/m) || [])[1] || '';
test('the NEXT TASK field was found (a field of nothing is a FAILURE)', field.length > 0);

const bolded = [...field.matchAll(/\*\*STEP (B\d)\*\*/g)].map((m) => m[1]);
test('the NEXT TASK field names EXACTLY ONE step as the task (bolded `**STEP B<n>**`)',
  bolded.length === 1, bolded.join(', ') || '(none)');
test('the step the field names IS the step the table marks NEXT',
  bolded.length === 1 && nextSteps.length === 1 && bolded[0] === nextSteps[0],
  `field says ${bolded.join(', ') || '(none)'}, table says ${nextSteps.join(', ') || '(none)'}`);

/* THE DEFECT ITSELF: a finished step must never be presented as the task. */
const doneNamed = bolded.filter((s) => byStep.get(s) === 'DONE');
test('NO step marked DONE is presented as the next task (the defect that cost a session)',
  doneNamed.length === 0, doneNamed.join(', '));

console.log(`\nOWNER_STEPS_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${assertions})`}`);
process.exit(failures === 0 ? 0 : 1);
