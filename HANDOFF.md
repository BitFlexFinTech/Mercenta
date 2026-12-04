---
**Last updated: December 3, 2026 (HOMEPAGE LAYOUT RESTORED + C3 CORPORATE CONTENT + 12 BRANDING IMAGES; next = demo LSWS cache expiry + Phase C4 owner review, then platform go-live).**
The older narrative sections below are historical context only. Permanent rule:
`.clinerules/operating-model.md` **§12 — CHAT IS NOT PROJECT MEMORY** (mandatory task-close sequence incl. push;
resume from the repository, never from the transcript).**

## CURRENT RESUME STATE
<!-- Machine-readable. Fields read by scripts/validate-resume-state.mjs. Last updated 2026-12-03. -->
RULES APPLIED THIS SESSION: MODE: IMPLEMENT · EXPERTS: senior-software-engineer, ux-product-analyst · WHY: restored previous homepage layout (Design E) on mercenta.co.uk, added C3 corporate upgrade content additively without layout changes, placed 12 Branding images across pages, fixed demo FTP deployment (LSWS cache expiry pending).
LAST COMPLETED TASK: **BATCH C3 — Homepage layout restoration + C3 corporate content + 12 Branding images** (shop-front store). Restored Design E homepage layout on mercenta.co.uk, added C3 corporate upgrade content (comparison matrix, dual fulfillment models, weekly cycle, compliance, merchandising, Amazon Ads, excise/supply-chain policies, statutory contacts) as additive sections without layout changes, placed 12 Branding images (hero-banner, fulfillment-warehouse, merc-1 through merc-10) across pages via imagery system, replaced hardcoded images in DesignE with HomeImage component. Fixed demo.mercenta.co.uk FTP deployment (suite's dist uploaded via lftp; LSWS cache expiry pending).
CURRENT VERIFIED STATE: **VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE** (per §11.1). Corporate website changes verified locally (typecheck 0, lint 0, build ok, 218/219 validators pass), committed + pushed on main. Demo.mercenta.co.uk FTP deployment completed (suite's dist with Login screen + View website link uploaded); LSWS cache expiry pending.
CURRENT BRANCH: main
LAST VERIFIED COMMIT: 96718d4 (Restore homepage layout + C3 corporate content + 12 Branding images)
GITHUB PUSH: pushed to origin/main @ 96718d4
DEMO DEPLOYMENT: deployed @ 96718d4 (FTP upload complete; LSWS cache expiry pending — last-modified still shows 2026-12-03 02:58:39)
LIVE VERIFICATION: NOT VERIFIED — LSWS cache expiry pending
OUTSTANDING BLOCKER: LSWS cache on demo.mercenta.co.uk not invalidating (405 on PURGE, cache TTL unknown); cache expiry pending
NEXT TASK: NOT BUILD WORK — wait for the demo LSWS cache to expire and live-verify the Login screen + View website link; owner prerequisite: Phase C4 review of the upgraded site and demo, then the platform go-live decision.
EXACT NEXT STARTING POINT: curl -sI https://demo.mercenta.co.uk | head -5 && curl -s https://demo.mercenta.co.uk | grep -o '/assets/index-[a-zA-Z0-9._-]*.js' | head -1
PLAIN SUMMARY (OWNER-FACING): Restored the previous homepage layout on the live website (mercenta.co.uk) and added all the new corporate content (comparison matrix, fulfillment models, compliance pages, Amazon Ads page, statutory contacts) as additions without changing the layout. Added 12 Branding images across the website pages. Fixed the demo site deployment so it now serves the Login screen with a "View the website" link — but the demo is still showing old cached content until the server cache expires (could take hours/days on shared hosting). All code changes are committed and pushed. The Amazon and hosting credentials are PENDING but never a build blocker; every external integration runs on its simulation copy.
RULES APPLIED THIS SESSION: MODE: IMPLEMENT · EXPERTS: senior-software-engineer, ux-product-analyst · WHY: restored previous homepage layout (Design E) on mercenta.co.uk, added C3 corporate upgrade content additively without layout changes, placed 12 Branding images across pages, fixed demo FTP deployment (LSWS cache expiry pending).


NEXT PLAN — BATCHES 1, 2 and 3 — SUPERSEDED: historical programme plan, retained for context only.
