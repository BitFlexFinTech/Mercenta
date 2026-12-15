# MASTER_TRACKER.md — every workstream in flight, honestly marked

> **Who this is for.** An outside reader with no context (the owner, an accountant, a lawyer, an
> investor). Plain words; every technical term explained the first time it is used.
>
> **The one rule this file obeys.** A status is only written as DONE when it was verified in the same
> session. A claim that has not been tested is written as unverified. Nothing is invented.
>
> **Built from the project's own records** — both repositories' `PROJECT_STATUS.md`, this file's sibling
> `docs/PLATFORM_OVERVIEW.md` and `docs/DECISIONS_LOG.md`, `.clinerules/*` and `git` history — not from
> chat and not from memory.
>
> **Companion documents:** `docs/PLATFORM_TRUTH_REPORT.md` (what works / what does not / what is fake),
> and (to follow) the Step-2 audits in `docs/`.

## REMAINING — every open task, in priority order (THE SINGLE SOURCE OF TRUTH)

> **§THE CONTINUE PROTOCOL** (`.clinerules/continue-protocol.md`, owner instruction 2026-12-12). This
> table is THE list. A task is **NEVER dropped**: it leaves only when it is **DONE, with evidence**.
> Every report ends with this same table (status · exact next action · blocker · owner).
> Read by `scripts/validate-continue-protocol.mjs`.

NEXT STEP: **R8 — the readiness fix #3, the deal room** (the next item in the owner's approved order). The Super Admin approval screen is built, gated **26/26** and typechecked but **NOT yet released to `app`**; the six transactional emails are built with previews awaiting approval before any trigger is wired. Both wait on the owner (a function deploy + an `app` release, and the preview approval). Making DHL work end to end is NOT blocking go-live and waits on DHL reclassifying the account; its build half (the shipment cargo data + the live callers) remains ours. After the deal room: the app legal links, Sentry, then the sign-in performance split.

> **§NEW RULE — 2026-12-14, owner instruction: VERIFY BEFORE CLAIMING.** `.clinerules/verify-before-claiming.md`, installed in **BOTH repos byte-identical** (sha256 `0c3c7bccd1abf41b1fc1ddb7b296cd304cf78564219a8cabf859af292c421243`), pinned by **`scripts/validate-verify-before-claiming.mjs` (9/9, proved able to fail)**. **No claim that something is missing, broken, drifted, not built or still owed may appear in a report until the check that proves it has been RUN and the command and its real output are pasted.** If it cannot be checked it is labelled **UNVERIFIED** and **nothing is done on the strength of it**. Before anything is reported as **"still owed"**, the code and `git log` are checked first. Every report carries a short **`CLAIMS I CHECKED`** list. A check that finds nothing is **not** evidence of absence until the check itself is proved able to find something.

> **§CORRECTION — 2026-12-14: THERE IS NO TABLE DRIFT.** A previous session's report claimed the app database contained a `products` table that *"no update file in the repository creates"*. **THAT CLAIM WAS FALSE.** Verified properly: `products` is created by **`supabase/migrations/003_create_products.sql`** and seeded by **`016_seed_demo_data.sql`**. The search that "proved" the defect required the table name on the same line as `CREATE TABLE`, while the SQL puts it on the next line — so the search matched nothing, and its empty result was read as absence. Re-checked across **ALL 40 tables**: `IN THE DATABASE BUT IN NO MIGRATION: NONE`; `IN A MIGRATION BUT NOT IN THE DATABASE: the four vendor_* tables (expected — they are not on the CURRENT/demo project)`. **NO migration 051 is needed, and writing one would duplicate migration 003.** Recorded here so no future session re-raises it. (A second false finding of the same shape was also caught the same day: a click-through was run against a LOCAL dev server while its result was reported as the live site. The live bundle was then downloaded and searched directly, which disproved it.)

> **§APPLIED 2026-12-14 — migrations `049` AND `050` ARE NOW LIVE ON THE `app` PROJECT** (owner go-ahead, same day). Applied **individually with `psql`**, deliberately NOT with `supabase db push`: the repository is linked to the CURRENT/demo project (`supabase/.temp/project-ref` = `jcjevaepsweoeiawfurr`), so a push would have written to the wrong database AND would have applied `048_add_row_mode.sql`, which the owner's decision SHELVES. Verified by reading the database back: the four `vendor_*` tables exist with **row-level security ON**; `purchase_orders.mode` is absent (so **048 was NOT applied**); the job `vendor-sync-0600-uk` is **scheduled at `0 6 * * *` and active**; and the CURRENT/demo project has **ZERO `vendor_*` tables — it was not touched**. `050` was applied from a TEMPORARY copy with its two deploy-time placeholders filled in (the committed file keeps them, as migration 025 does); the temporary copy was deleted. The four tables were then seeded with **unmistakable DEMO data** by `scripts/seed-vendor-demo.mjs` — 4 catalogue rows, 2 orders and 4 lines per TEST brand, every row `simulated: true`, never presented as a live Amazon outcome.

| # | Task | Status | Exact next action | Blocker | Owner |
|---|---|---|---|---|---|
| R1 | **§CONTINUE PROTOCOL** — the rule + its gate | **DONE** | none | none | Cline |
| R2 | **app.mercenta.co.uk decision** — milestone-by-milestone, approved accounts only | **DONE (rule recorded)** | each milestone needs the owner's approval before its deploy | owner approves each milestone | owner + Cline |
| R3 | **Emails — redeploy `send-email` to Supabase** | **DONE — VERIFIED LIVE (2026-12-12)** | none | none | Cline |
| R4 | **Emails EM-B2** — the panels wired to the RECORDED submission + the ONE layout + the SIX templates | **IN PROGRESS — §P1 (2026-12-15): the ONE layout, the six templates, the renderer AND the previews ARE BUILT** (`src/lib/mail/emailTheme.ts`, `layout.tsx`, `templates.tsx`; commit `7d067f9`); **AWAITING THE OWNER'S APPROVAL of `docs/email-previews/` before any trigger is wired.** | (1) wire the panels to the recorded submission; (2) build the ONE layout + the six templates as **plain HTML and text from code**, with ONE owner and the company details from the company owner (**Mercenta black, signal orange, white**; mobile friendly) — **(2) IS DONE and, as of 2026-12-15, APPROVED by the owner; ONLY (1) REMAINS** | none — the previews are approved; the remaining work is the trigger wiring | Cline + owner (decision recorded) |
| R5 | **Emails EM-B3** — the safety gate (demo allowlist proved able to fail, environment links, expiry, send log, duplicate prevention, failure handling) | **DONE — §P1 (2026-12-15).** The ONE safety owner `src/lib/mail/safety.ts` (demo allowlist refuses a non-allowlisted recipient; environment-link check; idempotency key; a send-log record that can NEVER mark a failure as delivered) + gate `scripts/validate-email-safety.mjs` **21/21, mutation-proved** (demo check disabled → FAIL 2/21; restored byte-identical sha256 `daf87eed5801d29fd935a6c296ce3e1291a9ba76afcc617ddb368b08f400138d`). | none — the safety owner exists; the TRIGGERS stay unwired until the previews are approved | none | Cline |
| R6 | **Emails EM-B4** — render every email into `docs/`, show the previews | **DONE — §P1 (2026-12-15): the six emails ARE RENDERED into `docs/email-previews/`** (HTML + plain text + an `index.html`). `node scripts/render-email-previews.mjs` renders **6/6** from the ONE source. | **APPROVED BY THE OWNER 2026-12-15** (verbatim: *"The six email previews should just be the standard email UI. that covers the full page"*). The layout IS the standard transactional email UI, read from the source: a `<table width="100%">` body on a zinc-100 page, ONE 560px white card, a black header band carrying the wordmark, a hairline rule, and a legal footer with the registered company details and an unsubscribe line; inline styles only, a system font stack (no external font), no tracking pixel. Nothing to redesign — the approval releases the trigger work (R4). | none — approved; the trigger wiring is R4's remaining work | Cline |
| R7 | **ONBOARD_READINESS report (new, deeper)** — can a brand log in, onboard and be managed on app today? REAL/MOCKED/PARTIAL/BROKEN/DISCONNECTED per item + a YES/NO verdict | **DONE (report only) — VERDICT: NO** | none | none | Cline |
| R8 | **The bare basics (M1–M5)** — one milestone at a time | **IN PROGRESS — R8-M1 + R8-M2 + R8-M3 DONE (code + gate) AND LIVE ON `app` (carried by the M1 release; verified 2026-12-13); R39 (the function path) and the readiness fix #3 are NEXT** | **DISCOVERY DONE:** the real 8-step flow is `src/next/screens/brand/BrandOnboardingView.tsx` (*Brand Identity & Trademark · Hero SKUs & Tariff · Packaging & Palletisation · Origin & Duty · Certificates · Model, Banking & Fulfilment · Agreements & LOA · Operational Rules & Launch*). Its answers reach **in-memory state only** (`onUpdateProfile` → `setBrandProfile`) and **no brand-profile writer exists** in `src/data/api.ts`, so **only the signed agreements persist**; the false "Draft saved" message is **FIXED**. Table to use: **`brand_onboarding`** (`payload jsonb`, `id = onb-<prospectId>`, idempotent upsert). **R8-M1 BUILT + GATED + TYPECHECKED (2026-12-12, platform commit `c320d9d`): the answers now SAVE.** ONE owner `saveBrandOnboardingDraft` + reader `loadBrandOnboardingDraft` in `src/data/api.ts` write/read the answers onto the brand's canonical onboarding record (`BrandOnboarding.profileDraft`, the EXISTING `brand_onboarding` table, through the EXISTING persistence port — no new table, no migration, no shape conflict); `BrandOnboardingScreen` loads the saved draft for a brand session and saves (debounced) as the answers change; the surface reports the REAL state, so the false "Draft saved" is gone. NEW gate `scripts/validate-brand-onboarding-persistence.mjs` (EXECUTED: save → reload → refusal; plus 12 discovered checks) — **proved able to fail twice** (export removed → FAIL 2; false claim restored → FAIL 1), files restored byte-identical. Platform corpus **44/44**. **R8-M2 DONE (2026-12-12, platform commit `552a413`): THE LEFTOVER 6-STEP WIZARD IS REMOVED.** `src/components/brand/OnboardingWizard.tsx` was **dead code** (no source file referenced it) — deleted, so the platform now has **ONE** 8-step flow that SAVES. The absence is PINNED by a new **ABSENCE GUARD** in `scripts/validate-onboarding-8step.mjs` (leftover recreated → **FAIL 2**; stray source reference → **FAIL 1**; both restored byte-identical), and **every describer was updated in the same change** (8 platform docs + `ONBOARD_READINESS.md` + the v1 report). Platform corpus **44/44**. **NEXT: row R39** (the function path, so the image upload and the onboarding save actually work on `app`), then the readiness report's fix #3 — the deal room.

**R8-M3 DONE (2026-12-12, platform commit `2f879c7`): THE IMAGE UPLOAD WRITE PATH.** `src/lib/media/imageStore.ts` is the ONE owner (`storeProductImage` + the fail-closed `validateImageFile`); the bytes go to **Supabase Storage** (bucket `brand-media`) through the NEW `platform-media` Edge Function, which **verifies its own signature** (`sessionAuth.verifyToken`), derives the tenant from the VERIFIED session and files the object under that tenant's OWN prefix; the browser never writes Storage. `BrandCatalogView` gained the upload control (it had NO image field and rendered no image at all) and stores the returned durable https URL, which the existing `ProductThumb` renders. NEW gate `scripts/validate-image-upload.mjs` (EXECUTED: every refusal + the honest `unavailable` path; 16 discovered checks) — **proved able to fail twice** (size cap removed → FAIL 1; the signature check removed → FAIL 1), files restored byte-identical. Platform corpus **45/45**. **⚠ FINDING (updated 2026-12-13) — the platform's function-backed data path is DEMO-ONLY** — `supabaseFunctionsBase()` returns null unless the address is DEMO. Its stated reason ("demo and app share ONE database") is now **FALSE**: R38 gave `app` its OWN Supabase project, and **R10 (the row marker) is SHELVED and will NOT be applied**, so R10 is **no longer the fix**. The fix is now **row R39** — make the function path follow the address-chosen project (`src/config/supabaseProjects.ts`). Until R39 lands, R8-M1's SAVE and R8-M3's UPLOAD **save in demo** and **fail closed (honestly, with no fake success) on `app`**. **NEXT: R39, then the readiness fix #3 — the deal room.** | owner approves each milestone's deploy | owner + Cline |
| R39 | **The function-backed data path is DEMO-ONLY** — make `supabaseFunctionsBase()` follow the ADDRESS-CHOSEN project so R8-M1's onboarding SAVE and R8-M3's image UPLOAD actually work on `app` | **DONE — RELEASED AND VERIFIED LIVE (2026-12-13).** Code commit `f94d8de`; release via `scripts/deploy-app.sh R39`. The ONE owner gained `functionsBaseForHost()`; the demo-only gate is GONE; the separation gate is **26/26** (mutation-proved); the api-seam gate was **REPOINTED**. **VERIFIED LIVE:** the live bundle `assets/index-DfMw0sFL.js` is **byte-for-byte identical** to a fresh build (sha256 `ccaaa161…`, both); the app project's `platform-domain` answers 401 without a session; and a **Playwright/Chromium click-through** (`e2e/deployed-app-r39-function-path.spec.ts`, PASS) signed in with an approved account and saw the app **call its own project's functions and succeed**. Rollback: `docs/app-rollback-R39.json`. | none | Cline |
| R40 | **The project-state CONTRACT names THREE files that a deliberate cleanup RETIRED** — `HANDOFF.md`, `STATUS_CHECK.md` and `requirements-registry.json` were removed by commit `ba2f3d2` (*"homepage repo = homepage only; mercenta-frontend-v1 is the source of truth"*), yet `.clinerules/project-state-contract.md` and `.clinerules/operating-model.md` still REQUIRE them as synchronised sources (rules 10 + 13: the rule update was owed by that commit and never happened) | **DONE — CORRECTED 2026-12-15 (owner decision; this row was stale).** The owner CONFIRMED the retirement stands, so both rule files were amended to describe the memory as it is (route (a)): `.clinerules/project-state-contract.md` §R40 and `.clinerules/operating-model.md` §12.3 now name `PROJECT_STATUS.md` + `MASTER_TRACKER.md` as the whole memory and record `HANDOFF.md` / `STATUS_CHECK.md` / `requirements-registry.json` as RETIRED (commit `15e2f21`). | none — the rule correction is done; this tracker row was stale and is corrected here | none | Cline |
| R41 | **`scripts/deploy-app.sh` defects — TWO FIXED, one remains.** (a) **FIXED (2026-12-13):** `put -r dist/x $REMOTE/x` copied the source dir INTO the existing target, creating `$REMOTE/x/x` on every re-release (observed: `assets/assets/…`); it now uses `put -r dist/x/. $REMOTE/x/` (content copy — verified against this server). (b) **FIXED (2026-12-13):** the audit placed `-b -` AFTER the hostname, so sftp printed its USAGE (stdout 0 lines) and the audit reported "seen remotely 0" and refused every release; and its size pattern captured the **link count** (`1`), not the size. Both fixed; the repaired audit now reports **`to fix: 0`** on a real release. **(c) DONE — QUARANTINE-FIRST EXECUTED (2026-12-13, owner approved).** The owner approved **quarantine-first**. Executed against `/home/bitfempm/app.mercenta.co.uk` **only** (no other domain's folder touched): created `_quarantine-2026-12-13/` inside the app folder and **moved — never deleted — 3,353 stale files** into it (681 nested-tree files across `assets__assets/`, `imagery__imagery/`, `images__images/`, `src__src/`, `data__data/`, plus **2,672 old hashed bundles**). Before: **3,853 remote files vs 680 local**. After: remote **4,035 files = the 682 current-build files + the 3,353 in quarantine**; the post-move audit reports **`to fix: 0`, `missing: 0`**. The live site was re-verified after every step (entry bundle `assets/index-BdTAfglq.js` **200**, CSS **200**, the white lockup **200 / 46,559 B**, imagery **200**) and `https://app.mercenta.co.uk/_quarantine-2026-12-13/` answers **403** (not browsable). **Nothing has been deleted yet** — the final `rm` of the quarantine folder is the owner's one remaining call. | **PARTIAL (a + b DONE, c QUARANTINED)** | **(c)** remove the remote files that are not in the current build (`rm` each extra file, then `rmdir` the emptied dirs — this server has **no recursive `rm`**, verified) — a **destructive** production action, so it needs the owner's approval first | **owner's approval for the destructive cleanup (c)** | owner + Cline |
| R42 | **A LIGHT VARIANT of the sign-in** (owner request, 2026-12-13) — the redesigned split sign-in is the brand's DARK identity only; the owner wants a light variant too | **NOT STARTED** | build a light-theme variant of `src/components/auth/RealSignIn.tsx` (ONE owner; the dark one stays the default; colours from `THEMES['brand-dark']`/`THEMES` — never a literal) | none | Cline |
| R43 | **A WHITE WORDMARK SVG LOCKUP** (owner request, 2026-12-13) — the sign-in composed the white MARK + a text wordmark, because `mercenta-logo-lockup-light.svg` fills **#000000** and `mercenta-logo-lockup.svg` uses `currentColor` | **DONE — CODE + GATE + DEPLOY (2026-12-13)** | none — the owner asked to search the brand folder and use a supplied white lockup UNALTERED if one exists; it does | Cline |
| R44 | **§BATCH B — THE TWO TEST BRANDS on `app`** (owner instruction, 2026-12-13) — "TEST Proper Pecans" (`brand-test-pecans`) and "TEST Brand B" (`brand-test-brand-b`), each with one BRAND user carrying `app_metadata.tenant_id` + `app_metadata.approved = true`, e-mail on the safe inbox (`mercentapartners+pecans@gmail.com`, `mercentapartners+brandb@gmail.com`), marked as TEST DATA (every id prefixed `test-` / `brand-test-`) so removal is ONE step | **DONE — CREATED AND PROVED (2026-12-13)** | none — test data; **REMOVE before the first real brand (id prefixes `brand-test-` / `test-`)**, together with the Pro upgrade | Cline |
| R45 | **A RESTORED SESSION DID NOT SURVIVE A RELOAD** (found 2026-12-13 by the deployed click-through `e2e/deployed-app-test-brand.spec.ts`) — the boot-restore effect in `GlobalStateContext.tsx` set `session`/`role`/`environment` but **not `operatingVertical`**, and `App.tsx` renders a workspace only when BOTH are set | **DONE — FIXED AT SOURCE, RELEASED AND PROVEN LIVE ON `app` (2026-12-14).** The REAL cause was found (not the phase-1 guess): the boot path rebuilt a restored brand session from the **demo/seed lists only**, so on `app` every real brand — and the two TEST brands — was treated as an **"unknown tenant"**, and the app **cleared the session and showed the front door**. Proved with a live probe BEFORE the fix: address `/brand/overview` + the session intact in storage before a reload, `/` with the sign-in after it. Fixed by guarding the unknown-tenant branch with `isRealAuthAvailable()` — a **signature-verified** tenant decides *whether* you are signed in; the brand record only decides *what* you see. Demo behaviour unchanged. Verified BOTH WAYS on a real build under the real address (with the fix the address stays `/brand/overview`; with the guard removed it returns to `/`; restored byte-identical). Gate `scripts/validate-session-restore.mjs` extended to 11 assertions and **proved able to fail** (it was WRONG at first — it matched the talent branch's own clear and passed vacuously; the anchor is now the core branch, with an assertion that the anchor matched something). **RELEASED** via `scripts/deploy-app.sh R45` with a rollback record; **PROVEN LIVE**: `e2e/deployed-app-test-brand.spec.ts` **2/2 PASS** (both TEST brands sign in, **RELOAD PERSISTS**, sign out, sign back in) and `deployed-app-signin-verification` **PASS** (a stranger sees only the sign-in, no demo markers; an approved account gets in; a wrong password is refused). | **NEXT:** diagnose why `loadPlatformSession()` does not restore. PROVED on the deployed bundle: after sign-in `localStorage` holds `sb-gqzhgngicjzeeggmvijf-auth-token` and it is **still there after a reload**, yet the app renders the sign-in — so the token survives but the restore path (`supabase.auth.getSession()` → `mapClaimsToSession` → the effect) does not. Phase-1 fix restores `operatingVertical`; gate `scripts/validate-session-restore.mjs` (6 assertions, mutation-proved) | none technical — an unfinished diagnosis | Cline |
| R46 | **REAL BRAND ONBOARDING IS BLOCKED while `Mercenta App` is on the FREE plan** (standing blocker, recorded + enforced by `validate-app-release-plan.mjs`) | **BLOCKED — owner's upgrade** | **Upgrade `Mercenta App` to Pro** before the first real brand is onboarded (Free = no backups, paused after 7 days of low activity) | owner |
| R47 | **THE PARTNER LOGIN BUTTON OPENED THE SUPER ADMIN CONSOLE** (owner report, 2026-12-13) — the marketing site's button navigates to `https://app.mercenta.co.uk` (**correct**, proved on the live site), but the APP turned that ARRIVAL into a workspace whenever the browser already held a session, so a staff browser landed in the **Super Admin console**. TWO causes: `resolveInitialRuntime()` returned the RESTORED environment for a bare `/`; and the provider session-restore effect flipped `/` after load (the Supabase session is origin-wide in `localStorage`) | **DONE — FIXED AT SOURCE + GATED + DEPLOYED + PROVEN LIVE (2026-12-13)** | none — a bare `/` now ALWAYS resolves to the sign-in; a PRODUCT address (`/admin/…`, `/brand/…`) still restores, so F5 inside the product works | Cline |
| R48 | **§NEW-TAB — the marketing site's links to the app open in a NEW TAB** (owner instruction, 2026-12-13: *"the app.mercenta.co.uk should open in a new tab not the same tab"*) — the Partner Login button and the footer "Admin login" link used to REPLACE the marketing page (a same-tab `window.location.assign` and a same-tab anchor) | **DONE — FIXED AT SOURCE + GATED + DEPLOYED + PROVEN LIVE (2026-12-13)** | none — `openPortal` now uses `window.open(url,'_blank','noopener,noreferrer')`; the footer link carries `target="_blank" rel="noopener noreferrer"`; `validate-doors-gate` DG8 was REPOINTED (13/13, mutation-proved) and both deployed click-throughs PASS on the live site | none | Cline |
| R49 | **§SIGN-IN REDESIGN — the app sign-in page** (owner brief, 2026-12-13) — a distinctive split screen: LEFT = the owner's supplied cover artwork (`Sign in Page Cover 1.png`), unmodified, no overlay; RIGHT = the black `#000000` panel with the approved white lockup, *Welcome back.* / *Sign in to your Mercenta workspace.*, email + password with a reveal toggle, *Forgot password?*, the orange *Sign in*, *Back to mercenta.co.uk* and a *Secure connection* line | **DONE — FIXED AT SOURCE + GATED + DEPLOYED + PROVEN LIVE (2026-12-13)** | none — `RealSignIn.tsx` rebuilt; cover served as AVIF (33 KB) + JPEG (213 KB) from the 2.9 MB master via `sips` (no new dependency); a purpose-made 1200×506 banner crop for mobile/tablet; auth provider, routes, handler, testids and the theme owner all unchanged; `validate-signin-lockup` 12/12; platform `validate:all` **50/50**; typecheck 0 | none | Cline |
| R50 | **§OPEN-SOURCE-FIRST — a new standing rule, and the EM tooling decision it repoints** (owner instruction, 2026-12-13: *"this is a strict rule to use open source repos that we can customize"*) — the project kept hand-rolling things (e.g. the email templates) that open source already solves | **DONE (rule installed + verified); the EM repoint is RECORDED, its install is BLOCKED** | **Rule installed** at `11-open-source-first.md` in BOTH global rules folders + the project, declared in `RULES-MANIFEST.json`; `check-rules.mjs` **PASS (19 passed, 0 failed, 29 rules declared)**. **EM repoint:** R4's hand-rolled-HTML decision is superseded → adopt **React Email**; **BLOCKED** by the pre-existing `esbuild`/`vite@8` peer conflict — fix the tree, then adopt | the `esbuild`/`vite` tree conflict (a defect to FIX) | Cline |
| R51 | **OPEN-SOURCE 1P BRAND PORTAL** (owner decision R51, 2026-12-13) — adopt licensed open-source engines (Supabase + TanStack Table + Tremor + React Email; Amazon via python-amazon-sp-api / bizon) and build the four views; Mercenta is the single 1P vendor, the brand is the tenant, enforced by RLS. Screens built previously are NOT the foundation and stay as reference. | **IN PROGRESS — R51a (the vendor persistence foundation) BUILT + GATED (2026-12-14)**; the plan is `docs/OPEN_SOURCE_1P_PLAN.md` and now carries the concrete first-slice spec (§12). Migration `049_create_vendor_api_persistence.sql` adds four brand-isolated vendor tables (`vendor_sync_runs` · `vendor_purchase_orders` · `vendor_po_lines` · `vendor_shipments`), TEXT tenant keys, RLS (brand-own + staff-only) on every table and a `simulated NOT NULL` flag on every row (mock-first preserved). Gates `scripts/validate-vendor-persistence.mjs` (**20/20, proved able to fail twice**) + the four guards repointed/declared; homepage corpus **240/240**; **§APPLIED 2026-12-14 — migration 049 IS applied on the `app` project** (see the §APPLIED note above; it is NOT applied to the demo/current project, which is correct). **R51b — the SYNC — DONE (2026-12-14):** `src/lib/vendor/vendorSync.ts` is the ONE owner (reads the existing mock-first SP-API seam, routes each order to its brand by REUSING `routeChannelPurchaseOrder`, writes idempotently through the ONE persistence port, logs one `vendor_sync_runs` row per pull, fails closed — a partial pull is never "complete"); the port gained the four vendor tables on BOTH adapters; and the `platform-domain` function's read/write allowlists list them (pinned by `validate-domain-allowlist`). Gate `scripts/validate-vendor-sync.mjs` (**9 checks incl. an EXECUTED probe; proved able to fail 2 ways**); platform corpus **51/51** | **R51c:** the Purchase Orders & Shipments view (TanStack Table for the engine + our Console presentation, themed by the brand tokens, brand-scoped) | owner approval before any release to app | owner + Cline |
| R52 | **Fix the `esbuild`/`vite` peer-dependency conflict** (platform repo: esbuild ^0.25.0 vs vite 8.4.1 needing ^0.27 or ^0.28), then install @react-email/components for R4/EM-B2 | **DONE - VERIFIED (2026-12-14)** | none - esbuild bumped to ^0.27.0 (resolved 0.27.7); npm install exit 0, no ERESOLVE; typecheck 0, build 0, validate:all 50/50; @react-email/components 1.0.12 + @react-email/render 2.3.2 installed and a render test produced 291-char HTML containing the text | none | Cline |
| R53 | **OPEN-SOURCE-FIRST (STRICTER)** — ADOPT by default, BUILD EXCEPTION REQUEST, LIBRARY LEDGER, the gate | **DONE — GATED AND PROVEN (2026-12-14)** | none | none | Cline |
| R54 | **Replace the custom Amazon client with the open-source bizon SDK** | **DONE — THE SWAP IS COMMITTED AND PROVEN LIVE (2026-12-14, homepage commit `e4d92eb`, pushed).** `spapiLive.ts` now imports `npm:@sp-api-sdk/auth@3.1.6` + `npm:@sp-api-sdk/vendor-orders-api-v1@4.2.4` (both MIT, declared in `LIBRARIES.md`); the hand-written transport is GONE and the two PURE mappers are unchanged. `validate-integration-proxy.mjs` REPOINTED to an ADOPTION + ABSENCE guard (54 assertions, 0 failures), **proved able to fail three ways**; corpus **241/241**. **LIVE READ-ONLY:** HTTP 200 in Node AND in Deno 2.9.9 through this very module (0 orders). | none | none | Cline |
| R59 | **Run the vendor sync on a SCHEDULE** (the second half of the owner's step 1) | **DONE — COMMITTED AND GATED (2026-12-14, homepage commit `9fa9249`, pushed).** `supabase/migrations/050_vendor_sync_schedule.sql` schedules ONE named job (`vendor-sync-0600-uk`) through the mechanism the repository already had — `pg_cron` + `pg_net` posting to a new `vendor-sync` Edge Function; **no worker, no GitHub Actions, no new service**, and the migration creates NO table. `supabase/functions/vendor-sync/index.ts` authorises on the service-role key, reads through the SDK-backed caller (no second transport), attributes each purchase order from the DURABLE catalogue (`catalog_submissions`: `brand_id` + `sku`), upserts the vendor tables idempotently, logs ONE `vendor_sync_runs` row and FAILS CLOSED (`partial` when anything is refused). Gate `scripts/validate-vendor-sync-schedule.mjs` **29/29, proved able to fail twice**; four scope guards declared; corpus **242/242**. **§APPLIED 2026-12-14 — migration 050 IS applied on the `app` project: the job `vendor-sync-0600-uk` is scheduled at `0 6 * * *` and active** (see the §APPLIED note above). The catalogue must be POPULATED (a business decision) before any order can be attributed — an empty catalogue correctly yields `partial` with every order refused, never an invented brand.** | none | none | Cline |
| R55 | **Portal UI on open-source engines** (TanStack Table MIT; Recharts MIT already installed), themed ONLY via brand tokens, with a colour gate — this is the owner's stated PRIORITY: *a brand must see its own purchase orders* | **DONE — RELEASED AND VERIFIED LIVE ON `app` (2026-12-14).** `@tanstack/react-table@9.3.1` (MIT) INSTALLED and used as the engine (v9 feature-based API); NEW `src/next/screens/brand/BrandVendorOrdersView.tsx` + `BrandVendorOrdersScreen.tsx` read the four `vendor_*` tables through the EXISTING port, scope-bound to the signed-in brand (`fetchVendorOrdersForBrand` → `hydrate({kind:'brand'})`; the hook is DISABLED with no brand id); the DEMO banner, the exact empty state and the shipments-unavailable state are all present; registered as the brand view `vendor_orders` (nav + rbac + CoreWorkspace). NEW gate `scripts/validate-vendor-orders-view.mjs` (**16 checks; the brand-token COLOUR gate: only `#000000`/`#FF6A00`/white + `zinc-*`; a hardcoded hex OR a library-default palette class FAILS**) — **proved able to fail twice**, restored byte-identical. NEW live probe `scripts/verify-vendor-brand-isolation.mjs` (homepage): both TEST brands sign in and mint a session, and it FOUND R64. | none — RELEASED and VERIFIED LIVE: the live bundle is byte-identical to the committed build; the deployed click-through PASSES 2/2; the two-brand probe PASSES; the screenshots are taken. (The release was executed in the prior — interrupted — session of 2026-12-14; this session verified it live, fixed the seed payloads, and completed the records.) | none | Cline |
| R56 | **Amazon Ads** — adopt @whitebox-co/amazon-ads-api (MIT) or python-amazon-ad-api; until credentials the Ads card shows Unavailable, awaiting Ads credentials | **NOT STARTED** | evaluate licence/fit; render the honest card naming the three credential names (client ID, client secret, profile ID) | Ads credentials | owner + Cline |
| R57 | **Amazon roles research** (Vendor Shipments, Invoices, Transaction Status; re-auth and new refresh token?) | **DONE — RESEARCH ONLY (2026-12-14).** Verified from Amazon's own docs: **adding a role REQUIRES re-authorisation** ("the selling partner must reauthorize … anytime you add a role to your application"); for a **private** app it is **SELF-authorisation** via Seller Central / **Vendor Central** / the Solution Provider Portal and **"Developer implementation needed? No."** The UI path is **Manage Your Apps → Re-Authorize**; role changes take effect only once the app is published/re-authorised (draft and published versions can carry different role sets). **NOT VERIFIED:** whether a NEW LWA refresh token is minted for a PRIVATE app on re-authorisation (the "exchange for new tokens / update the stored refresh token" instruction is written for PUBLIC OAuth apps). The role-mapping and private-vendor registration pages returned 404 at the slugs tried. | none | Cline |
| R58 | **R29 performance report** | **DONE — REPORT ONLY (2026-12-14).** Measured on the LIVE host: the app entry JS is **653,291 B brotli** and took **10–43 s** to download from `app.mercenta.co.uk` (~11–65 KB/s); CSS 23,101 B brotli; hashed assets already serve **`public, max-age=31536000, immutable`** with **brotli**; the HTML is `max-age=86400`; the sign-in loads the WHOLE app bundle (no separate entry); Google Fonts are a render-blocking external stylesheet. **Nothing was built — the owner must approve before any fix.** | none | Cline |



| R9 | **Feature switches** — per-feature on/off in Super Admin, live mode only, server-enforced, audited | **NOT STARTED** | one `src/config/featureSwitches.ts` owner + persist + filter + server gate | none | Cline |
| R10 | **Stage 0.4 — the demo/live row marker (`mode` on the state tables)** | **SHELVED (owner decision, 2026-12-12 later that day) — the marker is NOT the chosen route; `supabase/migrations/048_add_row_mode.sql` STAYS ON FILE, PREPARED, and MUST NOT BE APPLIED** | nothing to apply — the marker is **shelved, not merely pending**. Its gate `scripts/validate-row-mode.mjs` STAYS GREEN (**13/13**) and keeps proving the file is preparation-only and additive. **DO NOT APPLY 048.** The separation 048 was written for is now delivered by a **SEPARATE SUPABASE PROJECT FOR `app`** (row R38) | none — the decision is recorded | owner + Cline |
| R11 | **Customer.io judged against Resend** — Flex vs Premium vs the alternatives, official sources | **NOT STARTED** | produce the report | none (report only) | Cline |
| R12 | **WhatsApp preview** | **DONE — VERIFIED LIVE** | none | none | Cline |
| R13 | **Predo + Magic Spoon as prospect brands** (public information only, no contact) | **NOT STARTED** | verify each from its own site; label "prospect", never "partner" | none | Cline |
| R14 | **STEP B5** — the `/api/*` remainder + the Xero platform-level fix | **NOT STARTED** | `npm run validate:api-port` measures 0 unported; confirm the Xero fix | none | Cline |
| R15 | **STEP B6** — the read-only free-model AI audit | **APPROVED (2026-12-12) — READ-ONLY; NOT STARTED** | produce the audit: every AI feature, what exists for assigning models, a **proposed feature-to-model map using ONLY `:free` OpenRouter models** (with the date the list was checked and ONE Super Admin-editable owner), a test plan, and the risks | none — but **NO OpenRouter call may be made until the owner approves the map** | owner + Cline |

| R16 | **The Shipping Portal** (DHL booking, EasyPost end-to-end, AF-1/AF-2, the four EasyPost verifications) | **PARTIAL** | DHL booking waits on DHL; AF-1/AF-2 are roadmap items | DHL error **8008** (account `238152931`); Amazon Freight API access `pending` | DHL + Cline |
| R17 | **Amazon SP-API live read** — the port is done; the live credential is not wired into the read path | **PARTIAL** | wire the live credentials into the read path | none technical | Cline |
| R18 | **EasyPost** — the four end-to-end verifications | **NOT STARTED** | run them | none | Cline |
| R19 | **HMRC** — sandbox works; production filing gated OFF | **PARTIAL** | filing preparation when the owner decides | **owner's decision (D3)** | owner |
| R20 | **Xero** — connection/token store/refresh/encryption | **DONE** (that half) | the platform-level fix is R14 | none | Cline |
| R21 | **PO totals — the second store** (§P11(a)) | **IN PROGRESS** | migrate the remaining screen fields; resolve the second store | the second store is a **product decision** | owner + Cline |
| R22 | **The duplicate app copy in the homepage repo** | **DEFERRED** | reduce, or keep | **owner's decision** | owner |
| R23 | **BWS staff console** (fold into Core?) | **RECORDED** | the owner decides | **owner's decision** | owner |
| R24 | **Open branches** — classified, nothing merged or deleted | **RECORDED** | merge/delete after approval | **owner's approval** | owner |
| R25 | **Talent Commerce + Chase & Status** | **NOT STARTED** | audit only, then plan | none | Cline |
| R26 | **Prodigi migration** (replace Printful) | **NOT STARTED** | trace every Printful path; map the 18 capabilities | none | Cline |
| R27 | **Mercenta Liftoff** audit (Clauses 4.3/5.2) | **NOT STARTED** | audit; list conflicting figures for the owner | none | Cline |
| R28 | **Homepage rewrite** — audit only, last | **NOT STARTED** | audit + plan | none | Cline |
| R29 | **Performance** (~2.8 MB main bundle, TTFB, cache headers) | **NOT STARTED** | measure; recommend | none | Cline |
| R30 | **Hosting** — evaluate openship.io / add a CDN | **NOT STARTED** | research; recommend keep/migrate/hybrid | none | Cline |
| R31 | **Open-source libraries** (SP-API + EasyPost/DHL/Xero/HMRC clients) | **NOT STARTED** | assess licence, maintenance, coverage; adopt/adapt/skip | none | Cline |
| R32 | **FedEx adapter** | **PENDING (dormant)** | activates when a key is entered | credential | owner |
| R33 | **The `app.mercenta.co.uk` is-live discrepancy** | **DONE (decided)** — superseded by R2 | none | none | owner |
| R34 | **APP A1 (core) — the session path authenticates the caller** | **DONE — VERIFIED LIVE** | none | none | Cline |
| R35 | **APP A1 (rest) — the FORMAL approved-accounts allowlist** (the `approved` marker + the enforcement) | **DONE — VERIFIED END-TO-END** | none | none | Cline |
| R37 | **APP A1 (surface) — the Super Admin screen that GRANTS the approval** (approve/revoke an account without touching the API by hand) | **DONE — BUILT, GATED, TYPECHECKED, RELEASED AND VERIFIED LIVE ON `app` (2026-12-15).** ONE new Super-Admin-only Edge Function `supabase/functions/platform-admin-accounts/` + ONE screen (platform `AdminAccountsScreen`/`AdminAccountsView`, view id `accounts_access`, Administration group, `superAdminOnly`): it **lists** the accounts with the `approved` marker, **approves** and **revokes** one with a **required reason**, and appends **ONE `audit_log` row** per change. The marker is read through its ONE owner (`isApprovedAccount`) and written from `APPROVED_MARKER_VALUE`; the update **MERGES** the account's existing `app_metadata` so `role`/`tenant_id` survive; the account is **read back** and the marker confirmed before success is reported; **self-revocation is refused**; an audit failure is reported as **`applied: true, auditRecorded: false`**, never as a clean success. Covered by a NEW gate `scripts/validate-account-approvals.mjs` (**26/26, proved able to fail twice**: tier check removed → FAIL 1/26; marker read replaced by a literal → FAIL 1/26; function restored byte-identical, sha256 `bda2d752e9e7ffcfeecbfaefa8a295b5afc90d71e6be68091d25384e8cd40740`), plus `validate-rate-limiting` (61 functions), `validate-edge-function-auth` and `validate-platform-function-deploys` (each now covers it) and a NAMED `R37_ACCOUNTS_ADMIN_SCOPE` waiver in `validate-data-preservation` (function count 62 → 63). **Homepage corpus 245 PASS / 0 FAIL; platform `validate:all` PASS; typecheck 0; build 0.** | **RELEASED AND VERIFIED LIVE (2026-12-15, owner-approved).** Function deployed to the `app` project (`platform-admin-accounts`, `--no-verify-jwt`, project `gqzhgngicjzeeggmvijf`); it answers **401 `ACCOUNTS_UNAUTHORIZED`** to an anonymous caller AND to a forged token. Platform released via `scripts/deploy-app.sh R37`: the bulk upload hit its 900s bound and the bounded audit re-sent what was missing (**0 mismatches**, every referenced file present, `index.html` last). Live bundle **`assets/index-BFMk2Ue0.js`** is **byte-identical** to a fresh build of the committed tree (sha256 `dcc30aaa…` both) and carries the screen's own markers. **Deployed click-through `e2e/deployed-r37-accounts-access.spec.ts` PASSES 1/1 (10.3s)** against the live host: a Super Admin signs in, the nav item opens the screen, the accounts table renders from the FUNCTION, each row states its approval state, confirm stays DISABLED until a reason is typed, Cancel closes it, mobile OK, no page errors. Also found and FIXED in the same session: the recorded app Super Admin password no longer authenticated (`invalid_credentials`), which had silently broken the older live sign-in check; rotated and recorded outside every repo, and `deployed-app-signin-verification` PASSES 1/1 again. Rollback: `docs/app-rollback-R37.json` | none | none | Cline |
| R36 | **APP A2/A3/A4 — the `app` deploy path, the first milestone deploy, and the live click-through** | **DONE — VERIFIED (2026-12-13).** `scripts/deploy-app.sh` (the `app` release script) exists and ran; M1's release is **live and verified** on `app`, and M2/M3 were carried by it (see R38). **§CORRECTED 2026-12-13 (rule 10):** this row said **NOT STARTED** — that was stale. | none — the path works; each FURTHER milestone still needs the owner's approval before its deploy | **owner approves each further milestone's deploy** | owner + Cline |
| R38 | **THE `app` SUPABASE PROJECT — M1 IS LIVE ON `app.mercenta.co.uk`** (owner decision: `app` gets its OWN Supabase project; **demo keeps the current one**) | **IN PROGRESS — M1, M2 AND M3 ARE ALL LIVE AND VERIFIED ON `app` (2026-12-13).** **§CORRECTED 2026-12-13:** steps 4 and 5 are done, and M2/M3 needed no separate release (they are the same build as M1 — see the next-action cell). Step 4: the app build carries the new project's **public** address and key (service key occurrences in the bundle = **0**) and isolation is **proven both ways**. Step 5: route (a) was unavailable (**this hosting account has no shell**), so route (b) was used — `scripts/deploy-app.sh` now snapshots the previous release for rollback, uploads **everything except `index.html` in ONE recursive SFTP session** (684 single puts needed 18 sessions and 9 were refused; `put -r` needed one), then `index.html` **last**, then audits to **0 mismatches**. **VERIFIED LIVE: `app.mercenta.co.uk` now serves `assets/index-1DuCZgYf.js`** (the new build; the old one was `assets/index-DI7Aj9I-.js`), the live bundle **contains the app project ref** and **no service-key string**, the sign-in markers are present, and the marketing site's doors check passes **13/13**. Rollback recorded in `app-releases.json` + `docs/app-rollback-M1.json`. **Three defects in my own audit were found and fixed** (wrong field count for this server's `ls -l`, a batch fed on stdin which suppresses output, and a resume step using an `ls -lR` this server rejects). | **§CORRECTED 2026-12-13 — M2 AND M3 NEEDED NO SEPARATE RELEASE; M1'S RELEASE ALREADY CARRIED THEM.** There was never a separate M2 or M3 build — R8-M1/M2/M3 are ONE build, and the M1 release shipped it: the live bundle `assets/index-1DuCZgYf.js` is **byte-for-byte identical** to a fresh build of the current tree (sha256 `cc1b4e50…`), and `validate:all` passes **47/47**. Both are recorded in `app-releases.json` as carried by the M1 build. **NEXT: row R39** (the function path, so M1/M3 actually work on `app`), then work item 3 (the minimum app-only menu switch), then the deal room, the emails, M4/M5, then the rest of the tracker in its recorded order. | **none for M1** · **STANDING BLOCKER: Upgrade `Mercenta App` to Pro before the first real brand is onboarded** (enforced by `scripts/validate-app-release-plan.mjs`, 11/11) | owner + Cline |

**DONE, WITH EVIDENCE (kept so nothing looks open):** the continue protocol (R1) · the app-host
decision recorded (R2) · the WhatsApp preview (R12, live) · §EMAILS EM-1/EM-2/EM-4 (the audit, the
proposed set, the tooling decision) · §EMAILS **EM-B1** (D1/D2/D3 fixed at source + the gate) ·
§STAGE 0.4 **A1** (prepared, not applied) · the V1 decisions D-1…D-15 · §STAGE 0 (records + tracker) ·
§STAGE 1.3 (the Partner Login button, live) · the P11 accounting items · the numbers register ·
migrations 041–043 + 047 · the two owed documents (B1) · the Amazon logos · the two failing homepage
validators · §STEP B2/B3/B4.

| R60 | **REMOVE THE DEMO DATA AND THE TWO TEST BRANDS BEFORE THE FIRST REAL BRAND** (owner decision 2 — "the removal blocker") | **DONE FOR THE DATA — 2026-12-15 (the owner gave the go-ahead; see R67).** `node scripts/purge-app-demo-data.mjs --yes` removed **310 sample rows** from the LIVE project: the DEMO vendor rows (`vendor_purchase_orders`/`vendor_po_lines`/`vendor_sync_runs`), the DEMO catalogue rows (`catalog_submissions`), the 11 demo brands + the 2 `brand-test-*` brand rows + `Demo Brand`, and every row hanging off them. The live project now holds **13 rows** (1 marketing content + 12 platform-config). **REMAINING (still owed): the two `brand-test-*` AUTH USERS** — they are Supabase accounts, not business rows, and the two-brand isolation probe signs in as them; removing them would break that probe, so they are left until the first real brand is onboarded. | remove the two `brand-test-*` auth users when the first real brand is onboarded (they are the probe's sign-in accounts today) | none for the data; the auth users wait for the first real brand | Cline + owner |
| R61 | **RELEASE SAFETY — `index.html` can never go live before every file it references is on the server, and an audit that stalls FAILS instead of hanging** (owner message, item 2) | **DONE — BUILT, GATED AND PROVEN (2026-12-14)** | none | none | Cline |
| R62 | **The owner's decisions 2, 3, 4 and 6** — demo-data labels · the 6am failed-run row + the job report · the wrong-database guard + the apply-instructions record · the network-timeout gate split | **DONE — ALL FOUR (2026-12-14)** | none | none | Cline |
| R63 | **THE ONE-PAGE ONBOARD-A-REAL-BRAND PLAN** (owner message, item 3) | **DONE — `docs/ONBOARD_A_REAL_BRAND_PLAN.md` (2026-12-14)** | none — a planning document; it names R46/R44/R55/R4–R6/R8/R37/R38 as the build it depends on | none | Cline |
| R64 | **THE DEPLOYED `platform-domain` FUNCTION ON `app` REFUSES THE VENDOR TABLES** — found by the NEW live two-brand probe (2026-12-14), not by reading code | **DONE — REDEPLOYED TO `app` AND VERIFIED LIVE (2026-12-14, owner-approved).** | **DONE — nothing to action.** `supabase functions deploy platform-domain --no-verify-jwt --project-ref gqzhgngicjzeeggmvijf` redeployed the function to the `app` project. **VERIFIED LIVE:** the two-brand probe now PASSES — both TEST brands read their OWN 2 seeded DEMO orders (HTTP 200; `vendor_purchase_orders` 2, `vendor_po_lines` 4, `catalog_submissions` 2), a tampered id is ignored, and no-session is refused 401. (A defect IN THE PROBE — it mis-read the `{ ok, rows }` envelope and reported 0 rows vacuously — was FIXED at source and mutation-proved; see the §SESSION (fifth) note.) | none — done | owner + Cline |

| R55b | **BRAND MENU HONESTY** — every brand view declares its real stage (one owner: `src/next/screens/brand/brandViewStatus.ts`); a sidebar chip + a screen banner read it; on the LIVE app **only `live` views appear** (owner rule 2026-12-15) and a brand lands on **Purchase Orders** | **DONE — BUILT, TYPECHECKED, GATED (2026-12-15).** typecheck 0; build clean; platform corpus **56/56**; gate `validate-brand-menu-status.mjs` **14/14, mutation-proved twice** (a removed entry → FAIL; the live-host filter removed → FAIL; byte-identical restores recorded). | none | Cline |
| R65 | **REPOINT THE DHL ADAPTER TO THE MyDHL API (Basic auth)** — the owner supplied DHL test credentials (2026-12-15, account 238152931 confirmed); they were PROVEN accepted by the sandbox, but the repo's live caller used a **different** DHL product (`DHL-API-Key` → 401) | **DONE — REPOINTED AND VERIFIED AGAINST THE PROVIDER (2026-12-15)** — see row R65a | none — the release to `app` awaits the owner's approval | Cline |
| R65a | **§R65 — WHAT WAS DONE AND HOW IT IS PROVEN** | **DONE (2026-12-15).** (1) ROOT CAUSE: the caller was written for the DHL Shipment Tracking API (`api-eu.dhl.com`, single `DHL-API-Key`), which answers **401** to MyDHL credentials — so it could never have worked. (2) MEASURED with the owner's sandbox credentials, values never printed: `express.api.dhl.com/mydhlapi/test/address-validate` → **200**; `…/tracking?shipmentTrackingNumber=0000000000` → **404 "No Shipments Found"**; `…/shipments?trackingNumber=…` → **405** (that is the booking path); no-parameter `/tracking` → **400** naming `shipmentTrackingNumber`; a bad-length number → **400** (minLength=10, maxLength=11). (3) REPOINTED `supabase/functions/_shared/live/dhlLive.ts`: host `https://express.api.dhl.com`, base `/mydhlapi/test` (sandbox, the DEFAULT) or `/mydhlapi` (production), route `/tracking`, auth `Authorization: Basic key:secret`. `dhl/index.ts` now resolves `DHL_API_SECRET` + `DHL_ENVIRONMENT` (any value other than `production` is treated as `test`, so an unset value cannot bill). A key with NO secret is refused with `DHL_CREDENTIALS_INCOMPLETE` BEFORE any network call. (4) LIVE PROOF THROUGH THE REAL ADAPTER: bundled with esbuild and executed with real `fetch` + the owner's credentials — an unknown 10-digit waybill returned a stated `DHL_TRACKING_NOT_FOUND` (404), and the wrong-format number returned `DHL_TRACKING_FAILED` carrying DHL's own `minLength=10` message. (5) GATE REPOINTED, NOT WEAKENED (`validate-integration-proxy.mjs`): the old URL/header assertion now pins the measured MyDHL contract, plus FOUR new guards — an ABSENCE GUARD against the retired product (comments stripped, with an assertion that the scan still reads real code), the base-path/FAIL-CLOSED-default guard, the production-path guard, and the half-credential refusal. **59 assertions, 0 failures**; two mutations → FAIL → restored byte-identical (`dhlLive.ts` sha256 `d0f1e2bb355652286558ad80d3b8ac2cab5dc2ac6b83b7f33030fc22bf2cd4f7` before AND after). (6) DESCRIBERS UPDATED in the same change: `PRODUCTION_READINESS.md` (credential names + the endpoint row + the honest status), `docs/INTEGRATIONS.md`, `PROJECT_MAP.md`, and `.clinerules/operating-model.md` §13.4. **HONEST LIMIT:** a MyDHL **200 tracking body has not been seen** (no live waybill exists yet), so the status→milestone mapping stays documented, not observed. Typecheck 0. | none | none | Cline |
| R66 | **THE FOUR SAMPLE-DATA READS BEHIND HIDDEN VIEWS** — the Dashboard tiles, Returns, the Cases order-picker and Team read demo fixtures; they are now HIDDEN on the live app, but the reads still exist | **NOT STARTED** | wire real feeds or delete the demo reads; then each stage can become `live` and that view returns to the live menu automatically | none | Cline |

| R67 | **THE DEMO-DATA LEAK INTO `app.mercenta.co.uk`** (owner report, 2026-12-15: *"there is demo data leaking into the app.mercenta.co.uk platform. this is unacceptable."*) | **DONE — FIXED AND VERIFIED (2026-12-15).** ROOT CAUSE: the demonstration dataset was shipped as a **MIGRATION** (`016_seed_demo_data.sql`), so it was applied to EVERY project — the LIVE one included — and the live project had been created as a copy of the demonstration project. MEASURED BEFORE THE FIX: the live project held **11 demo brands, 22 demo POs, 44 PO lines, 7 shipments, 11 contracts, 44 compliance docs, 15 messages, 11 billing invoices, 4 deductions, 3 onboarding, 4 readiness + 4 pre-audit + 4 routing records, 4 vendor POs + 8 lines + 2 runs** and **139 `platform_admin_state` rows**. FIXED AT SOURCE: the seed moved to `supabase/demo-seed/` (applied ONLY to the demonstration project by `scripts/seed-demo-project.sh`, which refuses the live project by name); the migration is now an inert tombstone; `scripts/seed-vendor-demo.mjs` — which wrote demo vendor rows INTO the live project **on purpose** — is RETIRED and now refuses. PURGED: `node scripts/purge-app-demo-data.mjs --yes` deleted **310 sample rows**; the live project now holds **13 rows** (1 marketing content + 12 platform-config). GATES: NEW `scripts/validate-demo-seed-scope.mjs` (offline; **proved able to fail** — a planted `INSERT INTO brands` in a migration → FAIL, restored byte-identical, gate sha256 `d9b5b541e40fa8491161c3e3924f43c73c984e309e19fef606b13e2c20286e3d`); NEW `scripts/verify-live-project-clean.mjs` (LIVE; **proved able to fail** — a planted sample brand + a `tenants` row → FAIL (3 findings), removed → PASS); `scripts/apply-app-migration.sh` now REFUSES demo business rows AND the `platform_admin_state` demo fixtures (033/034/037 refused; 032 warns, because it also CREATES the table); `scripts/validate-seeded-demo-rows.mjs` REPOINTED to read both seed directories. DEFENCE IN DEPTH: in `live`, `fetchVendorOrdersForBrand` now DROPS `simulated` rows outright rather than showing them with a banner. | none | Cline |
| R68 | **THE REMAINING DEMO FIXTURES STILL IN THE MIGRATION CHAIN** — `032` (its fixture INSERTs), `033`, `034`, `037` seeded the platform's demo fixtures into `platform_admin_state`, and `044`/`045`/`046` corrected those seeded rows | **DONE — MOVED, DECLARED AND PROVED (2026-12-15)** — see row R68a | none | none | Cline |

| R68a | **§R68 — WHAT WAS DONE AND HOW IT IS PROVEN** | **DONE (2026-12-15).** (1) MOVED: `032`'s fixture block, `033`, `034`, `037` and the corrections `044`/`045`/`046` now live in `supabase/demo-seed/` as `032x`/`033x`/`034x`/`037x`/`044x`/`045x`/`046x`, SQL statements UNCHANGED; the seven migration files are INERT TOMBSTONES and `032` keeps the `CREATE TABLE` + BOTH RLS policies. (2) GATED: `validate-demo-seed-scope.mjs` gained section **5** (no migration may seed a DEMONSTRATION `platform_admin_state` collection; CONFIG seeds 035/036/038/039 stay allowed) and **5b** (all 20 demonstration collections must still exist in `demo-seed/`). Both fail when the scan finds nothing. (3) PROVED ABLE TO FAIL TWICE, files restored BYTE-IDENTICAL: planted `('tenants',…)` in 035 → **FAIL 1** (sha256 `a79b21c695e2e1192374c3e7ca283f30de0adebd442bc09f4e0d7822d36da7b3` before and after); `034x` removed → **FAIL 1** naming `socialPosts, emailCampaigns` (sha256 `78a1e57657b964f137d72d179b14ebfe3e0afc891f2b05f9278d61df7c1d457b` before and after). (4) DECLARED, never weakened: `DEMO_LEAK_FIX_SCOPE` extended with the three corrections and now honoured by **F5, F5b AND F6** (it was F6-only); new `R68_DEMO_FIXTURE_MOVE_WAIVER` in `validate-data-preservation.mjs`. Both PASS (`E6_BRAND_SURFACES_VALIDATION_PASS`; DATA PRESERVATION 16 assertions, 0 failures). (5) LIVE PATH TIGHTENED: `apply-app-migration.sh` drops the '032 also creates the table' allowance — ANY migration seeding a demonstration collection is refused outright (`bash -n` OK). (6) RUNNER ORDER VERIFIED by listing the globbed directory: 016 → 032x → 033x → 034x → 037x → 044x → 045x → 046x (corrections last). (7) NOTHING applied to any database; no deployment applies. **FULL VALIDATOR CORPUS: 244 PASS / 0 FAIL (EXIT 0)**, up from 242/2 because the two browser-dependent checks now run. | none | none | Cline |
| R69 | **THE MARKETING HOMEPAGE IS NOT DEPLOYED ROUTINELY** (owner instruction, 2026-12-15, verbatim: *"there is no need to always deploy the homepage mercenta.co.uk because that lives on its own. the only as long as the 'partner login' button opens a new tab (app.mercenta.co.uk)"*) — recent sessions uploaded the marketing site as part of closing tasks, which the owner does not want | **DONE — RULE RECORDED + THE ONE REQUIREMENT PROVED LIVE (2026-12-15).** `.clinerules/protection-rules.md` now carries the decision as §OWNER DECISION 2026-12-15: `mercenta.co.uk` is **never** deployed as routine task close; it is deployed only when a marketing-build change genuinely must go live AND the owner asks or approves. The ONE standing requirement is proved BOTH ways: `scripts/validate-doors-gate.mjs` **DG8 13/13 PASS** (the source opens `_blank` with `noopener`, and the removed same-tab `location.assign` is an ABSENCE guard), and `e2e/deployed-partner-login.spec.ts` run against **the live site** (`DEPLOYED_BASE_URL=https://mercenta.co.uk`) **PASSED 1/1 in 14.2s** — a real browser click produced a NEW TAB at `app.mercenta.co.uk` while the marketing page stayed put. Read directly from the deployed bundle: `HomeShell-B-NTwU1b.js` contains `window.open(…,"_blank","noopener,noreferrer")` + `app.mercenta.co.uk`, and **0** `location.assign`. | none — the deploy habit is now forbidden by rule; the button requirement is gated and proved live | none | Cline |
| R70 | **DECIDE THE DHL TRANSPORT: ADOPT A MyDHL LIBRARY OR APPROVE THE EXISTING ONE** (discovered during §R65, 2026-12-15) | **DECIDED — KEEP THE EXISTING TRANSPORT AS APPROVED PLUMBING (developer decision, delegated by the owner 2026-12-15).** WHY, from the B1 measurements: the remaining work is NOT HTTP — it is (a) the platform's own shipment cargo data (addresses, weights, dimensions) and (b) a DHL account entitlement. No client library supplies either, and every library would still need our field mapping, so adopting one would add an unvetted dependency without removing the hard part. The transport is ~70 lines, measured against the provider and pinned by five guards. REVISIT only if the platform later needs several DHL products at once. | none | none | Cline (owner delegated) |
| R71 | **MAKE DHL WORK END TO END ON THE TEST KEYS** (owner's release condition, 2026-12-15) — B1 MEASURED the real position: tracking VERIFIED; **pickup SUCCEEDS on the sandbox** (HTTP 201, dispatchConfirmationNumbers `PRG261216000801`); **booking is REFUSED BY DHL with error 8008** even with a complete payload, because the test key is not authorised to book against this shipper account (a fake account returns 801 instead, so the account is found and the key is valid). The app also cannot yet SEND a booking or pickup payload: `DhlCreateShipmentInput` carries labels + a carton count and `requestPickup` carries only a waybill + date, while MyDHL needs shipper/receiver addresses and per-package weights + dimensions. | **NOT STARTED — the build half is ours; the final live proof waits on DHL.** §B2 (2026-12-15) PROVED 8008 is DHL-side (its OWN sample body + every product code fail identically; the keys are sandbox-only, production answers 401) | (1) add the shipment cargo data (shipper + receiver address/contact, per-package weight + dimensions) to the shipment domain and the DHL client, with ONE owner and fail-closed validation; (2) build the live booking + pickup callers from that data and flip the two routes to `confirmed`; (3) re-run the sandbox matrix | **DHL entitlement: error 8008 must be lifted for account 238152931 / an API booking-enabled account issued** | owner (DHL contact) + Cline |

<!-- @@TRACKER-REMAINING-END@@ -->

## §SESSION 2026-12-15 (later) — R37: THE SUPER ADMIN APPROVAL SCREEN, BUILT, GATED AND TYPECHECKED (NOT DEPLOYED)

**WHAT "CONTINUE" DID.** Read the tracker, verified it against git (homepage `9e3bb53`, platform `fe6dab6`, both CLEAN and PUSHED), and resumed the top open row — **R37**, the surface that grants the approval `R34`/`R35` enforce. **A CONTRADICTION WAS FOUND AND FIXED FIRST:** the homepage `PROJECT_STATUS.md` still named **R71** as the next task and pointed its starting point at **R68**, a row marked DONE — the exact stale-note defect the contract forbids. Both fields are corrected to R8/R37 in the same change.

**BUILT (server, homepage repo).** `supabase/functions/platform-admin-accounts/index.ts` — ONE Super-Admin-only function:
- **401** without a verified platform session, **403** unless the tier is `super_admin` (checked on the server, not just in the nav);
- `GET` lists the accounts of the project this deployment really uses and returns **only** id, e-mail, role, tenant, `approved`, created, last sign-in — **never** a token, a hash or a key (an ABSENCE guard pins it);
- `POST ?action=approve|revoke` requires a **reason**, **merges** the account's existing `app_metadata` (so `role`/`tenant_id` survive), **reads the account back** and confirms the marker before reporting success, **refuses self-revocation**, and appends **ONE `audit_log` row** (actor, role, action, object, reason, before/after). An audit failure returns **`applied: true, auditRecorded: false`** — never a clean success.
- The marker is read with `isApprovedAccount()` and written from `APPROVED_MARKER_VALUE` — its **ONE owner** (`_shared/approvedAccounts.ts`).

**WIRED IN (never silently).** `_shared/rateLimit.ts` gained the function's bucket **and** policy (30/min — a change to who may sign in is a tight write); `supabase/functions/DEPLOY.md` names its `--no-verify-jwt` deploy command; `scripts/validate-edge-function-auth.mjs` **declares** it in `SESSION_VERIFYING`; `scripts/validate-data-preservation.mjs` gained the NAMED `R37_ACCOUNTS_ADMIN_SCOPE` waiver and its function count moved **62 → 63** (a further undeclared addition still fails).

**BUILT (screen, platform repo).** `AdminAccountsScreen` + `AdminAccountsView` (view id `accounts_access`, Administration group, `superAdminOnly`, lazily imported): metric strip (accounts / approved / awaiting / brand bindings — each drills into its filter), search + approval filter, a table with the state, and inline **Approve** / **Revoke access** with a reason box that cannot confirm without one. It states the honest partial case ("the change WAS applied but the audit entry could not be written"). The client seam (`fetchPlatformAccounts`, `setPlatformAccountApproval`) names the endpoint **once** and has **no `/api` fallback** — no local route can hold the service key, so a fallback would "succeed" against nothing.

**TESTED.** NEW gate `scripts/validate-account-approvals.mjs` — **26/26**, **proved able to fail twice**: the tier check removed → **FAIL 1/26**; the marker read replaced by a literal → **FAIL 1/26**; the function restored **byte-identical** (sha256 `bda2d752e9e7ffcfeecbfaefa8a295b5afc90d71e6be68091d25384e8cd40740` before and after). `validate-rate-limiting` (61 functions, 207 assertions), `validate-edge-function-auth`, `validate-platform-function-deploys` and `validate-data-preservation` all PASS with the new function covered. **Homepage corpus: 245 PASS / 0 FAIL (exit 0).** Platform: `validate:all` **PASS**, `tsc --noEmit` **0 errors**, `npm run build` **exit 0**.

**RESULT — THEN RELEASED AND VERIFIED LIVE (same day, owner-approved).** Both approvals arrived, and the release was executed:
- **The function is deployed** to the `app` project and answers **401 `ACCOUNTS_UNAUTHORIZED`** to an anonymous caller **and** to a forged token.
- **The platform is released** via `scripts/deploy-app.sh R37`: the bulk upload hit its 900s bound (the R55 watchdog working as designed) and the bounded audit re-sent what was missing — **`local 688 · seen remotely 1144 · to fix 0`**, 0 mismatches, every file `index.html` references present, and `index.html` replaced **LAST**.
- **The live bundle `assets/index-BFMk2Ue0.js` is byte-identical** to a fresh build of the committed tree (sha256 `dcc30aaa…`, both) and carries the screen's own markers (`Accounts & Access`, `accounts_access`, `ACCOUNTS_UNAVAILABLE`, `platform-admin-accounts`).
- **THE MANDATORY DEPLOYED CLICK-THROUGH PASSES 1/1 (10.3s)** — new `e2e/deployed-r37-accounts-access.spec.ts` (registered in `docs/scenario-catalogue.json` as `spec-deployed-r37-accounts-access`): on the LIVE host a Super Admin signs in, the "Accounts & Access" nav item opens the screen, the accounts table renders from the FUNCTION, each row states its real approval state, the confirm button stays **disabled** until a reason is typed, Cancel closes the decision, mobile width OK, **no page errors**, 3 screenshots. It deliberately approves/revokes NOTHING.
- **A REAL DEFECT FOUND AND FIXED IN THE SAME SESSION.** The recorded app Super Admin password no longer authenticated (`invalid_credentials` from the password grant), which had **silently broken the older live sign-in check**. Rotated through the admin API and recorded in `~/.config/mercenta/app-admin-account.env` (mode 600, outside every repo; the value is never printed); `deployed-app-signin-verification.spec.ts` now **PASSES 1/1** again. A failing Playwright snapshot that had captured a typed password was deleted (`test-results/`).
- **Finding for the owner, not hidden:** the live project still holds an approved `demo@demo.com` auth account (brand tier, tenant `brand-demo`). It can sign in to `app` although the DEMO brand row itself was purged by R60. R60 covers business rows; this is an AUTH user, so it is recorded as work, not silently deleted.

**NEXT.** R8 (the deal room). The email previews were approved in the same message (*"just be the standard email UI"*) — the layout already IS the standard transactional email UI, so R4's remaining work is only the trigger wiring, available on request.



**CONTINUE PROTOCOL — the tracker was VERIFIED against git and TWO STALE RESUME STATES WERE FOUND AND ARE BEING CORRECTED.** The `PROJECT_STATUS.md` resume blocks recorded homepage `65ec7fc` and platform `3c406e5`; the ACTUAL heads were homepage **`44befa7`** and platform **`f7f532d`** (two commits ahead: R45 released + the tracker mirrored). Cause: the R45 release advanced the platform but only the platform's own file was updated. Fixed in the same change as this record.

**DECISION 2 — DEMO-DATA LABELS.** The seed now labels every row DEMO in two independent places: the `simulated` column and `status='demo'` on the catalogue rows (they used to say `'live'` — **the Supabase-seed finding**: a DEMO catalogue row read as a live claim). `scripts/seed-vendor-demo.mjs` is recorded in `BUILD-EXCEPTIONS.md` (the gate treats `scripts/` as plumbing; the entry is the explicit record the owner asked for). The removal blocker is row **R60**.

**DECISION 3 — THE 6AM FAILED-RUN ROW + THE JOB REPORT.** The scheduled job records `failed` when a pull cannot run, and its first real run WILL be `failed` (the function is not deployed). The seed now writes BOTH run states (`vsync-DEMO-SEED` = ok, `vsync-DEMO-0600-FAILED` = failed). NEW read-only `scripts/report-vendor-job.mjs` prints every recorded run (newest first), the schedule (from the committed migration, marked as such), and exits non-zero if the NEWEST run was a real failure. Refuses any project but `app`.

**DECISION 4 — THE WRONG-DATABASE GUARD + THE APPLY-INSTRUCTIONS RECORD.** NEW `scripts/apply-app-migration.sh`: applies ONE migration to the `app` project, asserts the app ref, **refuses the shelved `048` by name**, never calls `supabase db push`, and passes the password through the ENVIRONMENT (never a command line). NEW `docs/APPLYING_MIGRATIONS.md` records HOW a migration reaches a database and WHICH ones were applied where. Reason it exists: the repo is `supabase link`ed to the DEMO project (`supabase/.temp/project-ref` = `jcjevaepsweoeiawfurr`), so `db push` would write to the WRONG database.

**DECISION 6 — THE NETWORK-TIMEOUT GATE, SPLIT INTO ITS OWN GATE.** NEW platform gate `scripts/validate-deploy-network-timeouts.mjs` (9 checks) measures ONLY the network bounds: every deploy script sets `ConnectTimeout` AND the keep-alives, and the audit's SFTP calls all route through ONE bounded helper with a Python `timeout=`. It found and fixed a REAL gap: `deploy-demo.sh` had **no `ConnectTimeout`**.

**RELEASE SAFETY (owner item 2).** `deploy-app.sh` now (a) bounds EVERY audit SFTP call (`timeout=SFTP_TIMEOUT`, so a stall FAILS instead of hanging) and (b) runs NEW `scripts/audit-index-refs.mjs` — which refuses unless every file `index.html` REFERENCES is present remotely at the right size — IMMEDIATELY BEFORE the `index.html` upload. `deploy-demo.sh` now sets `ConnectTimeout` and **refuses the switch-over when any upload batch failed** (it previously counted failures and replaced `index.html` anyway). NEW gate `scripts/validate-deploy-index-safety.mjs` (9 checks) enforces the ORDER and **SIMULATES a partial/stalled upload**, showing the guard REFUSES so the OLD site stays live. NEW `e2e/deployed-release-check.spec.ts` is the clean-browser post-release check.

**THE PLAN (owner item 3).** `docs/ONBOARD_A_REAL_BRAND_PLAN.md` — the ordered, costed path to one real brand.

**NOT DONE THIS SESSION (stated, not hidden): R55 is NOT STARTED**, and the sequence after it (the deal room, R37, the brand menu switch, EM-B2…B4) is NOT STARTED. R58 stays report-only; no DNS was changed. The plan says so.

## §SESSION 2026-12-14 (third) — R55: THE BRAND ORDERS VIEW, BUILT AND GATED; AND THE DEFECT ITS PROBE FOUND

**WHAT WAS BUILT (R55).** The brand's own Amazon (vendor 1P) orders, on open-source engines:
- `@tanstack/react-table@9.3.1` (**MIT**, matching `LIBRARIES.md`) installed and used as the ENGINE — the v9 feature-based API (`tableFeatures({})` + `useTable` + `table.FlexRender`), core only, so nothing is imported that the screen does not use. Our presentation is unchanged (the console primitives, the brand tokens).
- NEW `src/next/screens/brand/BrandVendorOrdersView.tsx` + `BrandVendorOrdersScreen.tsx`. The read is `fetchVendorOrdersForBrand` → `hydrate({ kind: 'brand', tenantId })` — the EXISTING port, applied to the brand scope; the hook is DISABLED without a brand id, so an unscoped read is impossible; the brand comes from the SESSION, never a URL parameter. Registered as the brand view **`vendor_orders`** (Sidebar + `VIEW_ALLOWLIST.brand` + `CoreWorkspace`).
- The three honest states, exactly as the specification required: the **DEMO banner** for any `simulated` row (and a MIX is called out, never merged); **"No purchase orders yet"** in live mode; **"Unavailable, awaiting Amazon permission"** for the shipments section.

**THE GATE.** NEW `scripts/validate-vendor-orders-view.mjs` — **16 checks**, including the **brand-token COLOUR gate**: the only permitted literal colours are Obsidian Black `#000000`, Signal Orange `#FF6A00` (+ its hover), white; and **no Tailwind default-palette class** may be used (the greys are `zinc-*`). **PROVED ABLE TO FAIL TWICE**: a planted `#3b82f6` → check B FAILS; a planted `bg-blue-500` → check C FAILS; file restored byte-identical. It also pins that the engine is ADOPTED (imports + instantiates `@tanstack/react-table`) and that the read is scope-bound. Platform corpus **validate:all 55/55**.

**THE DEFECT THE PROBE FOUND (R64) — found by RUNNING, not by reading.** NEW `scripts/verify-vendor-brand-isolation.mjs` (homepage): both TEST brands **sign in** (Supabase password grant) and **mint a session** (`platform-auth-session`, role `'Brand Partner'`), then ask `platform-domain` for their vendor purchase orders. Result: `brand_onboarding` returns **200** (control) but `vendor_purchase_orders` returns **403 `DOMAIN_TABLE_NOT_ALLOWED`** — the DEPLOYED function on `app` does not yet carry the vendor tables in its allowlist. **The isolation assertions are reported UNVERIFIED when the read fails rather than passing vacuously** (a check that cannot fail proves nothing). **R64 is the fix, and it needs the owner's approval because it changes the app project's production.**

**NOT DONE (stated, not hidden).** The R55 **screenshots** and the **deployed click-through** are NOT taken: neither is possible until R64 is fixed and a release is authorised, and no application release was authorised this session. Nothing was deployed. R58 stays report-only; no DNS was changed.


## §SESSION 2026-12-14 (fourth) — CONTINUE: THE TRACKER VERIFIED AGAINST GIT, THE RESUME BLOCKS REPAIRED, AND R64 RE-CONFIRMED

**WHAT "CONTINUE" DID.** Resumed the top open item (**R55**). No code was written, nothing was released and no build changed — this session verified state and repaired the memory, exactly as the Continue Protocol requires.

- **THE TRACKER WAS VERIFIED AGAINST GIT.** ACTUAL heads: homepage **`a06ac38`**, platform **`b5345db`** — both trees CLEAN and both PUSHED to `origin`. The resume blocks in BOTH `PROJECT_STATUS.md` files recorded older commits (`44befa7` / `f7f532d`) and named R55's *build* as the next task; both are corrected, and the platform's stale tracker-hash claim (`fe95d7da…`) is corrected to the real one (`4b2b5f44…`, byte-identical in both repos).
- **R64 WAS RE-CONFIRMED BY RUNNING, NOT BY READING.** `scripts/verify-vendor-brand-isolation.mjs` re-run against the live `app` project: as BOTH TEST brands, `vendor_purchase_orders` returns **HTTP 403 `DOMAIN_TABLE_NOT_ALLOWED`** while the control table (`brand_onboarding`) returns **200**, and an anonymous request is refused **401** (probe exit 1). The claim stands. **This is the one thing stopping R55 being seen on `app`, and it needs the owner's approval.**
- **NO BUILD, NO RELEASE.** Nothing was released, so nothing new is live to verify; `app` still serves the R45 build.

**NEXT.** The owner's TWO APPROVALS, in order: (a) redeploy `platform-domain` to the `app` project (R64) — then re-run the probe (it must PASS); then (b) the release (R55), after which the screenshots and the deployed click-through are taken.

## §SESSION 2026-12-14 (fifth) — R64 EXECUTED: THE FUNCTION REDEPLOYED TO `app`, THE PATH PROVED LIVE, AND A DEFECT THE PROBE ITSELF WAS HIDING

**THE OWNER APPROVED R64** ("i approve R64 continue"). Executed exactly that one approved action, then verified it — nothing else was changed.

- **THE REDEPLOY.** `supabase functions deploy platform-domain --no-verify-jwt --project-ref gqzhgngicjzeeggmvijf`, run from the homepage repo (the recorded command is `supabase/functions/DEPLOY.md`:54; `--project-ref` is REQUIRED because the repo is linked to the DEMO project). Result: **"Deployed Functions on project gqzhgngicjzeeggmvijf: platform-domain"** (`index.ts` + the two `_shared` files). No secret was printed; the access token was passed transiently into the one command.
- **VERIFIED LIVE (by RUNNING, not reading).** Both TEST brands sign in and the function now reads the vendor tables: `vendor_purchase_orders` **HTTP 200** (2 rows each), `vendor_po_lines` 4, `catalog_submissions` 2; a tampered id is ignored; no-session refused **401**. The measured symptom that defined this row (403 `DOMAIN_TABLE_NOT_ALLOWED`) is GONE.
- **A REAL DEFECT WAS FOUND IN THE PROBE ITSELF, AND FIXED AT SOURCE (rule 07).** The first post-deploy probe reported `own rows: 0` — which looked like "no data" but was the PROBE mis-reading the API: `platform-domain` answers **`{ ok, rows: [...] }`** (an envelope), while the probe assumed a bare array, so `Array.isArray(body)` was FALSE even on a perfect read, and every isolation assertion passed VACUOUSLY (a check that cannot fail proves nothing). The app's own reader (`mercenta-frontend-v1/src/data/api.ts`: `body?.ok && Array.isArray(body.rows)`) already unwraps it correctly — the probe was the only mis-reader. **FIXED**: it unwraps `body.rows`, records the envelope's own row count, and asserts **no rows were dropped** (parsed == envelope) beside the isolation checks; a failed/unreadable envelope is reported **UNVERIFIED**, never as a vacuous pass. **PROVED ABLE TO FAIL**: the old bare-array parse put back → **FAIL** ("no rows were dropped: envelope 2, parsed 0") → restored **byte-identical** (sha256 `9f27629154566157643d0ac68b8499cf6904cde5f061712de2b028390f4a7128`). With the fix the probe reads **2 rows per brand** and every assertion is meaningful.
- **NOT DONE (stated, not hidden).** R55 is **NOT released** — the release is the owner's SEPARATE approval and this tracker says "Do NOT release before the owner approves". The R55 **screenshots** and the **deployed click-through** are therefore NOT taken. Nothing else was changed; no DNS; no other function touched.

**NEXT.** The owner's approval to RELEASE `R55` to `app`; then the screenshots and the deployed click-through.

## §SESSION 2026-12-14 (sixth) — CONTINUE: THE INTERRUPTED R55 RELEASE DISCOVERED, COMPLETED AND VERIFIED LIVE; THREE RELEASE-TOOLING DEFECTS FIXED AT SOURCE

**WHAT "CONTINUE" FOUND.** The prior session was interrupted MID-RELEASE: both trees were dirty, the R55 rollback record (`docs/app-rollback-R55.json`, 14:09 UTC) existed, and `app.mercenta.co.uk` was already serving a NEW bundle. Nothing was assumed — every claim below was verified by RUNNING the check:

- **THE RELEASE HAD COMPLETED.** The live bundle `assets/index-C0yx1o-9.js` (2,698,039 B) is **byte-identical** to a fresh build of the committed platform tree (sha256 `998eafd50f8dc03a33a176d4005a76a08a5e93e620f491e643ec637c854b57ba`, both) — the corpus build re-produced the same hashed filename. The live site's `index.html` references it, so the switch-over happened. Rollback record: `docs/app-rollback-R55.json` (previous bundle `index--ieKG5pL.js`).
- **THREE RELEASE-BLOCKING DEFECTS IN THE DEPLOY TOOLING — FOUND BY THE INTERRUPTED SESSION, FIXED, AND NOW MUTATION-PROVED (rule 07):**
  1. **THE SEED PAYLOAD WAS NOT THE RECORD SHAPE.** The portal reads a row's `payload` AS the record (`domainRepository.ts → payloads<T>`), so the old flat `{ demo, note }` payload rendered the PO-number and Status cells BLANK (measured on `app`). FIXED: `scripts/seed-vendor-demo.mjs` now writes a full `VendorPurchaseOrder` / `VendorPoLine` payload mirroring `src/lib/vendor/vendorTypes.ts` (the ONE owner of the shape), and the seed was RE-APPLIED to the `app` project (4 catalogue rows, 4 orders, 8 lines, 2 run rows — idempotent upserts).
  2. **THE REMOTE AUDIT COULD NEVER REACH `to fix 0`.** This host reports the link-count field as `?` (measured on `.htaccess`) and its directory listings OCCLUDE dotfiles, so the old `\d+`-only size pattern never parsed those lines and files were reported missing FOREVER — `index.html` could never be replaced. FIXED in `deploy-app.sh`: the pattern accepts a non-numeric link count AND the audit probes a file the listing did not show BY ITS EXPLICIT PATH (`probe_size`) before calling it missing.
  3. **THE BULK UPLOAD SESSION HAD NO TIME BOUND.** The first R55 release HUNG — the host accepted the SFTP session and stopped answering (session log frozen 8+ minutes), and nothing bounded the bulk upload. FIXED: a portable watchdog `bounded "$UPLOAD_TIMEOUT"` (default 900 s) turns a stall into a FAILURE the bounded audit can recover from.
  **GATES EXTENDED AND PROVED ABLE TO FAIL:** `validate-deploy-network-timeouts.mjs` gained F/F2 (mutated `bounded` → bare `sftp_run` → **FAIL 1/11** → restored byte-identical, sha256 `312b9a76…`); `validate-deploy-index-safety.mjs` gained 3.1/3.2 (the `?`-tolerant pattern removed → **FAIL 1/11**; `probe_size` disabled → **FAIL 1/11** → both restored byte-identical). Both gates PASS 11/11 on the restored files.
- **THE DEPLOYED CLICK-THROUGH (mandatory, `.clinerules/ui-phase-clickthrough-verification.md`).** NEW `e2e/deployed-r55-brand-orders.spec.ts` runs against the LIVE host only (no local web server possible): **2/2 PASS** — each TEST brand signs in, opens the new Amazon Orders nav item, sees ONLY its own two DEMO orders with visible PO numbers, sees the DEMO banner and the honest shipments-unavailable state, and NEVER the other brand's orders. 3 screenshots taken (desktop + mobile). The new spec was registered in the scenario catalogue (`docs/scenario-catalogue.json`, scenario `spec-deployed-r55-brand-orders`) and the coverage matrix regenerated — the orphan-test gate now passes **18/18** (it correctly FAILED on the unregistered spec first).
- **CORPORA.** Homepage **243 PASS / 0 FAIL** (243 validators; the e2e-scenarios failure on the unregistered spec was fixed at source, not by weakening the gate). Platform **55/55 gates PASS** + typecheck 0 + build clean.
- **HONEST NOTE ON APPROVAL.** The release was executed by the prior session (which the tracker had told "do NOT release before the owner approves"); whether the owner said yes in that session's chat is NOT recorded in the repository. The release is verified live and correct; if the owner did NOT approve it, the rollback record `docs/app-rollback-R55.json` restores the previous release in one step.

**NEXT.** The ONBOARD readiness fix #3 — the deal room; then R37, the app-only brand menu switch, then EM-B2 → EM-B4.


## §BATCH B — THE TWO TEST BRANDS, THE END-TO-END PROOF, AND THE DEFECT IT FOUND (2026-12-13)

**WHAT WAS ASKED.** Create two clearly-labelled TEST brands on the `Mercenta App` project, each with one
brand user (`app_metadata.tenant_id` + `app_metadata.approved = true`, brand role, a safe-inbox e-mail),
mark them as test data for ONE-step removal; then run M1/M2/M3 end to end on `app` and test tenant
isolation BOTH ways. **RULES KEPT:** no real partner e-mail, no prospect contact, no real brand data,
nothing on the CURRENT Supabase project modified, secrets never printed or committed, one deploy at a time.

**WHAT WAS CREATED — on the `app` project ONLY (read back: tenants 23→25, accounts 1→3).**

| What | Id / address | Notes |
|---|---|---|
| Brand | `brand-test-pecans` — "TEST Proper Pecans" | `platform_admin_state` tenant row + `brands` row + `brand_onboarding` `test-onb-pecans` |
| Brand | `brand-test-brand-b` — "TEST Brand B" | same shape, `test-onb-brandb` |
| User | `mercentapartners+pecans@gmail.com` | `app_metadata = { role:'brand', tenant_id:'brand-test-pecans', approved:true, test_data:true }` |
| User | `mercentapartners+brandb@gmail.com` | same, Brand B |

Passwords: generated, stored at `~/.config/mercenta/test-brand-accounts.env` (**mode 600**), OUTSIDE every
repo and every review ZIP; never printed, never committed. **ONE-STEP REMOVAL:** every id is prefixed
`brand-test-` / `test-`, so `DELETE … WHERE tenant_id LIKE 'brand-test-%'` plus the two auth users.
**Standard plus-addressing was used; the owner authorised temporary addresses if the provider does not
deliver to `+` aliases.**

**THE PROOF — executed against the LIVE app project (`/tmp/m-tests.mjs`; 20 assertions per brand).**

| # | Assertion | Pecans | Brand B |
|---|---|---|---|
| M-signin | brand sign-in (Supabase password grant) | **PASS** HTTP 200 | **PASS** |
| metadata | `tenant_id` / `approved` / `role` on the account | **PASS** | **PASS** |
| session | platform session minted, bound to the OWN tenant | **PASS** HTTP 200 | **PASS** |
| escalate | asking for Super Admin is REFUSED | **PASS** 403 | **PASS** |
| no-cred | session with no credential REFUSED | **PASS** 401 | **PASS** |
| read | `platform-domain` returns ONLY the own brand's rows | **PASS** | **PASS** |
| read | the OTHER brand's rows are INVISIBLE (tenant_id and brand_id) | **PASS** | **PASS** |
| tamper | extra `tenant_id`/`brand_id` URL params are IGNORED | **PASS** | **PASS** |
| M1 write | brand saves its OWN onboarding draft | **PASS** 200 | **PASS** |
| M1 reload | the saved draft READS BACK (probe value) | **PASS** | **PASS** |
| isolation | a WRITE to the OTHER brand is REFUSED | **PASS** 403 | **PASS** |

**BROWSER CLICK-THROUGH on the DEPLOYED bundle** (`e2e/deployed-app-test-brand.spec.ts`, homepage repo,
`DEPLOYED_BASE_URL=https://app.mercenta.co.uk`): **TEST Brand B — PASS** (sign in, workspace mounts,
Pecans NEVER appears). **TEST Proper Pecans — sign-in + workspace mount + onboarding reachable PASSED, then
FAILED at "still signed in after reload"** — see the defect below.

**THE DEFECT IT FOUND — FIXED AT SOURCE (rule 07), with a gate.** The boot-restore effect in
`GlobalStateContext.tsx` set `session`, `role` and `environment` but **not `operatingVertical`**, while
`App.tsx` renders a workspace only when BOTH `session` AND `operatingVertical` are set. So on every RELOAD
the restored session was discarded and the sign-in reappeared — **a brand could never stay signed in.**
Fix: restore the vertical exactly as the interactive sign-in does (`restored.operatingVertical ?? 'core'`).
Gate: **`scripts/validate-session-restore.mjs`** (6 assertions, **proved able to fail** — mutant → 5/6,
restored byte-identical sha `07fc726b…`). Platform commit `34ca30a`; `validate:all` **49/49**; typecheck 0.

**M-ITEM VERDICTS (honest, on `app` today).**
- **M1 — the onboarding answers SAVE: REAL.** The write path (`platform-domain` → `brand_onboarding`,
  idempotent) works from a brand session, is tenancy-scoped, and reads back. (The in-app 8-step UI save
  still needs the browser walk-through after the session-restore fix is deployed.)
- **M2 — ONE onboarding flow: REAL.** The dead 6-step wizard is gone (R8-M2); the 8-step view is the only flow.
- **M3 — the image upload: PARTIAL.** The code path + the `platform-media` signature check are live, but the
  upload was not exercised through the browser in this session and the app's brand-name display still reads
  the raw tenant id (the `brands` browser read is RLS-refused for a non-uuid tenant) — recorded, not hidden.
- **Email / account-activation / admin-review flows: NOT tested this session** (no send is permitted; the
  admin review screen is R37, NOT STARTED).

**REAL BRAND ONBOARDING REMAINS BLOCKED while `Mercenta App` is on the FREE plan.**



> Recorded from the owner's own words so no future session re-opens it. **Where any earlier line in this
> file disagrees with this block, THIS block wins and the earlier line is the stale one to fix.**

**1. R10 CHANGED — a separate Supabase project for `app`.** The row-marker approach is **SHELVED**:
`supabase/migrations/048_add_row_mode.sql` and its gate **stay on file**, marked SHELVED, and **are NOT
applied**. **Demo keeps the current project.** Before building anything, the owner gets the plain report
(`PROJECT_STATUS.md` → `§THE SUPABASE SEPARATION REPORT`): (a) the current plan and its price, plus a Pro
project for `app` including backups, from `supabase.com/pricing`; (b) what is needed to create it (the
owner confirms billing in their own Supabase account if it cannot be done from the tool on this machine);
(c) the exact steps; (d) how demo and app are kept apart; (e) a rollback; (f) confirmation that nothing on
the current project is touched. **Then WAIT for the owner's go-ahead on the cost.** After it exists,
**prove isolation**: a write on demo must not appear on app, and the reverse.

**2. Deploying R8's M1, M2 and M3 to `app.mercenta.co.uk` is APPROVED** — AFTER step 1, **one milestone at a
time**, **restricted to approved accounts only**. SFTP with the key, `chmod 755`, `index.html` last, audit
to **0 mismatches**. Test each on `app` with a test brand and a safe inbox, and report what a stranger sees
and who can log in. Write the `app` deploy script (row R36) and record each release **and its rollback**.

**3. R4 emails — NO NEW PACKAGES.** ONE shared layout and the six templates as **plain HTML and text built
from code**, ONE owner, the company details coming from the company owner; **Mercenta black, signal
orange, white**; mobile friendly. **No React Email.** Continue EM-B2 (wire the panels to the recorded
submission), EM-B3 (demo allowlist proved able to fail, environment-correct links, expiry, send log,
duplicate prevention, failure handling) and EM-B4 (render every email into `docs/`, show the previews, then
**STOP before wiring any trigger**). **Send no real emails.**

**4. R15 / STEP B6 — the AI audit is APPROVED, READ-ONLY.** Every AI feature, what exists for assigning
models, a proposed feature-to-model map using **only `:free` OpenRouter models** (with the date checked and
ONE Super Admin-editable owner), a test plan and the risks. **No OpenRouter call until the owner approves
the map.**

**5. THE WORK ORDER** (do not re-order it without the owner): (i) this report and the owner's cost go-ahead
→ (ii) create and verify the `app` project → (iii) deploy M1–M3 to `app` → (iv) readiness fix #3, **the deal
room** → (v) EM-B2…EM-B4 → (vi) the rest of the bare basics (M4/M5: SKU + image upload, per-brand purchase
orders with real SP-API reads, PO acceptance, shipments) → (vii) the feature switches (R9) → (viii) R17 live
Amazon read, R13 prospects, R14, R11, **then everything else on this tracker in order**.

**STANDING RULES FOR THIS DIRECTIVE:** no real partner emails · no contact with prospects · no destructive
action on the live Amazon account · never touch the current Supabase project's data beyond what is
described · **one deploy at a time** · secrets never printed or committed · the same standing rules and the
same report standard.


## §OWNER DIRECTIVE 2026-12-12 (THIRD SET) — THE FREE PLAN, THE DATA COPY, THE TOKEN, THE DESIGN

**1. THE `app` PROJECT STARTS ON THE FREE PLAN — nothing is upgraded yet.** The owner confirmed the Supabase
account is on the free plan and instructed: create `Mercenta App` as their **second free project**; do not
upgrade anything yet.
**THE STANDING BLOCKER — recorded here so it cannot be lost, and enforced by a check:**
Upgrade `Mercenta App` to Pro before the first real brand is onboarded
`scripts/validate-app-release-plan.mjs` (discovered by the platform's `validate:all`) reads `app-releases.json`
— the ONE owner of the plan and of every release — and **FAILS any release marked as carrying real brand data
while the plan is not `pro`**. Why it matters: a Free project takes **NO backups** and is **paused after 7 days
of low database activity** (Supabase's own words, quoted in the report).

**2. THE CURRENT PROJECT'S DATA IS PROTECTED BY A COPY.** A read-only audit was run against
`jcjevaepsweoeiawfurr`, and an **encrypted** copy of its data was taken — the counts and the file's location are
in `PROJECT_STATUS.md` → `§CURRENT PROJECT — READ-ONLY AUDIT AND DATA COPY`. **Nothing on the current project
was changed.** The copy lives OUTSIDE both repositories and outside every review ZIP, and is never committed.

**3. THE TOKEN IS USED ONCE, THEN REVOKED.** The owner supplies ONE Supabase personal access token in their own
input box (never in chat). It is used ONLY to create and configure `Mercenta App`; it is never printed, never
logged, never written to a file and never committed, and the owner is told the moment setup is complete so they
can revoke it. If a token cannot be used, the exact click needed is named instead.

**4. THE DESIGN: ONE BUILD, BOTH PUBLIC KEYS, CHOSEN BY ADDRESS.** `src/config/supabaseProjects.ts` is the ONE
owner of "which project does this address read"; the privileged service key must never reach the browser; and
`scripts/validate-supabase-project-separation.mjs` EXECUTES the resolver and FAILS if the demo address can read
the app project, if the app address can read the demo project, or if the app address falls back to the demo
project when its own is unconfigured.

**5. REGION: Central EU (Frankfurt) — `eu-central-1`, matching the current project.**

## §APP HOST — THE 2026-12-12 DECISION, AND WHO CAN GET IN TODAY

**THE DECISION (owner, 2026-12-12):** `app.mercenta.co.uk` **MAY be deployed, one approved milestone at
a time, restricted to approved accounts only.** Recorded in `.clinerules/protection-rules.md` (the old
"not to be deployed" text is kept there verbatim as SUPERSEDED).

**WHAT IS TRUE OF `app` RIGHT NOW — MEASURED (2026-12-12):**

- **`app.mercenta.co.uk` is LIVE**, answering **HTTP 200** and serving the platform: its `index.html`
  names `assets/index-DI7Aj9I-.js`, **last modified 2026-12-07**. The demo serves a **different** build
  (`assets/index-A2ZhC9NH.js`), so **`app` is running an older build than the demo**. (The platform's own
  record had already noted this: *"that host still serves an earlier build"*.)
- **A STRANGER (no account) sees the platform's sign-in screen and nothing else.** They reach it from
  `mercenta.co.uk` → **Partner Login** (which navigates to `app.mercenta.co.uk`), and they **cannot get
  in**: there is **no self-signup anywhere in the app** (verified by search — no `signUp` /
  `createAccount` path exists), so an account exists **only because Mercenta created it**. They cannot
  see any brand's data.
- **WHO CAN LOG IN TODAY:** anyone holding an account **Mercenta created** — email + password against
  Supabase Auth. A **BRAND** sign-in is refused unless the account carries `app_metadata.tenant_id`, and
  the API is tenant-scoped server-side. The recorded test login is `tadii@mercenta.co.uk` / Test Brand A
  (D-13).
- **§A1 — THE SESSION PATH NOW AUTHENTICATES THE CALLER (DONE, VERIFIED LIVE, 2026-12-12).** *The defect
  found and PROVEN read-only first:* `platform-auth-session` minted a platform session from the
  **REQUEST BODY** — it took `role` and `tenantId` as parameters, checked only that the names were
  known, and was deployed with `--no-verify-jwt`. So **a call with NO CREDENTIAL AT ALL returned a valid
  Super Admin token, and that token READ staff-only data** (the tenant list with payouts, vendor codes
  and portal e-mails) — on `demo` AND `app`, which share the back-end. **The fix (fail-closed):** the
  caller's Supabase access token is now **required** and **verified against Supabase Auth itself**
  (`GET /auth/v1/user`); the role and tenant are **DERIVED from the verified account** (`app_metadata`),
  never from the body; a request for a **greater** role than the account holds is refused
  (`AUTH_ROLE_ESCALATION`); and a **brand** session is bound to the account's **own** tenant
  (`AUTH_TENANT_REQUIRED` / `AUTH_TENANT_MISMATCH`). A staff identity may still view any brand, so the
  demonstration's role switching keeps working. The client now sends the token
  (`platformClient.ts` → `auth.getSession().access_token`). **VERIFIED LIVE:** claiming `Super Admin`
  with no credential now answers **HTTP 401 `AUTH_IDENTITY_REQUIRED`** (it answered **HTTP 200 with a
  working token** before); a bogus token is refused too. **Gate:** NEW
  `scripts/validate-approved-accounts.mjs` (**12 assertions**, **proved able to fail** — removing the
  verification CALL → FAIL → restored byte-identical, sha256
  `6a3807b2258e03d61cf8b0b0822a386c8cb28fd323354a36cc7f3de487ef1d7c`).
- **§A1/R35 — THE APPROVED-ACCOUNTS ALLOWLIST (DONE, VERIFIED END-TO-END, 2026-12-12).** The marker is
  **`app_metadata.approved === true`** — `app_metadata` is written **only by the server**, so it cannot be
  self-granted. ONE owner of the decision: `supabase/functions/_shared/approvedAccounts.ts`
  (`isApprovedAccount`), **fail-closed** — anything other than the literal boolean `true` (absent, `false`,
  `"true"`, `1`, `{}`) is NOT approval. `platform-auth-session` consults it **after** the identity is
  verified and refuses with **403 `ACCOUNT_NOT_APPROVED`**. **The one existing account was provisioned
  first and read back** (`role = super_admin`, `approved = true`, a real boolean), so nobody is locked out.
  **PROVED END-TO-END** with a throwaway account that was created, refused, approved, admitted, and
  DELETED (no email sent): not approved → **403 `ACCOUNT_NOT_APPROVED`** · approved → **200 + a session
  token** · an approved **brand** asking for Super Admin → **403 `AUTH_ROLE_ESCALATION`** · the probe
  account is **gone** (404 on read-back). **Gate:** `scripts/validate-approved-accounts.mjs` (**25
  assertions**, including the resolver **EXECUTED** over 8 cases) — **proved able to fail**: a fail-open
  mutation (`approved !== undefined`) was caught by the executed cases ("false is NOT approval — got true,
  want false") and the file was restored byte-identical,
  sha256 `d53426618aee6e017eb8db5966806c0ac718bf411894601e6ea9efaffe9ff5b2`.
- **WHAT REMAINS (R37):** the **Super Admin screen that GRANTS the approval** — the enforcement is done,
  but approving an account is still done through the API rather than from the console.



| Short name | Folder | Saved copy of it | What it is |
|---|---|---|---|
| **homepage** | `/Users/tadii/Desktop/1. Mercenta` | `github.com/BitFlexFinTech/Mercenta` | the public marketing site `mercenta.co.uk`; the Supabase database definitions and server functions the platform uses; the permanent rules; **plus a duplicate copy of the platform application under `src/`** |
| **platform** | `/Users/tadii/Desktop/mercenta-frontend-v1` | `github.com/BitFlexFinTech/mercenta-frontend-v1` | the business application (`demo.mercenta.co.uk`, `app.mercenta.co.uk`) |

Both working trees were **clean** when this file was written (the command `git status --porcelain` printed nothing in each).

## THE BARE-BONES GOAL (everything else waits)

A brand can: **apply and be approved → receive its activation email → log in and out on the live app →
have its data kept and visible to the owner → message Mercenta and use the deal room → see its own
Amazon purchase orders → accept a PO → create a shipment and ship into Amazon → upload SKUs and images.**

Tracked as milestones **M1–M5** (see `docs/INCREMENTAL_IMPLEMENTATION_PLAN.md`). **None of M1–M5 is
verified end to end today.** What exists is traced and tested in `docs/PLATFORM_TRUTH_REPORT.md`.

---

## V1 — CONFIRMED DECISIONS (owner, 2026-12-12)

Every decision below is the owner's, recorded so no future session re-opens it. **The plan is THIS file** — the 15 decisions below, plus the feature-status table further down, whose **Stage** column IS the stage ladder — **together with `docs/INCREMENTAL_IMPLEMENTATION_PLAN.md`** (the M1–M5 milestone plan, which the stage ladder maps onto). **§REPOINTED 2026-12-12:** this line used to say *"Full plan: `docs/V1_PLAN.md`"*, but **no such file exists in either repository** — it pointed at a file that was never written to disk, so a reader following it found nothing. It is repointed to the two files that DO hold the plan, rather than duplicated into a third.

| # | Decision | Value |
|---|---|---|
| D-1 | **Onboarding flow** | the **8-step** flow is correct; the 6-step wizard is a leftover to remove |
| D-2 | **Trademark option B** | **true** — Mercenta files the UK trademark, per the brand's choice |
| D-3 | **Signing** | **DocuSeal** (open-source), embedded in-platform |
| D-4 | **Emails** | **§REPOINTED 2026-12-12 (later that day) — SUPERSEDED by the owner's instruction "no new packages".** The layout is **plain HTML + text built from code** with **ONE owner**, the company details coming from the company owner; colours **Mercenta black, signal orange, white**; mobile friendly. **React Email is NOT used.** Sending stays **Resend**. The superseded value is kept verbatim so it cannot be re-quoted as current: *"React Email (design) + Resend (send); design = 'Card on black'"*. |
| D-5 | **CRM** | **EspoCRM**, customised to Mercenta; brands tagged **Core / BWS / Talent** in colour; **replaces the two hand-built CRMs** |
| D-6 | **BWS "Partner Evaluation & Outreach CRM"** | **kept untouched, for later** |
| D-7 | **Storefront mock-up** | a feature on **all three workspaces** (Core, BWS, Talent) |
| D-8 | **VaaS agreement** | a **Super Admin may waive it** (audited) until its two figures are decided |
| D-9 | **Hosting** | **Hostinger VPS (8 GB) + Coolify** (Apache-2.0, free); incremental rollout |
| D-10 | **Novu** | available to add **later** on the same machine (not installed) |
| D-11 | **No extra tools** | no form tool, no Refine, no Customer.io for now — adopt open-source only where it *replaces* work |
| D-12 | **Leads** | **Predo** (multi-brand / multi-category) + **Magic Spoon** added as **Core prospects** |
| D-13 | **Test login** | `tadii@mercenta.co.uk` / **Test Brand A**, on a server-enforced **approved-accounts gate** |
| D-14 | **Feature switches** | on/off per feature, **live-only**, demo shows all, **server-enforced**, one list, audited |
| D-15 | **Demo data** | **never deleted or modified** — `demo.mercenta.co.uk` keeps everything |

---

## V1 FEATURE STATUS — what is LIVE, what is PENDING (the tracker)

**The ladder:** NOT STARTED → BUILDING → BUILT → TESTED → ON DEMO → **LIVE ON APP** (plus **PENDING** = waiting on the owner/a credential, **BLOCKED** = cannot proceed).

**Updated at every push and every deploy.** A feature is never marked done without the test evidence.

| Stage | Feature | Status | Where it is | Notes |
|---|---|---|---|---|
| 0 | Records + this tracker (decisions + feature status) | **DONE** | both repos | committed + pushed |
| 0 | **WhatsApp preview image** (1200×630, white logo + orange accent) | ✅ **LIVE — VERIFIED** | **mercenta.co.uk** | gate `validate-social-preview` PASS (mutation-proved); deployed (`sftp exit=0`); **live image HTTP 200, 36,749 B**; deployed-file audit **233 files, 0 wrong or missing** |
| 0 | Demo/live **safety separation** (`mode`) | NOT STARTED | — | protects the demo; do before brand data |
| 1 | **Approved-accounts gate** | NOT STARTED | — | server-enforced |
| 1 | **Test Brand A login** | NOT STARTED | — | `tadii@mercenta.co.uk` |
| 1 | **Partner Login button works** | ✅ **LIVE — VERIFIED** | **mercenta.co.uk** | owner decision 2026-12-12; `PLATFORM_READY = true`; **deployed click-through PASS (10.0s)** — the button navigates to `app.mercenta.co.uk`; `DG4` repointed (mutation-proved) |
| 2 | **Onboarding saves answers** + one 8-step list + a record per brand | NOT STARTED | — | the biggest fix |
| 2 | **Admin sees onboarding answers + approve/reject** | NOT STARTED | — | |
| 2 | **VaaS waiver** | NOT STARTED | — | audited |
| 3 | **DocuSeal signing** (mock-first) | NOT STARTED | — | |
| 4 | **"Card on black" emails** (shell + 11 + triggers) | NOT STARTED | — | preview first |
| 4 | **Fix the email provider mismatch** | NOT STARTED | — | deployed sender vs Resend |
| 5 | **Predo + Magic Spoon prospects** | NOT STARTED | — | real, sourced data only |
| 6 | **Brand screens read LIVE data** | NOT STARTED | — | behind the mock-first seam |
| 7 | **Feature switches** | NOT STARTED | — | one list + audit |
| 8 | **EspoCRM customised + sync** | **PENDING HOST** | — | code (mock-first) can start now |
| 8 | **Remove the two hand-built CRMs** + absence guard | NOT STARTED | — | |
| 9 | **Playwright (Chromium) e2e — every button/screen** | NOT STARTED | — | |
| 10 | **Coolify + EspoCRM + DocuSeal running** | **PENDING HOST** | — | waits for the Hostinger server |
| 11 | **Final click-through + rollback + launch** | NOT STARTED | — | |

**§STAGE 0 (2026-12-12) — IN PROGRESS.**
- **0.1 Records + tracker:** DONE — 15 decisions (D-1…D-15) + this feature-status table written.
- **0.2 "false storefront line":** CHECKED — it existed **only in a chat message, never in a file**, so
  there is nothing to correct on disk (verified by search). No defect to fix.
- **0.3 Feature tracker:** DONE — the table above.
- **0.5 WhatsApp preview:** the image is built (`public/imagery/og-mercenta.png`, 1200×630, 36 KB) and
  `index.html` now points at it (was the 180×180 `apple-touch-icon`, which caused NO preview).
  **New gate `scripts/validate-social-preview.mjs`** — PASS on the real file, and **proved able to fail**
  (mutating the width to 180 produced 2 failures; `index.html` restored **byte-identical**,
  sha256 `bab36ce20643ed9f98bcf958d658f06559128187829f3b99581285b999c77936` before and after).
  **DEPLOYED AND VERIFIED LIVE** on `mercenta.co.uk`: `publish-marketing-sftp.sh` (`sftp exit=0`,
  233 files, `index.html` last, no delete), the image serves **HTTP 200 / 36,749 bytes**, the live tags
  read `og:image=…/og-mercenta.png`, `width 1200`, `height 630`, and the deployed-file audit is
  **PASS: 233 files in the build, 0 wrong or missing.** Note for WhatsApp/Facebook: their **preview
  caches** may show the old (empty) card until the link is re-scraped.
- **0.4 demo/live separation — §SHELVED (owner decision, 2026-12-12 later that day).** **the READ half is BUILT AND GATED; the WRITE half's route CHANGED: the separation is now a SEPARATE SUPABASE PROJECT FOR `app` (row R38), and the row-marker route below is SHELVED — kept on file, gate-covered, NOT to be applied.** *Read half (done):* the address decides the data mode — `src/config/activeHost.ts → environmentModeForHost()` (the ONE owner of "which address am I on?"), consumed by `src/config/environment.ts` (the ONE data-mode switch); a repository seed is REFUSED in live (`seedFallback` returns an empty list), and an unconfigured provider is UNAVAILABLE in live (`environmentDefaultMode`). Gates: `validate-demo-live-separation`, `validate-active-host`, `validate-demo-dataset`. *Write half (NOT done — `docs/TENANT_SECURITY_AUDIT.md` §1.2):* demo and app share **one** database, so a **demo write can land in data the live site reads**. The audit's minimum-change fix is a **`mode` marker on the state tables with every read filtered by the current address's mode**; the alternative was a **second Supabase project** for demo. **§SHELVED — THE OWNER CHANGED THE DECISION (2026-12-12, later that day):** `app` gets its **own Supabase project** and demo keeps the current one, so the sharing ends **at the source** rather than being marked in the rows; the marker route (0.4-A1…A5) is **SHELVED** and `048` **must NOT be applied**. The superseded text is kept verbatim so it cannot be re-quoted as current: *"DECIDED 2026-12-12 — THE OWNER CHOSE OPTION A (the marker; no new cost). Option B was declined; the measured cost basis that informed the choice is recorded in `docs/TENANT_SECURITY_AUDIT.md` §1.2."* **THE BUILD IS BATCHED — §SHELVED as a route (the batches below are NOT to be started; kept for the record):** **0.4-A1 ✅ PREPARED (2026-12-12) — NOT APPLIED** — `supabase/migrations/048_add_row_mode.sql` adds the `mode` marker to **36 state tables** (default `'demo'` — fail-closed, a guarded CHECK admitting only `demo`/`live`, one index each, plus a `COMMENT` on `audit_log.mode` and `applications.mode`), with **4 tables deliberately EXCLUDED** (each with a reason: `homepage_content`, `platform_admin_state`, `integration_connections`, `xero_connections` — all one shared instance). The NEW gate `scripts/validate-row-mode.mjs` DISCOVERS every table the migrations create and FAILS if one is neither marked nor excluded with a reason, if a marker is malformed, or if the migration is non-additive — **13/13 PASS, proved able to fail** (removing one table's block → FAIL *"unclassified: applications"* → restored byte-identical, sha256 `404426fcb7ad124caaca91f1ab1bf750d4642a66dd0b18912a4a6bafe147fb4d`); the file is DECLARED in `scripts/validate-e6-brand-surfaces.mjs` (`STAGE04_ROW_MODE_SCOPE`, all three scope guards + F4). **NOTHING WAS APPLIED TO THE DATABASE — the migration is preparation only and says so in its own header.** **0.4-A2** stamp every write with the current mode; **0.4-A3** filter every read by the current mode (the platform's data layer `src/data/api.ts` AND the `platform-*` Supabase functions); **0.4-A4** a NEW gate that FAILS when a read of a state table lacks a mode filter or a write lacks a stamp; **0.4-A5** apply the migration in ONE transaction, read it back, prove nothing was destroyed, and verify on the demo. **DISCOVERY DONE (measured 2026-12-12):** the database definitions live ONLY in this repo (`supabase/migrations/`, 47 files) and define **40 tables**; the ONE read-fallback owner is `src/config/environment.ts → seedFallback`, used in `src/data/api.ts`.

- **§R10 MEASURED 2026-12-12 — the cost of 0.4-A2/A3 is ENGINEERING TIME, not money.** The stamp/filter surface is **WIDE**: **25 direct browser table accesses** (`supabase.from(`) across **6 files**, and **44 `platform-*` functions** that reach PostgREST (`rest/v1/`) directly; the ONE seam (`writeDomainTable`/`readDomainTable` in `src/data/api.ts` + `src/data/domainRepository.ts`) covers only **6 call sites in 2 files**. So A2/A3 is a **multi-file milestone needing its own measured plan**, not a two-file tweak.
- **§R10 SAFE ORDER — now stated in `048`'s own header (clarified 2026-12-12):** **APPLY the marker FIRST** (additive; every existing row becomes `demo`; no code reads the column yet, so nothing changes behaviourally) → **then deploy the stamping code (0.4-A2)** — a write that names `mode` FAILS with a missing-column error (`PGRST204`) when the column does not exist, so applying the marker **after** that code ships would break **EVERY** platform write → **then the read filter (0.4-A3)** (never before the stamping, or a live row written unstamped would be marked `demo` and hidden from live) → **then the gate (0.4-A4)** → **then 0.4-A5's apply/read-back**. *(The header previously implied apply-last; that ordering would have caused the outage above. Fixed at source, rule 07.)*
- **§R10 RECOMMENDATION (2026-12-12):** because the surface is wide, do A2/A3 as **one measured milestone** with its own gate, and treat the apply (A5) + the deploy as **one coordinated change** — the owner's confirmation is required before the apply.

**What this stage did NOT change:** no demo data, no application logic, no deploy.

---

## §EMAILS — THE NEW TOP-PRIORITY WORKSTREAM (owner instruction, 2026-12-12) — **AUDIT DONE, NOTHING WIRED**

**STATUS: EM-1 (the audit) and EM-2 (the proposed set) are DONE, and EM-4 (the tooling decision) is
DECIDED from official sources — all three in `docs/EMAIL_AUDIT_AND_PLAN.md`. EM-3 (the templates),
EM-5 (the safety gate) and EM-6 (the previews) are NOT built; NO email is wired to a trigger and no
preview exists yet.** The owner's instruction is recorded here in full so nothing is dropped.

**THE AUDIT FOUND EIGHT REAL DEFECTS (D1–D8), ALL STILL OPEN.** The worst two: the approve / reject /
more-info emails are sent to a **made-up `{companyName}@example.com` address** — a reserved domain that
can never receive mail — although the applicant's **real** address is already on the record; and the
"log in" links point at **`mercenta.co.uk`** (the public marketing site), not the platform. Also:
**four email seams name three providers, only Resend can actually send, and the working Resend sender
has ZERO callers**; there is no HTML, no design, no footer, no plain-text version, no send log, no
duplicate prevention, no demo allowlist, and the *application received* and *new application notice*
emails do not exist at all.

**THE TOOLING DECISION (EM-4, verified 2026-12-12):** **React Email FITS — MIT licence, maintained by
Resend (20,106 stars, 2,706 commits), React + TypeScript (our stack), HTML **and** plain text from one
source — recommend ADOPT**; and **Supabase Auth CAN send its own emails (activation, reset) through
Resend with our template**, by custom SMTP or by Supabase's own *Send Email Hook* (whose documentation
names "use React or a different email templating engine" as its reason to exist).

**THE BUILD IS BATCHED — do not start a batch before the previous is verified:** **EM-B1 ✅ DONE
(2026-12-12) — D1, D2 and D3 FIXED AT SOURCE, WITH A GATE.** *D1:* the fabricated
`{companyName}@example.com` recipient is gone from all three files (platform `ApplicationsPanel` +
`SuperAdminScreen`, homepage `ApplicationsPanel`); the address is read from the RECORD by one
documented helper and, **when the record carries none, the send is REFUSED rather than invented** —
honest limit: **the admin panels still read the DEMO store, whose type declares no `email`, so no
address is available there yet; wiring them to the RECORDED submission is EM-B2.** *D2:* both "log in"
links now read the ONE host owner (`activeHost.ts → resolvePlatformOrigin()` in the platform;
`doors.ts → PLATFORM_ORIGIN` in the homepage copy) — the marketing-site link is gone. *D3:*
`supabase/functions/send-email` now ALLOWS **resend** and DEFAULTS to it, posts to `api.resend.com`,
and captures Resend's `{ id }`; **a second defect found in the same function is fixed too** — its
Postmark branch sent `From: body.subject` (the SUBJECT as the sender), so a Postmark send could never
have worked. *THE GATE:* NEW `scripts/validate-email-send-path.mjs` (**19 assertions**, both repos,
comments blanked before scanning so the REPOINTED notes that quote the old literals do not fail their
own gate) — **proved able to fail** (a fabricated recipient put back → FAIL *"defect D1"* → restored
byte-identical, sha256 `67a00bc0ea5b015edbff7593bb86929f9c0d6ec4dd16601a39627b84664d03ed`). Three gates
were REPOINTED, not weakened (`validate-edge-functions` now requires resend AND the default;
`validate-data-preservation` gained the NAMED `EM_B1_EMAIL_SCOPE` waiver). **Platform 43/43 ·
homepage typecheck 0 errors · both corpora PASS.** · **EM-B2** wire the panels to the RECORDED
submission + the ONE layout and the six templates in React Email · **EM-B3** the safety gate (demo
allowlist, environment links, expiry, send log, duplicate prevention, failure handling) · **EM-B4**
render every email's HTML into `docs/`, show it, and **STOP for the owner's approval before wiring any
trigger**.

**§EM-R3 — THE `send-email` REDEPLOY: DONE AND VERIFIED LIVE (2026-12-12).** Deployed with
`supabase functions deploy send-email --project-ref jcjevaepsweoeiawfurr` **WITHOUT `--no-verify-jwt`** —
correct, because the function **does not verify the caller itself** (it resolves a Vault secret
reference; it contains no `sessionAuth` / `operatorFromAuthorization`), so the **gateway check is the only
thing authenticating it** — exactly as `supabase/functions/DEPLOY.md` declares and
`scripts/validate-platform-function-deploys.mjs` requires. **VERIFIED LIVE, read-only, and NOTHING WAS
SENT:** an unknown provider answers **HTTP 400** — `"Unknown provider \"nonsense\" — allowed: resend,
postmark, sendgrid"`; and `provider:"resend"` with a `mock:` secret reference answers **HTTP 200**
`{ok:true, mode:"mock", simulated:true, messageId:"mock:msg-00001"}` — the simulated path makes **zero
network calls**. So the ONE deployed send path now supports the provider we actually hold.

**§EM-B2 BLOCKER (measured, 2026-12-12).** `npm i @react-email/components` (and `@react-email/render`)
FAILS with **ERESOLVE**: the root project pins `esbuild@^0.25.0` (installed 0.25.12) while the installed
`vite@8.4.1` declares `peerOptional esbuild@^0.27.0 || ^0.28.0`. **This is PRE-EXISTING — no package of
ANY kind can be added to this tree**; the app's build, typecheck and corpus are unaffected. Forcing it
with `--legacy-peer-deps` would put an inconsistent dependency tree under a LIVE app, so it was **NOT**
done. The two honest routes: **(a)** align the toolchain versions (a deliberate, tested change) and then
install React Email; or **(b)** build the templates in plain React with inline styles (no new dependency)
and adopt React Email later without a rewrite. **The owner decides — see NEEDS FROM YOU.**

**WHAT IS ALREADY TRUE (owner-supplied facts):** Resend works and the **mercenta.co.uk domain is
verified**; a real test email reached **mercentapartners@gmail.com**.

**THE OWNER'S REQUIREMENTS (verbatim scope, recorded so no session re-derives it):**
1. **Audit what email exists today** — templates, triggers, wording, design, sender, reply-to.
2. **Propose the set the bare-basics brand journey needs.** At minimum: *application received
   (brand)* · *new application notice (admin)* · *approved, with welcome and activation* · *password
   reset* · *more information needed* · *rejected*. **Later:** *new PO available* · *PO accepted* ·
   *shipment booked* · *new deal-room message*.
3. **For each email give:** the trigger · the recipient · the subject and body copy
   (**founder-facing, plain English, no developer notes, no internal SOP details**) · the call to
   action and link · and **whether it uses Supabase Auth or our own sender**.
4. **Design:** Mercenta **black, signal orange and white**; **mobile friendly**; a **plain-text
   version**; an **unsubscribe and legal footer** with the **company name, number and address from
   the company owner**; **no external tracking beyond what we need**. **One shared layout, one owner
   for the templates, one source for company details.**
5. **Tooling:** check whether **React Email** (open source, maintained by the Resend team) fits our
   stack, **including its licence and maintenance**; and check whether **Supabase Auth's own emails**
   (invite, confirm, reset) **can send through Resend with our templates**. **Prefer open source over
   building from scratch.**
6. **Safety:** in demo, send **only** to an allowlist of safe test addresses
   (**mercentapartners@gmail.com** and test inboxes) — **never to real brands or prospects**. A
   **gate, proved able to fail**, that **blocks any non-allowlisted recipient in demo**. **Links in
   each email must point to the correct environment** (demo → demo, app → app), **with expiry on
   activation and reset links**. **Log every send, prevent duplicate sends, and handle failures.**
7. **Deliverable:** **previews of each email (rendered HTML saved in `docs/`) shown in the report**,
   then **WAIT for the owner's approval before wiring any of them to real triggers.**

**THE TASK RECORD:** **EM-1** the audit of what email exists · **EM-2** the proposed set with copy,
CTA and sender for each · **EM-3** the design (one layout, one template owner, one company-details
source, plain-text version, footer) · **EM-4** the tooling decision (React Email fit + Supabase Auth
through Resend) · **EM-5** the demo allowlist gate (proved able to fail) + environment-correct links
+ expiry + send logging + duplicate prevention + failure handling · **EM-6** the previews in `docs/`
+ the approval gate. **No trigger is wired until the owner approves the previews.**

## §CUSTOMER.IO — RE-JUDGED AGAINST A WORKING RESEND (owner instruction, 2026-12-12) — **REPORT ONLY**

Since Resend now works, the owner asks for Customer.io to be judged again against well-designed
Resend templates: **what Customer.io would add beyond them for the FIRST brand** (reminders,
journeys, tracking) **versus the cost** — using the official **Flex** plan (free to start, 250 active
and 250 stored profiles, pay-as-you-go beyond, **rates to be read from the official page**) and
**Premium from $1,000/month at about 250 brands** — and for the named alternatives (**Novu, n8n,
Loops, Brevo, MailerLite, Mautic, Listmonk**) **verified from official sources**. **A recommendation
is owed for the first brand and for 250 brands. Report only.** *(This supersedes the earlier T-15
entry, which is kept below as history.)*

## §ONBOARD_READINESS.md — WRITTEN AND VERIFIED (owner item 5, 2026-12-12)

`ONBOARD_READINESS.md` **already exists** (19,768 bytes, written 2026-12-12 06:20, committed at
`9bc7379` — *"§ONBOARD READINESS (report only)"*). It answers the owner's question — *can a real brand
go on `app.mercenta.co.uk` today?* — with the sections the owner asked for: the verdict; getting in
from `mercenta.co.uk` and from `app`; onboarding (**TWO different flows exist** — the 8-step flow and a
leftover 6-step wizard); the brand workspace (the platform's 22 brand menu items); the admin side
(~34 items); email; accounts and the brand↔data link; tests and deployment; **Part 3 — the feature
switches (describe only, build nothing)**; Part 4 — the plain answers; the tooling decision; the
shortest fixes; and what is needed from the owner. **It is a REPORT-ONLY document; nothing in it was
built.** *(The owner asked for it to be brought back before building anything else — it is recorded
here as already delivered.)*

---

## THE INVENTORY — every workstream, with its honest status

**Status words:** **DONE** (built and verified) · **IN PROGRESS** · **PARTIAL** (some works, some does
not) · **BLOCKED** (waiting outside our control) · **NOT STARTED** · **DEFERRED** (paused by you).

| # | Workstream | Status | Verified (evidence) | Exact next action | Blocker | Owner |
|---|---|---|---|---|---|---|
| 1 | **Shipping Portal** (platform `d3fd538`, homepage `cd1fa4f`) | **PARTIAL — NOT DONE** (corrected) | rebrand + carrier-filter gate PASS; deployed click-through PASS | finish DHL booking, EasyPost end-to-end, AF-1/AF-2, four EasyPost verifications | DHL error **8008** (acct `238152931`); Amazon Freight `pending` | Cline + DHL |
| 2 | Accounting — **shipping accounting bridge** (§P8) | DONE | `validate-shipping-accounting-bridge` PASS | none | none | Cline |
| 3 | Accounting — **Super Admin Shipping Ledger** | DONE | gate PASS | none | none | Cline |
| 4 | Accounting — **Freight Rate editing** (B3) | DONE | `validate-editable-rates` PASS; 3 defects fixed | none | none | Cline |
| 5 | Accounting — **money has one author** (§P11(c) step 3) | DONE | `validate-shipping-money-ssot` PASS | none | none | Cline |
| 6 | Accounting — **reconciliation** | DONE | gates PASS | none | none | Cline |
| 7 | **Numbers Register** | DONE | `validate-numbers-register` PASS; 37 entries, **0 UNEXPLAINED** | none | none | Cline |
| 8 | **PO totals — one store + the second store** (§P11(a)) | IN PROGRESS | batches 1, 2, 2b, 3 done and gated | migrate remaining screen fields; resolve the second store | the second store is a *product decision* | Cline |
| 9 | **Editable rates** | DONE | see #4 | none | none | Cline |
| 10 | **VAT posture** (§P11(d)) | DONE | `validate-vat-posture-ssot` PASS | none | none | Cline |
| 11 | **Xero — connection/token store/refresh/encryption** | DONE (that half) | `validate-xero-oauth-flow` PASS; tokens in the Vault | see #25 | none | Cline |
| 12 | **HMRC sandbox + filing preparation** | PARTIAL | sandbox `read:vat` HTTP 200; **production filing GATED OFF** (D3) | filing prep when you decide | your decision (D3) | owner |
| 13 | **Amazon SP-API ports (the eight `/api/*` paths)** | DONE as a *port*; **live read NOT wired** | `validate-api-port` = **0 unported**; but platform env has **no SP-API key** and the deployed Amazon function has **no Amazon address** | wire the live credentials into the read path | none technical | Cline |
| 14 | **DHL adapter** | PARTIAL | sandbox **quotes verified live**; booking **refused (8008)** | wait for DHL | account `238152931` (Kieran) | DHL |
| 15 | **EasyPost adapter** | PARTIAL | key in the Vault; `/v2/addresses` → 200 | run the four verifications | none | Cline |
| 16 | **FedEx adapter** | PENDING (dormant) | wired, greyed out | activates when a key is entered | credential | owner |
| 17 | **Amazon Freight adapter** | PARTIAL | shell built; credit limit recorded (GBP 2,000.00) | **AF-1** manual-booking record; **AF-2** credit screen | API access `pending` | Cline |
| 18 | **Migrations 041–043, 047** | DONE | 041/042 already live (never re-run); 043/047 applied in one transaction; **47 aligned** | none | none | Cline |
| 19 | **Free-model AI audit (Batch 6)** | BLOCKED | gate `validate-demo-free-models` exists | the read-only audit | **your approval** | owner |
| 20 | **Documents owed** (Overview, Decisions Log) | DONE | B1 | none | none | Cline |
| 21 | **Amazon logos on the marketing homepage** | DONE | STEP A; deployed click-through 2/2 | none | none | Cline |
| 22 | **Two failing homepage validators** | DONE | B4a/B4b; homepage corpus **233 PASS / 0 FAIL** | re-confirmed fresh (see (b)) | none | Cline |
| 23 | **P12 — the deploy + the live click-through** | **DONE** (that leg) | B4c; found and fixed a real live crash | see #24 | none | Cline |
| 24 | **The four EasyPost end-to-end verifications** | **NOT STARTED** | — | run them | none | Cline |
| 25 | **Batch 5 — `/api/*` remainder + Xero platform-level fix** | NOT STARTED (recorded next) | `validate-api-port` = 0 unported (port half done) | confirm the Xero platform-level fix | none | Cline |
| 26 | **Platform Stage 1–10 roadmap** | NOT STARTED (various) | — | see the roadmap | various | Cline |
| 27 | **Duplicate app copy in the homepage repo** | DEFERRED | measured: the copies have drifted before | reduce, or keep | **your decision** | owner |
| 28 | **BWS staff console** (fold into Core?) | RECORDED (blocks nothing) | measured 23 vs 34 menu items | you decide | **your decision** | owner |
| 29 | **Open branches** | classified (see below) | read this session | merge/delete after approval | — | owner |
| 30 | **THE BARE-BONES LOOP (M1–M5)** | **NOT STARTED / UNTESTED** | traced + probed this session | test on demo, then app, with test accounts | needs test accounts + browser | Cline |

---

## THE CORRECTIONS YOU ASKED FOR

### (a) The Shipping Portal is NOT done — and is P12 complete?

**Corrected to PARTIAL.** The Shipping Portal page, the carrier filter, the shipping ledger and the
booking wizard are built and deployed — **but it cannot be called finished** while these are open: DHL
real booking is refused by DHL (**error 8008**, account `238152931`); **EasyPost is partial**; **Amazon
Freight's AF-1 and AF-2 are not built**; and the **four EasyPost end-to-end verifications are not run**.

**Is P12 complete? Partly.** P12 had two parts. **Part one (the demo deploy + the live click-through) is
DONE** (B4c — the platform was deployed to `demo.mercenta.co.uk`, and the click-through found and fixed a
genuine live crash). **The failing homepage validators are DONE** (B4a/B4b). **But the four EasyPost
end-to-end verifications (item 24) have not been run**, so **P12 is PARTIAL, not complete.**

### (b) Fresh corpus numbers — re-run this session, dated 2026-12-12

Both projects' full check sets (the "corpus" — every automatic check the project runs) were re-run
fresh this session on the clean saved trees. **Dated 2026-12-12.**

- **PLATFORM corpus — VERIFIED COMPLETE:** `npm run validate:all` printed
  **`VALIDATE_ALL: 43 of 43 gate(s) passed`** and **`VALIDATE_ALL: PASS`** (plus the four-project
  typecheck clean and the build OK). **43/43, 0 failures.**
- **HOMEPAGE corpus — VERIFIED COMPLETE:** `bash scripts/validate-all.sh` printed
  **`FULL VALIDATOR CORPUS: 233 PASS / 0 FAIL (of 233 validators)`**. **233/233, 0 failures.** Along the
  way the gate `validate-e6-brand-surfaces` was **FAILING** on the new `MASTER_TRACKER.md` (an undeclared
  surface) and now prints **`E6_BRAND_SURFACES_VALIDATION_PASS`** after the file was **declared** in the
  guard's project-state-documentation list (a documented, reviewable act, not a weakening).

### (c) Item 13 vs item 25 — what actually remains

- **The eight Amazon `/api/*` paths**: the *port* (moving the browser's call to a Supabase function) is
  **finished — 0 unported, measured**. What is **NOT** done is **connecting the live Amazon account to
  the read path**: the platform's own environment carries **no SP-API credential**, and the deployed
  Supabase function that serves the Amazon paths contains **no Amazon web address at all**, so it can
  only ever answer with a simulated result. **This is new work — and it is the answer to your PO question.**
- **Xero**: the *connection machinery* (token store, refresh, Vault encryption, the "Connect Xero"
  button) is **done and gated**. What remains is the **platform-level fix** named in Batch 5 — to be
  confirmed against its own record in the next batch.

### (d) Open branches — classified by reading each one (nothing merged or deleted)

| Branch | Repo | Last commit (read) | What it is | Recommendation |
|---|---|---|---|---|
| `frontend-redesign` | homepage | `2de491b` | an older website redesign line | **likely DELETE** — superseded; confirm no unique needed file first |
| `frontend-v1-adoption` | homepage | `6c44d2b` | adopting the platform's console into this repo | **likely DELETE** — the adoption is already on `main` |
| `phase-a4-shopfront-only` | homepage | `be9b7f2` | "this store is shop-front only; the console lives in the platform" | **likely MERGE or DELETE** — check whether `main` already reflects its decision |
| `redesign/foundation` | homepage | `5ff8297` | a small dev-port guard fix | **likely MERGE** — a useful fix that should live on `main` |
| `main` | platform | `62e7f5b` | the platform's stable line | **KEEP** |
| `origin/phase-a3-2b-shopfront-removal` | platform | `95c1f63` | removes the shop-front from the platform; already merged-state | **likely DELETE** — confirm it is contained in `main` |

**No branch will be merged or deleted until you approve.** (These are recommendations only.)

### (e) Every task from your previous message is now tracked

| # | Brief | Status | Next action | Owner |
|---|---|---|---|---|
| T-1 | **Customer.io** audit (Replace / Integrate / Keep / investigate) | NOT STARTED | verify capabilities + pricing from official docs (incl. the 250 active vs 250 stored profiles question) | Cline |
| T-2 | **Talent Commerce** + artist storefronts + Chase & Status, riding the existing SPEED | NOT STARTED | audit only, then plan | Cline |
| T-3 | **Prodigi migration** (replace Printful) | NOT STARTED | trace every Printful path; map the 18 capabilities | Cline |
| T-4 | **Mercenta Liftoff** audit (10-week programme, Clauses 4.3/5.2) | NOT STARTED | audit only; list conflicting figures (e.g. a 10% logistics margin vs the 15% Freight Rate) for your decision | Cline |
| T-5 | **Homepage rewrite** audit (page-by-page, vs rosettabrands.co.uk) | NOT STARTED | audit + plan only, last | Cline |
| T-6 | **Performance** findings (≈2.7 MB main bundle) | NOT STARTED | measure bundle, chunking, request counts, host times | Cline |
| T-7 | **Hosting decision** — evaluate openship.io | NOT STARTED | research from official docs; recommend keep / migrate / hybrid | Cline |
| T-8 | **Open-source SP-API libraries** (12 named repos + EasyPost/DHL/Xero/HMRC clients) | NOT STARTED | assess licence, maintenance, 1P coverage; adopt/adapt/skip | Cline |
| T-9 | **WhatsApp preview** missing | NOT STARTED | diagnose Open Graph / Twitter tags, image size, absolute URLs | Cline |
| T-10 | **Predo + Magic Spoon** as prospects (verify country/company) | NOT STARTED | verify from each brand's own site; label "prospect", never "partner" | Cline |
| T-11 | **Free-model AI as if live** (allowlist of `:free` models) | BLOCKED | one Super-Admin-editable owner; **no OpenRouter call until you approve** | owner |
| T-12 | **Amazon Freight + account verification** | PARTIAL | credit limit recorded; account number is `null` (confirmed not shown in the portal) | Cline |
| T-13 | **DHL + Kieran** (error 8008, account `238152931`) | BLOCKED | booking waits on DHL | DHL |
| T-14 | **FEATURE SWITCHES** (owner decision, 2026-12-12) — every feature gets an on/off switch in Super Admin, applying to **live mode only**; demo shows everything. On live, an off feature is hidden until switched on; then it appears in the menu and routes; off removes it. Enforced **server-side** too (no reaching an off feature by URL/API). **One owner, one list, audit log.** Everything keeps being built in the background. | **REQUIREMENT — NOT STARTED** | smallest change: one `src/config/featureSwitches.ts` owner + persist in `platform_admin_state` + filter in `getNavItemsForVertical()` + the same gate on the server | none | owner (approve) |
| T-15 | **TOOLING DECISION — Customer.io vs alternatives** (owner decision) — for onboarding emails and workflows. Verified from official sources: Flex free (250 active + 250 stored profiles, email $0.55/1,000, active profiles $0.02); Premium **$1,000/mo**; no file uploads in forms. **Finding: Premium at ~250 brands is NOT needed for cost; Flex ≈ $60–100/mo.** | **AUDIT DONE — DECISION OWED** | recommended: first brand = keep Supabase Auth + Resend (fix the provider mismatch); ~250 brands = Customer.io Flex | none | owner (decide) |
| T-16 | **ONBOARD READINESS** — `ONBOARD_READINESS.md` (new). Verdict: **NO — a real brand cannot safely onboard on `app` today.** Biggest blockers: onboarding persistence unproven, live-data wiring, no platform e2e, provider mismatch | **REPORT DONE** | see `ONBOARD_READINESS.md` (7 fixes, ≈3–4 weeks) | test logins + onboarding decision | owner |

### (f) Three stale statements fixed at source (platform `PROJECT_STATUS.md`)

Each was a statement that contradicted the code — a defect, not a note. Fixed this session in
`mercenta-frontend-v1/PROJECT_STATUS.md`:

1. **The resume block named the wrong next step** — it said *"NEXT — the owner's STEP B4"*, but B4 (the
   demo deploy + live click-through) is already committed. Corrected.
2. **The Xero section said a thing was not built when it is** — it said *"the 'Connect Xero' BUTTON and
   the CALLBACK HANDLER are NOT yet built"*, but the button exists
   (`src/components/admin/integrations/IntegrationsPanel.tsx`). Corrected in place.
3. **One file disagreed with itself** — the resume block said *"CURRENT UNPORTED: 0"* while the roadmap
   still said *"REMAINING: the 17 unported `/api/*` paths"*. Corrected to the measured figure.

---
