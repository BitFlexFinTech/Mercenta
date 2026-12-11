# BUSINESS NUMBERS MUST BE REGISTERED AND EXPLAINED — NEVER GUESSED

> **Status: ACTIVE — permanent, binding on every session, in EVERY repo of this programme**
> (the platform repo and the homepage repo, which carries its own copy of the app).
> Installed 2026-12-12 by owner instruction.

## 1. The rule

**Every business number in the product has exactly one register entry, and that entry
explains it.** A business number is a number that affects **money** or a **user's actions**:
a rate, percentage, fee, price, amount, margin, threshold, limit, cap, default, seed
amount, or a time window/timeout that governs a user's or Mercenta's action.

- **The register is `numbers-register.json`** at the repo root. It is the ONE owner file.
- **`docs/NUMBERS_REGISTER.md` is GENERATED** from it by
  `scripts/generate-numbers-register.mjs`. Editing the Markdown by hand is a defect.
- **`scripts/validate-numbers-register.mjs` is the gate** (`npm run validate:numbers-register`,
  auto-discovered by `validate:all`). It FAILS the build when:
  - a number in a declared surface is neither registered nor listed as deliberately
    not-registered **with a reason**;
  - an exported numeric constant in a declared surface has no entry;
  - an entry is missing its value, unit, meaning, reason, decider, owner file, owner symbol,
    readers, display, editability or status;
  - an entry's value is no longer present in its owner file (the register has drifted from
    the code);
  - the generated document is stale.

## 2. An unknown reason is REPORTED, never filled in

- If the project's records — the code, `PROJECT_STATUS.md`, `.clinerules/`, `docs/`, git
  history, or a recorded owner decision — do not explain why a number has its value, the
  entry's status is **`UNEXPLAINED`** and its `decidedBy` field says so.
- **Never invent a reason.** An UNEXPLAINED number is listed for the owner to decide, with a
  recommendation (remove it, replace it with an engine calculation, make it editable, or ask).
- The gate fails if an UNEXPLAINED entry carries a guessed reason, or if a reason says
  UNEXPLAINED while the status claims otherwise.

## 3. The three statuses

| Status | Means |
|---|---|
| **EXPLAINED** | A recorded reason and a named decider exist, and the value is justified by that reason. |
| **DEMO_DATA** | A labelled illustration or a placeholder pending a real commercial figure. It MUST render as demo/placeholder wherever a user sees it. |
| **UNEXPLAINED** | No evidence explains the value. Owner decision required. Never guessed. |

## 4. Documentation is part of done

- A change that adds, changes or removes a business number **updates the register in the same
  change**, then re-runs the generator. The rule `13. RULE MAINTENANCE` in
  `.clinerules/operating-model.md` applies: a change is not finished until the rules that
  describe it are updated in the same commit.
- **A number nobody can explain is not allowed to ship.** No invented figure is ever
  permitted — this includes a figure labelled "placeholder" that drives a real price without
  being visibly labelled on the surface that shows it.

## 5. No fake money from hand-typed rates

- A figure shown as money must come from an **engine calculation** (the shipping calculator,
  the accounting bridge, the commercial-model arithmetic) or be **explicitly labelled as demo
  data** in the register and on the surface.
- A hand-typed rate in a seed loop that invents a cost or a price is a defect, not demo data.

## 6. Required parts (removing any of these breaks the rule)

**"registered and explained"** · **"UNEXPLAINED"** · **"never guessed"** ·
**"documentation is part of done"**
