> **§SUPERSEDED / §REPOINTED 2026-12-12 (R8-M2).** This is the **v1** readiness report. It is superseded by
> `ONBOARD_READINESS.md` (v2). Two of its findings are now CLOSED: the platform's onboarding answers **save**
> (**§R8-M1**, 2026-12-12) and the platform's leftover **6-step** wizard
> (`src/components/brand/OnboardingWizard.tsx`) was **REMOVED** (**§R8-M2**, 2026-12-12). Statements below that
> describe the 6-step wizard as the onboarding are HISTORICAL records of this document's own date.


# ONBOARD_READINESS.md — can we put a real brand on app.mercenta.co.uk today?

> **Discovery-and-test report only.** Nothing was built, fixed, deployed, migrated, installed or changed.
> Plain English; every term explained on first use. Names below are taken **from the code**, never invented.
> **Date:** 2026-12-12. **Method:** read the code, routes, menus, database definitions and functions;
> probed the live hosts read-only. Browser-driven steps need test logins that do not exist yet and are
> marked **BLOCKED** in those words.

## THE VERDICT (one line)

**NO — we cannot safely onboard a real brand on `app.mercenta.co.uk` today.** The **login is real**, the
**menus exist**, and the **isolation is sound**, but the **onboarding does not demonstrably save to the
live database**, the **brand's data (catalogue, POs) comes from the in-memory sample store**, there are
**no end-to-end tests for the platform**, and **`app` is serving the platform even though the project's
own rule says it is not deployed** — so nobody has confirmed it works there.

## PART 1+2 — EVERYTHING FOUND, WITH ITS STATUS

Status words: **REAL** (tested end to end) · **MOCKED** (simulation, no live call) · **PARTIAL** ·
**BROKEN** · **DISCONNECTED** (code exists, nothing reaches it) · **DOES NOT EXIST**.

### A. Getting in (from mercenta.co.uk and from app.mercenta.co.uk)

| What | The platform's own name / file | Status | Evidence |
|---|---|---|---|
| **Partner Login button** | `Partner Login` — marketing components | **DISCONNECTED (by design)** | `src/config/doors.ts` → `PLATFORM_READY = false` gates it on `mercenta.co.uk`; a gated click "navigates nowhere and shows nothing" |
| **Request Partner Access button** | `Request Partner Access` | **PARTIAL** | renders in the marketing nav/footer; the form is `PartnerApplicationForm.tsx` |
| **Explore UK Market Fit button** | `Explore UK Market Fit` | **PARTIAL** | renders; the pre-audit engine exists (`ukMarketFitEngine`, a 155 KB chunk) |
| **The login screen itself** | `Login.tsx` + `RealSignIn.tsx` | **REAL** | `signInWithCredentials` → Supabase `signInWithPassword`; a brand with no tenant is refused |
| **Public routes** | `publicPages.ts` + `publicRoutes.ts` | **REAL** | ~25 marketing routes (`/`, `/how-it-works`, `/for-brands`, `/categories`, `/contact`, `/request-partner-access`, …) |

### B. Onboarding — TWO different flows exist

| What | The platform's own name / file | Status | Evidence |
|---|---|---|---|
| **The 8-step onboarding** | **`BrandOnboardingView.tsx`** — steps: *Brand Identity & Trademark · Hero SKUs & Tariff · Packaging & Palletisation · Origin & Duty · Certificates · Model, Banking & Fulfilment · Agreements & LOA · Operational Rules & Launch* | **PARTIAL** | the 8 steps and labels are **VERIFIED** (gate `validate-onboarding-8step` pins them). **Whether it SAVES to the live database was not verifiable** — no write call found in it |
| **A second, shorter wizard** | `OnboardingWizard.tsx` — **6 steps**: *Brand Profile · Legal Agreement · Banking · Fulfillment Track · Legal Agreements · Operational Guidance* | **PARTIAL / conflicting** | its "Next" caps at **6** (`Math.min(6, s + 1)`). **Two onboarding flows exist and must be reconciled** |
| **Academy curriculum** | `src/config/onboardingCurriculum.ts` | **REAL (data)** | 6 stages; declared, not a screen |
| **Application form** | `PartnerApplicationForm.tsx` + `applicationStore.ts` | **PARTIAL** | demo: **in-memory**; live: the `applications` table, read back by the `platform-submissions` function |

### C. After login — the brand workspace (the platform's 22 brand menu items)

`Dashboard · Purchase Orders · Shipping Portal · Logistics Hub · Returns · Tasks & Deadlines · Calendar ·
Product Catalog · Inventory · Commercial Readiness · Lift Off · Onboarding & Legal · UK Compliance ·
Contracts · Analytics · Advertising · Market Intel · Reports · Documents & Account · Support & Cases ·
Support & Team · Settings`

| Area | Status | Evidence |
|---|---|---|
| The 22 menu items + routing | **PARTIAL** | built by `getNavItemsForVertical()` (Sidebar.tsx) for tier `brand`; screens exist |
| **Product & SKU upload/edit** | **MOCKED** | `ProductCatalog.tsx` reads and writes `@/data/demoStore` (`updateProductCost`); no live-table write found |
| **Image upload** | **PARTIAL** | image hosting via `platform-cdn-img` (a real Supabase function); **not driven here** |
| **Purchase Orders** | **MOCKED** | `BrandPurchaseOrdersScreen` reads the seeded store; the live Amazon account returns **0 orders** |
| **Reporting / Analytics** | **PARTIAL** | `Analytics`/`Reports` screens exist; source is the demo store |
| **Shipments** | **PARTIAL** | shipping wizard + DHL **sandbox** quotes work; booking refused by DHL (8008) |
| **Messages (Live Team Chat)** | **PARTIAL** | durable on the deployed path (Supabase `liveMessages`); in-memory locally |
| **Deal room** | **DOES NOT EXIST** | whole-repo search returns nothing |

### D. Admin side (the platform's admin menu, ~34 items)

| What | Status | Evidence |
|---|---|---|
| **Admin menu structure** | **REAL (structure)** | incl. *Unified Control Centre · Brand CRM & Support · Core Onboarding · Marketing Studio · Outreach & Lead Sourcing · Ads Manager & Spend · Brand Intelligence · Billing · Contract Cycle · Compliance Approvals · Core Messages · Audit Log · Super Admin & RBAC · Integration Settings* |
| **CRM** | **PARTIAL** | `BrandCrmScreen/View` exist; the CRM's data is the demo store / server state |
| **Onboarding pipeline** | **PARTIAL** | `OnboardingPipelineScreen/View` + the `platform-admin-messaging` stage moves |
| **Deal Desk** | **DOES NOT EXIST as a screen** | one **comment** only mentions "Deal Desk term sheets" (`buyResellExplainer.ts:7`) — no screen, no route |
| **Brand Intelligence** | **PARTIAL** | screens exist under admin; prospect data from the demo store |

### E. Email

| What | Status | Evidence |
|---|---|---|
| **Email sending (server)** | **REAL (provider)** | `server/mailSend.ts` → **Resend**; `mercenta.co.uk` domain **verified** (HTTP 200) |
| **Email sending (deployed)** | **BROKEN (mismatch)** | the deployed `send-email` function supports **only Postmark/SendGrid**, but the credential is **Resend** |
| **Automated onboarding emails** | **DOES NOT EXIST** | only **one** route sends mail (`/api/admin/mail/send`, admin-triggered) — no welcome/activation/approval email is generated automatically |

### F. Accounts and the brand↔data link

| What | Status | Evidence |
|---|---|---|
| **Brand account creation** | **DOES NOT EXIST (automated)** | no invite/activation flow found; an account must be created with `app_metadata.tenant_id` by hand |
| **Brand→data link / isolation** | **REAL** | a brand session is **pinned** to one tenant; cross-tenant refused (403 + audit); 38 tables row-level-secured |

### G. Tests and deployment

| What | Status | Evidence |
|---|---|---|
| **Playwright e2e for the PLATFORM** | **DOES NOT EXIST** | `mercenta-frontend-v1` has **no `e2e/` directory** (0 spec files) — "every button every screen" is **not** tested for the platform |
| **Playwright e2e in the HOMEPAGE repo** | **REAL** | `1. Mercenta/e2e/` holds **115 spec files** |
| **`app.mercenta.co.uk`** | **REAL (served) / UNVERIFIED** | HTTP 200 and serves the platform — but the rule says `app` is **not** deployed; a discrepancy, and **nothing** is verified there end to end |

## PART 3 — THE FEATURE SWITCHES (describe only; build nothing)

**What already exists that could carry them (VERIFIED):**
- **the environment owner** — `src/config/environment.ts` (the single `demo | live` switch that reads the address);
- **the doors** — `src/config/doors.ts` (`PLATFORM_READY`, gating Partner Login on the corporate host);
- **the role-based menu** — `Sidebar.tsx → getNavItemsForVertical(vertical, sessionTier)` returns the menu list per vertical (core / bws / talent) and tier (brand / admin / super_admin); `superAdminOnly` and `rbacViewId` already filter items;
- **provider modes** — `src/integrations/types.ts` (`isProviderSimulationSafe`) already gate integrations fail-closed.

**What decides which menu items a brand sees on app vs demo today:** **nothing feature-specific** — the
menu is the same list; only the **data** differs (demo seed vs live empty). So the switch requirement is
**new**.

**The smallest change that delivers it (RECOMMENDATION, not built):**
1. **One owner file** — e.g. `src/config/featureSwitches.ts` — a single list of features, each with an id,
   a label, a default (`live: off`), and the nav item / route it controls. One list, no second copy.
2. **Persist the live on/off state** in the existing platform state (the `platform_admin_state` store),
   written only by a **Super Admin**, each change writing an **audit record** (who, what, when) — the
   platform already has that audit pattern.
3. **Filter the menu** in `getNavItemsForVertical()` (one function) so an off feature disappears from the
   side menu; **and gate the route/server call the same way**, so a brand cannot reach an off feature by
   URL or API (the server already has `requireAuth`/session checks to extend).
4. **Demo ignores the switches** (shows everything), exactly as today.

**Proposed draft switch list (from Part 1 — the brand-facing features):**
`Dashboard` (always on) · `Purchase Orders` · `Shipping Portal` · `Logistics Hub` · `Returns` ·
`Tasks & Deadlines` · `Calendar` · `Product Catalog` · `Inventory` · `Commercial Readiness` · `Lift Off` ·
`Onboarding & Legal` · `UK Compliance` · `Contracts` · `Analytics` · `Advertising` · `Market Intel` ·
`Reports` · `Documents & Account` · `Support & Cases` · `Support & Team` · `Settings` (always on).

**Proposed on for the FIRST brand (smallest safe set):** `Dashboard`, `Product Catalog`, `Purchase
Orders`, `Reports`, `Support & Cases`, `Settings` — everything else off until switched on.

**The switches are Mercenta's own control; no email tool provides them.**

## PART 4 — THE PLAIN ANSWERS

**1. Can a brand reach a login screen on app today, and from where?**
**Yes, but not from the marketing site.** On `mercenta.co.uk` the **Partner Login button is deliberately
inert** (`PLATFORM_READY = false`). A login screen is reachable at the **platform address itself**
(`app.mercenta.co.uk`, which serves the platform). There is **no link from the public site** to it (by
design).

**2. Can a brand complete onboarding on app today, and what happens to its data?**
**Not safely.** The 8-step onboarding screen exists, but **no save to the live database was found**, and a
**second, different 6-step wizard also exists**. So onboarding is **completion-unproven**. This is the
single biggest blocker.

**3. Can it log in, and what does it see? Products/SKUs, POs, reporting — real or mock?**
**Login: real** (Supabase). **What it sees: the menus exist**, but the **catalogue, SKUs and purchase
orders are the in-memory sample store (MOCKED)**, not live data — and the **live Amazon account has zero
orders**. Reporting is **PARTIAL** (screens exist; demo-store data). A **reload loses in-session demo
edits** (the store keeps no browser persistence).

**4. Does the CRM work? Can Mercenta see and manage the brand?**
**Partly.** CRM, onboarding-pipeline and messaging screens **exist** (admin side), and admin→brand
messages are **durable** on the deployed path. But the CRM's data is the **demo/server store**, and there
is **no Deal Desk and no deal room screen** — so "manage the brand" is **PARTIAL**.

**5. Can we send a pitch to Magic Spoon or Predo, and by which feature?**
**No.** There is **no pitch/outreach sending feature** wired to a real channel: "Outreach & Lead Sourcing"
exists as an **admin screen**, but it is not a send-from-Mercenta pitch tool, and there is no automated
email. Sending a pitch today would be **manual, outside the platform**.

**6. Are demo and app separate? Could demo testing touch app data? Who can log in to app today?**
**Not separate.** They **share one database, one auth, one storage, one set of functions and one set of
secrets**; only the **data mode** differs by address. So **a demo write can reach data the live site
reads.** Anyone with a Supabase account can attempt to log in to `app` — there is **no "approved accounts
only" gate**.

**7. How far is the platform from the switch requirement?**
**Moderate.** The **hooks exist** (the environment owner, the one menu function, the audit pattern), so it
is **not a rebuild**. The work is: one owner list, one persistence point, one filter in the menu
function, and the same gate on the server/route. **Describe only — not built.** Estimate: about a week.

**8. For the first brand, would Customer.io (or an alternative) make the bare basics simpler or more
reliable than what we have?**
**For the emails, yes — later; not as a prerequisite.** The bare basics on `app` do **not** depend on any
external tool: the gaps are **onboarding persistence, live data wiring and tests**. Customer.io would
replace the **custom onboarding/welcome/reminder emails** that **do not exist yet** — so adopting it
**now adds a tool instead of removing code**. The recommendation (next section) is to **finish the
platform wiring first**, then wire onboarding emails to a tool rather than hand-code them.

_Note: `app.mercenta.co.uk` and the browser steps are **BLOCKED for full testing** — no test-account
logins exist. The statuses above are from code reading plus read-only host probes, and say so._

## THE TOOLING DECISION — Customer.io and alternatives (VERIFIED from official sources)

**Customer.io, exactly as its own pricing page states (2026-12-12):**
- **Flex** — *free to start, then pay as you go*: **250 active profiles** (people who trigger events or
  engage that month) · **250 stored profiles** (*"all people **and objects** you keep"*) · 50 segments ·
  2 workspaces · unlimited API calls with basic integrations (fair-use) · unlimited push/in-app/Slack ·
  email & SMS available.
- **Rates beyond Flex:** **email = $0.55 per 1,000 sends**; **webhooks = $0.55 per 1,000 calls**;
  **active profiles beyond 250 = $0.02 each**; **stored profiles/objects add-ons "from $30/mo"**;
  **unlimited segments = $250/mo**.
- **Premium** — **starts at $1,000/month, billed yearly**, 14-day trial: custom volume, unlimited
  segments, custom workspaces, premium integrations. **Enterprise** — custom.
- **Data centre:** choose US or EU at sign-up. **A "Startup Program" exists** — eligibility for Mercenta
  Partners Ltd **not verified**.
- **File uploads in forms: not supported** — its docs show forms *connected from outside* (e.g. Tally),
  not file-upload fields. So **our own onboarding form should send events and attributes to Customer.io**;
  logos, images and documents stay in Mercenta's own storage.

**Cost table (my model — ASSUMPTION: 1 brand object + 2 brand users + 4 prospects = 7 profiles/brand;
≈10 emails/brand/month):**

| Brands | People/objects | Over Flex's 250 | Approx. monthly cost (Flex) | Verdict |
|---|---|---|---|---|
| **5** | ~35 | 0 | **~$0** | free |
| **25** | ~175 | 0 | **~$0** | free |
| **60** | ~420 | ~170 | **≈ $30–35** + ~$0.33 email | Flex |
| **100** | ~700 | ~450 | **≈ $40–45** + ~$0.55 email | Flex |
| **250** | ~1,750 | ~1,500 | **≈ $60–100** ("from $30/mo" — **needs confirmation**) | Flex |
| **500** | ~3,500 | ~3,250 | **Flex no longer cheap → Premium ($1,000/mo) justified** | Premium |

**Finding that contradicts the plan:** Premium at ~250 brands is **not** needed for cost — at 250 brands
Flex is likely **$60–100/month** vs Premium's **$1,000/month**. Premium earns its place for **features**,
not volume, until **~500+ brands**. (Uncertainty: Customer.io's exact **stored-profile add-on** tiers.)

**Alternatives (verified where reachable):**

| Tool | What it is | Licence / cost | Fit |
|---|---|---|---|
| **Supabase Auth + Resend (what we have)** | invitations, password resets, activation; our verified domain | already paid; **invite/reset exist in Supabase**, Resend verified | **Keep** — but fix the deployed **provider mismatch** |
| **Novu** | open-source notification framework | open-source core + cloud | **Investigate** — closest to "own it" |
| **n8n** | workflow automation | **"fair-code", not OSI open-source** (self-host free, cloud paid) | **Investigate** |
| **Mautic** | open-source marketing automation | **GPL**; self-host free | **Investigate** — heavy |
| **Listmonk** | open-source newsletter mailer | **AGPL**; self-host free | candidate for bulk email only |
| **Loops / Brevo / MailerLite** | SaaS email tools | free tiers by volume/subscribers | **Investigate** |

**RECOMMENDATION — first brand vs 250 brands:**
- **First brand:** use **what we have — Supabase Auth + Resend** — and fix the deployed provider mismatch.
  Do **not** add Customer.io yet: it would add a tool for emails that **do not exist**, while the real
  blockers are **onboarding persistence, live-data wiring and tests**.
- **At ~250 brands:** **Customer.io Flex** (≈ **$60–100/month**) for onboarding journeys and reminders,
  with **our own form** sending events/attributes. Mercenta stays the **system of record**; Customer.io
  receives **only** the people/attributes needed to send — **never sensitive Amazon customer data**.

## SHORTEST FIXES TO MAKE `app` SAFE FOR A FIRST BRAND (rough effort)

| # | Fix | Why it blocks onboarding | Rough effort |
|---|---|---|---|
| 1 | **Prove and complete onboarding persistence** — one flow (pick the 8-step), saving to the live tables | without it a brand's application/onboarding is not kept | **3–5 days** |
| 2 | **Fix the email provider mismatch** (deployed function ↔ Resend) and add the **welcome/activation** email | a brand cannot be told it is approved | **1–2 days** |
| 3 | **Create the brand account link** (a real invite / tenant assignment) | no way to give a brand a working login | **2–3 days** |
| 4 | **Wire the live Supabase tables into the brand screens** (catalogue, POs) behind the existing mock-first seam | so a brand sees **real** rows, not the seed | **3–5 days** |
| 5 | **Add a PLAYWRIGHT e2e suite for the platform** (Chromium, every menu item/screen) | "every button every screen" is untested today | **3–5 days** |
| 6 | **Add an "approved accounts only" gate** for `app` | anyone with an account can otherwise try to enter | **1 day** |
| 7 | **Add the feature switches** (Part 3) | your explicit requirement | **~5 days** |

**Rough total to a safe first brand: about 3–4 weeks of focused work.**
(These are estimates — **ASSUMPTION** — and each needs its own verified session.)

## WHAT I NEED FROM YOU

1. **Test-account logins** — one brand on `demo`, one on `app` — so the browser/Playwright steps can run
   for real (everything browser-driven is **BLOCKED** without them).
2. **Which onboarding is authoritative** — the **8-step** or the **6-step** wizard (two exist).
3. **Confirmation about `app.mercenta.co.uk`** — it is **serving the platform** while the rule says it is
   not deployed. Is that intended?
4. **Approval of the first-brand switch set** (`Dashboard`, `Product Catalog`, `Purchase Orders`,
   `Reports`, `Support & Cases`, `Settings`).
5. **The WhatsApp preview image** (a 1200×630 picture).

---

**VERDICT: NO — we cannot safely onboard a real brand on `app.mercenta.co.uk` today.** The shortest path
is the seven fixes above (≈3–4 weeks). **Report complete. Nothing was changed. I will wait for your
instruction.**



