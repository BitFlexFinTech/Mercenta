# DECISIONS LOG — Mercenta (every owner decision, dated, with its reason and what it superseded)

> **What this file is for.** An outside reader — the owner, an accountant, a lawyer, a carrier account
> manager or an investor — must be able to see **what was decided, when, why, and what it replaced**,
> without reading any chat history. Every entry below is a decision the owner gave. Where a decision
> replaced an earlier one, the entry says so by name.
>
> **How to read an entry.** Each entry carries: **DATE** · **DECISION** (one line) · **WHY** (the reason,
> or "not recorded" if the project does not state one) · **SUPERSEDES** (what it replaced) · **EVIDENCE**
> (the file or record that proves it, so it can be checked).
>
> **How this log was assembled, and how complete it is.** Every entry below was read out of a **named
> project record** — no decision is recalled from memory and none is invented. The records searched were:
> `.clinerules/operating-model.md` (incl. §13.3, the 2026-12-06 decisions), `.clinerules/mercenta-business-model.md`,
> `.clinerules/protection-rules.md`, `.clinerules/ui-phase-clickthrough-verification.md`,
> `docs/MERCENTA_BUSINESS_MODEL.md`, `docs/PHASE_C_TO_G_PLAN_2026-10-13.md`,
> `docs/AMAZON_RECONCILIATION_STATUS.md`, `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md`,
> `docs/DECISIONS_LOG.md` itself, this repo's `PROJECT_STATUS.md`, and the platform repo's
> `PROJECT_STATUS.md` and `docs/UNEXPLAINED_NUMBERS_2026-12-12.md`.
>
> **The one honest limit:** a decision that was given **only in conversation and never written into any of
> those records cannot be recovered from them**, and this log does not pretend otherwise. What it does
> claim is that **every decision the repository records is listed here**, with the file that proves it, so
> the list can be checked and extended rather than trusted.
>
> **A numbering warning, because two programmes used the same letters.** The 2026-10-13 phase plan called
> its two decisions **D-1** (Radix/CVA) and **D-2** (typography), and the 2026-12-10 carrier programme
> called a different set **D1 – D4** (carriers, commission, importer/tax, EasyPost). They are unrelated, so
> every entry below is dated, and the programme is named.


---

## 2026-12-12 — Show the two Amazon marks on the marketing homepage

| Field | Value |
|---|---|
| **DATE** | 2026-12-12 |
| **DECISION** | Show the two official Amazon marks — the **Amazon Freight badge** and the **Amazon Vendor Central logo** — on the marketing homepage (`mercenta.co.uk`), on a **white, full-width strip** inside the "Who we work with" section, using the supplied files unaltered. |
| **WHY** | Mercenta Partners Ltd is **approved by Amazon Freight** and is an **Amazon Vendor**, so showing the supplier's own marks is truthful. The marks carry no caption of ours (the Freight badge already reads "we work with amazon freight") and add **no claim**. |
| **SUPERSEDES** | Nothing — this is a new public surface. It does **not** change the standing rule that public copy never names the retail channel: that rule holds for *our* wording, and the marks are the supplier's own artwork, not our copy. |
| **EVIDENCE** | **Amazon Freight approval e-mail: addressed to MERCENTA PARTNERS LTD, dated 2026-12-11, and sign-in at `freight.amazon.co.uk` (this is the approval the owner gave).** Source files: `0. Company Documents/2. Branding/Partners & Network/amazon-freight-badge.png` (1098x319, sha256 `2ae22563…`) and `…/amazon-vendor-central.png` (1003x230, sha256 `24db4cf3…`). Placed unaltered in `public/imagery/partners/`. Data owner: `src/content/mercenta.ts` → `PARTNER_MARKS`. Gate: `scripts/validate-partner-marks.mjs`. Credit rows: `public/imagery/CREDITS.md` → "Partner marks". |

### Two constraints that come with that decision — permanent

1. **The credit limit must NEVER appear on any public page**, and neither must any other commercial
   detail (terms, fees, volumes, prices). The strip shows two images and nothing else.
2. **Never describe Mercenta as "certified", "partner" or "authorised" by Amazon.** The marks are shown;
   a status claim is not made. `scripts/validate-partner-marks.mjs` fails if any of those words, a
   caption, or a credit limit is added to the strip or its section.

---

## THE LOG

One row per decision. **"Not recorded"** in the WHY column means the project's own records do not state a
reason — it is never filled in with a guess.

| DATE | DECISION | WHY | WHAT IT SUPERSEDED | EVIDENCE |
|---|---|---|---|---|
| 2026-09-21 | **The workflow gates are retired**: the Design Freeze, "uncommitted changes → STOP", the "more than 3 / 5 files → STOP" rules, "never change architecture", and "do not commit unless told". | Those gates had let **five sessions of finished work sit uncommitted** — **289 dirty paths** — so no clean checkpoint existed. | every one of those clauses | `.clinerules/operating-model.md` §2 (the retirement record) |
| 2026-09-21 | **A clean canonical repository is a non-negotiable invariant**: `git status --porcelain` must print nothing at every checkpoint, delivery and hand-off; inherited dirtiness is reconciled, never carried. | The dirtiness above. | the clause "a dirty worktree is not a stop — preserve Founder changes uncommitted" | `operating-model.md` §6 |
| 2026-09-22 | **The three-way completion contract**: product work is COMPLETE only when **local = GitHub = the live demo**, each verified; and a fixed status vocabulary replaces the word "complete". | "Deployed" had been claimed from a successful command or an HTTP 200, with nobody opening the live site. | the older habit of calling a commit or a deploy "done" | `operating-model.md` §10/§11 |
| 2026-09-21 | **T-1 — Payoneer is the DEFAULT payout rail and the retail-channel payment account; Wise is secondary.** | Founder decision, reconciled across all sources on 2026-09-21. | an earlier reading in which the rail was not settled | `docs/MERCENTA_BUSINESS_MODEL.md` §8.2; `src/config/payouts.ts` |
| 2026-09-23 | **T-2 — no external carrier users or logins.** A carrier never signs in; Mercenta operates its own carrier accounts by API. | Mercenta is the account holder, so a carrier login adds a party without adding a capability. | the 3PL carrier shell and its three views | `docs/ARCHITECTURE.md` §2; `scripts/validate-conversion-gate.mjs` |
| 2026-09-23 | **Chat is not project memory**: the repository is the memory, `PROJECT_STATUS.md` begins with a machine-readable resume block, and **pushing is part of closing a task** (no longer something the owner must ask for). | Sessions had been resuming from transcripts, which consumed budget and made the work depend on a conversation. | "the previous chat is where the project's memory lives"; "push only when the Founder instructs it" | `operating-model.md` §12 |
| 2026-10-02 | **The demo universe is reduced from twenty businesses to three**: Brand A Astonish and Brand B Tapatío (both trading) plus Brand C Le Creuset (the blocked compliance scenario). | Programme decision P2 → D1. | the twenty-brand demo universe | `scripts/validate-e6-brand-surfaces.mjs` (P2 block) |
| 2026-10-05 | **T-3 — "Mercenta Operator" is not the canonical human control role; Founder / Super Admin is.** Staff/RBAC is not to be deleted merely to remove a term. | The non-canonical name was in 16 source sites; the rule until then was unclear. | the informal role name | `docs/AMAZON_RECONCILIATION_STATUS.md` (T-3 row) |
| 2026-10-13 | **D-1 (phase plan) — Radix and CVA are APPROVED, WITH CONDITIONS**: add only what is genuinely needed for real keyboard/ARIA support, and introduce variants **behind the existing props** so no call site changes. | The owner's own words, recorded in the phase plan. | a blanket ban on new dependencies | `docs/PHASE_C_TO_G_PLAN_2026-10-13.md` §2 → D-1 |
| 2026-10-13 | **D-2 (phase plan) — typography: a 14px body is APPROVED, subject to visual validation.** | The declared body step was smaller than the body the application actually rendered (14px used 258 times vs the token's 15 uses). | 13px body | `docs/PHASE_C_TO_G_PLAN_2026-10-13.md` §2 → D-2 |
| 2026-11-19 | **The homepage gains a design axis**: four compositions (A Monolith · B Grid · C Signal · D Mark), selectable and published from Super Admin, with **Design A** the initial default. | The four supplied directions had all been rendering the same nine sections in the same order, so they were one design in four colourways. | a single fixed homepage composition | `src/config/homepageDesign.ts` |
| 2026-11-27 | **The default homepage design is E (Concept 3).** | Owner's own words: *"the default homepage should be E — Concept 3"* (recorded as a verbatim quote in the owner file). | the 2026-11-19 choice of Design A | `src/config/homepageDesign.ts`; `src/config/homepageContent.ts` |
| 2026-11-27 | **The homepage menu matches the page it sits on (option A)**: on the homepage the menu takes the dark band's colours, rather than following the light/dark appearance. | Measured: in the light appearance a white menu bar sat pinned over a black page. | letting the chrome follow the appearance on the homepage | `src/components/marketing/Home.tsx` (the decision comment) |
| 2026-11-29 | **The ten approved categories are an ABSOLUTE LIMIT, and any list derived from them must be generated, not typed.** | The homepage strip advertised **"Beer & wine"** — an alcohol category Mercenta may not operate in — while omitting "Personal Computer" and renaming five others. | a hand-written category list | `src/content/mercenta.ts`; `scripts/validate-category-guides.mjs` C10 |
| 2026-12-03 | **The corporate site may name the retail channel, in exactly FOUR counted files**: the 1P-vs-3P comparison matrix, the Amazon Ads page, the Selling Partner API privacy disclosures and the platform's public-page model + positioning. | Those surfaces' **subject** is the channel relationship, so naming it is truthful there; everywhere else the outward site stays channel-neutral. | the absolute rule "the outward site never names the retail channel" | `scripts/lint-wording.mjs` (`CHANNEL_NAME_ALLOWED_FILES`, count asserted) |
| 2026-12-06 | **The ADDRESS decides the data mode**: `demo.mercenta.co.uk` shows the platform's own sample data; `app.mercenta.co.uk` shows **live data only, starting empty**; `mercenta.co.uk` and `www` are the public site. | The owner's decision, so demo and live can never mix. | serving one dataset to every address | `.clinerules/operating-model.md` §13.3; owner file `src/config/activeHost.ts` |
| 2026-12-06 | **Supabase is the platform's single back end. No VPS, no second server.** Server-side secrets live in Supabase Functions and never in the browser bundle. | The owner's decision. | any second server | `operating-model.md` §13.3 |
| 2026-12-06 | **Palletline STAYS** — not removed from the rules, code or carrier lists, because the owner may set the account up. | The owner's decision. | *(later narrowed by D1: kept but made dormant)* | `operating-model.md` §13.3 |
| 2026-12-06 | **A secret VALUE never appears on a command line, in a report, a document or the review ZIP — but environment files MAY be read to configure the project.** | The owner's decision; a rule can change, and this one did. | the earlier absolute "never read .env" | `operating-model.md` §13.3; `scripts/export-review-zip.sh` (the ZIP still excludes `.env*`) |
| 2026-12-06 | **The demo's sample data is the single source of truth for the demo**, seeded only in demo mode; live returns empty. | The owner's decision. | ad-hoc demo datasets | `operating-model.md` §13.3 |
| 2026-12-06 | **Rule maintenance: a change is not finished until the rules that describe it are updated in the SAME commit.** | The code could be changed while the rule describing it still said the old thing, so the next session re-did or reversed the work. | "we will update the rule later" | `operating-model.md` §13 |
| 2026-12-07 | **Every UI phase ends with a Playwright/Chromium click-through against the ACTUALLY-DEPLOYED bundle**, before the phase is called complete. | The Integrations Phase 3 Rotate buttons passed every source check and were **invisible to the user**, because the deployed app renders a different file. | source-level checks only | `.clinerules/ui-phase-clickthrough-verification.md` |
| 2026-12-08 | **FedEx is RETIRED** from the carrier list. | *(The programme decision at the time — reversed two days later.)* | FedEx in the carrier list | *(superseded — see the 2026-12-10 D1 row)* |
| 2026-12-09 | **The marketing site goes live on `mercenta.co.uk`; the old go-live gate no longer applies to it.** `app.mercenta.co.uk` is still NOT deployed, and the public site's Login / Explore / Request-access controls stay inert. | The owner's words: *"it is the live public marketing site and it needs to go live now."* | "never deploy to mercenta.co.uk until the go-live playbook is executed" (for the marketing site only) | `.clinerules/protection-rules.md` |
| **2026-12-10** | **D1 — carriers: DHL stays live; FedEx is wired now, shown greyed out until a key is entered, then activates by itself; Palletline leaves the ACTIVE list and the carrier filter but its code and card are KEPT dormant; every place that retired FedEx is updated in the same change.** | The owner's instruction, quoted verbatim in the platform record. | **supersedes** the 2026-12-08 retirement of FedEx **AND** the 2026-12-06 directive that Palletline stay on the active list | platform `PROJECT_STATUS.md` §P0 → D1; owner file `src/config/carrierPolicy.ts` |
| **2026-12-10** | **D2 — the freight mark-up defaults to 15%, relabelled the FREIGHT RATE, with ONE owner.** | The owner's instruction. | a 50% mark-up in one copy of the app and a hard-coded 7% in the seed loop | platform `PROJECT_STATUS.md` §P0 → D2; `src/config/shippingCommercial.ts` |
| **2026-12-10** | **D3 — Mercenta is the Importer of Record under DDP, with duty recovered from the brand; every figure must carry its basis and its source; the engine must choose the lowest LAWFUL amount and flag uncertainty for review; production filing to HMRC stays GATED OFF.** | The owner's instruction. | an undocumented invented 4.5% import duty | platform `PROJECT_STATUS.md` §P0 → D3 |
| **2026-12-10** | **D4 — EasyPost is mock-first, with a TEST-environment key held in the Vault and never exposed to the browser.** | The owner's instruction. | — | platform `PROJECT_STATUS.md` §P0 → D4 |
| 2026-12-10 | **Standing rule: ONE source of truth in every workspace** (Core, BWS, Talent, Super Admin). No screen does its own maths; a screen displays a value from its owner. | The owner's instruction. | duplicated arithmetic inside screens | platform `PROJECT_STATUS.md` §P0 |
| 2026-12-10 | **The carrier billing model: the CARRIER bills MERCENTA and MERCENTA bills the BRAND.** No brand-facing surface may name a carrier account number, billing group, carrier invoice or carrier credit term; those become Mercenta-side internal references in Super Admin. | The owner's instruction, with a mandated pre-change search that found **no** definition of the internal references and **no** agreed Net-30 term. | any carrier back-end detail on a brand-facing surface | platform `PROJECT_STATUS.md` §P1 |
| 2026-12-10 | **The EasyPost key: option A — only the key's NAME in the environment file, the VALUE in the Vault.** And the commission stays owned by its config file, with an optional environment override that the owner READS (never a second copy). | The owner's decision, so no secret value is ever written to a file. | — | platform `PROJECT_STATUS.md` §P1 |
| 2026-12-10 | **With Palletline dormant, DHL covers the UK-domestic lane on the outbound account** — and a UK-domestic consignment therefore FAILS CLOSED until Palletline returns or DHL is assigned to that lane. | Recorded as a consequence of D1, not a regression, and reversible by a credential or a policy state. | — | platform `PROJECT_STATUS.md` §P0 (behaviour-change note) |
| **2026-12-12** | **The six UNEXPLAINED business numbers are resolved by engine calculation**: the server's `412.8` and `2` become the sum and count of the real ledger; the hand-typed 5.5% and 7% demo rates are REMOVED; the margin reads from the bridge; and the **£8.50 flat fee is removed** — unless a record showed it was a real fee, in which case stop and report. | The owner's decision, quoted verbatim. **The search was run and found no record**, so the removal went ahead. | seeding money from typed rates | `docs/UNEXPLAINED_NUMBERS_2026-12-12.md` |
| **2026-12-12** | **A brand SEES the carrier; it never sees the back end.** The brand is told the carrier, the service, the waybill and the tracking number — but never the account numbers or billing group, the raw carrier cost, negotiated rates or discounts, the commission or margin, EasyPost and its identifiers, or carrier credit terms. | The owner's correction, quoted verbatim: the earlier "never name the carrier" reading was an **over-correction**. | the §P2/§P5/§P9 white-label interpretation that banned the carrier NAME itself | platform `PROJECT_STATUS.md` §CORRECTION (verbatim); the four gates it names |
| **2026-12-11/12** | **The two Amazon marks are shown on the marketing homepage** on a white full-width strip in section 05 — the files unaltered, data-owned, with **no caption and no added claim**; and two constraints become permanent: **the credit limit must NEVER appear on any public page**, and Mercenta is **never** described as "certified", "partner" or "authorised" by Amazon. | The evidence: an Amazon Freight approval e-mail addressed to **MERCENTA PARTNERS LTD, dated 2026-12-11**, and Mercenta is an Amazon Vendor. | nothing — a new public surface | the entry above; `src/content/mercenta.ts`; `scripts/validate-partner-marks.mjs` |
| **2026-12-12** | **The purchase order's value gets ONE name in the database: the column is `po_value`, NOT `po_value_gbp`.** The ONE field name is `poValue` (`src/config/purchaseOrderValue.ts → PO_VALUE_FIELD_NAME`), so the database column is its snake_case. The retired aliases (`poValueGbp`, `partnerPayoutValueGbp`) are never used as identifiers, in code or in the database. The migration is ADDITIVE ONLY and loses nothing. | Giving one quantity two names is the defect P11 step 4 exists to remove, and naming the column after a RETIRED alias would reintroduce it. The platform's own record had written `po_value_gbp` in **three** places; all three are corrected in the same change. | `po_value_gbp` in the platform `PROJECT_STATUS.md` (three places) | homepage `supabase/migrations/047_add_purchase_order_value.sql`; gate `scripts/validate-po-value-migration.mjs`; homepage `PROJECT_STATUS.md` §STEP B2 |
| **2026-12-12** | **The current directive — the Shipping Portal programme**: Step A (the Amazon marks, done) then STEP B in order: the two owed documents (**this log** and the Platform Overview), the P11 homepage migration, Super-Admin-editable rates with validation and audit, the P12 close-out (platform deploy plus the four failing homepage validators), Batch 5 (the eight `/api/*` ports and the Xero platform-level fix) and Batch 6 (the read-only AI audit, free models only, **awaiting the owner's approval before anything is built**). | The owner's instruction for this programme of work. | — | this session's directive; `PROJECT_STATUS.md` → CURRENT RESUME STATE |

