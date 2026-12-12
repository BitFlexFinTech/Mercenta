# THE CONTINUE PROTOCOL — ONE COMMAND, ONE SOURCE OF TRUTH, FOUR REPORT BLOCKS

> **Status: ACTIVE — permanent, binding on every session, in EVERY repo of this programme.**
> Installed 2026-12-12 by owner instruction. It exists because "continue" must never need the owner to
> repeat anything, and because a report that silently omits an open task is how work gets lost.

## 1. The command

**"continue"** means: read the project's own records and resume the TOP OPEN item — never ask the
owner to re-explain anything. On "continue", do this, in order:

1. Read **`MASTER_TRACKER.md`** (the single source of truth), **`PROJECT_STATUS.md` → `CURRENT RESUME
   STATE`**, the **`.clinerules`** rules, and **`git log`** / `git status` in every repo in play.
2. **VERIFY the tracker against the git state** — the recorded commit, the branch, the pushed state
   and the tree cleanliness — and **FIX any mismatch** before doing anything else. A tracker that
   disagrees with the repository is the defect this protocol exists to stop.
3. **Resume the top open item** from the REMAINING table (§3) and say which one it is.
4. **Begin the reply with the REMAINING table** (§3), then the work, then the other three blocks (§2).

## 2. Every report ends with the same four blocks

**(a) REMAINING** — ONE table of **EVERY** open task from `MASTER_TRACKER.md`, in **priority order**,
each with: **status** (DONE / IN PROGRESS / BLOCKED / NOT STARTED), **the exact next action**, **the
blocker** and **who owns it**. **A task is NEVER dropped from the table.** A task leaves it **only when
it is DONE, with evidence**.
**(b) WHAT I DID THIS SESSION** — one short list.
**(c) NEXT STEP** — the single next action, and the file or command to start from.
**(d) NEEDS FROM YOU** — decisions or credentials, or the word **"nothing"**.

## 3. The REMAINING table lives in MASTER_TRACKER.md

`MASTER_TRACKER.md` is the **single source of truth**. It holds the REMAINING table and a
machine-readable **`NEXT STEP:`** field, and it is **updated at every batch close, BEFORE the report**.
It must match the report and the git state. The report's REMAINING table and the tracker's table are
the same table.

## 4. What is enforced, and how

`scripts/validate-continue-protocol.mjs` (discovered by `npm run validate:all`) **FAILS** when:

- this rule file is missing, or has lost any required part (the markers below);
- `MASTER_TRACKER.md` has no REMAINING table, or no `NEXT STEP:` field;
- the tracker's `NEXT STEP:` names **no** task that exists in its own REMAINING table — so the next
  step can never point at something nobody is tracking;
- the tracker's `NEXT STEP:` names a task marked **DONE** — the exact stale-note defect
  `scripts/validate-owner-steps.mjs` catches for `PROJECT_STATUS.md`, extended to the tracker.

`scripts/validate-owner-steps.mjs` keeps its own force: the resume state must never name a finished
task as next. The two gates together mean **neither** the resume state **nor** the tracker can point at
finished work.

**A gate that finds nothing is a FAILURE** (rule 10 §5): an unreadable tracker, an empty table or an
absent field exits NON-ZERO rather than reporting a comfortable green.

**PROVE IT CAN FAIL:** delete the `NEXT STEP:` field (or point it at a DONE task) → FAIL; then restore
the file byte-identical.

## 5. Required parts (a checker fails if any is removed)

**"THE CONTINUE PROTOCOL"** · **"the REMAINING table"** · **"NEXT STEP:"** ·
**"a task is NEVER dropped"** · **"VERIFY the tracker against the git state"**
