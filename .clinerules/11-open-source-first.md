# USE OPEN SOURCE FIRST — DO NOT BUILD WHAT ALREADY EXISTS

> **A STRICT RULE, for EVERY project.** Owner instruction, 2026-12-13, verbatim: *"there are perfectly
> working open source repos for a lot of these features, functionality. and its safer and faster. so this
> is a strict rule to use open source repos that we can customize."*

## The rule

1. **Before building any capability, SEARCH for an open-source solution first** — an existing library, a
   package already installed, or a maintained repository. Building from scratch is the LAST resort, never
   the first move.
2. **Reuse what is already installed before adding anything.** The answer is very often a dependency the
   project already ships — for example password reset is already inside `@supabase/supabase-js`. Read the
   project's manifest FIRST, before writing a line.
3. **When a new package is genuinely the right answer, adopt it** — with the licence checked, the
   maintenance checked, and the project's own conventions respected.
4. **Reuse the ENGINE, keep our PRESENTATION.** Where the brief is a bespoke design, an off-the-shelf UI
   kit that REPLACES the approved design is not the reuse this rule asks for; take the open-source engine
   and keep our own presentation.
5. **State the choice and the reason, every time** — "reused X because Y", or "built Z because nothing
   fits (and here is what was checked)".
6. **A dependency-install blocker is a defect to FIX, never a reason to hand-roll.** If installing a
   package fails (for example a peer-dependency conflict), say so plainly and fix the tree. Never quietly
   write the feature by hand because adding a package was awkward.

## Why this exists

The owner has had to say "stop building from scratch" more than once. Hand-rolled code is slower to write,
weaker than a maintained library, and forgets basic things that open source already solved. The cost of
ignoring this rule is paid in the owner's time and money.

## Required parts (a checker fails if any is removed)

**"USE OPEN SOURCE FIRST"** · **"Before building any capability, SEARCH"** ·
**"Reuse the ENGINE, keep our PRESENTATION"** · **"A dependency-install blocker is a defect to FIX"**
