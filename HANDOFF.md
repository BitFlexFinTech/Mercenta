---
**Last updated: December 4, 2026 (DEMO MIRROR FUNCTIONAL — homepage + one-click /login + Super Admin into /admin/overview, live-verified end-to-end, zero errors; next = Amazon SP-API live test + Phase C4 review / go-live).**
The older narrative sections below are historical context only. Permanent rule:
`.clinerules/operating-model.md` **§12 — CHAT IS NOT PROJECT MEMORY** (mandatory task-close sequence incl. push;
resume from the repository, never from the transcript).**

## CURRENT RESUME STATE
<!-- Machine-readable. Fields read by scripts/validate-resume-state.mjs. Last updated 2026-12-04. -->
RULES APPLIED THIS SESSION: MODE: IMPLEMENT · EXPERTS: senior-software-engineer · WHY: served the demo's one-click login at /login on demo.mercenta.co.uk and verified the host-aware homepage → login → admin flow live with zero console/page errors.
LAST COMPLETED TASK: **SHOP-FRONT BATCH D1 (2026-12-04) — DEMO MIRROR NOW FUNCTIONAL END-TO-END.** demo.mercenta.co.uk opens on the homepage (3 buttons: Partner Login / Explore UK Market Fit / Request Partner Access). "Partner Login" → demo.mercenta.co.uk/login → the one-click demo login (Super Admin / Admin Hub / brand cards). Clicking the Super Admin card signs into the platform admin workspace at /admin/overview. All served clean (0 console/page errors) — verified live in a browser this session. Host-aware button wiring was already committed + pushed (7c07da3): demo-host buttons go to the demo login, mercenta.co.uk buttons go to app.mercenta.co.uk; mercenta.co.uk untouched. DEPLOY RECIPE: this host silently drops large/omitted files via lftp — upload per-file with curl FTP (--ftp-ssl-control -k); lftp misses the main-entry asset plus many lazy chunks.
CURRENT VERIFIED STATE: **COMPLETE** for the demo-mirror increment — local (repo main @7c07da3), GitHub (pushed), demo (live-verified homepage + login + admin) in agreement. This session's commit is a governance/docs-only state update (no application runtime change).
CURRENT BRANCH: main
LAST VERIFIED COMMIT: 7c07da3 (feat(doors): host-aware portal buttons)
GITHUB PUSH: pushed to origin/main @ 7c07da3
DEMO DEPLOYMENT: verified live — demo.mercenta.co.uk serves the homepage (3 buttons) AND a working one-click login at /login/ (platform login app uploaded; every /login/assets file verified to serve the correct content-type; end-to-end browser-checked this session).
LIVE VERIFICATION: VERIFIED — https://demo.mercenta.co.uk → homepage → "Partner Login" → one-click login → "Super Admin" → /admin/overview workspace, zero console/page errors (browser-checked this session).
OUTSTANDING BLOCKER: none. (Amazon SP-API live test may be blocked by Amazon role permissions or Supabase provisioning; reported honestly if so.)
NEXT TASK: Amazon SP-API live wire-up (admin Integrations → exchange the saved LWA token → test POs / order status / product-listing / inventory / pricing / analytics), then report live results; Phase C4 owner review, then the platform go-live decision. Optionally automate demo deploy on push to origin/main.
EXACT NEXT STARTING POINT: `src/config/doors.ts` + `src/components/marketing/Home.tsx` (the host-aware demo/live button routing, in this repo). Continuing build work (Amazon SP-API live wire-up) lives in the platform repo, not here; the demo /login re-publish recipe is recorded in this file's LAST COMPLETED TASK.
PLAIN SUMMARY (OWNER-FACING): The demo site now works end to end: it opens on the front page with the three buttons, clicking "Partner Login" opens the sign-in screen with the one-click demo cards, and clicking the Super Admin card takes you into the platform — all verified live with no errors. The live site (mercenta.co.uk) is unchanged and its Partner Login button points to the main platform address. The exact way to re-publish (including a quirk where the hosting service drops large files) is written down so future sessions can do it first time.


NEXT PLAN — BATCHES 1, 2 and 3 — SUPERSEDED: historical programme plan, retained for context only.
