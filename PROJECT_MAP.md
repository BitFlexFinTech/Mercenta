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

## Current status (verified 2026-12-14)
- **R55 (brand Amazon orders view) is RELEASED and VERIFIED LIVE on `app`**: live bundle `assets/index-C0yx1o-9.js` byte-identical to the committed build (sha256 `998eafd5…`); deployed click-through 2/2; live two-brand probe PASS; 3 screenshots taken.
- Homepage corpus **243/243**; platform corpus **55/55** + typecheck 0 (both run 2026-12-14).
- **R55 CLOSE-OUT COMMITTED AND PUSHED** in the session of 2026-12-14 (both repos; the hashes are in `git log` — a commit cannot name itself). Includes: the seed payload fix + re-seed, the deployed click-through spec (+ scenario catalogue), the three deploy-tooling fixes with mutation-proved gates, the release registry entries (R45 + R55; rule-10 repair), and the resume blocks in both `PROJECT_STATUS.md` files.
- This session also added the passive cost-control files: `.clineignore`, `.clinerules/cost-control.md`, and this map.

## Next immediate step
Resume `MASTER_TRACKER.md` → **R8 remaining item: the DEAL ROOM** (the ONBOARD readiness fix #3; see `docs/ONBOARD_READINESS_v1_2026-12-12.md`), in the PLATFORM repo (`/Users/tadii/Desktop/mercenta-frontend-v1`, branch `feat/ai-studio-suite`). Then R37 (the Super Admin approval screen), the app-only brand menu switch, then the email templates (EM-B2 → EM-B4).