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
| `LAST COMPLETED TASK` | **§STEP A (owner instruction, 2026-12-12): the two OFFICIAL Amazon marks are now shown on the marketing homepage** — a white, full-width strip in the "Who we work with" section (05), carrying the Amazon Freight badge and the Amazon Vendor Central logo, **unaltered** (byte-identical, SHA-256 pinned), **data-owned** (`src/content/mercenta.ts` → `PARTNER_MARKS`), with **no caption and no added claim**. The owed **Decisions Log** is created (`docs/DECISIONS_LOG.md`). New gate `scripts/validate-partner-marks.mjs` (31 assertions), proved able to fail. |
| `CURRENT VERIFIED STATE` | **VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE** |
| `CURRENT BRANCH` | `main` |
| `LAST VERIFIED COMMIT` | `5420d7e` — the §P11(c)-HOMEPAGE corpus-figure correction (the §STEP A commit hash is recorded in the follow-up commit) |
| `GITHUB PUSH` | pushed to `origin/main` at `5420d7e` (the §STEP A push is recorded in the follow-up commit) |
| `DEMO DEPLOYMENT` | NOT DEPLOYED yet — §STEP A's marketing-site deploy is the next action in this instruction |
| `LIVE VERIFICATION` | NOT VERIFIED — the deployed click-through runs after the marketing deploy |
| `OUTSTANDING BLOCKER` | none |
| `NEXT TASK` | §STEP A step 7 — build, then `bash scripts/publish-marketing-sftp.sh`, then `bash scripts/audit-deployed-files.sh mercenta dist` to 0 mismatches, then the DEPLOYED click-through (`DEPLOYED_BASE_URL=https://mercenta.co.uk npx playwright test --config=e2e/playwright.deployed.config.ts deployed-partner-marks`). After that, STEP B, in order. |
| `EXACT NEXT STARTING POINT` | `scripts/publish-marketing-sftp.sh` (the marketing deploy) · then `docs/DECISIONS_LOG.md` for STEP B1 |
| `PLAIN SUMMARY (OWNER-FACING)` | Your two Amazon badges — the Freight badge and the Vendor Central logo — are now on the front page, on a white band inside the "Who we work with" area. They are the files you supplied, put on the page exactly as they are: nothing was redrawn or resized, no words were added beside them, and the words "certified", "partner" and "authorised" do not appear. Two things are now permanent rules: the credit limit must never be shown on any public page, and the marks must never be described as a certification or a partnership. A new check runs on every build and fails if the files change, if a caption or a claim is added, or if a credit limit appears. The site still needs to be sent to the live host, and that is the next thing this session does. |
| `RULES APPLIED THIS SESSION` | MODE: IMPLEMENT · EXPERTS: senior-software-engineer, ux-product-analyst · WHY: the owner ordered a bounded build-and-verify step spanning a public UI change (rendered-verification rules) and code with a proven gate |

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
