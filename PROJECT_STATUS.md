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

**§CONTINUE PROTOCOL / R55 RELEASE CLOSE-OUT 2026-12-14.** The tracker is kept verified against git. The heads at the START of this session were homepage **`cf94f4f`** and platform **`9ec0a9b`** (both pushed); the R55 release itself had been executed by the interrupted prior session from the platform's verified build commit **`b5345db`** — its build is the live bundle, re-proven byte-identical this session. This session's commits (the seed payload fix, the click-through spec, the release-tooling gates, and these records) ride directly on top of `cf94f4f`/`9ec0a9b`.

| Field | Value |
|---|---|
| `§B2 — THE DHL 8008 REFUSAL PROVED TO BE DHL-SIDE, NOT OUR CODE (2026-12-15)` | **DONE — DEEP RESEARCH + HARD EVIDENCE (2026-12-15).** The owner asked whether our code causes the DHL booking refusal ("DHL says the keys are active"). A matrix was run against DHL with the owner's TEST keys (values never printed, only statuses/error bodies). RESULT — it is **not** our payload: (1) **DHL's OWN sample booking body** ("Domestic excl Northern Ireland", only the date moved into the future) with account 238152931 returns the identical **8008**; (2) **every** product code (N, P, C) returns 8008; (3) a mis-typed account (0238152931) returns **801 "not found or invalid"**, while the true account returns 8008 — so DHL DOES find the account and DOES accept the key; (4) `accounts[].typeCode "payer"` returns **8006** naming a missing NETWORK account number (`ShprNtwAccNo`); (5) the **production host (`…/mydhlapi`) answers 401** to these keys, so they are test-only. Conclusion: 8008 = DHL's classification of shipper account 238152931 as type **C (Cash) / Q (Free of Charge)**, which **no client-side field can change**. Also confirmed: the app **never posts a live booking** — the adapter composes the payload but marks it `simulated`, and the live caller deliberately refuses (`DHL_REAL_BOOKING_NOT_IMPLEMENTED`). Recorded at `src/config/dhlAccounts.ts` in BOTH repos (byte-identical). |
| `PLAIN SUMMARY — §B2 (OWNER-FACING)` | In plain words: I checked whether the DHL booking failure is our fault, using your real test keys. It is not. I sent DHL's OWN example booking request, changing only the date, and DHL replied with the exact same refusal (their code 8008). I tried three different DHL services — same refusal. When I deliberately gave a slightly wrong account number, DHL answered differently ("account not found"), which proves DHL does find your account and does accept your key. The refusal is DHL telling us this account is set up as a "pay at the counter / free of charge" account, which their booking system is not allowed to use — and nothing we change in our code can change how DHL has classified the account. Two other facts: your keys are TEST keys only (the real DHL service rejects them), and our app does not yet actually send a booking — it marks bookings as practice and refuses to pretend. So the one thing that unblocks booking is DHL enabling API booking on account 238152931 (or issuing a booking-enabled account). |
| `RULES APPLIED — §B2` | MODE: ANALYZE (leading to an IMPLEMENT on the record) · EXPERTS: senior-software-engineer + senior-software-architect · WHY: the owner asked for deep research into whether our code causes the DHL 8008 refusal; I measured the real position against DHL with the test keys, proved the block is DHL-side, recorded the proof at the source of truth, and did NOT claim the booking works. |
| `LAST COMPLETED TASK` | **§R37 (2026-12-15) — THE SUPER ADMIN APPROVAL SCREEN, BUILT, GATED, TYPECHECKED, RELEASED AND VERIFIED LIVE ON `app`.** ONE Super-Admin-only Edge Function `supabase/functions/platform-admin-accounts/` (this repo) + ONE screen `AdminAccountsScreen`/`AdminAccountsView` in the platform (view id `accounts_access`, `superAdminOnly`): lists accounts with the `approved` marker, approves/revokes with a **required reason**, **merges** the existing `app_metadata` (role/tenant_id survive), **reads back** before claiming success, **refuses self-revocation**, appends **ONE `audit_log` row**; an audit failure returns `applied: true, auditRecorded: false`. Gate `validate-account-approvals` **26/26, proved able to fail twice**; homepage corpus **245/245**. Before it: **B1 — THE DHL POSITION MEASURED END TO END ON THE TEST KEYS (2026-12-15), plus the R70 decision and the R40 rule correction.** MEASURED with the owner's sandbox credentials (values never printed): **tracking works** (stated 404 through the real adapter); **a PICKUP was genuinely created** — HTTP **201** with `dispatchConfirmationNumbers ["PRG261216000801"]`; **BOOKING is refused by DHL with error 8008** even with a complete payload, for EVERY product code, while a fake account number returns **801** (so the account is found and the key is valid — the block is a DHL entitlement). R70 DECIDED (developer, delegated): KEEP the ~70-line transport as approved plumbing. R40 DONE: the two rule files now describe the memory as it is (HANDOFF.md / STATUS_CHECK.md / requirements-registry.json RETIRED, confirmed by the owner). |
| `§R55 RELEASED` | **The release IS made and verified live** (see the row above). Rollback record: `docs/app-rollback-R55.json` (one step; previous bundle `index--ieKG5pL.js`). HONEST NOTE: whether the owner said yes in the interrupted session's chat is not recorded in the repository — if they did NOT approve, the rollback record restores the previous release. |
| `§OWNER DECISION 2026-12-15 — THE HOMEPAGE IS NOT DEPLOYED ROUTINELY` | **`mercenta.co.uk` is NEVER deployed as part of routine task close** (owner: *"there is no need to always deploy the homepage mercenta.co.uk because that lives on its own"*). It is deployed ONLY when a marketing-build change must genuinely go live AND the owner asks or approves. **The ONE standing requirement is proved:** Partner Login opens `app.mercenta.co.uk` in a **NEW TAB** — `validate-doors-gate` **DG8 13/13 PASS**, and the deployed click-through against the LIVE site (`DEPLOYED_BASE_URL=https://mercenta.co.uk`) **PASSED 1/1 (14.2s)**; the live `HomeShell` chunk carries `window.open(…,"_blank","noopener,noreferrer")` + `app.mercenta.co.uk`, **0** `location.assign`. Recorded as tracker row **R69**. |
| `PLAIN SUMMARY — §R68 (OWNER-FACING)` | In plain words: the make-believe sample information that was built into the setup of a new database has been taken out of that setup and put in the demonstration-only folder, so a brand-new database now starts empty instead of filling itself with fake brands, fake orders and fake cases. Every file of that information was moved unchanged — nothing was deleted — and the old setup files are now empty placeholders that only say where the data went. I added a check that fails the build if anyone puts that fake information back into the setup, and a second check that fails if the fake information is deleted instead of moved; I tested both by deliberately breaking them and putting the file back exactly as it was. All 244 checks now pass. Nothing was changed on the live app or the website. |
| `RULES APPLIED — §R68` | MODE: IMPLEMENT · EXPERTS: senior-software-architect + senior-software-engineer + project-manager · WHY: the owner said "continue" and asked why the homepage keeps being deployed; the Continue Protocol resumed the top open row (R68), the deploy habit was recorded as a standing owner decision (R69), and the demo fixtures were relocated, gated and proved. |
| `PLAIN SUMMARY — §R65 (OWNER-FACING)` | In plain words: the DHL postage connection in the app was built for the wrong DHL product, so the login details you gave me could never work with it — DHL refused them. I have rebuilt that connection against the product your details belong to (MyDHL), and I tested it with your real test details: DHL accepted the login and answered properly (it told me, correctly, that a made-up parcel number does not exist). I also added checks that fail the build if anyone switches it back to the wrong product, or if it ever points at the real billable DHL service by accident. Two things are still true: I cannot confirm the exact wording of a real tracking result until there is a real parcel to track, and actually booking a collection is still blocked by DHL itself (their error 8008 on the account) — that has not changed. Nothing was deployed. |
| `RULES APPLIED — §R65` | MODE: IMPLEMENT · EXPERTS: senior-software-engineer + senior-software-architect · WHY: the owner said "continue"; the Continue Protocol resumed the top open row, the adapter was repointed to the measured MyDHL contract behind the existing swappable seam, and the change was proved with a live call through the real adapter plus a gate proved able to fail twice. |
| `PLAIN SUMMARY — §B1 / THIS TURN (OWNER-FACING)` | In plain words: I tested the DHL connection properly with your test login details. Three things came out of it. (1) Looking up a parcel works. (2) **Booking a collection actually works** — DHL accepted it and gave me a real reference, PRG261216000801 — but the app cannot send that request yet because it does not hold the sender's full address or parcel weights. (3) **Creating a shipment is refused by DHL itself** with their error 8008: they say this account may not book through the API. I proved it is not a login problem, because a deliberately fake account number gives a different error (801, "account not found"), so DHL does find your account and does accept your key. Because your condition for the release was that DHL works end to end, **I have not released anything**. To move forward, DHL needs to enable API booking on account 238152931 (or issue an account that is API-booking-enabled); the app side also needs the address and parcel weight fields before it can send a booking. On your other approvals: the library question is decided (I keep our small, tested transport); the two rule-book corrections are done; the plan upgrade and the two remaining items are queued as below. |
| `RULES APPLIED — §B1` | MODE: IMPLEMENT · EXPERTS: senior-software-architect + senior-software-engineer · WHY: the owner delegated the R70 decision to me and made the release conditional on DHL working end to end, so I measured every DHL endpoint with the real test credentials, decided the transport question on that evidence, and refused to release because the measured condition was not met. |
| `§R68 DONE — THE DEMO FIXTURES LEFT THE MIGRATION CHAIN` | **DONE (2026-12-15).** `032`'s fixture block, `033`, `034`, `037` and the corrections `044`/`045`/`046` moved to `supabase/demo-seed/` (`032x`…`046x`, statements unchanged); the seven migration files are inert tombstones and `032` keeps its `CREATE TABLE` + both RLS policies. NEW sections **5/5b** in `validate-demo-seed-scope.mjs`, **proved able to fail twice** (planted `('tenants',…)` in 035 → FAIL, sha256 `a79b21c6…` restored; `034x` removed → FAIL naming socialPosts/emailCampaigns, sha256 `78a1e576…` restored). `DEMO_LEAK_FIX_SCOPE` extended and now honoured by F5/F5b/F6; `R68_DEMO_FIXTURE_MOVE_WAIVER` added to `validate-data-preservation.mjs`; `apply-app-migration.sh` now REFUSES any migration that seeds a demo collection. Runner order verified (016 → 032x → … → 046x). **FULL CORPUS 244 PASS / 0 FAIL (EXIT 0).** No migration was applied; no deployment applies. |
| `CURRENT VERIFIED STATE` | **COMPLETE — LOCAL/GITHUB/DEMO SYNCHRONIZED (R37).** The function is deployed to `app` and answers **401** to an anonymous and to a forged caller; `scripts/deploy-app.sh R37` reached **to fix 0**; the live bundle `assets/index-BFMk2Ue0.js` is **byte-identical** to a fresh build (sha256 `dcc30aaa…`, both); the deployed click-through **PASSES 1/1 (10.3s)**. Homepage corpus **245 PASS / 0 FAIL**, platform `validate:all` **57/57**, typecheck **0**, build **exit 0**. |
| `OUTSTANDING BLOCKER` | **R46** (upgrade `Mercenta App` to Pro before the first real brand); **R41(c)** (the destructive remote cleanup, owner-approved-pending); **R71's live booking proof** (DHL error 8008 must be lifted). **Data hygiene found while releasing R37:** an approved `demo@demo.com` AUTH account (brand tier, tenant `brand-demo`) can still sign in to `app` — R60 covered business rows, not auth users. **R60's two `brand-test-*` AUTH USERS** remain on purpose: the two-brand probe signs in as them. |
| `NEXT TASK` | **R8 — the readiness fix #3, the deal room.** **R37 is COMPLETE (released + verified live).** **R4 is now UNBLOCKED** — the owner approved the six email previews on 2026-12-15, so only the trigger wiring remains. **R71 (DHL end to end)** stays open: §B2 PROVED the booking refusal (8008) is DHL-side; the build half (the shipment cargo data) is ours. |
| `LAST VERIFIED COMMIT` | The last verified PRODUCT checkpoint remains platform `b5345db` (its build is the live `app` bundle). This session's fix commits ride on top and are visible in `git log`. |
| `GITHUB PUSH` | pushed to `origin/main` (homepage) and `origin/feat/ai-studio-suite` (platform) as part of the close. |
| `DEMO DEPLOYMENT` | **DEPLOYED 2026-12-15 — `app.mercenta.co.uk` now serves the R37 release** (`assets/index-BFMk2Ue0.js`, 2,703,017 B); the function `platform-admin-accounts` is deployed to the `app` project. Rollback: `docs/app-rollback-R37.json`. `demo.mercenta.co.uk` NOT deployed; `mercenta.co.uk` NOT deployed (owner decision: it lives on its own). |
| `LIVE VERIFICATION` | **VERIFIED LIVE (2026-12-15):** `e2e/deployed-r37-accounts-access.spec.ts` **PASSES 1/1 (10.3s)** against `https://app.mercenta.co.uk` (Super Admin signs in → the nav item opens the screen → the accounts table renders FROM THE FUNCTION → each row states its approval state → confirm stays DISABLED until a reason is typed → Cancel; mobile OK; no page errors; 3 screenshots). `deployed-app-signin-verification` **PASSES 1/1** again. Earlier the same day: the LIVE project holds **13 rows** and `verify-live-project-clean.mjs` **PASSES** (43 checks, proved able to fail). |
| `LIVE VERIFICATION` | **VERIFIED LIVE (2026-12-15):** the LIVE Supabase project now holds **13 rows** (1 marketing content + 12 platform-config) — read directly, before and after; `scripts/verify-live-project-clean.mjs` **PASSES** (43 checks) and was **PROVED ABLE TO FAIL** (a planted sample brand + a `tenants` row → FAIL 3 findings → removed → PASS). |
| `EXACT NEXT STARTING POINT` | `MASTER_TRACKER.md` → row **R8** (the deal room); then `docs/ONBOARD_READINESS_v1_2026-12-12.md` (the fix list — fix #3 is the deal room) and `docs/ONBOARD_A_REAL_BRAND_PLAN.md`. Code work in the PLATFORM repo (`/Users/tadii/Desktop/mercenta-frontend-v1`, branch `feat/ai-studio-suite`). The R37 function lives in THIS repo (`supabase/functions/platform-admin-accounts/`). |
| `PLAIN SUMMARY (OWNER-FACING)` | In plain words: the account-approval screen is now live on the app. Sign in as the Super Admin, open "Accounts & Access" under Administration, and you can see every account, whether it may sign in, and approve or block one with a written reason that goes into the permanent record. I proved it on the real site in a browser: signed in, opened the screen, saw the real accounts, checked the confirm button refuses to work without a reason, and cancelled — so nobody's access changed. Two honest notes. First, I had to reset the app Super Admin password, because the one saved on your machine no longer worked; the new one is in the same file, outside the project, and I never printed it. Second, a leftover practice account (`demo@demo.com`) can still sign in to the app — I have written that down as work rather than quietly deleting it. On your emails: they already are the standard email look (black header bar, one white card, plain footer), so nothing needed changing. All checks pass. |
| `RULES APPLIED THIS SESSION` | MODE: IMPLEMENT · EXPERTS: project-manager + senior-software-engineer · WHY: the owner said "continue"; the Continue Protocol resumed the top tracked row (R37 — the Super Admin approval screen), a stale contradiction in THIS file's resume state was corrected first (it named R71 as next and pointed at a DONE row), and the function + screen were built, wired, gated (26/26, mutation-proved) and proved without deploying anything. |
| `LIVE VERIFICATION` | **VERIFIED LIVE (2026-12-14):** the R55 release on `app` — the live bundle is byte-identical to the committed build; the deployed click-through PASSES 2/2 (sign-in, the Amazon Orders nav item, its OWN 2 DEMO orders, the DEMO banner, the shipments-unavailable state, cross-brand isolation, mobile width, no page errors); the LIVE two-brand probe PASSES 18 assertions; 3 screenshots taken (`test-screenshots/r55-*.png`). |
| `EXACT NEXT STARTING POINT` | Open `docs/ONBOARD_READINESS_v1_2026-12-12.md` (the fix list — fix #3 is the deal room) and `docs/ONBOARD_A_REAL_BRAND_PLAN.md` (the ordered plan); then `MASTER_TRACKER.md` → row R8. Work in the PLATFORM repo (`/Users/tadii/Desktop/mercenta-frontend-v1`, branch `feat/ai-studio-suite`). |
| `PLAIN SUMMARY (OWNER-FACING)` | In plain words: the brand orders screen is now LIVE on the app — I logged in as both test brands on the real site and each one sees only its own two demo purchase orders, clearly labelled DEMO, and the shipments part honestly says it is not available yet. I also fixed three problems in the release tools that had stopped the release finishing (data that showed up blank, a checker that could never finish on this server, and an upload that could hang forever) — and each fix has a check that fails if the problem comes back. One honest note: the release had already gone out in the session that was interrupted, and the repo does not record whether you had said yes by then — if you did NOT approve it, tell me and I will put the previous version back in one step. Separately still needing you: upgrading the app's database plan to Pro before a real brand, and removing the demo data and the two test brands before the first real brand. |
| `RULES APPLIED THIS SESSION` | MODE: IMPLEMENT · EXPERTS: senior-software-engineer + project-manager · WHY: the owner said "continue"; the Continue Protocol resumed the interrupted R55 release — it was verified live (deployed click-through + live probe + byte-identical bundle), its three release-tooling defects were fixed at source with mutation-proved gates, and all records were reconciled and pushed. |

## §R51b — THE VENDOR (1P) FEED SYNC (2026-12-14)

**STATUS: VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE.** Code + gate committed; the migration is NOT applied, so no deployment applies.

**WHAT THIS IS.** The engine that FILLS R51a's store: one pull of the Amazon vendor feed that reads, routes each order to its brand, and writes it idempotently.

**BUILT.** `src/lib/vendor/vendorSync.ts` (the platform repo) — the ONE owner:
- reads through the EXISTING mock-first seam (`src/lib/spapi`) — the CALLER selects mock/real, so the owner makes no live call of its own;
- routes each order to its brand by **REUSING the canonical router** `routeChannelPurchaseOrder` (never a second derivation, never a guess) — an order whose lines match no product, or that crosses two brands, is REFUSED;
- writes the order + its lines through the EXISTING persistence port, idempotently on the canonical id, and logs ONE `vendor_sync_runs` row per pull (ops tenant);
- **FAILS CLOSED**: a refused/throwing read → `failed`; a pull that refused any order → `partial`; a mock pull carrying a live-claiming row → refused (`VENDOR_SYNC_PROVENANCE_MISMATCH`).
Supporting: the ONE port gained the four vendor tables on BOTH adapters (`src/data/domainRepository.ts`), the row shapes live in `src/lib/vendor/vendorTypes.ts`, and the `platform-domain` function's `ALLOWED_TABLES` + `WRITE_TABLES` (homepage repo) now list them — pinned by `validate-domain-allowlist`.

**TESTED.** Gate `scripts/validate-vendor-sync.mjs` (NEW) — **9 checks**, including an **EXECUTED probe** (esbuild + node; the REAL owner run against a durable adapter injected through the port) asserting: route→write under the derived brand; an unroutable order refused and NOT written; a partial pull reported `partial`; a replay IDEMPOTENT; a refused/throwing read `failed`; a mock read with a live-claiming row refused; a clean pull `ok`. **Proved able to fail** — making `finish` always `ok` → FAIL (probe); dropping a vendor table registration → FAIL (discovered). Both source files restored byte-identical (`vendorSync.ts` sha256 `4ceb7720ba77bcfd12e3978448e9ee2aa551c4ec4d33a18623534978f17f84aa`). The `platform-domain` allowlist pin was also proved able to fail (a vendor table dropped → FAIL naming it). **Platform corpus `npm run validate:all` → 51/51** (was 50; the new gate makes 51); **homepage corpus 240/240**.

**RESULT: DONE (R51b).** The engine exists, is gated, and fails closed. **The durable path is INERT until migration 049 is applied** (recorded, not hidden) — with no credentials the mock seam and the memory adapter are active and the sync makes zero live calls.

**NEXT (R51c).** The Purchase Orders & Shipments view.

## §R51a — THE VENDOR (1P) API PERSISTENCE FOUNDATION (2026-12-14)

**STATUS: VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE.** The schema and its gate are written and committed; **the migration is NOT applied**, so no deployment applies to it.

**WHAT THIS IS.** The first concrete piece of **R51** (the open-source 1P brand portal). Before any screen, the portal needs a durable, brand-isolated home for the Amazon VENDOR data the views will show. That is `supabase/migrations/049_create_vendor_api_persistence.sql`.

**WHY ITS OWN TABLES (measured, not assumed).** The legacy `purchase_orders` (004) and `shipments` (006) are keyed on a UUID `brand_id` (RLS `...::uuid`), but the tenants this platform signs in as are TEXT ids (`brand-test-pecans`) — the already-recorded **§R8-M3** defect: a text tenant can never satisfy a uuid cast. `commerce_purchase_orders` (023) has the right SHAPE but is the operational-**simulation** namespace. So four NEW tables, following the 022/023 text-key pattern.

**BUILT.** Four tables — `vendor_sync_runs` · `vendor_purchase_orders` · `vendor_po_lines` · `vendor_shipments`:
- canonical **TEXT `id`** primary keys (a replay is an idempotent upsert that updates in place);
- **TEXT** `tenant_id` / `brand_id` carried directly (never a uuid cast);
- **RLS ENABLED on every table**, with a BRAND-OWN policy (`= auth.jwt() ->> 'tenant_id'`) AND a staff-only policy (`super_admin` / `admin_staff`) — no blanket allow-all;
- **`simulated boolean NOT NULL DEFAULT true`** on every row (mock-first preserved — a simulated row can never be read as a real Amazon outcome);
- the full domain artefact in `payload jsonb`; **additive only** — alters, drops or rewrites nothing, and does not touch 047 or 048.

**TESTED.** NEW gate `scripts/validate-vendor-persistence.mjs` (discovered by `validate:all`) — **20/20** — and **proved able to fail twice** (an `ENABLE ROW LEVEL SECURITY` line removed → FAIL 1/20; the `simulated` flag removed from one table → FAIL 1/20), file restored **byte-identical** (sha256 `bd1450ece7decaf6609949f70b6f5eaa7d270fb38671d358cfcb023c27872c6b` before AND after). **A real defect in the gate itself was found and fixed**: its per-table reader anchored on the FIRST `create table`, so every per-table check scanned the same region and the `simulated` check **passed vacuously** (a test that could not fail). The fix anchors each check on its OWN table; the second mutation proves it now genuinely fails. The four guards that read the migration stream were **repointed/declared in the same change** — `validate-e5-admin-surfaces` (J1 prefix), `validate-e6-brand-surfaces` (new `VENDOR_API_SCOPE`, wired into F4 + all three F5/F5b/F6 union sites), `validate-row-mode` (new `OUT_OF_MARKER_SCOPE` category), `validate-data-preservation` (new `VENDOR_API_WAIVER`) — and each extension was **proved able to fail** (undeclared migration → F5/F5b/F6 FAIL; a renamed/unclassified table → row-mode FAIL), then restored byte-identical. **Homepage corpus `npm run validate:all` → 240 PASS / 0 FAIL** (was 239; the new gate makes 240).

**RESULT: DONE (R51a).** The foundation exists and is gate-covered. **It is NOT applied to any Supabase project.**

**NEXT (R51b).** The scheduled sync job plus the durable writer that fills these tables from the existing mock-first SP-API seam (`src/lib/spapi` in the platform repo); then **R51c** the Purchase Orders & Shipments view.

## §R38 STEP 3 — THE NEW PROJECT IS FULLY CONFIGURED (2026-12-12)

> **What this is.** The owner's order, step 3: the new `app` project's sign-in settings, its image storage,
> its server functions, its secrets, its Vault and its approved accounts. **Everything below was done and then
> READ BACK through Supabase's own API** — not taken on trust from a command that merely exited zero.
> **Nothing on the current project was touched.**

| Item | What was done | Read back (proof) |
|---|---|---|
| **Sign-in settings** | Site URL `https://app.mercenta.co.uk`; redirect list set (the site plus its sub-paths); **self-signup OFF**; email + password ON | `site_url` = `https://app.mercenta.co.uk`, `disable_signup` = **true**, `external_email_enabled` = **true**, `uri_allow_list` set |
| **Image storage** | The **`brand-media`** folder created — public, 10 MB per file cap, images only | `storage.buckets` → `brand-media`, `public: true`, `file_size_limit: 10485760` |
| **Server functions** | **59 published, 0 failures.** The gateway check was KEPT on exactly the two that must have it (`integration-connect`, `integration-secrets-status`) and switched off for the other 57, which verify their own signed session token | The functions API reports **59 deployed**, with `verify_jwt` **true for exactly those two** and false for the rest; no expected function missing |
| **Secrets** | **6 set, by NAME only** — `MERCENTA_SESSION_SECRET` (newly generated, 48 random characters), the Xero client pair, the email key, and the Amazon SP-API pair. **Values came from files already on this machine and were never printed, logged or put on a command line.** | The secrets API lists **exactly those 6 names** |
| **Secrets deliberately NOT set (5)** | `DIRECTORY_FETCH`, `INSTANTLY_WEBHOOK_SECRET`, `PAYONEER_CLIENT_SECRET`, `WISE_API_TOKEN`, `XERO_WEBHOOK_SECRET` — **no value for them exists anywhere on this machine.** They are **activation items, never blockers**: the functions that need them fail closed until a value is entered. | Their absence is recorded here rather than hidden |
| **The Vault** | Present, with the **4 wrapper functions** written by migration 042 (`integration_vault_read` / `_write` / `_names` / `_delete`) | The `vault` schema exists; the 4 wrappers are listed |
| **The approved account** | `tadii@mercenta.co.uk` created with **`app_metadata.approved = true`** and `role = super_admin`, email already confirmed. `app_metadata` can only be written by the server, so the account cannot approve itself. **Its password was generated and stored in a file outside every repo, never printed.** | The accounts API lists **1 account**, its metadata `{"approved": true, "role": "super_admin"}`, confirmed |
| **Cost** | Nothing was upgraded. The project stays on the **FREE** plan, and the standing blocker is unchanged: **Upgrade `Mercenta App` to Pro before the first real brand is onboarded.** | — |

**Also confirmed on the new project:** **40 tables** (matching the current project), **40 with row-level security on**, and the **2 pre-existing `mode` columns only** — so the shelved migration `048` is definitively **not** applied there.

**Where every credential now lives (paths only — values are never written down):**
`~/.config/mercenta/app-project.env` holds the new project's address, public key, service key and its database
password (permissions `600`); `~/.config/mercenta/app-admin-account.env` holds the owner's new account password
(`600`). Neither file is inside a repository, and neither can be inside a review ZIP.

## §CURRENT PROJECT — READ-ONLY AUDIT AND DATA COPY (2026-12-12)

> **What this is.** The owner asked, before anything else: is the current project at risk of pausing, how many
> real rows does it hold, and take an encrypted copy of its data. **Nothing on the current project was
> changed.** Every statement below came from a read-only query (`SELECT` / `COPY … TO`), and no personal
> details are reproduced here. Counts only.

### Is the current project at risk of pausing? — **YES, IN PRINCIPLE**
- The account is on the **Free plan** (the owner confirmed it). Supabase's own words: *"Supabase pauses Free
  Plan projects that show low activity over a 7-day period"*, and *"Typically a few user requests to the
  database each day over the previous week is enough to keep the project from being paused."*
- So the current project is **at risk only if it goes a week with almost no database activity**. Two warning
  emails are sent (one about a week ahead, one when it happens), and a paused project can be **restored for up
  to 1 year** with *"data and configurations"* intact (`supabase.com/docs/guides/platform/project-pausing`).
- **The live marketing site reads from this project**, so its traffic keeps it awake in practice — but that is
  luck, not a guarantee. **This is now a second reason to protect the data (the copy below) and a reason to
  consider Pro once real brands are live.**

### What it holds — measured 2026-12-12
- **40 tables** in the public schema; database size **14.7 MB** (the Free allowance is 500 MB per project, so
  size is not a constraint); storage objects: **0**.
- **Real rows (submitted by people, not seed data):** `preaudit_assessments` = **4** (the newest on
  **2026-12-08**). These come from the public "Explore UK Market Fit" tool.
- **`applications` = 0** — the public "Request Partner Access" form has **never produced a stored row**.
  Reported as a **finding, not a conclusion**: either nobody has submitted it, or its write path is failing.
  **NEXT ACTION recorded:** test it live and confirm which (it is not a data-loss risk either way).
- **One account** exists in `auth.users` (confirmed, with a last sign-in recorded).
- **Everything else is seed/demo or configuration:** brands 11 · products 22 · purchase orders 22 · purchase
  order lines 44 · shipments 7 · brand agreements 22 · compliance docs 44 · messages 15 ·
  `platform_admin_state` 143 (the Super-Admin configuration store) · `homepage_content` 1 · deductions 4 ·
  commercial readiness 4 · routing decisions 4. Empty: `applications`, `audit_log`, `brand_onboarding`,
  `catalog_submissions`, all `acquisition_*`, all `bi_*`, all `crm_*`, `commerce_*`, `integration_connections`,
  `xero_connections`, `shipment_cartons`.

### The encrypted copy — where it is
- **File:** `~/.config/mercenta/backups/mercenta-partners-data-2026-12-12.tar.gz.enc` (75,104 bytes, permissions
  `600`). **sha256 `db4217f2735bbc51cfa65a58265ca08195bacf6c23e11c616257eebf2d29892b`.**
- **What is inside (verified by decrypting and listing): 44 files** — one CSV per public table (40), the
  accounts CSV, the storage-objects CSV, a `MANIFEST.txt` with the per-table row counts and the restore
  instructions, and the table list.
- **Encryption:** AES-256-CBC with PBKDF2 (200,000 iterations, salted). **The passphrase is NOT inside the
  archive.** It lives at `~/.config/mercenta/backups/backup-passphrase.txt` (permissions `600`, **outside every
  repository**). Decryption command is written in the manifest.
- **Round-trip proved:** decrypting the file reproduces the archive (44 files), and spot counts match the
  database (`preaudit_assessments.csv` = 5 lines = header + 4 rows; `users.csv` = 2 lines).
- **Outside the repositories and outside the review ZIPs:** the path is under `~/.config/`, never inside
  `1. Mercenta/` or `mercenta-frontend-v1/`, and is not committed anywhere. The plaintext working copy was
  **deleted** after encryption; the Mac has **FileVault ON**, so deleted blocks are protected at rest.
- **What it does NOT contain:** the **structure** (tables, policies, functions). That is owned by
  `supabase/migrations/001…047` in this repo — the canonical schema — and is reproduced by applying them.
  **Migration `048` was never applied and is not part of the copy.**

### §THE FREE-PLAN ANSWER (owner decision 1, measured from Supabase's own pages)
- **Plans are per ORGANISATION, not per project.** Supabase's billing page: *"the subscription plan applies to
  your entire organization and is charged only once"*. So upgrading the existing organisation covers **both**
  projects: **$25 + $10 = about $35/month**.
- **A separate organisation would let you upgrade only `app`** — a second organisation with a Pro plan on it
  alone is **about $25/month**, while the current project stays Free. **But the free allowance does NOT double:**
  *"The project limit applies across all organizations where you are an Owner or Administrator"* — the two free
  projects can be in different organisations, yet they share that same limit of two.
- **Also worth knowing:** on Free, the quotas that matter are **organisation-wide**, not per project — *"The
  quota is applied to your entire organization, independent of how many projects you launch"* — so a second
  project consumes the same 5 GB transfer / 1 GB file storage / 500,000 function calls allowance.
- **What Free lacks, in Supabase's words:** **no daily backups** (*"We automatically back up all Pro, Team and
  Enterprise Plan projects"* — Free is not in that list), and **pausing after 7 days of low activity**. Pro also
  raises the signed-in-user allowance from 50,000 to 100,000 and storage from 1 GB to 100 GB.
- **DECISION RECORDED:** start on **Free**, create `Mercenta App` as the second free project, **upgrade nothing
  yet**, and **upgrade before the first real brand is onboarded** — a blocker now written in the tracker and
  **enforced by `scripts/validate-app-release-plan.mjs`**.


## §THE SUPABASE SEPARATION REPORT (2026-12-12) — written BEFORE anything is built

> **What this is.** The owner asked for a plain report before any change is made: what the current database
> costs, what a second one costs, what is needed to create it, the exact steps, how the two are kept apart,
> how to undo it, and proof that nothing existing is touched.
> **NOTHING HAS BEEN CREATED, CHANGED OR APPLIED.** Every command run to produce this report was read-only.

### (a) THE COST — from `supabase.com/pricing`, read 2026-12-12

| Plan | Price | What matters here |
|---|---|---|
| **Free** | **$0 / month** | 500 MB database, 1 GB file storage, 5 GB monthly transfer. **Limit of 2 active projects. FREE PROJECTS ARE PAUSED AFTER 1 WEEK OF NO VISITORS. NO DAILY BACKUPS.** |
| **Pro** | **from $25 / month — first project included; a SECOND project "from $10/mo"** | 8 GB database per project, 100 GB file storage, 250 GB transfer, 100,000 monthly signed-in users, **daily backups kept 7 days — INCLUDED**, email support |
| Team | from $599 / month | not needed |

- **The extra for `app` is the SECOND project's compute: $10/month** — the smallest unit ("Micro"). The $25
  covers one project's compute through a $10/month compute credit, which pays for exactly ONE instance.
- **Two projects on Pro = about $35/month in total.** Supabase adds sales tax/VAT "where required by law,
  based on your billing address".
- **Backups are INCLUDED in Pro — no add-on needed.** Supabase's own backup page: *"We automatically back up
  all Pro, Team, and Enterprise Plan projects on a daily basis… Pro Plan projects can access the last 7
  days of daily backups."*
- **Point-in-time recovery** (the ability to restore to any second in the last N days) **is a SEPARATE paid
  add-on — 7 days ≈ $100/month, 14 ≈ $200, 28 ≈ $400** (Supabase's backup documentation, 2026-11-12).
  **Recommendation: do NOT buy it yet.** The included daily backups are enough for a platform that starts
  empty, and it can be added later in a click.
- **WHICH PLAN THE CURRENT PROJECT IS ON IS NOT RECORDED ANYWHERE, AND COULD NOT BE READ.** This project's
  own audit already says so (`docs/TENANT_SECURITY_AUDIT.md` §1.2). The tool on this machine lists the
  project but not its plan, and there is no Supabase **personal access token** (a key that lets a tool act
  on the account) stored on this machine. **So this one fact comes from your Supabase billing page:**
  `supabase.com/dashboard` → the organisation **BitFlexFinTech** → **Billing**. It changes the total by at
  most $25: if the account is on **Free** today, Pro with two projects is **$35/month**; if it is already on
  **Pro**, adding `app` is **+$10/month**.
- **RECOMMENDATION: Pro, about $35/month, with the included 7-day daily backups. Not Free** — a live
  business platform must not pause itself after a quiet week, and Free keeps no backups at all.

### (b) WHAT IS NEEDED TO CREATE IT

- **One decision (the cost) and one input from you.** The tool on this machine can create a project, but
  **the paid plan is chosen inside your Supabase account** — that part is yours.
- **Recommended route: you paste a Supabase personal access token once** (dashboard → Account → Access
  Tokens; it begins `sbp_`) and **I do every step myself**, which matches your standing instruction that you
  never do setup work by hand. The token can be revoked in the same screen straight afterwards.
- **Alternative:** you click **New project** yourself and I do everything else — but that leaves a manual
  step with you, so the token is the better route.
- Either way, I then read the new project's **URL**, its **public (anon) key** and its **service key** and
  place them into the environment file myself. **Values are never printed, never put in a report and never
  committed.**

### (c) THE EXACT STEPS

1. **Create the project** — name `Mercenta App`, region **Central EU (Frankfurt)** to match the current one,
   with its own database password (generated, stored, never printed).
2. **Apply the database scripts, `001` → `047`, IN ORDER, BY EXPLICIT FILENAME.** A *migration* is a script
   that changes the database's structure. **There are 47 real ones plus `048`, which is SHELVED and must NOT
   be applied** — which is exactly why the list is named **file by file** rather than by a wildcard
   ("everything in the folder"), so a shelved file cannot be swept up by accident.
3. **Sign-in settings:** email + password on (matching the current project), **site address
   `https://app.mercenta.co.uk`**, plus the redirect addresses this project needs. **There is no self-signup
   anywhere in the app** (verified by search), so an account exists only because Mercenta created it.
4. **Accounts:** create the approved accounts carrying `app_metadata.tenant_id` (the brand the account
   belongs to) and `app_metadata.approved = true` (the allow-list marker). `app_metadata` can only be
   written by the server, so an account cannot approve itself.
5. **File storage:** create the bucket **`brand-media`** (public) — where brand product pictures are kept.
6. **The server functions** (the "Edge Functions" in `supabase/functions/` — 61 folders, of which 2 are
   shared code, so **59 runnable**): deploy each with **the flag its own line in
   `supabase/functions/DEPLOY.md` declares** (`--no-verify-jwt` for those that check their own signed
   session token; the gateway check left ON for the two that must have it). A wrong flag is precisely the
   defect that once made two panels render empty on the live demo.
7. **Secrets** — set **by NAME** (values typed in, never written down): `MERCENTA_SESSION_SECRET`,
   `XERO_CLIENT_ID`, `XERO_CLIENT_SECRET`, `XERO_WEBHOOK_SECRET`, `SPAPI_CLIENT_ID`, `SPAPI_CLIENT_SECRET`,
   `INSTANTLY_WEBHOOK_SECRET`, `WISE_API_TOKEN`, `PAYONEER_CLIENT_SECRET`, `DIRECTORY_FETCH`, and the
   email-sending key. (`SUPABASE_URL` and the service-role key are supplied by Supabase itself.)
8. **The Vault** — the encrypted store that migrations 041/042 build a small "write a secret / read a
   secret" door into; it installs itself during step 2. **Nothing is copied from the current project.**
9. **Point the `app` build at the new project** (its URL and public key), rebuild, then run the `app`
   release (R36).
10. **Two scheduled jobs** (the daily digest, and the audit clean-up) install themselves with scripts 025
    and 030.
11. **Then PROVE ISOLATION:** write a record on `demo` and confirm it does **not** appear on `app`; write
    one on `app` and confirm it does **not** appear on `demo`.

### (d) HOW `demo` AND `app` ARE KEPT APART

- **Separate database, separate public key, separate service key, separate file storage, separate sign-in
  list.** A demo account does not exist on `app`, and the reverse, so "who may log in" is separated **by
  construction** rather than by discipline.
- **ONE DESIGN DECISION IS STILL OPEN, AND IT IS STATED RATHER THAN HIDDEN.** Today one build serves both
  addresses and the address itself decides the data mode. With two projects, the build could either
  **(A) be built twice** — one build per address, each with its own keys — or **(B) be one build holding
  BOTH projects' public keys and choosing by address**, exactly as it already chooses the data mode by
  address. **B is the smaller change and is safe, because a public (anon) key is designed to be public; the
  privileged service key never reaches the browser either way.** **Recommendation: B**, extending the single
  existing owner of "which address am I on?".
- **Separate environment files:** the demo's keys stay as they are; the app's new keys go into the file used
  for the `app` build. Values never printed, never committed.

### (e) ROLLBACK

- **Nothing is deleted and nothing is copied across, so an undo is a repoint, not a restore.** Point the
  `app` build back at the current keys, rebuild and re-release: the platform behaves exactly as it does
  today, with **no data to move back**.
- **The new project can simply be paused or deleted** (it holds only new live records, and live starts
  empty), so an abandoned attempt costs nothing ongoing.
- **Per your decision 2, every `app` release records its own rollback** in the `app` release record (R36),
  one release at a time.

### (f) NOTHING ON THE CURRENT PROJECT IS TOUCHED — WHAT WAS RUN (read-only, 2026-12-12)

- `supabase projects list` → one project: `jcjevaepsweoeiawfurr` ("Mercenta Partners", Central EU
  (Frankfurt), created 2026-09-03, **ACTIVE_HEALTHY**).
- `supabase orgs list` → one organisation: **BitFlexFinTech**.
- `supabase.com/pricing` and Supabase's backups documentation — every figure quoted above.
- Local searches of this project's files (file names, and secret **names** only).

**No write, no script applied, no release, no setting changed, and no data read from your database.** Every
step in (c) targets **only the new project**; `048` is applied nowhere; **the current project is never a
target of any step.**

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
to the machine-readable STEP B table below, which records the Shipping Portal programme (the GATE
itself was REPOINTED 2026-12-13 to the tracker — see the table's comment).

### §OWNER DIRECTIVE STEPS — MACHINE-READABLE (the owner's Shipping Portal programme, 2026-12-12)

<!-- §OWNER DIRECTIVE STEPS — MACHINE-READABLE. §REPOINTED 2026-12-13 (rule 08): this table records
     the owner's SHIPPING PORTAL programme (B1..B6) as history. It is NO LONGER the gate's source of
     truth — the owner's 2026-12-13 directive reordered the work (R41(c) first, then M3, the
     performance report, the menu switch, the deal room, the emails, M4/M5), so
     `scripts/validate-owner-steps.mjs` now reads the SINGLE SOURCE OF TRUTH (`MASTER_TRACKER.md` →
     its REMAINING table and `NEXT STEP:`) and FAILS when the `NEXT TASK` field names a task that is
     not in the tracker or is marked DONE. Keep the row format: | B<n> | STATE | what it is |. -->

| Step | State | What it is |
|---|---|---|
| B1 | DONE | The two owed documents — `docs/PLATFORM_OVERVIEW.md` and `docs/DECISIONS_LOG.md` |
| B2 | DONE | The P11 homepage no-data-loss migration (`supabase/migrations/047_add_purchase_order_value.sql`) |
| B3 | DONE | Super-Admin-editable rates, with validation limits and an audit log |
| B4 | DONE | The P12 platform close-out — the platform deploy, the deployed click-through, and the two failing homepage validators (all done 2026-12-12) |
| B5 | NEXT | Batch 5 — the /api/* ports and the Xero platform-level fix (VERIFY what remains: the platform measures 0 unported client paths) |
| B6 | NOT STARTED | Batch 6 — the read-only AI audit, free models only (**APPROVED 2026-12-12 as READ-ONLY**; no model call until the owner approves the feature-to-model map) |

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
