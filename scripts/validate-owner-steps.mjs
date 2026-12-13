#!/usr/bin/env node
/**
 * §OWNER DIRECTIVE STEPS — GATE: THE RESUME STATE MUST NOT NAME A FINISHED TASK AS NEXT.
 *
 * WHY THIS EXISTS — the defect that cost a whole session. The owner says `continue`; the assistant
 * reads `PROJECT_STATUS.md → CURRENT RESUME STATE` and does the `NEXT TASK`. On 2026-12-12 that field
 * still said **"STEP B3 — Super-Admin-editable rates"** although the platform had BUILT B3 the same
 * day (commit `e4f892b`, `§FREIGHT RATE EDITABLE`). Nothing compared the two records, so "continue"
 * pointed at finished work and a full discovery pass was spent proving it was finished. **A stale
 * resume state is not a cosmetic problem: it is a false statement about the product, and it wastes
 * the owner's money.**
 *
 * §REPOINTED 2026-12-13 (rule 08: a check whose contract changed is REPOINTED to the CURRENT canonical
 * source of truth — never deleted, never weakened). The ORIGINAL contract read the `§OWNER DIRECTIVE
 * STEPS` table (B1..B6, the owner's Shipping Portal programme) and required `NEXT TASK` to name that
 * programme's next step. The owner's 2026-12-13 directive REORDERED the work (R41(c) first, then M3,
 * then the performance report, then the minimum menu switch, the deal room, the emails, M4/M5, then the
 * rest), so the B1..B6 programme is no longer the whole next step and that assumption became FALSE.
 * The check now reads the SINGLE SOURCE OF TRUTH the owner established for exactly this purpose —
 * `MASTER_TRACKER.md` → its REMAINING table and its machine-readable `NEXT STEP:` field. The SAME
 * guarantee is kept: the resume state's `NEXT TASK` must name a task that EXISTS in the tracker and is
 * NOT marked DONE.
 *
 * WHAT IT CHECKS.
 *   1. `MASTER_TRACKER.md` and `PROJECT_STATUS.md` can both be read (a read of nothing is a FAILURE);
 *   2. the tracker's REMAINING table parses to at least one row (a table of nothing is a FAILURE);
 *   3. the tracker's `NEXT STEP:` field names a task that EXISTS in that table and is NOT DONE;
 *   4. the `NEXT TASK` field of `PROJECT_STATUS.md` names a task that EXISTS in that table and is NOT
 *      DONE — this is the exact defect that happened;
 *   5. RULE 10 §5 — a lookup that returns nothing exits NON-ZERO rather than reporting a green.
 *
 * PROVE IT CAN FAIL: point the `NEXT TASK` field at a task the tracker marks DONE (e.g. `R47`) → FAIL;
 * then restore the file byte-identical.
 *
 * Run: node scripts/validate-owner-steps.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const STATUS = path.join(ROOT, 'PROJECT_STATUS.md');
const TRACKER = path.join(ROOT, 'MASTER_TRACKER.md');

let failures = 0;
let assertions = 0;
const test = (name, ok, detail = '') => {
  assertions += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

/** A task id in the tracker's REMAINING table, e.g. `R41`. */
const ID = /R\d+/;
/** A status is DONE only when it LEADS with DONE — "PARTIAL (a + b DONE…)" is NOT a done row. */
const isDone = (s) => /^\*{0,2}\s*DONE\b/i.test((s || '').trim());

console.log('\n── §OWNER DIRECTIVE STEPS vs THE RESUME STATE (repointed to the tracker) ──');

test('MASTER_TRACKER.md can be read (a read of nothing is a FAILURE)', existsSync(TRACKER), TRACKER);
const tracker = existsSync(TRACKER) ? readFileSync(TRACKER, 'utf8') : '';
test('PROJECT_STATUS.md can be read (a read of nothing is a FAILURE)', existsSync(STATUS), STATUS);
const src = existsSync(STATUS) ? readFileSync(STATUS, 'utf8') : '';

/* The tracker's REMAINING rows: | R<n> | Task | Status | next action | blocker | owner | */
const rows = tracker
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => /^\|\s*R\d+\s*\|/.test(line))
  .map((line) => line.split('|').map((c) => c.trim()))
  .filter((cells) => cells.length >= 4)
  .map((cells) => ({ id: cells[1], status: cells[3] }));
const byId = new Map(rows.map((r) => [r.id, r.status]));

test('the tracker REMAINING table parses to at least one task (a table of nothing is a FAILURE)',
  rows.length > 0, `${rows.length} rows`);
test('no task id appears twice in the REMAINING table',
  new Set(rows.map((r) => r.id)).size === rows.length,
  `${rows.length} rows, ${new Set(rows.map((r) => r.id)).size} distinct`);

/* The tracker's machine-readable NEXT STEP must name an OPEN, tracked task. */
const nextStepField = (tracker.match(/^NEXT STEP:\s*([\s\S]*)$/m) || [])[1] || '';
const trackerNext = (nextStepField.match(ID) || [])[0] || '';
test('the tracker `NEXT STEP:` field names a task (a field of nothing is a FAILURE)', trackerNext.length > 0,
  trackerNext || '(none)');
test('the tracker `NEXT STEP:` names a task that exists in its own REMAINING table',
  byId.has(trackerNext), `${trackerNext} ${byId.has(trackerNext) ? '' : '(not in the table)'}`);
test('the tracker `NEXT STEP:` does NOT name a task marked DONE (the defect that cost a session)',
  byId.has(trackerNext) && !isDone(byId.get(trackerNext)),
  `${trackerNext} = ${byId.get(trackerNext) ?? '(none)'}`);

/* The resume state's NEXT TASK field, read against the SAME source of truth. */
const field = (src.match(/^\|\s*`NEXT TASK`\s*\|\s*([\s\S]*?)\s*\|$/m) || [])[1] || '';
test('the NEXT TASK field was found (a field of nothing is a FAILURE)', field.length > 0);
const statusNext = (field.match(ID) || [])[0] || '';
test('the NEXT TASK field names a task that exists in the tracker REMAINING table',
  byId.has(statusNext), `${statusNext || '(none)'} ${byId.has(statusNext) ? '' : '(not in the table)'}`);

/* THE DEFECT ITSELF: a finished task must never be presented as the task. */
test('NO task marked DONE is presented as the next task (the defect that cost a session)',
  !(byId.has(statusNext) && isDone(byId.get(statusNext))),
  `${statusNext} = ${byId.get(statusNext) ?? '(none)'}`);

console.log(`\nOWNER_STEPS_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${assertions})`}`);
process.exit(failures === 0 ? 0 : 1);
