# VERIFY BEFORE CLAIMING — NO CLAIM WITHOUT THE CHECK THAT PROVES IT

> **Status: ACTIVE — permanent, binding on every session, in EVERY repo of this programme.**
> Installed **2026-12-14 by owner instruction**, verbatim: *"no claim that something is missing, broken,
> drifted or not built may appear in a report until you have run the check that proves it and pasted the
> command and its output. If you cannot verify a claim, label it UNVERIFIED and do not act on it. Before
> reporting anything as 'still owed', check the code and git log first. Every report carries a short
> 'CLAIMS I CHECKED' list showing the command and result for each."*

## 1. The rule

1. **A claim needs its check.** No report may state that something is **missing**, **broken**,
   **drifted**, **not built**, **still owed**, **stale** or **unsafe** unless the check that proves it
   was **run in that same session** and **both the command and its real output** are pasted beside the
   claim. A claim with no pasted output is not a finding — it is a guess wearing a finding's clothes.
2. **UNVERIFIED is the honest label.** If a claim cannot be checked (no access, no tool, no time), it is
   labelled **UNVERIFIED**, and **nothing is done on the strength of it**. Never upgrade an unverified
   claim into an action, a blocker or a work item.
3. **"Still owed" is checked before it is said.** Before anything is reported as still outstanding, the
   **code and `git log` are checked first** — the work may already be done. (This has already happened
   once: a task was carried forward as "still owed" after it had been completed and committed.)
4. **Every report ends with `CLAIMS I CHECKED`.** A short list: each claim, the command run, and the
   result. A claim that is not on that list was not verified and must not be in the report as fact.

## 2. Why this exists — the incident, recorded so it cannot repeat

On **2026-12-14** a session report stated: *"the app project has a `products` table … but no update file
in the repository creates it — the database and the schema files disagree."* It was written as a
**defect**, entered in the tracker, and turned into a planned **migration 051**.

**The claim was false.** `products` is created by `supabase/migrations/003_create_products.sql` and
seeded by `016_seed_demo_data.sql`. The search that "proved" the defect used a pattern requiring the
table name on the same line as `CREATE TABLE`, while the SQL puts it on the next line — so the check
found nothing, and **"found nothing" was read as "does not exist"**.

The cost was real: a false defect in the permanent record, and a plan to add a migration that would have
**duplicated migration 003**. The owner had to ask for the drift to be investigated before it was found
to be imaginary.

**The same session produced a second false finding of the same shape:** a click-through was run against
a **local dev server** while its result was reported as the **live site**, producing a dramatic and
entirely false "the app serves the marketing homepage" claim. It was caught only because the live bundle
was then downloaded and searched directly.

Both errors share one cause: **a check was run against the wrong thing, and its empty result was treated
as a fact about the product.** This rule exists to make that impossible to do silently.

## 3. How it is done, in order

```
MAKE THE CLAIM AS A QUESTION  →  RUN THE CHECK  →  PASTE THE COMMAND AND ITS OUTPUT
→  IF IT CANNOT BE CHECKED, LABEL IT UNVERIFIED AND DO NOT ACT  →  LIST IT UNDER "CLAIMS I CHECKED"
```

- A check that **finds nothing is not evidence of absence** until the search itself is proved to work
  (run it against something you *know* is there). A grep that cannot match is not a grep.
- A check run against the **wrong target** (a local build instead of the deployed one; the wrong
  database; the wrong branch) is **not a check**. Name the target in the command you paste.
- This applies to **findings about other people's work too** — a previous session's claim is re-checked
  before it is repeated, never inherited.

## 4. Required parts (removing any of these breaks the rule)

**"CLAIMS I CHECKED"** · **"UNVERIFIED"** · **"a check that finds nothing is not evidence of absence"** ·
**"checked before it is said"**

## 5. Enforcement

- The rule is installed in **both** repositories' `.clinerules/`, and its presence is pinned by
  `scripts/validate-verify-before-claiming.mjs` (discovered by `npm run validate:all`), which **fails**
  if the rule file is missing, if any required part has been removed, or if the two copies differ.
- The gate is **proved able to fail** (a required part deleted → FAIL; file restored byte-identical).
