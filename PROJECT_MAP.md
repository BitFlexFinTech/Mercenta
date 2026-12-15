# PROJECT_MAP.md — Mercenta workspace (homepage repo root; the platform repo is its sibling)

## Stack & entry points
- **This repo** (`/Users/tadii/Desktop/1. Mercenta`): Vite + React + TypeScript public marketing site.
  Entry: `index.html` → `src/main.tsx`. Build: `npm run build`. Typecheck: `npm run typecheck` (4 tsconfigs).
  Gates: `npm run validate:all` (discovers every `scripts/validate-*.mjs`, currently 244).
- Also holds the **Supabase database** (`supabase/migrations`, `supabase/functions`) and the **permanent rules** (`.clinerules/`).
- **Platform repo** (sibling `/Users/tadii/Desktop/mercenta-frontend-v1`): the business app on `app.mercenta.co.uk`.
  Build `npm run build`; gates `npm run validate:all` (55 gates + typecheck + build); deploy `scripts/deploy-app.sh <label>`.

## Directory map (one line each)
- `src/` — homepage source (also a duplicate copy of the platform app; treat the platform repo as the app's source of truth).
- `e2e/` — Playwright specs; `playwright.deployed.config.ts` targets the LIVE host (no local server).
- `scripts/` — validators and tooling (`validate-*.mjs`, `deploy-app.sh`, `seed-vendor-demo.mjs`, probes).
- `supabase/migrations` — SQL migrations (049/050 applied to the app project; 048 SHELVED, never apply).
- `supabase/functions` — Edge Functions (`platform-domain`, `platform-auth-session`, `vendor-sync`, …).
- `.clinerules/` — permanent rules (operating model, protection, plain-English, cost-control, …).
- `docs/` — plans/audits (`ONBOARD_READINESS_v1_2026-12-12.md`, `ONBOARD_A_REAL_BRAND_PLAN.md`, scenario catalogue).
- `Products/`, `0. Company Documents/`, `Distribution Prospects/`, `Partnerships/` — business records (not code).
- `Review Zip/`, `test-screenshots/`, `forensic-captures/`, `reports/`, `dist/` — generated artefacts (gitignored).

## Current status (verified 2026-12-15, R37)
- **R37 (2026-12-15) DONE AND GATED — NOT DEPLOYED.** The Super Admin approval screen exists: `supabase/functions/platform-admin-accounts/` (Super-Admin only; lists accounts with the `approved` marker; approves/revokes with a required reason; merges `app_metadata` so role/tenant_id survive; reads the account back; refuses self-revocation; appends ONE `audit_log` row) + platform `AdminAccountsScreen`/`AdminAccountsView` (view `accounts_access`, `superAdminOnly`, lazy). Gate `validate-account-approvals.mjs` **26/26**, mutation-proved twice; homepage corpus **245/245**; platform `validate:all` PASS, typecheck 0, build 0. **The function and the screen need the owner's approval to reach `app`; until then the screen honestly reports ACCOUNTS_UNAVAILABLE.**
- **R55b (brand menu honesty) DONE and gated; Option 2 applied.** Every brand view declares its real stage in ONE owner (brandViewStatus.ts); chip + banner read it; on the live app only `live` views appear and the brand lands on Purchase Orders (the sample dashboard is demo-only). Gate validate-brand-menu-status.mjs 14/14, mutation-proved twice; typecheck 0; build clean; platform corpus 56/56. NOT yet released to app (release = owner approval).
- **R65 DONE (2026-12-15) — the DHL adapter is REPOINTED to MyDHL and VERIFIED against the provider.** `_shared/live/dhlLive.ts` now calls `GET https://express.api.dhl.com/mydhlapi[/test]/tracking?shipmentTrackingNumber=…` with `Authorization: Basic key:secret`. MEASURED through the REAL adapter with the owner's sandbox credentials: an unknown 10-digit waybill returns a stated `DHL_TRACKING_NOT_FOUND` (404) and `address-validate` returns 200 — so host, base path, route and auth are proven. An unset `DHL_ENVIRONMENT` defaults to the SANDBOX; a key without its secret is refused before any call. Booking still waits on DHL error 8008 (a live booking needs addresses/weights the domain holds only as labels). Gate `validate-integration-proxy.mjs` repointed + 4 new guards (58 assertions, 0 failures), mutation-proved twice.
- demo@demo.com linked to DEMO brand brand-demo; test accounts mercentapartners+pecans@gmail.com / +brandb@gmail.com (tenant brand-test-*).

## Next immediate step
**R8 — the deal room** (readiness fix #3), from `docs/ONBOARD_READINESS_v1_2026-12-12.md`. Two things wait only on the owner: approve the `platform-admin-accounts` function deploy + the `app` release (R37), and approve the six email previews in `docs/email-previews/` (§P1) before any trigger is wired.
