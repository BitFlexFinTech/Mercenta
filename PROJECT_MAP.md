# PROJECT_MAP.md — Mercenta workspace (homepage repo root; the platform repo is its sibling)

## Stack & entry points
- **This repo** (`/Users/tadii/Desktop/1. Mercenta`): Vite + React + TypeScript public marketing site.
  Entry: `index.html` → `src/main.tsx`. Build: `npm run build`. Typecheck: `npm run typecheck` (4 tsconfigs).
  Gates: `npm run validate:all` (discovers every `scripts/validate-*.mjs`, currently 243).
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

## Current status (verified 2026-12-15, later)
- **R55b (brand menu honesty) DONE and gated; Option 2 applied.** Every brand view declares its real stage in ONE owner (brandViewStatus.ts); chip + banner read it; on the live app only `live` views appear and the brand lands on Purchase Orders (the sample dashboard is demo-only). Gate validate-brand-menu-status.mjs 14/14, mutation-proved twice; typecheck 0; build clean; platform corpus 56/56. NOT yet released to app (release = owner approval).
- **DHL credentials received and stored safely** (~/.config/mercenta/dhl.env, mode 600) + set as the app project Supabase secrets. MEASURED: Basic auth to api-sandbox.dhl.com/mydhlapi -> 404 (accepted); the repo live caller uses a different product (DHL-API-Key -> 401). The adapter must be repointed (R65); booking still waits on DHL error 8008.
- demo@demo.com linked to DEMO brand brand-demo; test accounts mercentapartners+pecans@gmail.com / +brandb@gmail.com (tenant brand-test-*).

## Next immediate step
R65 - repoint supabase/functions/_shared/live/dhlLive.ts to the MyDHL sandbox with Basic auth (credentials present), verify tracking, then release R55b + the DHL repoint to app on the owner approval and run the deployed click-through.
