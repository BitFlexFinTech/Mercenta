# ONBOARD_READINESS.md — can a brand log in, onboard and be managed on app.mercenta.co.uk today?

> **Discovery-and-test report ONLY. Nothing was built, fixed, deployed, migrated or changed** (except the
> two app-access items recorded in `MASTER_TRACKER.md` §APP HOST, which were built before this report).
> **Rewritten 2026-12-12 (v2).** The earlier version — now kept verbatim as
> `docs/ONBOARD_READINESS_v1_2026-12-12.md` — predated §STAGE 1.3 and the approved-accounts work, so parts
> of it were stale; those statements are named in the table below rather than deleted.
> **Method:** read the code, routes, menus, database definitions and functions; probed the live hosts
> **read-only**; anything needing a signed-in browser is marked **NOT TESTED** in those words.

## THE VERDICT (one line)

**NO — a brand cannot log in, onboard and be managed on `app.mercenta.co.uk` today.** The **login is real**
and access is now **genuinely restricted to approved accounts**, but **there is no working onboarding that
creates a brand's data**, so the brand's own screens read a live database that is **empty**. Three required
pieces — **image upload**, the **deal room**, and the **Magic Spoon / Predo pitches** — **do not exist in
the code at all**.

## WHAT CHANGED SINCE v1 (so the two documents cannot contradict each other)

| v1 said | Now | Why |
|---|---|---|
| Partner Login **DISCONNECTED (by design)** — `PLATFORM_READY = false` | **REAL** | §STAGE 1.3 set `PLATFORM_READY = true`; the button navigates to `app`, proved by the deployed click-through |
| "anyone with an account can try to enter" | **restricted** | §APP A1 (R34 + R35): the session path authenticates the caller, refuses role escalation, and admits **only approved accounts** — verified end-to-end |
| "`app` serves the platform while the rule says it is not deployed" | **decided** | the owner's 2026-12-12 decision: `app` MAY be deployed, one approved milestone at a time, approved accounts only |

## THE PLATFORM'S OWN NAMES (used throughout, never invented)

- The brand console's declared model is **`src/types.ts`**; its **guided-tour** steps are **`TOUR_STEPS`**:
  *Welcome to Mercenta Partners · Your Dashboard · Purchase Orders · Product Catalog · Logistics Hub ·
  UK Compliance · Settings & Guidance*.
- The **live** brand screens are the `Screen`/`View` pairs in **`src/next/screens/brand/`** — the deployed
  app renders `src/next/…`, **not** the older `src/components/brand/…` files.
- Data reaches the screens through **`@/data/queries`** → **`src/data/api.ts`**, whose seed fallback is
  `src/config/environment.ts → seedFallback` — **empty in live mode**, which is the correct live state.

## THE ITEM-BY-ITEM ANSWER (the owner's list, in their order)

**Status words:** **REAL** (works, and the path is wired) · **MOCKED** (simulation, no live call) ·
**PARTIAL** (exists but incomplete) · **BROKEN** (exists and does not work) · **DISCONNECTED** (code
exists, nothing reaches it) · **DOES NOT EXIST**.

| # | The owner asked about | The platform's own name / owner file | Status | Evidence (measured) |
|---|---|---|---|---|
| 1 | **Partner Login** | `Partner Login` — `src/config/doors.ts` (`PLATFORM_READY`), `Home.tsx` | **REAL** | `PLATFORM_READY = true`; the click runs `window.location.assign(PLATFORM_ORIGIN)`; the deployed click-through PASSES (10.0s); `validate-doors-gate` DG4 pins TRUE |
| 2 | **The 8-step onboarding** | the ONE flow: `src/next/screens/brand/BrandOnboardingView.tsx` (**8 steps**) + its persistence owner `src/data/api.ts → saveBrandOnboardingDraft` | **REAL (platform) — the answers SAVE** | **§R8-M1 (2026-12-12)** wired the save and the reload onto the brand's canonical onboarding record; **§R8-M2 (2026-12-12)** **REMOVED** the leftover 6-step wizard (`src/components/brand/OnboardingWizard.tsx`), so the platform has **ONE** 8-step flow; `validate-onboarding-8step` pins it with an **absence guard** (proved able to fail). The **homepage's separate duplicate copy** of the 6-step wizard still exists and is **R22** (the owner's deferred decision on the duplicate app copy) |
| 3 | **CRM** | `src/components/admin/BrandCRM.tsx` + `BrandCrmDepth.tsx` (the TWO hand-built CRMs) | **PARTIAL** | both files exist; D-5 records that **EspoCRM** replaces them (PENDING HOST), so they are placeholders for the real CRM |
| 4 | **Products and SKUs** | `src/next/screens/brand/BrandCatalogScreen.tsx` + `BrandCatalogView.tsx` (live) | **PARTIAL** | the live screens exist and read through `@/data/queries`; on `app` the live tables are **empty**, so a brand sees nothing |
| 5 | **Images** | only the READ proxy `platform-cdn-img` | **DOES NOT EXIST (upload)** | a grep for `uploadImage` / `storage.from` across `src/lib` returns **nothing** — there is **no way to upload an image**; the "upload SKUs and images" requirement is unmet |
| 6 | **Messaging** | `src/next/screens/brand/…Messages…` + `src/lib/messaging/email.ts` | **PARTIAL** | the message screens and the messaging seam exist; on `app` the messages table is empty |
| 6b | **The deal room** | — | **DOES NOT EXIST** | a grep for `dealRoom` / `DealRoom` across `src/` returns **nothing**; the M4 milestone already recorded "the deal room does not exist today" |
| 7 | **Per-brand purchase orders** | `src/next/screens/brand/BrandPurchaseOrdersView.tsx` (live) | **PARTIAL** | the live screen exists and reads through `@/data/queries`; **tenant-scoped** server-side (RLS + `resolvePinnedTenant`); on `app` there are **no POs** |
| 8 | **PO acceptance** | `src/lib/commerce/poAcknowledgementWindow.ts` + `poAcknowledgementCompleteness.ts` + `poAcknowledgementNotifications.ts` | **PARTIAL** | the window + completeness rules and the acknowledgement notifications exist; the live view acts only when `poAcknowledgementWindow(po).inQueue`; nothing to accept on `app` |
| 9 | **Shipments** | `src/next/screens/brand/BrandLogisticsScreen.tsx` (live); `src/lib/dhl`, `src/lib/palletline` | **PARTIAL** | the live screen exists; **DHL real booking is REFUSED by DHL (error 8008, account `238152931`)**; Palletline is present; shipment creation is PO-gated |
| 10 | **Reporting** | `src/next/screens/brand/BrandAnalyticsScreen.tsx` + `BrandReports.tsx` | **PARTIAL** | the screens exist and read through `@/data/queries`; on `app` they would render **empty** |
| 11 | **Pitches to Magic Spoon and Predo** | — | **DOES NOT EXIST** | a grep for `Magic Spoon` / `Predo` across `src/` returns **nothing**, although D-12 recorded them as Core prospects — the decision is **unimplemented** |
| 12 | **Access control (the owner's condition)** | `supabase/functions/_shared/approvedAccounts.ts` + `platform-auth-session` | **REAL** | verified **end-to-end** this session: an unapproved account is refused (403 `ACCOUNT_NOT_APPROVED`); the same account once approved is admitted (200 + a session); a brand asking for Super Admin is refused (403 `AUTH_ROLE_ESCALATION`) |
| 13 | **The data mode** | `src/config/activeHost.ts` → `environmentModeForHost()` → `src/config/environment.ts` | **REAL** | the address decides: `demo` = the sample data, `app` = live only, and **empty is the correct live state** (`seedFallback` returns `[]` in live) |
| 14 | **Email** | `supabase/functions/send-email` (Resend) + `src/lib/mail/templates.ts` | **PARTIAL** | the deployed function now supports **Resend** (verified live); the decision emails' recipient and links are fixed (EM-B1); the **layout, the six templates and the demo allowlist are NOT built** (EM-B2/B3/B4) |

## THE SHORTEST FIX LIST, WITH TIMES (in the order that unblocks the most)

| # | Fix | Why it blocks a first brand | Rough effort |
|---|---|---|---|
| 1 | ~~**ONE onboarding flow — the 8-step — that SAVES to the live tables** (and remove the 6-step leftover)~~ — **DONE on the platform (2026-12-12): §R8-M1 (the answers save) + §R8-M2 (the 6-step leftover removed)** | without it a brand's answers and its brand record are not kept, so every screen stays empty | **DONE** |
| 2 | **Image upload** (the read proxy exists; the write path does not) | "upload SKUs and images" cannot be done at all today | **1–2 days** |
| 3 | **The deal room** | it does not exist, and it is part of the bare-basics loop | **2–3 days** |
| 4 | **The brand account link / invite** (so a brand is actually given a way in) | an approved account still needs Mercenta to create it and hand over a password | **2–3 days** |
| 5 | **The welcome / activation emails** (EM-B2 + EM-B3 + EM-B4) | a brand cannot be told it is approved | **2–4 days** |
| 6 | **Prove the live read path with real rows** (the seam exists; prove it end to end) | today every brand screen would render empty, which is honest but untested | **1–2 days** |
| 7 | **The Super Admin screen that GRANTS approval** (R37) | approving an account is still an API call, not a console action | **1 day** |
| 8 | **A Playwright e2e suite for the platform** ("every button, every screen") | nothing browser-driven on the platform is covered today | **3–5 days** |
| 9 | **The feature switches** (live only, server-enforced, audited) | the owner's explicit requirement | **~5 days** |

**Rough total to a safe first brand: about 3–4 weeks of focused work.** *(These are estimates —
**ASSUMPTION** — and each needs its own verified session.)*

## WHAT I COULD **NOT** TEST — stated plainly

- **No browser-driven step was run.** Testing on `demo` needs a signed-in brand account, and I hold no
  password for one; the approved-accounts work means an account must be approved *and* have a password.
  Everything that needs a signed-in browser is marked **NOT TESTED**, not implied to work.
- **The live hosts were probed read-only** (`HTTP 200` on both; `app` serves the 2026-12-07 build).
- **I did not create a brand account to test with** — creating live accounts is a provisioning decision,
  not a report step.

## WHAT I NEED FROM YOU

1. **A test brand account on `demo`** (email + password, approved) — it unblocks every browser-driven
   check in this report and in R8.
2. ~~**Confirmation that the 8-step flow is the one to keep** (D-1 says yes) — I will then remove the 6-step
   wizard as the leftover it is.~~ **DONE (2026-12-12).** D-1 confirmed the 8-step flow; **§R8-M1** made it save
   and **§R8-M2** removed the platform's 6-step leftover. The **homepage's separate duplicate copy** of that
   wizard remains and is **R22** (the owner's deferred decision on the duplicate app copy).
3. **The first-brand switch set** — which of the brand screens a first brand should see.
4. **A decision on Magic Spoon and Predo** — D-12 recorded them as Core prospects, but **nothing exists in
   the code**; either they are built (R13) or the decision is withdrawn.

---

**VERDICT: NO — a brand cannot log in, onboard and be managed on `app.mercenta.co.uk` today.** The login
and access control are **REAL**; onboarding, images and the deal room are the blockers, and the shortest
path is the nine fixes above (≈3–4 weeks). **Report complete. Nothing was changed.**


