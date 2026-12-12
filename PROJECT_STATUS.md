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
| `LAST COMPLETED TASK` | **§STEP B4c — THE PLATFORM P12 CLOSE-OUT (2026-12-12): THE DEPLOY AND THE DEPLOYED CLICK-THROUGH.** The platform was deployed to `demo.mercenta.co.uk` TWICE this session — the second time carrying the wizard guard — SFTP 684 files in 18 batches, 0 failed, `index.html` LAST, every directory 755 and every file 644; permissions PASS (9 assertions); the deployed-file audit reported 685 files in the build, 685 SERVED CORRECTLY, 0 wrong or missing (109.3 MB). **The deployed click-through found a REAL LIVE DEFECT and now PASSES:** opening the Logistics Hub on the demo blanked the screen (a TypeError) because the DEPLOYED `platform-dhl-calculate-po` returned a calculation with no `rates` list — the function was REDEPLOYED from source and the wizard now REFUSES a partial answer. New spec `e2e/deployed-amazon-freight-carrier.spec.ts` — on step 5 the carrier filter shows Amazon Freight GREYED (aria-disabled) while DHL Express stays enabled. **Also fixed: the audit script exited 1 on a PERFECT audit** (its last line was a false test) — it now states its verdict and exits accordingly. **Before that: §STEP B4a/B4b (the two failing homepage validators).** |
| `CURRENT VERIFIED STATE` | **COMPLETE — LOCAL/GITHUB/DEMO SYNCHRONIZED (STEP B4).** The platform verified commit is deployed to `demo.mercenta.co.uk` and VERIFIED LIVE by the deployed click-through (PASS, 10.3s); this repo full corpus is **233 PASS / 0 FAIL**. The marketing site on `mercenta.co.uk` is UNCHANGED (the build of `9978440`) because no file in its published bundle changed. |
| `CURRENT BRANCH` | `main` |
| `LAST VERIFIED COMMIT` | **`997ac75`** — §STEP B4c (this change; the platform commit is **`d574a88`** on `feat/ai-studio-suite`). The DEPLOYED build of `mercenta.co.uk` remains **`9978440`** and is unchanged; this change touched no file in that bundle. |
| `GITHUB PUSH` | pushed to `origin/main`: `e7467d3` → `8a9b3d7` → `40efe05` → `0b2280c` → `f7eb88c` → `b2a9331` → **`997ac75`** and this close-out. The platform repo: `903f27d` → `6005e0e` → `fdd618d` → `a8164c6` → `b8c539c` → **`d574a88`** and its close-out, on `feat/ai-studio-suite`. |
| `DEMO DEPLOYMENT` | **The MARKETING site on `mercenta.co.uk` is UNCHANGED** — still the build of `9978440` (this change touched no file in its bundle, so no redeploy was needed). **The PLATFORM demo (`demo.mercenta.co.uk`) WAS deployed this session, TWICE** — the second deploy carrying the wizard guard — 684 files in 18 batches, 0 failed, `index.html` last, permissions PASS (9 assertions), and the deployed-file audit 685/685 served correctly with 0 wrong or missing. One deploy at a time; nothing else was deployed. |
| `LIVE VERIFICATION` | **RE-VERIFIED on `https://mercenta.co.uk` (2026-12-12, on the owner's STEP A request).** The DEPLOYED click-through passed **2/2** (desktop 1440 + mobile 390) when run **alone**. An earlier desktop failure in the same session was **self-inflicted and is recorded rather than glossed**: the 232-file deployed audit was running CONCURRENTLY and the shared host throttled (a single mark normally arrives in 2–4s — `curl` measured 1.98 / 4.20 / 2.44s), so the poll expired; re-run alone it passed twice. The spec's tolerance was raised **30s → 45s** with that measured reason inline, plus the rule **never run the deployed audit and the deployed click-through at the same time**. The deployed-file audit reported **0 wrong or missing** (228 served correctly; 4 present but 403 by design: `.htaccess` + three `imagery/CREDITS*.md`). Both marks are served at EXACTLY their source sizes: `amazon-freight-badge.png` **28645 bytes**, `amazon-vendor-central.png` **78336 bytes**. **NO REDEPLOY WAS NEEDED** — `git diff 9978440..HEAD -- src/ public/ index.html` is EMPTY, so the live build already equals the source. |
| `OUTSTANDING BLOCKER` | **none.** **RESOLVED this session — the migration IS applied.** Measured READ-ONLY first: **041 and 042 were ALREADY LIVE** (`xero_connections.secret_ref` existed, and all four `public.integration_vault_*` functions existed), so they were recorded in the history with `supabase migration repair --status applied 041 042` and **never re-run**. **043 and 047 were genuinely missing**, and both are safely repeatable (043: `DROP NOT NULL`, `CREATE UNIQUE INDEX IF NOT EXISTS`, `DROP POLICY IF EXISTS` + `CREATE POLICY`, `COMMENT ON`; 047: `ADD COLUMN IF NOT EXISTS`), so they were applied **in ONE transaction** (`psql --single-transaction` with `ON_ERROR_STOP=1` — all-or-nothing; `psql exit=0`) and then recorded. **READ BACK:** every object present (`secret_ref`, the four Vault functions, both `partner_id` columns now nullable, the one-platform-row index, the operator policy, and `purchase_orders.po_value`); **`purchase_orders` still 22 rows and `xero_connections` still 0 rows — NOTHING DESTROYED**; `supabase migration list` shows **all 47 aligned with none pending**. |
| `NEXT TASK` | **STEP B5** — Batch 5: the `/api/*` ports and the Xero platform-level fix. **FIRST VERIFY WHAT REMAINS:** the platform MEASURES 0 unported client `/api/*` paths (`npm run validate:api-port`), so the Xero platform-level fix is the part to confirm against its own record. Then B6 (Batch 6 — the read-only AI audit, free models only, awaiting the owner approval). |
| `EXACT NEXT STARTING POINT` | `PROJECT_STATUS.md` → CURRENT RESUME STATE, then `npm run validate:api-port` in `mercenta-frontend-v1` (does Batch 5 have anything left?), then the Xero platform-level fix named in the platform records |
| `PLAIN SUMMARY (OWNER-FACING)` | The business application is now published to its demonstration address and I have checked it there by driving it like a person would — signing in, opening the Logistics Hub, and walking the shipment wizard to step 5, where the carrier list shows Amazon Freight greyed out (not selectable) and DHL still live. That check found a REAL fault that reading code could never have caught: opening the Logistics Hub on the live site blanked the whole screen with an error. The cause was a piece of the server side that had never been re-sent after it was improved, so it was answering an older shape than the screen expected; I re-sent it and the screen now works. I also made the screen refuse a half-finished answer instead of being taken down by it. Separately, the publishing check that reports whether every file arrived was exiting with a failure code even when everything had arrived — that is now honest. Nothing on the public website changed. Everything is saved, pushed, and the full check set passes: 233 checks, none failing. |
| `RULES APPLIED THIS SESSION` | MODE: IMPLEMENT · EXPERTS: senior-software-engineer (loaded) + project-manager (loaded) · WHY: the recorded next task was STEP B4 — the platform close-out — so the work was deploying the platform, running the deployed click-through, and fixing at source the live crash it found (a stale deployed function and an unguarded optional field) plus the audit script whose exit code lied |

### §AMAZON FREIGHT CREDIT LIMIT — RECORDED (owner, 2026-12-12)

**THE APPROVED LIMIT IS NOW RECORDED**, in the PLATFORM one-owner file
(`mercenta-frontend-v1/src/config/amazonFreight.ts` → `AMAZON_FREIGHT_CREDIT_LIMIT_GBP`) and in that
repo `numbers-register.json`, whose `pendingNumbers` list is now EMPTY. The figure is **GBP 2,000.00**,
supplied by the owner on 2026-12-12 from the Amazon Freight approval e-mail addressed to the company and
dated 2026-12-11.

**IT STAYS INTERNAL.** The permanent constraint recorded with §STEP A holds: the credit limit must NEVER
appear on any public page or any brand-facing surface. The platform gate
(`mercenta-frontend-v1/scripts/validate-amazon-freight.mjs`) scans BOTH repos for the figure formatted
forms and FAILS if it appears — **proved able to fail**: a fake leak planted in THIS repo
(`src/content/mercenta.ts`) → **FAIL, naming the file**; restored byte-identical, sha256 `041785a7…`.

**THE ACCOUNT NUMBER IS STILL NOT KNOWN** — the owner has confirmed it is not shown in the Amazon
Freight dashboard either — so it stays `null`. It is an ACTIVATION item, never a build blocker.

**TWO AMAZON FREIGHT ITEMS ARE NOW TRACKED AS AF-1 AND AF-2** in the platform REQUIRED NUMBERED
REMAINING ROADMAP: **AF-1** the manual-booking record into the Super Admin Shipping Ledger through the
accounting bridge, and **AF-2** the Super-Admin credit-position screen. They are deliberately NOT added
to the machine-readable STEP B table below, which `validate-owner-steps.mjs` pins to exactly B1..B6.

### §OWNER DIRECTIVE STEPS — MACHINE-READABLE (the owner's Shipping Portal programme, 2026-12-12)

<!-- §OWNER DIRECTIVE STEPS — MACHINE-READABLE. `scripts/validate-owner-steps.mjs` reads THIS table
     and the `NEXT TASK` field above, and FAILS when they disagree, when a step marked DONE is named
     as next, or when the table is missing. Keep the row format: | B<n> | STATE | what it is |. -->

| Step | State | What it is |
|---|---|---|
| B1 | DONE | The two owed documents — `docs/PLATFORM_OVERVIEW.md` and `docs/DECISIONS_LOG.md` |
| B2 | DONE | The P11 homepage no-data-loss migration (`supabase/migrations/047_add_purchase_order_value.sql`) |
| B3 | DONE | Super-Admin-editable rates, with validation limits and an audit log |
| B4 | DONE | The P12 platform close-out — the platform deploy, the deployed click-through, and the two failing homepage validators (all done 2026-12-12) |
| B5 | NEXT | Batch 5 — the /api/* ports and the Xero platform-level fix (VERIFY what remains: the platform measures 0 unported client paths) |
| B6 | BLOCKED | Batch 6 — the read-only AI audit, free models only (awaiting the owner's approval before anything is built) |

## §STEP B3 — THE EDITABLE RATES (owner's item 3) — VERIFIED, THREE DEFECTS FIXED, AND A GATE ADDED

**WHAT HAPPENED.** The resume state named B3 as the next task. **It was already done** — the platform
built it on 2026-12-12 (commit `e4f892b`) and recorded it in its own `PROJECT_STATUS.md`
(`§FREIGHT RATE EDITABLE`). **This repo's resume state had never been updated**, so "continue" pointed
at finished work. That stale statement is the defect this section's step table exists to stop.

**WHAT WAS VERIFIED (by reading the code, not the claim).** `src/data/demoStore.ts →
updateCarrierMarkup` is a complete implementation: it refuses an unknown entry, a missing actor, a
missing reason, a non-number, a value outside the range, and a no-op — each refusal is RETURNED and
shown, never swallowed — and every accepted change appends ONE audit record carrying the actor, the
reason and before/after in percent, read back by `carrierMarkupAuditTrail()`. The DHL commission rate
and flat fee are editable through `POST /api/dhl/commission` (Super-Admin only, with a canonical audit
record).

**THREE REAL DEFECTS WERE FOUND AND FIXED AT SOURCE.**

| # | Defect (measured) | Fix |
|---|---|---|
| 1 | **The LIVE console's step contradicted the declared validation.** The register declares step **0.01** percent; `src/next/screens/admin/SuperAdminView.tsx` — the surface `SuperAdminScreen.tsx` actually renders — offered `step="0.5"`, so 15.25% could not be typed. The older panel used 0.01, so the two surfaces disagreed and only one is live. | The live surface now offers `step="0.01"`, `min="0"`, `max="100"`. |
| 2 | **One declared rate had TWO owners and TWO limits.** The range lived in `src/data/demoStore.ts` as `CARRIER_MARKUP_LIMITS` (0–1) while the server clamped the SAME rate to `0–45` — registered nowhere, explained nowhere, governing a Super Admin's action. | ONE owner: `src/config/shippingCommercial.ts → FREIGHT_RATE_LIMITS`, alias-free so BOTH runtimes read it. `CARRIER_MARKUP_LIMITS` is REMOVED and the undocumented 45 is GONE. |
| 3 | **The feature had NO gate at all** — a grep for its symbols across `scripts/validate-*.mjs` returned ZERO hits, so the refusals and the audit record could have been deleted unnoticed. | NEW gate `scripts/validate-editable-rates.mjs`. |

**THE NEW GATE — `scripts/validate-editable-rates.mjs`.** It is in the **platform** repo, discovered
by that repo's `validate:all`. **A. EXECUTED** (esbuild + node — the real `demoStore` is bundled and
RUN): a valid change is accepted and writes exactly ONE audit record with actor, reason and
before/after; every refusal is refused, explains itself and writes nothing; 0% and 100% are accepted
and 100.01% refused. **B/C. DISCOVERED:** the limits have one owner; `CARRIER_MARKUP_LIMITS` and
`Math.min(45,` appear nowhere live; the live surface's step/min/max and its required-reason field match
the register's declaration; the server route is Super-Admin-only, clamps the flat fee to the declared
0–500, and appends a canonical audit record.

**PROVED ABLE TO FAIL THREE WAYS, every file restored byte-identical:** the live surface's step put
back to 0.5 → **FAIL (1)**, restored to `84403f12…` · the whitespace-reason refusal removed → the
EXECUTED probe **FAILED with 7 PROBE FAIL lines**, restored to `fdf16bbd…` · the undocumented
`Math.min(45,` put back → **FAIL (1)**, restored to `8b652575…`.

**NOT MIRRORED INTO THIS REPO'S APP COPY — a measured limit, stated rather than glossed.** This repo's
`src/` is a copy of the platform's app but carries **no `server/` and no `src/lib/api/`**, so the
platform's server-backed edit route cannot exist here. The duplicate-copy question is already recorded
as an owner decision to revisit after the platform is complete.

## §STEP B2 — THE P11 NO-DATA-LOSS MIGRATION (owner instruction, 2026-12-12)

**WHAT WAS ASKED.** The owner's directive (recorded in `docs/DECISIONS_LOG.md`, 2026-12-12) names
"the P11 homepage migration". The platform's own MEASURED record says exactly what that is: the
P11(a) no-data-loss migration belongs in THIS repo's `supabase/migrations/`, because
`purchase_orders` (migration 004) has **NO total column at all**, so the change is ADDITIVE. The
homepage's own resume state adds the second half: *"confirming that PO value and the brand payout
remain two separately named quantities everywhere"*.

**THE DEFECT THIS REMOVES.** One money figure — a purchase order's value in GBP — was declared under
THREE field names across two stores (`PurchaseOrder.poValue`, `Commission.poValue`,
`PaymentReconciliation.fact.poValueGbp`, `UnifiedPoItem.partnerPayoutValueGbp`), so one number had
four homes and could be stated differently in each.

**WHAT WAS BUILT.**
- `supabase/migrations/047_add_purchase_order_value.sql` — **NEW**. ADDITIVE ONLY:
  `ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS po_value NUMERIC;`, a `COMMENT ON COLUMN`
  recording what the number IS and what it is NOT, and a **GUARDED** non-negative CHECK (a `DO` block
  that swallows `duplicate_object`, so a re-run is a no-op). NOTHING is dropped, renamed, truncated
  or rewritten, and no existing row is modified.
- `scripts/validate-po-value-migration.mjs` — **NEW gate**, 29 assertions, discovered by `validate:all`.
- `scripts/validate-e6-brand-surfaces.mjs` — the surface **DECLARED** (`P11A_PO_VALUE_MIGRATION_SCOPE`,
  wired into F4, F5, F5b and F6). The prefix `supabase/migrations/` is NOT widened.

**THE COLUMN NAME — AND A STALE DESCRIBER REPAIRED.** The platform's `PROJECT_STATUS.md` wrote the
column as `po_value_gbp` (**three** places). That is the snake_case of `poValueGbp`, a RETIRED alias,
so using it would give one quantity two names again — the defect itself. The ONE field name is
`poValue` (`src/config/purchaseOrderValue.ts → PO_VALUE_FIELD_NAME`), so the column is `po_value`.
All three stale statements are corrected in the platform's `PROJECT_STATUS.md` in this same change.

**THE BACKFILL — AND WHY THERE IS NONE FROM THE DATABASE SIDE.** The ONE derivation is
`purchaseOrderValueGbp(lines)` = Σ (quantity × unitPrice). The DB's own `purchase_order_lines`
(migration 005) stores `ordered_qty` but **NO unit price**, and `products` stores `ex_works_cost` —
the brand's **COST**, a different figure. So the DB holds no price to derive from and this migration
invents none: existing rows keep `po_value` NULL, which is truthful (a missing total is not a zero
total).

**TESTED.**
- `node scripts/validate-po-value-migration.mjs` → **PASS (29 assertions)**.
- PROVED ABLE TO FAIL **FOUR** TIMES, every file restored byte-identical:
  1. the retired alias planted as the column name → **FAIL (3)**; restored to sha256 `77480ed8…`.
  2. a `DROP COLUMN` appended → **FAIL (2)**; restored to `77480ed8…`.
  3. a payout column added to `purchase_orders` → **FAIL (1)**; restored to `77480ed8…`.
  4. the gate pointed at the wrong newest migration → **FAIL (3)**; gate restored to `b4a59b4e…`.
- `node scripts/validate-e6-brand-surfaces.mjs` → **PASS (all assertions)** — F4 was FAILING before
  this change and now passes; the declaration was proved **not** to be a weakening by adding an
  UNDECLARED migration (`048_undeclared_probe.sql`) → **FAIL (4)**, then removing it → **PASS**.

**THE FOUR FAILING VALIDATORS ARE NOW TWO.** Before this step: `validate-data-preservation`,
`validate-e5-admin-surfaces`, `validate-e6-brand-surfaces`, `validate-rate-limiting`. BOTH
`validate-e6-brand-surfaces` (F4) and `validate-e5-admin-surfaces` (J1) pin the SAME contract —
"the newest migration MUST be DECLARED" — so declaring 047 satisfies both, and **both now PASS**.
The corpus on the clean tree is **230 PASS / 2 FAIL (of 232)** — before this step it was
**227 PASS / 4 FAIL**. The remaining two are STEP B4: `validate-data-preservation` (a stale baseline
— 32 changed protected files, and the edge-function count 52 vs 60) and `validate-rate-limiting`.

**APPLIED — NO LONGER BLOCKED (updated later the same session).** The migration was written, gated and
declared, and then **applied to the database**: the owner authorised the Xero platform connection and
directed that 041/042/043 be measured before anything ran. Measured READ-ONLY: **041 and 042 were
already live**, so they were recorded with `supabase migration repair --status applied 041 042` and
never re-run; **043 and 047 were genuinely missing** and both are safely repeatable, so they were
applied **in one transaction** and recorded. Read back: every object present, `purchase_orders` still
**22 rows** and `xero_connections` still **0 rows** — nothing destroyed — and `supabase migration list`
shows **all 47 aligned with none pending**.

## §STEP A — THE TWO AMAZON MARKS ON THE MARKETING HOMEPAGE (owner instruction, 2026-12-12)

**WHAT WAS ASKED.** Show two logos — the **Amazon Freight badge** and the **Amazon Vendor Central logo** —
on a **white strip**, full width of the section, in the marketing homepage's Amazon-partnerships section,
with "other items keeping their styling". Use both files exactly as supplied, unaltered; alt text
"Amazon Freight" and "Amazon Vendor Central"; add no caption to the Freight badge (it already says "we work
with"); never say certified, partner or authorised; never show the credit limit or any commercial detail.

**WHERE THEY WERE FOUND (measured).** `0. Company Documents/2. Branding/Partners & Network/` —
`amazon-freight-badge.png` (**1098x319**, sha256 `2ae225636eda58cd4c9b91461cff8d756d49b6e07dfec4bc84dcee3e35b755a2`)
and `amazon-vendor-central.png` (**1003x230**, sha256 `24db4cf30b0fa56e4475002faabf622140442e20733bd22080b2e40d0b04542e`).
Both were copied **unaltered** into `public/imagery/partners/` and the copies are byte-identical.

**WHICH SECTION "5" IS (measured, not assumed).** The live homepage was rendered in Chromium and its
sections listed in order. Section **5** is `#who-we-work-with` (the eyebrow reads **05**), heading
"International brands across ten UK categories." — the section the owner's numbering names. Its OTHER
items (the audiences list and the ten category cards) are **unchanged**; the strip is added below them.

**THE "NO DUPLICATE" CHECK.** There was **no** Amazon Vendor Central logo anywhere in the homepage source
(greped for `Vendor Central`, the file names and the section name — zero hits), so nothing was replaced and
no duplicate exists.

**WHAT CHANGED (files).**
- `src/content/mercenta.ts` — the section's data owner gains `PARTNER_MARKS` (the two marks, their
  accessible names and the supplied files' own pixel sizes). The screen maps over it.
- `src/components/marketing/home/DesignE.tsx` — the white, full-bleed strip, rendered FROM `PARTNER_MARKS`.
- `scripts/lint-wording.mjs` — **REPOINTED, COUNTED 4 → 5** (recorded inline with the review): the section's
  data owner joins the channel-name allowance, because the marks' real accessible names necessarily contain
  the channel's name. The count is still asserted, so a sixth file still FAILS.
- `scripts/validate-partner-marks.mjs` — **NEW** gate (owner-read, SHA-256-pinned, no-claim, no-caption).
- `public/imagery/partners/*.png` — the two unaltered files.
- `public/imagery/CREDITS.md` — a "Partner marks" credit section (NOT CC0; the basis for each mark).
- `docs/DECISIONS_LOG.md` — **NEW** (the owner's decisions, dated, with reason and what they superseded).
- `e2e/deployed-partner-marks.spec.ts` — **NEW** click-through spec (desktop 1440 + mobile 390).

**THE TWO PERMANENT CONSTRAINTS RECORDED.** (1) **The credit limit must NEVER appear on any public page**,
nor any other commercial detail. (2) The marks are shown; Mercenta is **never** described as "certified",
"partner" or "authorised" by Amazon.

**EVIDENCE.** Approval: an **Amazon Freight approval e-mail addressed to MERCENTA PARTNERS LTD, dated
2026-12-11**, with account sign-in at `freight.amazon.co.uk` (the owner's own record); Mercenta is an
Amazon Vendor. Files: SHA-256 above. Gate: `validate-partner-marks` — 31 assertions PASS, and proved able
to fail (a claim caption added → 3 failures; the allowance count changed → 1 failure; both restored
byte-identical: DesignE `e3e2dba5…`, lint-wording `5d78f4a8…`). Browser: the click-through on the built
bundle passed 2/2 locally (desktop 1440, mobile 390); the DEPLOYED run is recorded after the deploy.


### §STEP A — THE DEPLOY, THE LIVE VERIFICATION, AND TWO DEFECTS FIXED ON THE WAY

**DEPLOYED (one deploy at a time).** From the build of `9978440`: `bash scripts/publish-marketing-sftp.sh` →
232 files to `/home/bitfempm/mercenta.co.uk`, `sftp exit=0`, directories 755 / files 644, `index.html`
LAST, nothing deleted. The six `Failure` lines in the sftp log are `-mkdir` on directories that already
existed (the script uses the leading-dash form precisely so that is not an error).

**AUDIT — 0 WRONG OR MISSING.** `bash scripts/audit-deployed-files.sh mercenta dist`:
```
[mercenta] files in the build         : 232
[mercenta] SERVED CORRECTLY           : 228
[mercenta] PRESENT but not served (403 by design: .htaccess / .md): 4
[mercenta] WRONG or MISSING on the host: 0
bytes served correctly            : 19.5 MB
```

**DEFECT 1 — FIXED AT SOURCE: the audit called four PRESENT files "MISSING".** The first run reported four
offenders (`.htaccess`, `imagery/CREDITS.md`, `CREDITS-PAGES.md`, `CREDITS-CATEGORIES.md`). All four were on
the host at mode 644; the web server simply REFUSES to serve them (HTTP **403**) — `.htaccess` is a server
directive file, and this account also 403s `.md`. The audit compared `Content-Length`, saw nothing, and
called them wrong. Fixed in `scripts/audit-deployed-files.sh`: a 403 on **`.htaccess` or `.md` only** is now
classified "PRESENT but not served by the host" and listed separately (never silently dropped); any other
status, or any length that differs, is still a MISMATCH. **Proved able to fail:** a one-file control probe
reported 0 wrong, and appending ONE byte to that file made the same audit report
`index.html served=10765 status=200 build=10766` with `WRONG or MISSING: 1`.

**DEFECT 2 — FIXED: a flaky deployed test.** The first DEPLOYED run passed mobile and failed desktop on
"mark decoded": a cold first request to the shared host took ~20s immediately after a 232-file upload, which
is exactly the poll's old limit. Raised to 30s in `e2e/deployed-partner-marks.spec.ts`, with the reason
recorded inline. Re-run: 2/2.

**LIVE VERIFICATION — the DEPLOYED click-through, 2/2:**
```
DEPLOYED_BASE_URL=https://mercenta.co.uk npx playwright test --config=e2e/playwright.deployed.config.ts deployed-partner-marks
  ✓  desktop 1440 — visible, loaded, white, full width, no claim (55.2s)
  ✓  mobile  390 — visible, loaded, white, full width, no claim (32.6s)
  2 passed (1.5m)
```
It proves, ON the live site: both marks LOAD from `/imagery/partners/` with the accessible names exactly
"Amazon Freight" and "Amazon Vendor Central"; the strip is WHITE and spans the full viewport; neither mark is
upscaled; the strip adds no text of its own; and no credit limit appears anywhere on the page.

**GATES.** Full corpus **227 PASS / 4 FAIL (of 231)** — the 4 are exactly the pre-existing P12 items
(data-preservation · e5-admin-surfaces · e6-brand-surfaces · rate-limiting), so STEP A added ONE validator
and ZERO new failures. `validate-e2e-scenarios` 18/18 · `validate-partner-marks` PASS · wording 401 files /
0 violations · typecheck clean.



## §P11(c) — THIS REPO'S COPY HAS NOW TAKEN THE STEP-3 FIXES (owner decision 2026-12-12)

**SUPERSEDED — READ THIS FIRST.** This section used to say the platform's P11 step 3 was
"PLATFORM-ONLY" and that this repo's copy "could not take it". **The owner decided otherwise on
2026-12-12: port the step-3 fixes into this folder's app copy NOW, so the two copies agree.** That
port is DONE (commit `1196dc1`). The old text is kept below as history only.

**WHAT WAS PORTED (measured, from the platform — the source of the ONE owner):**
`src/config/carrierPolicy.ts`, `src/config/dhlAccounts.ts`,
`src/lib/shipping/shippingCommercials.ts` and `src/lib/finance/shippingAccountingBridge.ts` are now
present here, copied from the platform.

**WHAT WAS REWIRED HERE:**
- `src/data/demoStore.ts` — the seed loop **no longer invents its money** from two hand-typed rates
  (`value * 0.055`, `value * 0.07`; the 7% contradicted the owner's decision D2 at 15%). Each seeded
  consignment is priced by the ONE owner from its PO's own declared goods, and the row comes from the
  bridge's postings. The stale `0.07` mark-up defaults now read `SHIPPING_COMMISSION_FRACTION`.
- `src/data/demoData.ts` — gains `freightInputForPo` (derived from the products' declared
  weight/dimensions/case packs).
- `src/types.ts` — `ShippingMargin` gains `mercentaMarginGbp` (the margin AS POSTED BY THE BRIDGE).
- `src/lib/costs/costSummary.ts` — reads `m.mercentaMarginGbp` instead of re-deriving the margin.
- `src/lib/shipping/shippingCalculator.ts` — `buildShippingMargin` REMOVED; the moved arithmetic is
  RE-EXPORTED so every existing reader is unchanged.
- `src/lib/simulation/investorDemo.ts` — the ledger row is built by the bridge.

**EVIDENCE:** this repo's `npm run typecheck` is clean (4 projects, 0 errors) and the numbers-register
**mirror gate PASSES** (3 checks, 0 FAIL; 32 registered numbers checked against this repo's own copy).
The full corpus is **226 PASS / 4 FAIL (of 230)** — the 4 are exactly the **pre-existing P12 failures**
(`validate-data-preservation`, `validate-e5-admin-surfaces`, `validate-e6-brand-surfaces`,
`validate-rate-limiting`). **The port introduced zero new failures.**

**THE DUPLICATE-COPY DECISION STILL STANDS SEPARATELY.** This repo still carries a whole copy of the
app, so every shared change must be made twice and the two can still drift. Whether to reduce the copy
to the public-site modules it actually uses, or keep it whole, remains the owner's decision.

---

### HISTORY (superseded 2026-12-12 — kept so the change is reviewable)

**The platform's P11 step 3 (money postings through the ONE shipping accounting bridge) was, at the
time, PLATFORM-ONLY — a MEASURED finding, not a choice.**

`git`-measured at the time: this repo's `src/` copy did **not** contain
`src/lib/finance/shippingAccountingBridge.ts` (§P8, the ONE bridge), `src/config/carrierPolicy.ts`
(§P0, the carrier policy owner) or `src/config/dhlAccounts.ts`. The copy predated those layers, so
there was nothing here for a ledger row to be posted through.

**WHAT THAT MEANT, PLAINLY (true until 2026-12-12).** This repo's copy computed a demo shipping
margin from two hand-typed rates (5.5% carrier cost, 7% brand billed) inside `src/data/demoStore.ts`,
unseen by the mirror gate. **That is now fixed** — see the top of this section.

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

**KNOWN FAILURES — NONE (MEASURED 2026-12-12, §STEP B4a/B4b).** The full corpus is **233 PASS / 0 FAIL**.
This list previously named FOUR, then TWO. The last two were fixed AT SOURCE in §STEP B4, never waived:
- `validate-rate-limiting` — the gate could not read a guard call written with DOUBLE quotes, so FIVE
  correctly-wired §P4 functions (`platform-dhl-config`, `platform-shipping-book`, `platform-shipping-ledger`,
  `platform-shipping-quote`, `platform-shipping-waybill`) were reported as unprotected. The pattern now
  accepts both quote styles, and EIGHT functions that genuinely had NO declared policy gained one
  (`FUNCTION_BUCKETS` 50 → 58, policies declared). Proved able to fail: removing a guard call → FAIL (1).
- `validate-data-preservation` — the BASELINE moved `d678530` → `f7eb88c` with the REVIEW RECORDED INSIDE
  THE GATE (32 protected paths, +2765 / −97, every deletion named and accounted for), and the pinned
  edge-function count moved 52 → 60 with the eight added functions declared. Proved able to fail: a new
  change to a protected path → FAIL (1).

**§STEP B4c (2026-12-12) — THE PLATFORM CLOSE-OUT, AND THE LIVE DEFECT IT FOUND.** The platform was
deployed to `demo.mercenta.co.uk` (SFTP, 684 files in 18 batches, 0 failed; `index.html` last; every
directory 755, every file 644), the permissions check PASSED (9 assertions) and the deployed-file audit
reported **685 in the build, 685 SERVED CORRECTLY, 0 wrong or missing**. **The deployed click-through then
found a REAL LIVE DEFECT** — opening the Logistics Hub blanked the screen with a TypeError — because the
DEPLOYED `platform-dhl-calculate-po` returned a calculation with no `rates` list (its SOURCE has one, so
the function was STALE). The function was REDEPLOYED from source, and the wizard now REFUSES a partial
answer rather than trusting it. **NEW spec `e2e/deployed-amazon-freight-carrier.spec.ts`** — on step 5 the
carrier filter shows Amazon Freight GREYED (aria-disabled) while DHL Express stays enabled. **Also fixed:**
`scripts/audit-deployed-files.sh` exited 1 on a PERFECT audit (its last line was a false test), so a green
audit read as a failure; it now states its verdict and exits accordingly.
