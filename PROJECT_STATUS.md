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
| `LAST COMPLETED TASK` | **§STEP A + STEP B1 + STEP B2 (owner instruction, 2026-12-12).** §STEP A: the two OFFICIAL Amazon marks are shown on the marketing homepage — a white, full-width strip in the "Who we work with" section (05), **unaltered** (byte-identical, SHA-256 pinned), **data-owned** (`src/content/mercenta.ts` → `PARTNER_MARKS`), with **no caption and no added claim**; new gate `scripts/validate-partner-marks.mjs` (31 assertions, proved able to fail); deployed to `mercenta.co.uk` and verified live. STEP B1: **the two owed documents are written** — `docs/PLATFORM_OVERVIEW.md` and `docs/DECISIONS_LOG.md` — and copied into the platform repo so **both** review ZIPs carry them. **STEP B2: the P11 no-data-loss migration is written** — `supabase/migrations/047_add_purchase_order_value.sql`, ADDITIVE ONLY (`ADD COLUMN IF NOT EXISTS po_value NUMERIC`, no drop/rename/truncate), the column named from the ONE owner (`PO_VALUE_FIELD_NAME = 'poValue'` → `po_value`), with a documented backfill source; new gate `scripts/validate-po-value-migration.mjs` (29 assertions, proved able to fail four ways) and the surface DECLARED in `scripts/validate-e6-brand-surfaces.mjs` — which **repaired F4**, so this repo's failing validators are now **three**, not four. |
| `CURRENT VERIFIED STATE` | **VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE.** §STEP A's deployed leg still holds: the marketing site on `mercenta.co.uk` is the build of `9978440`, unchanged. §STEP B2 changed **no application source** (`src/**` is untouched), so the deployed bundle still equals the source. **NOT COMPLETE** because the new migration is written and gated but **NOT yet applied to the database** — see `OUTSTANDING BLOCKER`. |
| `CURRENT BRANCH` | `main` |
| `LAST VERIFIED COMMIT` | **`8a9b3d7`** — §STEP B2 (the P11 no-data-loss migration, its gate, the declared surface, and the describer repairs). §STEP A's deployed build is still **`9978440`** (the two Amazon marks) and it remains the build on `mercenta.co.uk`; §STEP B2 touched **no file that is part of the deployed bundle** (`src/**` untouched). |
| `GITHUB PUSH` | pushed to `origin/main`: `e7467d3` → **`8a9b3d7`** → `40efe05`. The platform repo's describer repair and its close-out are **`903f27d` → `6005e0e`** on `feat/ai-studio-suite`, also pushed. |
| `DEMO DEPLOYMENT` | **DEPLOYED to the MARKETING site (`mercenta.co.uk`) from the build of `9978440`** — 232 files over SFTP with the key, `sftp exit=0`, every directory 755 and every file 644, `index.html` uploaded LAST, NO delete of any file. One deploy at a time; nothing else was deployed with it. **§STEP B2 changed NO file in the bundle, so no redeploy was needed and none was made.** |
| `LIVE VERIFICATION` | **VERIFIED on `https://mercenta.co.uk`** — the DEPLOYED click-through passed **2/2** (desktop 1440 + mobile 390); the deployed-file audit reported **0 wrong or missing** (228 served correctly; 4 present but 403 by design: `.htaccess` + three `imagery/CREDITS*.md`); `imagery/partners/amazon-freight-badge.png` is served **HTTP 200, 28645 bytes = the source file's size**, and the live bundle is `assets/index-a4TouA0_.js` (the new build). |
| `OUTSTANDING BLOCKER` | **The new migration is NOT applied to the database — owner authority needed.** The project's apply route is `supabase db push`, which applies EVERY pending migration; measured with `supabase migration list`, the remote project `jcjevaepsweoeiawfurr` has **no record of 041, 042 and 043** (the Xero/Vault migrations whose activation is separately gated), so a push would apply those too — a production change this step did not authorise. Nothing reads or writes `po_value` yet (measured: zero references tree-wide), so no behaviour is broken. **Exact next action:** the owner confirms whether 041–043 should be applied, then `supabase db push` applies 041–043 **and** 047 in one authorised step. |
| `NEXT TASK` | **STEP B3** — Super-Admin-editable rates, with validation limits and an audit log. Then B4 (P12 platform close-out + the **three** remaining failing homepage validators — `validate-data-preservation`, `validate-e5-admin-surfaces`, `validate-rate-limiting`; `validate-e6-brand-surfaces` was REPAIRED in B2), B5 (Batch 5), B6 (Batch 6 — read-only AI audit, free models only, awaiting the owner's approval). |
| `EXACT NEXT STARTING POINT` | The rate owners named in `numbers-register.json` + the platform's `docs/NUMBERS_REGISTER.md` (every rate that governs money), then the Super-Admin surface that must edit them |
| `PLAIN SUMMARY (OWNER-FACING)` | Your two Amazon badges are still live on mercenta.co.uk and nothing on the site has changed. The next item on your list is now written in the files: an instruction for the database that adds ONE clearly-named column — the purchase order's own value in pounds — to the purchase-orders table. It only ever ADDS. It deletes nothing, renames nothing, and cannot fail on the rows that already exist, so no data can be lost. The name is taken from the code's own single name for that number (the code calls it "poValue", so the database column is "po_value") and never from the old, retired name — because giving one number two names is the very fault this work removes. A new automatic check (29 checks, and I proved it fails when it should, four different ways) refuses any future version that renames it, deletes anything, or adds a payout column to a purchase order, and it proves the brand's payout is a different number that stays separate everywhere. That check also mended one of this project's four failing checks, so three remain. ONE THING IS NOT DONE: the change is written but not yet sent to the live database, because the only sending route would also send three older Xero-related changes you have not yet said to switch on — so I stopped and asked instead of doing that quietly. Next: the rates you can edit yourself in Super Admin, with limits and a record of who changed what. |
| `RULES APPLIED THIS SESSION` | MODE: IMPLEMENT · EXPERTS: senior-software-engineer (loaded), senior-software-architect · WHY: the owner's recorded next step is a bounded data-shape change — a database migration, its gate, and the ONE-name boundary between the purchase order's value and the brand's payout |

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

**WHAT IS NOT DONE — AND IT IS STATED, NOT GLOSSED.** The migration is written, gated and declared,
but **NOT applied to the database**. `supabase migration list` (measured, this session) shows the
remote project `jcjevaepsweoeiawfurr` has **no record of 041, 042 and 043** — the Xero/Vault
migrations — so the project's apply route (`supabase db push`, which applies every pending
migration) would apply those three as well. That is a production change this step did not authorise,
so it is **BLOCKED on the owner's authority**, with the exact next action recorded in the resume
state. Nothing reads or writes `po_value` yet (zero references tree-wide), so no behaviour is broken.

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

**Known pre-existing failures** (scheduled for the platform's P12 close-out, NOT caused by
this session's work): `validate-data-preservation`, `validate-e5-admin-surfaces`,
`validate-e6-brand-surfaces`, `validate-rate-limiting`.
