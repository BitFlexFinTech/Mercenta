# PROJECT_STATUS.md — 1. Mercenta (THE HOMEPAGE REPO)

> **THE MASTER RECORD IS THE PLATFORM REPO'S.** The authoritative, always-current status
> document is **`/Users/tadii/Desktop/mercenta-frontend-v1/PROJECT_STATUS.md`**. Read that
> one first. This file exists only so that a reader who opens this folder is not misled,
> and so the few facts that are unique to THIS repo are written down.

## What this repo is

This repo is the **public marketing site** (`mercenta.co.uk` and `www`). It also holds:

- the **Supabase database definitions** (`supabase/migrations/`) and server-side functions
  (`supabase/functions/`) that the platform uses;
- the **permanent Cline rules** (`.clinerules/`);
- a **duplicate copy of the platform's app** under `src/` — see the decision below.

## CURRENT RESUME STATE

| Field | Value |
|---|---|
| `LAST COMPLETED TASK` | The Numbers Register: one owner file (`numbers-register.json` in the platform repo) + a generated `docs/NUMBERS_REGISTER.md` in both repos + a gate in each repo, and the homepage copy's 50% freight mark-up drift fixed at source (2026-12-12) |
| `CURRENT VERIFIED STATE` | **VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE** |
| `CURRENT BRANCH` | `main` |
| `LAST VERIFIED COMMIT` | `b2e1795` — §NUMBERS REGISTER (homepage half): the copy's 50% freight mark-up fixed, the mirror gate added, three validators repointed |
| `GITHUB PUSH` | pushed to `origin/main` at `b2e1795` |
| `DEMO DEPLOYMENT` | NOT DEPLOYED — this repo's public site is deployed separately from the platform; see the platform record |
| `LIVE VERIFICATION` | NOT VERIFIED — no deploy was performed in this session |
| `OUTSTANDING BLOCKER` | none |
| `NEXT TASK` | Set by the platform repo's `CURRENT RESUME STATE` |
| `EXACT NEXT STARTING POINT` | `/Users/tadii/Desktop/mercenta-frontend-v1/PROJECT_STATUS.md` |
| `PLAIN SUMMARY (OWNER-FACING)` | Every business number in the product now has one register that says what it is, why it exists and who decided it. Two numbers in the platform's own copy of the app could not be explained and are listed for you to decide. This folder's copy of the app had a 50% freight mark-up while your decision was 15% — that is now fixed, and a check in this folder fails if the two copies ever disagree again. |
| `RULES APPLIED THIS SESSION` | MODE: IMPLEMENT · EXPERTS: business-analyst, senior-software-architect, senior-software-engineer · WHY: the owner ordered a build-and-verify task spanning number definition, owner-file design and code implementation |

## §P11(c) — WHAT THIS REPO'S COPY COULD AND COULD NOT TAKE (2026-12-12)

**The platform's P11 step 3 (money postings through the ONE shipping accounting bridge) is
PLATFORM-ONLY, and this repo's copy could not take it — this is a MEASURED finding, not a choice.**

`git`-measured: this repo's `src/` copy does **not** contain `src/lib/finance/shippingAccountingBridge.ts`
(§P8, the ONE bridge), `src/config/carrierPolicy.ts` (§P0, the carrier policy owner) or
`src/config/dhlAccounts.ts`. The copy predates those layers, so there is nothing here for a ledger
row to be posted through. Porting step 3 would mean first porting §P0 and §P8 into this copy —
which is the **duplicate-copy decision the owner has recorded as "revisit after the platform is
complete"**, not something to do silently inside an unrelated step.

**WHAT THIS MEANS, PLAINLY.** The platform now derives the demo shipping margin, the commission
total and the commission count from the ONE bridge. This repo's copy still computes a demo
shipping margin from two hand-typed rates (5.5% carrier cost, 7% brand billed) inside
`src/data/demoStore.ts`. Those two figures are no longer registered as numbers (they were removed
from the register when the platform deleted them), so the mirror gate below **cannot see them** —
that is a known hole in the mirror, and it is stated here rather than hidden. It disappears when
the duplicate copy is either re-synced from the platform or removed.

**ONE REAL DEFECT WAS FIXED HERE.** `src/lib/shipping/shippingCalculator.ts` in this copy still
fell back to `DEFAULT_MARKUP_PERCENTAGE = 0.07` — the retired 7% — while the owner's decision D2
(2026-12-10) had set the ONE declared mark-up to 15%. The fallback now reads
`SHIPPING_COMMISSION_FRACTION` from `src/config/shippingCommercial.ts`, the same owner file the
platform reads, so this copy can no longer disagree about the default freight mark-up.



## THE DECISION RECORDED (owner instruction, 2026-12-12)

**The duplicate copy of the app in this repo is KEPT FOR NOW, and revisiting it is recorded
as a decision to make after the platform is complete.** It is a measured fact, not an
assumption: this repo's `src/` tree is a copy of the platform's app, and the two can drift.
They already had — this repo's `src/config/shipping.ts` still carried a **50%** freight
mark-up while the owner's decision D2 (2026-12-10) had set the ONE owner to **15%**.

- **Fixed at source in this session:** the shipping commercial terms now live in this repo's
  `src/config/shippingCommercial.ts` (the same owner file the platform uses) and are
  re-exported by `src/config/shipping.ts`, so the 50% is gone and the value derives from one
  place.
- **Guarded:** `scripts/validate-numbers-register.mjs` in this repo compares every registered
  number against this repo's own copy and **FAILS** if they disagree, and fails loudly if the
  platform register cannot be read. It was proved able to fail by planting the 50% back
  (FAIL) and restoring the file byte-identical.

## Validators in this repo

`npm run validate:all` runs **every** `scripts/validate-*.mjs` file (the script discovers
them) plus the four-project typecheck. Two checks belong to this session's work:

- `scripts/validate-numbers-register.mjs` — the register mirror (see above).
- `scripts/generate-numbers-register.mjs` — regenerates `docs/NUMBERS_REGISTER.md` from the
  platform's register.

**Known pre-existing failures** (scheduled for the platform's P12 close-out, NOT caused by
this session's work): `validate-data-preservation`, `validate-e5-admin-surfaces`,
`validate-e6-brand-surfaces`, `validate-rate-limiting`.
