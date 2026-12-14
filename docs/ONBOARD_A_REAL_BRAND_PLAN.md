# ONBOARD A REAL BRAND — THE ONE-PAGE PLAN

> **What this is.** The shortest ordered path to having ONE real brand (for example *Magic Spoon*)
> actually working on **app.mercenta.co.uk**: sign in, answer onboarding, message Mercenta, and see its
> own purchase orders. Plain English; every step says what it is, who does it, roughly what it costs
> in effort, and what can go wrong. **Effort is derived from the work, not invented** — each figure
> names the work it is derived from and the tracker row that tracks it.
>
> **Written 2026-12-14.** Nothing here is a promise; where a step is not built, it says so.

## The honest one-line answer

**The platform cannot honestly host a real brand yet, and roughly 4–7 focused working days of build
stand between today and a brand that can do the six things below.** The single hard gate is the
**Pro upgrade** (an owner action, minutes) — everything else is build. Nothing about a real brand may
be switched on before the TEST brands and the DEMO rows are removed.

## What must be true before a real brand is invited (in this order)

| # | Step | Who | Effort (derived from the work) | Tracker | What can go wrong |
|---|---|---|---|---|---|
| 1 | **Upgrade `Mercenta App` to Pro.** One subscription covers the whole organisation; a second project's compute is ~$10/month, so about **$35/month** total. | **Owner** | **~10 minutes** (a billing change; no code) | R46 | On Free the database is **not backed up** and **pauses after 7 days idle** — a real brand's data at risk. This is the one step that must be done FIRST. |
| 2 | **Remove the TEST brands and their demo data.** Two brand rows (`brand-test-pecans`, `brand-test-brand-b`), their two users, and the DEMO vendor/catalogue rows (`vsimulated=true`). | Cline (owner approves the deletion) | **~30 minutes**, because every id is already prefixed for ONE-step removal | R44 · R60 | Leaving them in means a real brand's screen could show DEMO rows. The removal is a **destructive** act and needs the owner's go-ahead. |
| 3 | **The view a brand actually needs: its own Purchase Orders.** Today the brand screen reads the *legacy* table, not the four new Amazon tables. R55 builds the new one, brand-scoped, with an honest empty state. | Cline | **1.5–2.5 days** — a new read path + view + a brand-colour gate + empty/loading/error states + desktop & mobile proof; the read and sync engines already exist (R51a/R51b) | **R55** | If it ships reading the wrong table, a brand sees nothing — or, worse, someone else's rows. |
| 4 | **Welcome + onboarding emails.** The four to six templates (React Email, MIT) plus the safety rules: demo allow-list, expiry, send log, duplicate prevention. | Cline | **1–1.5 days** — templates + the safety gate are built and coded but not wired; **stop for the owner's approval of the previews** before any trigger is switched on | R4 · R5 · R6 | An email sent to a real address before the demo allow-list is proved is the exact thing R5 exists to prevent. |
| 5 | **The deal room and messaging.** The brand's way to message Mercenta about a PO inside the platform. | Cline | **1–2 days** — a thread bound to the PO, brand↔Mercenta only, audited | R8 (fix #3) | If it is only "reachable from" a screen rather than *in* it, it fails the name-implies-capability check. |
| 6 | **The Super Admin approval screen.** The enforcement exists; the screen that grants or revokes an account does not. | Cline | **0.5–1 day** — a Super-Admin-only function + screen over the existing enforcement | **R37** | Approving by hand in the API is the alternative; it works but is not auditable from the product. |
| 7 | **The minimum brand menu.** On `app` a brand must not be offered the whole menu, only what a brand can really do. | Cline | **0.5–1 day** — one switch that hides the non-brand entries on the app address | R38 (work item 3) | A menu entry a brand cannot use reads as broken software. |

**Then:** invite ONE brand (e.g. *Magic Spoon*), create its single approved account (`app_metadata.tenant_id`,
no self-signup exists anywhere), and walk it through onboarding.

## What a brand sees when it has NO purchase orders yet

This is not an afterthought — a brand that has just joined has **no orders**, and the screen must say so
honestly rather than showing a spinner or a blank panel:

- **Purchase Orders:** *"No purchase orders yet."* plus one plain sentence — *"Once Amazon sends your
  first order, it will appear here automatically; Mercenta pulls them each morning."* No fake rows, no
  invented numbers.
- **Shipments:** *"Unavailable, awaiting Amazon permission"* — because the shipment read is not enabled
  yet, and saying so is the honest state (this is what R55 specifies).
- If the screen is showing DEMO rows (before step 2 is done), a **DEMO** banner must be visible, and
  demo rows must never be mixed with live ones.

## The realistic date — derived, not guessed

Counting only the build in steps 3–7 (**~4.5–7 working days** of focused build), plus the owner's two
actions (upgrade, approve the deletions and the email previews), the honest range for **one real brand
fully working on `app`** is **about one working week to a fortnight of elapsed time**, assuming the
owner's decisions arrive promptly. Steps 1 and 2 are the fast ones; steps 3–5 carry the build. Do not
promise a date earlier than the build supports.

## What is NOT in this plan (so nobody is misled)

- No real partner emails, no contact with prospects, no real brand data — none of that is needed to
  build or to demonstrate.
- Nothing here changes DNS or a CDN (R58 stays report-only until the owner approves any such change).
- Nothing on the current (demo) Supabase project is modified.
