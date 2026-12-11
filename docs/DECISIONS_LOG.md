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
> **Status of this file.** It is being completed in **two parts**. This page currently records the
> decisions taken from **2026-12-11 onwards** — the ones this instruction created or changed. The full
> **back-fill of every earlier decision** (commission model, the two commercial models, carrier policy,
> VAT posture, payout rails, vendor codes, the domains, the shop-front closure, and so on) is **the next
> step** of the same instruction; until it lands, the canonical earlier records remain
> `docs/MERCENTA_BUSINESS_MODEL.md`, `.clinerules/mercenta-business-model.md`,
> `docs/PHASE_C_TO_G_PLAN_2026-10-13.md` and the platform's `PROJECT_STATUS.md`. Nothing here contradicts
> them.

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

## Template for later entries (used when the back-fill lands)

```
## YYYY-MM-DD — <short title>
| DATE | … |
| DECISION | one line |
| WHY | the reason (or "not recorded") |
| SUPERSEDES | what it replaced (or "nothing") |
| EVIDENCE | the file / e-mail / record that proves it |
```
