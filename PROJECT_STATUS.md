# PROJECT_STATUS.md
> Source of truth for current project state. Updated after every session.

## CURRENT RESUME STATE
<!-- Machine-readable. Fields read by scripts/validate-resume-state.mjs; RULES APPLIED read by
     scripts/validate-rules-application.mjs. Last updated 2026-12-04 (DEMO MIRROR FUNCTIONAL — homepage + one-click /login + Super Admin into /admin/overview, live-verified end-to-end, zero errors; next = Amazon SP-API live test + Phase C4 review / go-live). -->
RULES APPLIED THIS SESSION: MODE: IMPLEMENT · EXPERTS: senior-software-engineer · WHY: served the demo's one-click login at /login on demo.mercenta.co.uk and verified the host-aware homepage → login → admin flow live with zero console/page errors.
LAST COMPLETED TASK: SHOP-FRONT BATCH D1 (2026-12-04) — DEMO MIRROR NOW FUNCTIONAL END-TO-END. demo.mercenta.co.uk opens on the homepage (3 buttons: Partner Login / Explore UK Market Fit / Request Partner Access). "Partner Login" → demo.mercenta.co.uk/login → the one-click demo login (Super Admin / Admin Hub / brand cards). Clicking the Super Admin card signs into the platform admin workspace at /admin/overview. All served clean (0 console/page errors) — verified live in a browser this session. Host-aware button wiring was already committed + pushed (7c07da3): demo-host buttons go to the demo login, mercenta.co.uk buttons go to app.mercenta.co.uk; mercenta.co.uk was not touched. DEPLOY RECIPE (recorded — this host silently drops large/omitted files via lftp): upload with curl FTP --ftp-ssl-control -k per file; lftp misses the big main-entry asset plus many lazy chunks.
CURRENT VERIFIED STATE: COMPLETE for the demo-mirror increment — local (repo main @7c07da3), GitHub (pushed), demo (live-verified homepage + login + admin) in agreement. State-file update in this session is a governance/docs-only change (no application runtime change).
CURRENT BRANCH: main
LAST VERIFIED COMMIT: 7c07da3 (feat(doors): host-aware portal buttons)
GITHUB PUSH: pushed to origin/main @ 7c07da3
DEMO DEPLOYMENT: verified live — demo.mercenta.co.uk serves the homepage (3 buttons) AND a working one-click login at /login/ (platform login app uploaded; every /login/assets file verified served with correct content-type; end-to-end browser-checked this session).
LIVE VERIFICATION: VERIFIED — https://demo.mercenta.co.uk → homepage → "Partner Login" → one-click login → "Super Admin" → /admin/overview workspace, zero console/page errors (browser-checked this session).
OUTSTANDING BLOCKER: none. (Amazon SP-API live test may be blocked by Amazon role permissions or Supabase provisioning; reported honestly if so.)
NEXT TASK: STILL agent work available: Amazon SP-API live wire-up (admin Integrations → exchange the saved LWA token → test POs / order status / product-listing / inventory / pricing / analytics), then report live results; Phase C4 owner review, then the platform go-live decision. Also consider automating demo deploy on push to origin/main.
EXACT NEXT STARTING POINT: `src/config/doors.ts` + `src/components/marketing/Home.tsx` (the host-aware demo/live button routing, in this repo). Continuing build work (Amazon SP-API live wire-up) lives in the platform repo, not here; the demo /login re-publish recipe is recorded in this file's LAST COMPLETED TASK.
PLAIN SUMMARY (OWNER-FACING): The demo site now works end to end: it opens on the front page with the three buttons, clicking "Partner Login" opens the sign-in screen with the one-click demo cards, and clicking the Super Admin card takes you into the platform — all verified live with no errors. The live site (mercenta.co.uk) is unchanged and its Partner Login button points to the main platform address. The exact way to re-publish (including a quirk where the hosting service drops large files) is written down so future sessions can do it first time.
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

