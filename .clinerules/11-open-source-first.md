# THE OPEN-SOURCE-FIRST RULE — ADOPT BY DEFAULT, BUILD ONLY WITH WRITTEN APPROVAL

> **Status: ACTIVE — the highest-priority rule after the safety rules, for EVERY project.**
> Owner instruction, 2026-12-14 (superseding and tightening the 2026-12-13 rule), verbatim:
> *"The default is ADOPT... Custom code requires my written approval BEFORE it is written... Every
> report must include a LIBRARY LEDGER... Add a gate."* Where this rule and the STANDING SAFETY RULES
> could disagree, the safety rules win; otherwise this rule outranks every other rule in every folder.

## 1. The default is ADOPT

For ANY capability — Amazon SP-API, Amazon Ads, carriers, tables, charts, authentication, uploads,
messaging, email, scheduling, forms, anything — the FIRST step is to find a maintained open-source
library or repository that already does it, under a permissive licence (**MIT · Apache-2.0 · MIT-0 ·
BSD**), and use it AS the implementation. We write ONLY the thin glue: branding with our own tokens,
brand isolation, and wiring to our own tables. "It was faster", "the seam was already there" and "it
is only small" are NOT reasons to build it by hand.

## 2. Custom code needs WRITTEN approval BEFORE it is written

If no library fits, STOP. Do not build it in the meantime. Send the owner a one-paragraph **BUILD
EXCEPTION REQUEST** that states: what is needed; the libraries that were checked, each with its licence
and why each fails; the size of the custom code; and the alternative. Then WAIT for the written answer.
An approved exception is recorded in BUILD-EXCEPTIONS.md with the approval from the owner and its date.

## 3. Every report carries a LIBRARY LEDGER

For each piece of work, name the library or repository used (name, version, licence), the exact import
line, and the lines of custom glue written. Anything without a library is listed as **CUSTOM**, with the
approval reference in BUILD-EXCEPTIONS.md. A report without its ledger is incomplete.

## 4. The gate — LIBRARIES.md and BUILD-EXCEPTIONS.md

LIBRARIES.md is the ONE owner file: it lists only **MIT, Apache-2.0, MIT-0 and BSD** libraries, each
with its licence checked from each package on its own page. BUILD-EXCEPTIONS.md records every approved
custom build. A gate (scripts/validate-open-source-first.mjs) FAILS when a new or changed source file
under the Amazon, carrier, table, chart, email, upload or scheduling areas contains no import from an
approved library listed in LIBRARIES.md, unless it is listed in BUILD-EXCEPTIONS.md. The gate is
proved able to fail (plant a custom file -> FAIL -> restore byte-identical).

## 5. Reuse the ENGINE, keep our PRESENTATION

Where the brief is a bespoke design, the approved presentation is kept and only the engine is adopted —
themed ONLY through our brand tokens (Obsidian Black #000000, Signal Orange #FF6A00, white; no
hardcoded colour values, no library default palettes).

## 6. A dependency-install blocker is a defect to FIX

If installing a package fails (for example a peer-dependency conflict), say so plainly and fix the tree.
Never quietly write the feature by hand because adding a package was awkward.

## Why this exists

The owner has had to say "stop building from scratch" more than once. Hand-rolled code is slower to
write, weaker than a maintained library, and forgets what open source already solved. The cost is paid
in the time and money of the owner.

## Required parts (a checker fails if any is removed)

**"USE OPEN SOURCE FIRST"** · **"Default is ADOPT"** · **"BUILD EXCEPTION REQUEST"** ·
**"LIBRARY LEDGER"** · **"LIBRARIES.md"** · **"BUILD-EXCEPTIONS.md"** ·
**"highest-priority rule after the safety rules"** · **"Before building any capability, SEARCH"** ·
**"Reuse the ENGINE, keep our PRESENTATION"** · **"A dependency-install blocker is a defect to FIX"**