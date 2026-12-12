# PLATFORM SPLIT AND LAUNCH PLAN — 2026-11-29

> **Status: ACTIVE.** The owner's decisions from the 2026-11-29 session are recorded here so no
> future session can re-open them, and so the next session can resume without the transcript
> (`.clinerules/operating-model.md` §12 — CHAT IS NOT PROJECT MEMORY).
>
> Where this document and a chat transcript disagree, **this document wins.** Where it and
> `.clinerules/operating-model.md` disagree, **the rule file wins** and this document is corrected.

---

## 1. What the owner asked for

Separate the **shop-front** from the **platform**, so each has its own home, and make sure real users
never see anything unfinished or pretend.

```
mercenta.co.uk      →  the shop-front (public website only). It links partners to the platform.
app.mercenta.co.uk  →  the platform (brand portal + admin + Super Admin)
demo.mercenta.co.uk →  a demonstration copy of the platform, showing SAMPLE data
```

**Stores** (`repository` = the shared folder of code on GitHub):

| Store | Holds | Serves |
|---|---|---|
| `BitFlexFinTech/Mercenta` | the shop-front only, after the split | `mercenta.co.uk` |
| `BitFlexFinTech/mercenta-frontend-v1` | the platform | `app.mercenta.co.uk` and `demo.mercenta.co.uk` |

---

## 2. Decisions taken (each confirmed by the owner on 2026-11-29)

| # | Decision | Why |
|---|---|---|
| D1 | `app.mercenta.co.uk` opens on the **sign-in** screen — not a second copy of the shop-front | The Nexo pattern the owner named: arriving at the app means you want to sign in |
| D2 | The platform's "doors" **fail shut** — if the switch breaks, the platform stays closed to visitors | An unfinished platform can never be seen by accident |
| D3 | **"Request Partner Access" stays on the shop-front** | It is a sales enquiry, and it keeps working while the platform is shut |
| D4 | `mercenta.co.uk` starts in **"Coming Soon"** mode | Nothing is public until the owner says so |
| D5 | The doors switch is a **prominent card at the top of the Super Admin dashboard** | The owner must not have to hunt for it |
| D6 | The Coming Soon page carries a **"register your interest"** box | So enquiries are not lost while the doors are shut |
| D7 | **One database.** The platform keeps Supabase; no second application, no second store of data | Solo founder: the thing that costs time is *how many systems you run* |
| D8 | The `@mercenta.co.uk` mailbox is read **inside the platform**, in the Super Admin | "I want to view the mails in the Mercenta platform, I don't want to leave the platform" |
| D9 | **EspoCRM is NOT adopted** | Dropped once D7/D8 were chosen. The platform already holds the partner records |
| D10 | The real platform is **always "real data"** — the demo setting is **physically absent** from it | Users must never see sample data |
| D11 | `demo.mercenta.co.uk` is the **demonstration copy of the platform** (unchanged from today) | The shop-front needs no demo copy — it shows no data |
| D12 | **Production readiness comes first** — it gates the Amazon SP-API and Amazon Ads applications, DHL, Xero and everything else | Amazon will not grant interface access to a platform that is not production-ready |

### The two separate switches (do not confuse them)

| Switch | The question it answers | States |
|---|---|---|
| **Site doors** (on `mercenta.co.uk`) | Can a visitor reach the platform? | Coming Soon · Website live, platform closed · Fully live |
| **Data setting** (in the platform) | Are we showing sample data or real data? | Sample · Real |

---

## 3. What Batch A1 found — the platform store is INCOMPLETE

Measured 2026-11-29 with `find` + `comm` against `.reference/mercenta-frontend-v1`:

- This store: **626** files under `src/`. Platform store: **580**.
- The platform store is a **strict subset** — it holds **nothing** this store does not.
- **46 files exist here but NOT in the platform store**, including:
  - whole business areas: `src/data/bws/*` (7 files), `src/data/talent/*` (7 files),
    `src/types/bws.ts`, `src/types/talent.ts`, `src/lib/talent/intelligenceEngine.ts`,
    `src/data/verticalData.ts`
  - admin screens: `AdminFounderCentreScreen/View`, `AdminPartnershipsScreen/View`,
    `src/next/screens/admin/controlCentrePanels.ts`
  - console parts: `src/next/components/ConsolePageHeader.tsx`, `ConsolePanels.tsx`
  - `src/components/ads/*`, `src/components/lovable/*`,
    `src/components/marketing/CategoryPage.tsx`, `PublicImage.tsx`,
    `src/config/categoryGuides.ts`, `src/config/verticals.ts`, `src/content/mercenta.ts`,
    `src/testing/TestProviders.tsx`
- The platform store is missing **all** engineering scaffolding: `supabase/` (36 tables, 59 policies,
  18 server functions), `scripts/` (307 checks), `e2e/` (110 browser tests), `.clinerules/`,
  `.agents/`, `design/`, `deploy/`, `tailwind.config.js`, `playwright.config.ts`,
  `tsconfig.app.json`, `tsconfig.e2e.json`, `tsconfig.functions.json`, `GO_LIVE.md`,
  `PRODUCTION_READINESS.md`, `requirements-registry.json`, `PROJECT_STATUS.md`, `HANDOFF.md`.
- The platform store carries a **copy of 31 `docs/` files** which will describe the wrong state —
  a "describers must match reality" risk (rule `10-describers-must-match-reality.md`).
- The platform store's remote is reachable (`git ls-remote` answered), so it can be updated.

**Conclusion (as measured on 2026-11-29 at §PHASE A1):** "the platform is in `mercenta-frontend-v1`"
was **not yet true**. Completing it is a copying job — the missing material all exists here — not a
rebuilding job.

> **§PHASE A2 — THE PARAGRAPH ABOVE IS SUPERSEDED, DATED, AND KEPT AS HISTORY (2026-11-29).** It was
> correct when written and is **not the current state**. §PHASE A2 completed the copy: the platform
> store now holds the whole platform, and it installs, type-checks, builds, passes its own automatic
> checks and runs its browser tests. The measured record is §3b below. This banner exists so the
> paragraph above cannot be read as today's truth (rule 10 — dated is not historical).

### 3b. What Batch A2 did — the platform store is COMPLETE and proved running (2026-11-29)

Measured, never assumed. All of this is in the platform store
(`~/Desktop/1. Mercenta/.reference/mercenta-frontend-v1`, remote
`git@github.com:BitFlexFinTech/mercenta-frontend-v1.git`):

- **1659** engineering files were copied in from this store (`git ls-files`), taking that store from
  **656** tracked files to **1653**: the 46 missing source files, plus `supabase/` (36 tables, 59
  policies, 18 server functions), `scripts/` (247 validators), `e2e/` (111 spec files, 704 tests),
  `.clinerules/`, `.agents/`, `design/`, `deploy/`, the TypeScript project files (`tsconfig.json` ·
  `.app` · `.node` · `.e2e` · `.functions`) and the tailwind/playwright/eslint/postcss configs.
- **27** files were deliberately NOT copied: the owner's business documents (`Amazon Vendor Central/`,
  `Distribution Prospects/`, `Mercenta Brand Intelligence/`, `Products/`) and the generated
  `Review Zip/` folder. No code references those paths (checked), and none is needed for the store's
  checks.
- Two obsolete AI-Studio leftovers were removed: `bun.lock` (a second lockfile competing with
  `package-lock.json`) and `metadata.json` (a stale AI-Studio descriptor naming a Gemini capability).
- That store's own dev port is **5184** (`strictPort: true`), registered in `~/.cline/DEV_PORTS.md`, so
  it can never share this store's 5182.
- **PROVED RUNNING IN THAT STORE:** `npm ci` installed; `npm run typecheck` **0** errors;
  `npm run build` **ok** (7.7s); the whole automatic-check corpus **218 PASS / 0 FAIL**; the browser
  suite **704 tests — 702 passed, 2 skipped, 0 failed (6.2m)** — the same 702/704 this store records.
- Its git history was un-shallowed (it had held only one grafted commit), so the store is complete
  rather than a snapshot.
- ONE gate needed repointing, never weakening: `validate-data-preservation.mjs` pinned its baseline at a
  commit of **this** store's history, which the platform store's history does not contain, so the gate
  correctly FAILED (rule 10 §5). Its baseline now names that store's own adoption commit (`65c2bda`),
  and the move is provably a no-op for protection — every protected path is **byte-identical** between
  the old baseline and what was adopted (measured: zero files differ).
- Both commits are pushed to `origin/main` there: `65c2bda` (the adoption) and `a8e3660` (the state
  record). This store's own application runtime is **unchanged** by A2.

### 3c. What §PHASE A3-1 did — the sign-in entry is a REAL ADDRESS (2026-11-29, in the platform store)

**THE DEFECT.** The sign-in screen was a RENDER STATE with NO ADDRESS. `'login'` was reached by
clicking “Partner Login” (`openPortal()` → `setEnvironment('login')`), and
`syncAddressForEnvironment('login')` deliberately wrote NOTHING, so the address bar stayed wherever it
was. Two consequences, both real:

- **`/login` rendered the marketing homepage.** That address was ALREADY declared for the sign-in screen
  in two of the platform's own registries — `src/lib/seo/publicRoutes.ts` lists `'/login'` in
  `PRIVATE_ROUTE_PREFIXES`, and `scripts/visual-acceptance.mjs` records the login portal AT `'/login'` —
  yet `parseProductPath('/login')` returns `null`, so nothing resolved it and a visitor reaching the
  sign-in address got the marketing homepage instead.
- **A refresh lost the screen.** Nothing was written, so reloading the sign-in screen put the visitor
  back on `/`.

**THE FIX (platform store, commit `2364ef3`).** `LOGIN_PATH = '/login'` and `isLoginPath()` now live in
the address layer (`src/lib/runtime/productRoutes.ts`, **+36 / −0 — purely additive**); the route
resolves `/login` to the login entry BEFORE the product parse, writes `/login` when the entry is shown,
and recognises it in the Back/Forward handler. Two invariants are preserved:

- **`/login` is NOT a product address** — `parseProductPath('/login')` still returns `null` (fail-closed).
- **A PRODUCT DEEP LINK IS STILL NEVER OVERWRITTEN** — when the address names `/admin/…` or `/brand/…`
  and the session may not enter it, the sign-in screen is shown AT THAT ADDRESS on purpose, so the
  one-click demo login still lands on the requested destination.

**THE GATES (rule 07 — a fix with no gate comes back).**

- `scripts/validate-product-routes.mjs` gained **5 assertions** → **85 PASS / 0 FAIL**: `/login` is
  recognised as the entry (normalised, so `/login/` and `//login` agree), the address is exactly
  `/login`, a non-login address is NOT the entry (fail-closed), the SEO private-route registry declares
  the SAME address, and the address is never indexable.
- NEW `e2e/login-address.spec.ts` (**4 tests**): the declared address renders the sign-in entry; **the
  address SURVIVES A REFRESH**; reaching the entry from the homepage WRITES the address; a product deep
  link is NEVER overwritten. Registered as `pf-a3-signin-address` in `docs/scenario-catalogue.json`
  (**431 scenarios**, no orphan spec) with its human matrix regenerated.
- `scripts/validate-data-preservation.mjs`: the address layer is excluded **EXACT-FILE, never a
  folder**, with the measured evidence — routing/presentation, the same reason `src/lib/seo` is already
  excluded. No business rule, price, seed, migration or commercial term is touched.

**PROVED IN THE PLATFORM STORE:** typecheck **0** · build **ok (9.18s)** · corpus **218 PASS / 0 FAIL** ·
browser suite **708 tests — 706 passed, 2 skipped, 0 failed (6.5m)** (the previous 704 plus the 4 new).
Pushed to that store's `origin/main`.

**WHAT A3-1 DOES NOT DO — A3-2, the recorded next work.** `/` still renders the marketing homepage (D1
requires the platform to land on the sign-in entry), and the shop-front is still inside the platform
store. Removing it touches **17** marketing components (plus the `home/` folder), `publicRoutes.ts` (405 lines), `publicPages.ts`
(2042), `categoryGuides.ts` (478) and `Home.tsx` (414), and **15 spec files + 15 validator files** assert
that surface — every one must become an ABSENCE GUARD (rule 08), never deleted and never weakened. The
UX review of the entry (the `ux-product-analyst` method) recorded two A3-2 findings: `/` must land on
sign-in, and the sign-in screen currently renders the partner application form INLINE while D3 places
"Request Partner Access" on the shop-front, so that link's destination must be settled when the
shop-front leaves.

### 3d. What §PHASE A3-2a did — sign-out returns to the sign-in entry, and EXIT TO SITE is separated from it (2026-11-29, platform store)

**WHAT CHANGED.** `signOut()` used to send the operator to `/` — the shop-front's marketing homepage.
A session-less visitor at the platform belongs at its own front door, the sign-in address (D1), which
has been real and refresh-safe since §PHASE A3-1. `signOut()` now also WRITES `/login` even when a
product path is in the address: the pre-session deep-link preservation exists for the one-click demo
login, NOT for a deliberate sign-out, which must not leave `/brand/overview` in the address bar while
the sign-in screen is displayed.

**THE REAL FINDING — TWO INTENTS WERE CONFLATED INTO ONE FUNCTION.** The in-shell control titled
`Back to homepage` (labelled `Exit to site`) ALSO called `signOut()`. The two intents were
indistinguishable only because both happened to land on `/`. Separating the destinations EXPOSED it:
**four** specs (access-gate, homepage-editor, onboarding-workflow, record-drawer) drive the
exit-to-public-site path through that control, and in the full run **8 tests failed** and pointed
straight at the conflation. Fixed at source: `Header.tsx` now calls an explicit `exitToSite()` (end the
session AND go to the public homepage) while `signOut()` alone returns to `/login`.

**DEPENDENTS UPDATED (rule 08 — every one, in the same change).** Six spec files:

- the now-obsolete `Partner Login` hop removed from the shared `switchTo` helper in
  `deterministic-journey`, `brand-case-workflow` and `po-revision-surfaces`, and inline in
  `commerce-operational-simulation`;
- `runtime-entry` test 8 REPOINTED from the homepage's button to the sign-in screen's heading — the same
  contract (a refused tenant is never rendered, and the entry screen IS shown), stated against the
  surface that now exists rather than one that no longer receives the visitor;
- `e2e/login-address.spec.ts` gained **test 5**: signing out returns to `/login`, never the shop-front.

**PROVED IN THE PLATFORM STORE:** typecheck **0** · build **ok (9.42s)** · corpus **218 PASS / 0 FAIL** ·
browser suite **709 tests — 707 passed, 2 skipped, 0 failed (6.6m)**. Commit `5acab20`, state
`ab54302`, pushed to that store's `origin/main`.

**WHY A3-2b IS ONE ATOMIC CHANGE — MEASURED, NOT ASSUMED.** `scripts/validate-dead-code.mjs` **DC1 FAILS
on any undeclared unreferenced source file under `src/`**, so the marketing surface cannot be un-wired
first and deleted later: the routing/data, the components and the checks that assert them must move in
ONE change. That is why A3-2 was split at the sign-out boundary (a coherent, gateable increment) rather
than started and left half-done — a half-done removal would leave dangling pointers, which rule 08
forbids. The measured inventory is in the platform store's `NEXT TASK`.

---

## 3e. §PHASE A3-2b — STARTED, NOT FINISHED: the SOURCE layer is written, the dependent checks are NOT yet converted (2026-11-29, platform store branch)

**STATE: IN PROGRESS — NOT COMPLETE, NOT VERIFIED.** The work sits on the platform
store's branch **`phase-a3-2b-shopfront-removal`** (pushed to `origin`; commit
`e970148`). The platform store's **`main` is UNCHANGED at `4d929f4`**, so no unfinished
removal sits on the canonical branch (rule 08 / `operating-model.md` §6).

**WHY IT COULD NOT BE FINISHED IN ONE PASS — MEASURED, NOT ESTIMATED.** The removal is
one atomic change (DC1 fails on any unreferenced file under `src/`), and its blast
radius turned out to be **29 validator files** plus the browser specs — each of which
must be REWRITTEN into an ABSENCE GUARD (rule 08: never deleted, never weakened). Four
were converted; **29 remained** when the session stopped. `npm run validate:all` on the
branch reports **189 PASS / 29 FAIL**, and every failure is a check that still asserts
the removed surface.

**WHAT IS DONE — the source layer** (`npm run typecheck` **CLEAN**; eslint clean on
every file touched):

- **`/` lands on the sign-in entry** (D1): the `'home'` environment is RETIRED
  (`src/types.ts`), with its `rbac` / `sessionPersistence` / `App.tsx` branches. The
  cold-load address is normalised to `/login` with `replaceState`; a product deep link is
  NEVER touched (the one-click demo login's contract). The sign-in entry is lazy-loaded
  directly by `App.tsx`; `HomeShell.tsx` is deleted, as is the floating "Open new console"
  button (its only purpose was the marketing homepage).
- **DELETED with the shop-front:** `src/components/marketing/**` (27 files),
  `src/lib/seo/publicRoutes.ts`, `src/config/publicPages.ts`, `src/config/categoryGuides.ts`,
  `src/config/homepageContent.ts`, `src/config/homepageDesign.ts`,
  `src/components/admin/HomepageEditor.tsx` (+ its Super Admin tab),
  `src/components/auth/PartnerApplicationForm.tsx`, and the five files that then became
  unreferenced (DC1): `lovable/ShipmentTracker.tsx`, `shared/UnlockGrowth.tsx`,
  `config/dataProcessing.ts`, `config/homepageImagery.ts`, `lib/verification/linkVerifier.ts`.
- **The homepage-content CMS** (draft/publish data layer + `useHomepageContent` and its
  live-refresh bridge) is removed from `data/api.ts` and `data/queries.ts`. The
  `homepage_content` TABLE stays in migration 001 as schema history — a migration is never
  rewritten — but nothing reads or writes it.
- **`routeMetadata.ts` is rebuilt with NO public-route concept:** `brand`/`admin` are
  `private`, everything else is `unknown`, and both are `noindex, nofollow` with NO
  canonical (a null canonical now also REMOVES the `og:url` mirror). hreflang is gone. The
  localisation-SEO resolver now refuses every path (this store serves no public route)
  while keeping the locale/market/format parts.
- **The two items A3-2b had to settle.** `Exit to site` now signs out and leaves for the
  SHOP-FRONT (`SHOPFRONT_ORIGIN = https://mercenta.co.uk`, declared once in
  `src/config/brand.ts`). `Request Partner Access` on the sign-in screen is now a plain
  LINK OUT to the shop-front (D3) instead of a second, inline copy of its form.
- `src/config/positioning.ts` §12-§14 (public nav, cookie notice, legal-page facts) are
  removed; §1-§11 stay (the compliance/knowledge surfaces still read them).

**WHAT REMAINS — the dependent checks, then proof.** Convert each failing validator into
an absence guard: `validate-built-rows` · `validate-category-guides` ·
`validate-conversion-gate` · `validate-data-inventory` · `validate-data-preservation` ·
`validate-dead-code` · `validate-e6-brand-surfaces` · `validate-homepage-editor` ·
`validate-lift-off` · `validate-localisation-seo` · `validate-phase15-launch` ·
`validate-product-routes` · `validate-production-boot` · `validate-public-claims` ·
`validate-public-links` · `validate-public-page-standard` · `validate-resume-state` ·
`validate-seo-foundation` · `validate-shared-surfaces` ·
`validate-shipment-tracker-surface` · `validate-theme-foundation` · `validate-uiux-redesign` ·
`validate-uk-market-fit` · `validate-visual-acceptance` ·
`validate-visual-acceptance-parser`. Then the browser specs that assert the marketing
pages. Then **typecheck + build + `npm run validate:all` (must be 218/0) + the Playwright
suite (0 failed)** before merging the branch to `main` and deploying.

**ALREADY CONVERTED THIS SESSION (4):** `validate-no-stale-blockers` (the shells on disk
are now exactly three; `Environment` is exactly login/brand/admin) ·
`validate-describers-match-reality` (two live shells) · `validate-preserved-design-surfaces`
(the preserved-surface list no longer names the removed DesignE) ·
`validate-alpha-shim-integrity` (the generated shim was regenerated and committed).

**§PHASE A3-2b — PROGRESS UPDATE (2026-11-29, the session that followed).** The removal is
IN PROGRESS on the platform store's branch `phase-a3-2b-shopfront-removal`, and **20 of the 27
dependent checks are now converted into ABSENCE GUARDS** (three more were converted AFTER this note
was written — `validate-public-links`, `validate-public-page-standard`, `validate-category-guides`;
the counts in the resume block above are the current ones). Converted: `validate-no-stale-blockers` ·
`validate-describers-match-reality` · `validate-alpha-shim-integrity` · `validate-public-chrome` ·
`validate-console-homepage-editor` · `validate-retired-platforms` ·
`validate-preserved-design-surfaces` · `validate-shared-surfaces` · `validate-product-routes` ·
`validate-production-boot` · `validate-homepage-editor` · `validate-shipment-tracker-surface` ·
`validate-data-inventory` · `validate-theme-foundation` · `validate-lift-off` ·
`validate-dead-code` · `validate-data-preservation`. **12 remain** — `validate-built-rows` ·
`validate-category-guides` · `validate-conversion-gate` · `validate-e6-brand-surfaces` ·
`validate-localisation-seo` · `validate-phase15-launch` · `validate-public-claims` ·
`validate-seo-foundation` · `validate-uk-market-fit` · `validate-uiux-redesign` ·
`validate-visual-acceptance` · `validate-visual-acceptance-parser` — plus the browser specs that walk the marketing pages.
`validate-resume-state` deliberately cannot pass on the branch yet: it asserts the record describes
the newest VERIFIED run, and the branch is not verified.

**A REAL DEFECT FOUND AND FIXED IN THIS SESSION (rule 07).** Two checks in the platform store —
`validate-public-chrome.mjs` and `validate-console-homepage-editor.mjs` — hardcoded
`/Users/tadii/Desktop/1. Mercenta` (the SHOP-FRONT store) as their root, so they inspected ANOTHER
project's tree and passed for that reason rather than because this store was healthy (rule 09: a
check must inspect the project it lives in). Both roots now derive from each file's own location,
and each carries an assertion that the hardcoded path cannot return.

**NOTHING HERE WAITS ON THE OWNER.** No credential, no decision.

---

## 3f. §PHASE A4 COMPLETE + THE DEMO PUBLISHED + THE §DOORS GATE + THE WEPREP PROGRAMME (2026-12-01)

**A4 DONE — THIS store is now SHOP-FRONT ONLY (commit `be9b7f2`, pushed to `origin/main`).** The platform —
the whole console (`src/next/**`), the BWS/Talent vertical data areas and the vertical discriminator — has left
this store for `mercenta-frontend-v1`. Every dependent validator was REPOINTED into an ABSENCE GUARD
(`validate-frontend-adoption` FA1–FA5; `validate-e6` F6 with the declared `PHASE_A4_SHOPFRONT_SCOPE`); the four
stale describers (`docs/BWS_*_FIELD_MAPPING.md`, `docs/TALENT_WORKSPACE_FIELD_MAPPING.md`,
`docs/FRONTEND_V1_ADOPTION_2026-11-28.md`) were removed because the PLATFORM store holds its own copies. VERIFIED:
typecheck 0 · lint 0 · build ok · corpus 218/0 · browser suite 688 passed / 2 skipped / 0 failed — the 14 transient
30s timeouts across the two full runs (7 + 7, disjoint sets) were each PROVEN PASSING on targeted rerun against a
fresh dev server (26/26, then 8/8): load-flakes from a stale reused dev server, not regressions.

**THE NEW DEMO IS PUBLISHED + LIVE-VERIFIED (owner decision 2026-12-01: the demo KEEPS `demo.mercenta.co.uk`,
D11 re-confirmed).** `demo.mercenta.co.uk` now serves the PLATFORM store's `main` (`fef0579`): the new platform
that opens on the one-click demo-card sign-in entry (Admin Hub, Super Admin, Brand A Astonish, Brand B Tapatío,
plus the BWS and Talent demo tenants — all present in the repo) with NO marketing pages inside. The runtime sweep
against the live site (`scripts/runtime-sweep.mjs BASE_URL=https://demo.mercenta.co.uk`, fixed at source for the
§A3-2b landing): **RESULT: ALL CLEAN** — SuperAdmin 28 destinations · Admin 17 · Astonish 21 · Tapatío 21, zero
page errors, zero console errors. The demo is kept at the latest VERIFIED committed version at every task close.

**THE §DOORS GATE (commit `cdf60d4`, owner instruction 2026-12-01):** on `mercenta.co.uk` the Login / Explore
Market Fit / Request Partner Access controls are INERT until `app.mercenta.co.uk` is live — a gated click
navigates nowhere (SILENTLY — see §REPOINTED 2026-12-05 below); they keep working on localhost (dev/test) and on
the demo. The ONE owner is `src/config/doors.ts` (`PLATFORM_ORIGIN`, `SHOPFRONT_PRODUCTION_HOST`,
`PLATFORM_READY=false`, `platformLinksGated()` — host-scoped), wired at the three platform-facing actions in
`src/components/marketing/Home.tsx`, gated by `scripts/validate-doors-gate.mjs` (**11 assertions**,
mutation-proved able to fail: `PLATFORM_READY=true` → FAIL, restored byte-identical sha256 `c1ce2feb…`).
**This REFINES D3:** "Request Partner Access keeps working while the platform is shut" is superseded — the
owner's 2026-12-01 instruction is that the button stays inert on mercenta.co.uk until the platform is ready.
**§REPOINTED 2026-12-12 (rule 08/10) — THE DOORS ARE NOW OPEN.** This paragraph records the 2026-12-01
position and is NO LONGER current. The owner's 2026-12-12 decision flipped `PLATFORM_READY` to **`true`**, so
the public **Partner Login** button now navigates to `app.mercenta.co.uk` (its root shows the sign-in view
when signed out); `DG4` in `scripts/validate-doors-gate.mjs` was repointed from FALSE to TRUE in the same
change and is **mutation-proved able to fail**, so a silent flip BACK to `false` still FAILS. The two on-site
features (Explore UK Market Fit, Request Partner Access) were already open (§STAGE 1). Proved live by
`e2e/deployed-partner-login.spec.ts`.

**§REPOINTED 2026-12-05 (owner instruction) — THE GATE IS SILENT; THE PUBLIC SITE NEVER ADVERTISES THE BACKEND.**
This paragraph used to read "they show a dismissible notice instead of navigating", and the gate rendered a
banner carrying `DOORS_NOTICE` — *"The Mercenta platform opens soon. You can explore the live demo at
demo.mercenta.co.uk."* The owner's instruction, on finding that banner and its button on the public homepage:
*"why the hell would you put that on the homepage and add a button that says explore live demo to the public
showing them the backend… delete that message and that button now."* The notice export and the banner are
REMOVED (`src/config/doors.ts`, `src/components/marketing/Home.tsx`); a gated click now returns without
navigating and shows nothing; the **platform store**'s equivalent component
(`mercenta-frontend-v1/src/components/marketing/DoorsNotice.tsx`, which was what the swapped public deploy was
actually serving) is removed in the same change (rule 07 — fixed at source, not mirrored). The two assertions
that REQUIRED the notice are REPOINTED into ABSENCE GUARDS (rule 08), never deleted and never weakened:
`validate-doors-gate.mjs` **DG6** and **DG10** now FAIL if the notice text or banner returns, plus **DG11**, a
whole-class guard over every renderable `src/` file. Proved able to fail: the notice re-introduced as code →
DG6 + DG11 FAIL → restored byte-identical (sha256 `a05a8a01…` for `doors.ts`).

**THE WEPREP FULFILMENT PROGRAMME (owner directive 2026-12-01) — the next workstream.** Mercenta's UK third-party
logistics and fulfilment partner is **WePrep (We Prep E-commerce Logistics and Fulfilment Ltd)** — the declared
3PL partner in the platform store becomes WePrep (replacing Delta Fulfillment). The programme: the two fulfilment
arrangements (Mercenta-managed via WePrep vs brand-managed direct-to-Amazon) as an audited onboarding selection;
the inbound receiving/verification workflow (expected shipment → WePrep receiving report → statuses → Mercenta
review → dispatch authorisation gate); the WePrep pricing structure with history and estimated-vs-actual
reconciliation (the ACTUAL rates are an outstanding dependency for Mercenta to provide — never invented); the
responsibility allocation (brand vs WePrep vs Mercenta); the Amazon Vendor Central wholesale-shipment compliance
communication with Prepaid (TheyPay) default and Collect/WePay gated; the chargeback incident categories +
consequences + financial attribution + approved, PO-linked deductions; the brand disclosures/acknowledgements
with versioning; and the admin controls + reporting. Audit-first (mandatory), then implement verified gaps only,
reusing the existing fulfilment/LogisticsHub/deductions/compliance/audit infrastructure. Registry row:
`weprep-fulfilment-programme` (BUILD).

**STILL PENDING:** A5 — protect `app.mercenta.co.uk` (username + password + noindex); A6 — the rule-file/GO_LIVE
updates (DONE 2026-12-01, see `.clinerules/protection-rules.md` + `GO_LIVE.md`); Part C — the Coming Soon page +
doors switch + register-interest (the shop-front's Coming Soon is what `mercenta.co.uk` should show before
anything else); Part B — the mailbox inside the platform; Part D — production readiness.

---

## 4. The plan

### Part A — the split
| Batch | Goal | Acceptance evidence |
|---|---|---|
| A1 | Inventory both stores | **DONE** — §3 above |
| A2 | Complete the platform store (the 46 files + all scaffolding) and prove it runs | **DONE — 2026-11-29 (§3b).** 1659 engineering files copied in (the 46 source files + all scaffolding); only 27 files deliberately left out (the owner's business documents and `Review Zip/`); the store's own checks pass: `npm ci` · typecheck **0** · build **ok** · corpus **218 PASS / 0 FAIL** · browser suite **702 passed / 2 skipped / 0 failed of 704**. Its own dev port is **5184**, registered in `~/.cline/DEV_PORTS.md`. |
| A3 | Platform opens on sign-in; shop-front removed from it; a real `/login` address | **HALF DONE — 2026-11-29.** **A3-1 DONE (§3c):** the sign-in entry is a REAL ADDRESS — `/login` renders it, **SURVIVES A REFRESH**, and is written when the entry is reached; `parseProductPath('/login')` stays `null` (fail-closed) and a product deep link is never overwritten. Gated: `validate-product-routes` **85 PASS / 0 FAIL** (5 new assertions) + NEW `e2e/login-address.spec.ts` (**4 tests**, catalogue scenario `pf-a3-signin-address`). Proved in the platform store: typecheck **0** · build **ok** · corpus **218/0** · suite **708 — 706 passed / 2 skipped / 0 failed**. **A3-2a DONE (§3d):** signing out returns to the sign-in entry, and the in-shell `Exit to site` control — which had been calling `signOut()` — is now a separate action. **A3-2b REMAINS — ONE ATOMIC CHANGE (measured):** `/` still renders the marketing homepage and the shop-front is still inside the platform store — **17** component files plus `home/`, `publicRoutes.ts` 405 / `publicPages.ts` 2042 / `categoryGuides.ts` 478 / `Home.tsx` 414 lines, and the **15 specs + 15 validators** that assert the surface, each to become an ABSENCE GUARD. `validate-dead-code` **DC1** forbids staging it. |
| A4 | Strip this store to shop-front only — every dependent updated, and the checks that asserted the removed screens turned into "prove it is gone" guards | The shop-front builds and renders; a check fails if platform code returns |
| A5 | Protect `app.mercenta.co.uk` while it is being built (username + password, and kept out of search engines) | The challenge appears |
| A6 | Update `.clinerules/protection-rules.md` + `GO_LIVE.md` — they currently forbid these addresses | The rule files and the project state agree |

### Part B — the mailbox inside the platform
| Batch | Goal |
|---|---|
| B1 | Check the mailbox can be connected (read-only). Nothing exists today: a search of the whole project for mail-collection code returns **zero** results |
| B2 | Build the collection: a scheduled task in the platform reads the mailbox into the **existing** messages store |
| B3 | Build the inbox screen in the Super Admin — every `@mercenta.co.uk` address, threaded, searchable |
| B4 | Replies sent from the platform, with replies routed back in |
| B5 | Declare it in the data inventory and the privacy policy (mandatory — it holds personal data) |
| B6 | Publish and verify |

*Already built and reused by Part B:* the `Message` model (`src/types.ts`), the `messages` table
(`supabase/migrations/011_create_messages.sql`, hardened in `026`), the Messages and Helpdesk screens,
and outgoing email (`supabase/functions/send-email`). **The only missing piece is collection.**

### Part C — the Coming Soon page and the doors switch
| Batch | Goal |
|---|---|
| C1 | Coming Soon page — Mercenta colours, animated, honours "reduce motion" |
| C2 | Doors switch: three states, fails shut, prominent card at the top of the Super Admin dashboard |
| C3 | "Register your interest" writing into the same platform store as the application form |

### Part D — production readiness (the gate for Amazon and everything else)
| Batch | Goal |
|---|---|
| D-1 | A real database — create it, apply the 36 tables and 59 policies, back it up |
| D-2 | Real accounts — proper sign-in, each person's role and company assigned |
| D-3 | Isolation proven — a test that one brand demonstrably cannot see another's data |
| D-4 | Persistence for what matters — brands, applications, purchase orders, compliance, messages |
| D-5 | Failure monitoring + a backup schedule with a restore rehearsal |
| D-6 | The CRM rebuilt — proper layout, real search, a page per brand tying emails, purchase orders, compliance and history together |
| D-7 | Soft launch — two or three friendly brands only |

---

## 5. Inputs needed from the owner (NOT blockers)

1. Whether a new address can be created on the hosting for the platform's demonstration copy — or
   whether `demo.mercenta.co.uk` stays as the only demonstration address.
2. The incoming-mail settings for `@mercenta.co.uk` when the mailbox is connected (Batch B1).
3. Whether Supabase is switched on as part of this programme or later (recommended: **later** — the
   platform runs on sample data meanwhile, and only the owner and testers can reach it).

**Credentials are never a build blocker** (`.clinerules/mercenta-business-model.md`). Every external
path has a working simulation behind the same door, so the platform stays buildable, demonstrable and
testable with no credential at all.

---

## 6. Explicitly NOT in this programme

- **EspoCRM** (or any second CRM / helpdesk application) — dropped by decision D9, recorded so it
  cannot be quietly resurrected.
- Buying or adding a second database system of any kind — decision D7.
- Moving the `@mercenta.co.uk` mail hosting itself. We connect **to** the existing mailbox; changing
  where mail is hosted is a separate, riskier job because it touches the domain's mail routing.
- Any claim of Amazon approval, programme or partnership — forbidden until it is real
  (`src/lib/intelligence/amazonWording.ts`, `AMAZON_PROGRAMME_STATUS = 'not_confirmed_with_amazon'`).
- Making the platform reachable at a public address before it is genuinely finished.
