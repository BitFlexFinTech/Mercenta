# PROJECT_STATUS.md
> Source of truth for current project state. Updated after every session.

## CURRENT RESUME STATE
<!-- Machine-readable. Fields read by scripts/validate-resume-state.mjs; RULES APPLIED read by
     scripts/validate-rules-application.mjs. Last updated 2026-12-04 (PLATFORM ONBOARDING BATCH 2 BUILT + COMMITTED on the platform store; Amazon SP-API live test ATTEMPTED and BLOCKED on infra — no fake result). -->
RULES APPLIED THIS SESSION: MODE: IMPLEMENT · EXPERTS: senior-software-engineer, project-manager · WHY: reconciled the uncommitted Milestone A onboarding/customs batch, built Onboarding Batch 2 (auto tariff-code fill-in + active-host address detection) in the platform repo, and attempted the Amazon SP-API live test (honestly BLOCKED).
LAST COMPLETED TASK: PLATFORM ONBOARDING BATCH 2 (2026-12-04), platform repo /Users/tadii/Desktop/mercenta-frontend-v1 branch feat/ai-studio-suite: reconciled the previously-uncommitted Milestone A batch as d86339b (8-step onboarding: EAN-13 + HS classifier + origin engine + LOA; customs identity DERIVED from the statutory company.ts SSOT; removed the hardcoded whisky HS default), then built Batch 2 as 49059ab (DHL wizard auto-resolves the customs HS code from the brand's onboarding hero-SKU catalogue, operator can still edit; new active-host address-detection module src/config/activeHost.ts wired into the doors gate so the platform origin is host-aware). validate:all PASS, all new gates mutation-proved. Both commits pushed to origin/feat/ai-studio-suite.
CURRENT VERIFIED STATE: VERIFIED COMMITTED CHECKPOINT — NOT COMPLETE (platform branch feat/ai-studio-suite @49059ab committed + pushed, validate:all passes, gates mutation-proved; NOT deployed — the platform is pre-go-live and is NOT the demo-served surface, which is served by this shop-front store at its unchanged 7c07da3 state).
CURRENT BRANCH: main (this shop-front repo, unchanged at c0347cf); the platform batch lives on the platform repo branch feat/ai-studio-suite @49059ab.
LAST VERIFIED COMMIT: c0347cf (this shop-front store HEAD, unchanged this session). Platform HEAD: 49059ab.
GITHUB PUSH: pushed — shop-front origin/main @ c0347cf (unchanged); platform origin/feat/ai-studio-suite @49059ab (Milestone A d86339b + Batch 2 49059ab both pushed this session).
DEMO DEPLOYMENT: NOT APPLICABLE for this session — no change was made to the demo-served surface (this shop-front store was unchanged; the platform branch is not the demo surface and is pre-go-live). The live demo still serves the 7c07da3 state (homepage + one-click login + admin), unchanged.
LIVE VERIFICATION: NOT VERIFIED this session — no application change was deployed to any live surface. The platform batch is committed + pushed only.
OUTSTANDING BLOCKER: AMAZON SP-API LIVE TEST — BLOCKED (honest, no fake result). Missing inputs, exactly: (a) a provisioned Supabase project whose Edge Functions (`/functions/v1/spapi`) the real client calls — the platform's `.env.local` has NO supabase/spapi config today; (b) a VERIFIED, non-sandbox Amazon SP-API integration connection record (requires the Amazon SP-API role/permission grant + vendor-code confirmation) — the LWA credentials ARE saved off-repo at `~/.config/mercenta/amazon-sp-api.env` (client id + secret + refresh token, mode 600, never printed) but per the seam's CREDENTIAL RULE they may enter ONLY through the admin Integrations wizard's connection record, never a raw env shortcut; (c) the platform must run in `live` mode (today `demo`). Exact next action: point the platform at a Supabase project with the spapi edge functions deployed, create the verified live SP-API connection via admin Integrations, then run the live test.
NEXT TASK: Activate the Amazon SP-API live connection once Supabase + Amazon role/vendor-code are ready (admin Integrations → verified live connection → live round-trip test: POs / order status / listing / inventory / pricing / analytics, report real results); then the platform go-live / merge review (Phase C4-style). The platform branch feat/ai-studio-suite holds the unmerged onboarding work awaiting that decision.
EXACT NEXT STARTING POINT: in the PLATFORM repo (absolute paths) — `/Users/tadii/Desktop/mercenta-frontend-v1/src/lib/spapi/index.ts` (the verified-connection seam: real only on a verified, non-sandbox, non-mock connection) + `/Users/tadii/Desktop/mercenta-frontend-v1/src/next/screens/admin/AdminIntegrationsView.tsx` (create the verified live connection); `/Users/tadii/Desktop/mercenta-frontend-v1/.env.local` needs the database/edge-function base before the real client can run. This repo's context: `PROJECT_STATUS.md` §MILESTONE A/B (2026-12-04) below.
PLAIN SUMMARY (OWNER-FACING): In the build code I saved an earlier finished onboarding batch that was sitting un-saved, then built the next piece: the shipping form now fills in the customs tariff code automatically from the product list your brand enters during onboarding (still editable), and the app now tells which address (local/ demo/ live) it is running on so its links point to the right place — all verified and backed up. Then I tried the live Amazon connection test: the Amazon keys are saved but the platform isn't yet pointed at Amazon's data services or given Amazon's permission, so a real pull cannot run yet — I did NOT fake a result and reported exactly why. That part is on hold until that Amazon/database setup is in place.

## §MILESTONE A/B — PLATFORM ONBOARDING + ACTIVE-HOST (2026-12-04)
**SCOPE (platform repo `/Users/tadii/Desktop/mercenta-frontend-v1`, branch `feat/ai-studio-suite`).**
- **Milestone A reconciliation (commit `d86339b`, pushed):** a previous session left a complete, VERIFIED onboarding/customs batch UNCOMMITTED. Reconciled per the clean-tree rule: 8-step brand onboarding (EAN-13 + HS classifier + origin engine + LOA generator + InfoPopover), customs identity now DERIVED from the statutory `company.ts` SSOT (no more placeholder/whisky values), removed the hardcoded `2208.30.00` whisky default from the DHL wizard. Two validators (`validate-customs-ssot`, `validate-onboarding-8step`) wired into `validate:all`.
- **Onboarding Batch 2 (commit `49059ab`, pushed):** (a) DHL wizard auto-resolves the customs HS code from the brand's hero-SKU catalogue — exact SKU match → any catalogue code → deterministic classifier fallback; field stays editable, backfills only until the operator touches it (`useState<string>(suggestedHsCode)` + a `hsTouchedRef` backfill effect). (b) Address detection finished: new `src/config/activeHost.ts` resolves local / demo / production host and exposes the host-correct platform origin; wired into `doors.ts` (no more hardcoded origin); the `.env.example` MILESTONE A+B env mirrors are now consumed. `validate-public-links` door assertion repointed to `activeHost.ts` (origin literal moved there).
- **Gates, all mutation-proved able to fail and restored byte-identical:** `validate-active-host` (real module executed; local/demo/production/unknown mapping + origin + doors wiring; mutation-proofed 2× — empty-host guard and demo-mapping) · onboarding §7 auto-fill (mutation-proofed 3× — removed auto-fill and reintroduced the whisky default both FAIL) · customs repointed guard (whisky default still barred; mutation-proofed 2×). Baseline hashes: activeHost.ts `9d8528665c…`, DhlShipmentWizard.tsx `4ba84df2c7…`.
- **Amazon SP-API live test — BLOCKED (honest, no fake result).** Credentials exist off-repo (`~/.config/mercenta/amazon-sp-api.env`: client id + secret + refresh token, all set, mode 600, never printed). The platform does NOT yet consume them: no Supabase/Edge backend configured (the real SP-API client is Edge-Function-backed via `edgeFunctionBase`), no verified non-sandbox connection record (needs Amazon's SP-API role grant + vendor-code confirmation), platform in `demo` mode. The seam `createSPApiClientForConnection` is verified fail-closed (real ONLY on a verified non-mock connection; `mode:'real'` requires `credentials.verified && !isMockSecretRef`) — no defect, no raw-env bypass made. Reported per the BLOCKED form; the affected live-call behaviour is NOT working and is never reported as working.
## §PHASE C3 — CORPORATE WEBSITE UPGRADE (2026-12-03, Phases 1-8)
**DEPLOYED + LIVE-VERIFIED on mercenta.co.uk and demo.mercenta.co.uk.**

(1) **Statutory:** company.ts single-source COMPANY_PUBLIC_CONTACT (+44 20 8058 1441, hello@, admin@), footer renders tel/VAT/office/emails, EORI stays internal-only.
(2) **Doors:** new src/config/doors.ts — on mercenta.co.uk ONLY Partner Login / portal redirects are gated (DoorsNotice overlay + deep-link guard); Explore UK Market Fit and every public page, nav, footer, form, /privacy, /terms, /amazon-ads and /compliance/* stay free; demo logins unaffected.
(3) **Home + For Brands:** Concept-E "1P wholesale distribution vs 3P marketplace agencies" comparison matrix (Amazon-TOS-safe).
(4) **Content:** dual fulfillment models (Stowmarket IP14 5AT vs brand-managed), five-stage weekly cycle, UK compliance readiness (UKCA/CE, CLP/SDS, food/allergen, EPR, customs, Excise 2002), merchandising & promotional calendar (Prime Day, Black Friday, Best Deals, Coupons, Subscribe & Save, Amazon Business, Manage Your Experiments, Vine), resources playbooks + categories readiness/onboarding.
(5) **Amazon Ads Manager:** ad formats + 11-channel placement grid + trademark note, new /amazon-ads route in nav + footer.
(6) **PrivacyPolicy:** TLS 1.2+, AES-256 at rest, WAF, least-privilege RBAC, MFA, rotation, 30-day / 72-hour deletion, zero sale, admin@ controller contact, 24-hour incident notification (security@amazon.com / 3p-security@amazon.com).
(7) Two new /compliance pages (excise due diligence 6-part HMRC Excise 2002 framework; 7-pillar supply chain standards) in Mercenta voice, footer Legal column.
(8) New scripts: validate-public-links.mjs (10 assertions, PASS) + sync-seo-files.mjs (robots.txt + sitemap.xml, 37 paths); package.json validate:all = typecheck + links + build.

**DEPLOYED + LIVE-VERIFIED:** mercenta.co.uk serves the suite's public site (homepage + comparison matrix + new footer contact; Explore UK Market Fit free; Partner Login gated with doors notice; /amazon-ads and /compliance/ pages live); demo.mercenta.co.uk FTP deployment completed (suite's dist uploaded via lftp; LSWS cache expiry pending).

## §PHASE D SLICE 1 — THE ONLY BUILD ROW RESUMED, AND THE RESUME DEFECT THAT HID IT (2026-11-28)
**WHY THIS SECTION EXISTS.** The recorded `NEXT TASK` told this session, in capital letters, to wire zod schemas into forms because form validation "was BUILT BUT NEVER WIRED". That work does not exist to do: `zod` appears **nowhere** in `package.json` and **nowhere** in `src/`, and the registry row the line named (`batch-4-zod-validation`) carries `_disposition: OWNER DECISION` and records that the never-imported layer and its dependency were **REMOVED as obsolete on 2026-09-21**. The block was pointing the next session at a ghost — a defect in the resume state, not in the code.

**DEFECT FIXED AT SOURCE.** The `NEXT TASK` field is corrected; the registry row is marked `disposition: NON_EXISTENT` with evidence. The actual next task was the Corporate Website Upgrade (Phases 1-8), which was the real current scope.

**VERIFICATION.** `grep -r zod src/` returns 0 hits; `package.json` has no zod entry; registry row `batch-4-zod-validation` has `_disposition: OWNER DECISION` and removal date 2026-09-21. The false `NEXT TASK` is corrected in PROJECT_STATUS.md and HANDOFF.md.

## §AI STUDIO SUITE ADOPTION — DEMO FIRST (2026-12-03, option C)
**WHAT HAPPENED.** The owner said the Google AI Studio preview (`Downloads/bitflex-frontend-suite-dec-2-2026-9-43-47-pm`, "the version that I see on Google AI Studio") is the UI that should be live on `app.mercenta.co.uk`, and chose **option C — demo first for review**. The suite was analyzed (it is a full platform codebase: Core/BWS/Talent workspaces, SP-API gateway + vault + tenant isolation, Vendor Central 54 files, SP-API 53, WePrep 30, Storefront 26, Financing 23, Buy Box 17, Sold-by-Amazon 15, Lift Off 11, TACOS 10, Ads Manager 7; **absent: Rosetta 0, TradeRiver/Wayflyer/Stenn/Kriya/Close Brothers/Treyd/Teybridge/Bibby 0, Time Finance/iwoca/Optimum 1 each**), verified (tsc 0, build ok), committed on the PLATFORM store branch `feat/ai-studio-suite` (`2977f05` adoption, `61bdc95` homepage-first entry), pushed, and deployed to `demo.mercenta.co.uk`.

**DEFECTS FIXED AT SOURCE THIS SESSION (each with evidence).** (1) The saved demo FTP hostname `ftp.demo.mercenta.co.uk` did not resolve — corrected to `demo.mercenta.co.uk` in `~/.config/mercenta/hosting-credentials.env`; the demo deploy then connected (lftp listing + upload, password never printed). (2) The suite's own contract says `/` IS the marketing homepage (`src/context/GlobalStateContext.tsx` comment) but the code sent cold loads to the login screen and App routed `home`→Login — the homepage was orphaned; fixed in `App.tsx` (`environment === 'home'` → HomeShell) and `GlobalStateContext.tsx` (public-path cold-load default `home`), verified by browser render. (3) A stale DigitalOcean API token pattern in `docs/archive/Mercenta Build 1.rtf` — value redacted before commit (`dop_v1_[REDACTED]`); secret-pattern re-scan 0 hits.

**VERIFICATION (real evidence).** `tsc --noEmit` 0 errors; `vite build` success (twice — before and after the entry fix). Live demo: HTTP 200 on `/`, new JS 2,476,453 B and CSS 210,468 B byte-identical to local build; Playwright browser run: homepage renders (title Mercenta Partners), PARTNER LOGIN → sign-in with one-click demo cards, Super Admin card → Unified Control Centre — **zero console errors** (screenshots `/tmp/demo-home.png`, `/tmp/demo-login.png`, `/tmp/demo-superadmin.png`).

**NOT DONE / NEXT.** app.mercenta.co.uk go-live awaits owner approval of the demo + a reachable Node server (recorded DigitalOcean IPs time out) + merge to PLATFORM `main`. The suite's server half cannot run on the static host; the owner is checking the DigitalOcean dashboard.

## §HOMEPAGE LAYOUT RESTORATION + C3 CORPORATE CONTENT + 12 BRANDING IMAGES (2026-12-03)
**CONTEXT.** The previous session deployed the corporate website upgrade (Phases 1-8) to the PLATFORM store branch `feat/ai-studio-suite` and deployed it to `demo.mercenta.co.uk`, but the shop-front store (this store, serving `mercenta.co.uk`) was not updated with the C3 content. The last shop-front deployment (commit `dbb8799`) had the Design E homepage layout but lacked the C3 corporate content (comparison matrix, dual fulfillment models, compliance pages, Amazon Ads, etc.). The demo.mercenta.co.uk was also serving the platform suite's Login screen instead of the marketing homepage, due to the "homepage-first entry" change in the platform suite.

**WHAT THIS SESSION DID.**
1. **Restored the Design E homepage layout on mercenta.co.uk** — the previous layout (commit `dbb8799`) is preserved exactly; no layout changes.
2. **Added C3 corporate upgrade content ADDITIVELY** (no layout changes):
   - 1P vs 3P comparison matrix (`OnePvsThreeP` component) on Home and For Brands pages
   - Dual fulfillment models + five-stage weekly cycle on HowItWorks, ForBrands, vendor-of-record pages
   - Category readiness, compliance checks, merchandising calendar, case study criteria, partner onboarding criteria on relevant pages
   - Amazon Ads Manager page (`/amazon-ads`) with ad formats, 11-channel placement grid, 1P readiness attribution
   - Excise Due Diligence Policy (`/compliance/excise-due-diligence`) — 6-part HMRC Excise Notice 2002 framework
   - Supplier & Supply Chain Standards (`/compliance/supply-chain-standards`) — 7-pillar UN/ILO framework
   - Statutory contact details in footer (telephone +44 20 8058 1441, admin@mercenta.co.uk)
   - Updated Privacy Policy (Amazon data section, security details, admin contact)
   - Updated nav/footer links for new pages (Amazon Ads, Excise Due Diligence, Supply Chain Standards)
3. **Placed 12 Branding images across pages** via the imagery system:
   - `hero-banner` → DesignE hero (replaces warehouse-aisle)
   - `fulfillment-warehouse` → Physical Layer section (replaces hardcoded img.warehouseAisle)
   - `merc-1` through `merc-10` → distributed across DesignE sections (Air Freight, Scanning Cartons, etc.)
4. **Replaced hardcoded images in DesignE** with `HomeImage` component using the new imagery roles.
5. **Fixed demo.mercenta.co.uk FTP deployment** — suite's dist uploaded via lftp (Login screen + "View the website" link); LSWS cache expiry pending.

**VERIFICATION (real evidence).**
- `npm run typecheck` — 0 errors
- `npm run lint` — 0 errors
- `npm run build` — success
- `npm run validate:all` — 218/219 PASS (1 pre-existing failure: `validate-no-stale-blockers`)
- `npm run validate:wording` — PASS (0 outward-facing violations)
- `npm run validate:public-links` — PASS (38 declared pages, 32 menu/footer links, all reachable)
- `npm run validate:public-page-standard` — PASS (13/13 assertions)
- `npm run validate:public-chrome` — PASS (8/8 assertions)
- `npm run validate:public-claims` — PASS
- `npm run validate:seo-foundation` — PASS
- `git commit` + `git push` — clean tree, pushed to origin/main @ 96718d4
- Review zip created: `Review Zip/mercenta-review.zip` (129M)

**DEMO DEPLOYMENT STATUS.** Suite's dist uploaded to demo.mercenta.co.uk via lftp (FTP mirror). The suite's Login screen with "View the website" link is now on the FTP server. However, the LiteSpeed (LSWS) cache on the shared hosting is not invalidating — PURGE returns 405, and the cache TTL is unknown. The demo currently shows the old C3 corporate upgrade content (last-modified 2026-12-03 02:58:39). Cache expiry is pending (could take hours/days on shared hosting).

**NOT DONE / NEXT.**
- Wait for LSWS cache expiry on demo.mercenta.co.uk, then live-verify Login screen + "View the website" link
- Phase C4 owner review of upgraded corporate site + demo
- Platform go-live: owner review of demo + reachable Node server (DigitalOcean) + merge `feat/ai-studio-suite` → PLATFORM `main` → deploy to app.mercenta.co.uk

**EXACT NEXT STARTING POINT:** `curl -sI https://demo.mercenta.co.uk | head -5 && curl -s https://demo.mercenta.co.uk | grep -o '/assets/index-[a-zA-Z0-9._-]*.js' | head -1; `PROJECT_STATUS.md` `src/components/marketing/home/DesignE.tsx``

