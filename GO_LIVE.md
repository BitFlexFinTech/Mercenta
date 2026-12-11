# GO_LIVE.md — production go-live playbook

> Canonical, ordered runbook for taking Mercenta live on **mercenta.co.uk**.
> Companion documents: `PRODUCTION_READINESS.md` (what is mocked and what each
> credential replaces), `PROJECT_STATUS.md` (what is built), `HANDOFF.md`.
>
> **Scope of this playbook:** the Mercenta core platform (brand portal, admin
> control centre, carrier terminal, commerce/compliance/deduction workflows,
> integrations control plane). **Out of scope:** Mercenta Social (PARKED — see
> §7) and Rakazo (deliberately LAST — untouched).
>
> Every step below is either already done in the repository or is an explicit
> external action. Nothing here requires a code change to go live; the whole
> policy is credential-only swap (see `PRODUCTION_READINESS.md`).

## 0. What "go-live" means here

The platform is live when, on the production domain:

1. the marketing site + Partner Login render with zero page errors;
2. the operator can sign in and reach every admin surface;
3. a brand can sign in and reach every brand surface, with tenant isolation intact;
4. a partner application can be submitted and approved, creating a canonical
   onboarding record that the brand can then enter;
5. every integration card reports its **truthful** state (simulation / available /
   live) and no simulated provider is presented as live;
6. the compliance gate blocks and clears correctly;
7. the deploy is reproducible from this repository + credentials alone.

## 1. Preconditions (must all be true before step 5)

| # | Item | Owner | Status |
|---|---|---|---|
| 1 | `npm run build` produces `dist/` with no errors | repo | ✅ verified every session |
| 2 | `npx tsc --noEmit -p tsconfig.app.json` = 0 errors | repo | ✅ |
| 3 | `npm run lint` = 0 errors | repo | ✅ |
| 4 | Full Playwright suite green (0 failed) | repo | ✅ |
| 5 | Supabase project created (production) + `VITE_SUPABASE_URL`/`ANON_KEY` | **user** | ⏳ |
| 6 | Production Edge Functions deployed (step 3) | **user** | ⏳ |
| 7 | Provider credentials entered (only what is actually needed — see §4) | **user** | ⏳ partly |
| 8 | Mercenta Partners Ltd EORI + UK VAT numbers issued | **external** | ⏳ (placeholders in `src/config/customs.ts`) |
| 9 | Namecheap FTP credentials in `.env` (`NAMECHEAP_FTP_*`) | **user** | ✅ present |
| 10 | Commercial figures signed off (commission rate, monthly fee, margins) | **user** | ⏳ (`src/config/commercial.ts`) |
| 11 | **VAT treatment decided** (business/accounting decision) | **user** | ⏳ `PRODUCTION_VAT_TREATMENT`/`PRODUCTION_VAT_TREATMENT_CONFIGURED` in `src/config/vat.ts` (the ONE VAT-posture owner since §P11(d) 2026-12-12) — until then no tax amount is computed (§M6) |
| 12 | Brand payout destinations verified through the Accounting tab | **Mercenta ops** | ⏳ the Verify action records the reference; an unverified destination blocks payout (§M6) |

Steps 1–4 are the repository gate: **do not deploy if any is red.**

## 2. Environment

1. Create production `.env` from `.env.example` (never commit it).
2. Set the build-time public keys: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
   Optional demo-key hints (they only enable a live TEST CALL, never a live
   status): `VITE_OPENROUTER_API_KEY`, `VITE_HUNTER_API_KEY`,
   `VITE_INSTANTLY_API_KEY`.
3. Set the deploy credentials: `NAMECHEAP_FTP_HOST|USER|PASS|PORT`.
4. Optional monitoring: `VITE_SENTRY_DSN` (Sentry is a no-op without it).
5. Secrets must NEVER be committed; provider secrets live in Supabase Vault
   behind Edge Functions (see `PRODUCTION_READINESS.md` → Secret storage).

## 3. Database + server functions

1. Apply the migrations in order from `supabase/migrations/` (23 files today) to
   the production project. Migration **history is canonical** — do not edit or
   re-order existing files; add new ones if the data model genuinely changes.
2. Deploy the Edge Functions that exist in the repository:
   `supabase functions deploy xero-token`, `xero-webhook`, `social-session`
   (the last only if Mercenta Social is resumed — see §7).
3. Deploy the functions that are **listed in PRODUCTION_READINESS.md but not yet
   in the tree** if their live path is being enabled at launch. Each is a
   self-contained go-live item, and `scripts/validate-edge-functions.mjs` lists
   the current set explicitly (payouts-transfer, catalog-import + migration 0010
   RPC, discovery-directory, esign-envelope, send-email, instantly-reply-webhook,
   migration 0011 pg_cron, retail-channel-cases). Until a function is deployed the
   matching feature stays in its honest simulation state — it never silently
   fakes success.
4. Set the function secrets at deploy time (`supabase secrets set ...`) — the
   Vault-backed `resolveToken` lookups read them per request.
5. DNS: the production domain must point at the hosting target. Current DNS
   action still outstanding for Social only (`postiz.mercenta.co.uk` →
   `46.101.75.185`); it is NOT required for the core platform.

## 4. Provider credentials (only what you actually want live)

Policy: **going live requires credentials, never code changes.** Each card in
Super Admin → Integration Settings flips from simulation to live purely by
entering a real credential. Enter only what is needed today:

| Provider | Needed for | Where it is entered | Notes |
|---|---|---|---|
| Amazon SP-API | catalogue submission + PO ingestion | Integrations → Amazon Selling Partner API | the ONLY provider needing the business's own Amazon approval process |
| Stripe | brand subscriptions | Integrations → Stripe | test keys work today |
| Transactional Email | notifications + outreach | Integrations → Transactional Email | needs `send-email` deployed |
| E-Signature (DocuSign/PandaDoc) | contract flow | Integrations → E-Signature | needs `esign-envelope` deployed |
| Hunter.io / OpenRouter / Instantly.ai | discovery + outreach | Integrations → respective cards | live test call already implemented |
| DHL / Xero / Companies House / HMRC | logistics / accounting / compliance verification | their dedicated surfaces + cards | currently authoritative SIMULATION; enter credentials when accounts exist |
| Palletline | UK-domestic palletised freight (Mercenta's Palletline account) | Integrations → Palletline | **§M11: the mock/real adapter now EXISTS** (`src/lib/palletline`, `defaultMode: simulation`) — booking, label, collection, depot milestones, exception + failed-delivery recovery, cancellation and carrier invoice are all simulated with zero network calls. Entering real credentials activates the live path with **no code change** |
| Sales-estimator research data | §15 sales/revenue estimation inputs | Integrations → Keepa / Amazon SP-API | **§M12: no new provider.** The estimator reads `keepa` + `amazon_sp_api` through the existing seam (`salesDataProviderMode`). While both are simulation the estimate is labelled `simulated_estimate` and says so; there is nothing extra to configure to activate it beyond those two providers |
| Transactional email — outreach send | §20/§21 partnership + investor outreach | Integrations → Transactional Email | **§M12: the send button is EXPLICIT and refuses truthfully until this provider is live AND the `send-email` Edge Function is deployed.** Until then the outreach composer generates the content and renders the mail seam's refusal; it never claims an email was sent. See `src/lib/founder/partnerOutreach.ts` |
| Retail-channel case escalation | brand case → channel case | Integrations → Amazon Selling Partner API | needs the `retail-channel/cases` Edge Function deployed (§3); until then the seam refuses truthfully and never claims a case was created |
| **Google (Drive/Docs/Sheets/Slides/Calendar)** — §21/M13 P8 | founder's own docs, master sheets, templates, decks | Super Admin → **Google** (OAuth client id) | enter the PUBLIC OAuth client id created in Google Cloud Console, complete Google's consent flow, then deploy the Google Edge Function that exchanges the code and Vault-stores the refresh token. Until that exists the wizard reports **`exchange_pending`** — never `connected` — and the workspace setup runs against the clearly-labelled SIMULATED Drive. Personal account: My Drive only, no Shared Drives |
| **Companies House company records (Mercenta's own company)** — §22–§25/M13 P9 | company profile, officers, PSC, filing history, charges, deadlines | Super Admin → **Company** (Companies House API key) + Integrations → Companies House | the free-tier public API key enables real READS. **Mercenta holds no official electronic-filing channel**: the confirmation-statement step files on the official service and records the reference, and verification needs a registrar read that happens AFTER the recording. The Companies House authentication code is stored as a MASKED vault reference (never displayed, logged, exported or zipped) |
| **HMRC** — §16/M13 P9 | VAT status + MTD filing | Super Admin → **Company** shows READY / NOT CONNECTED | stays not-connected until the company VAT registration and MTD credentials exist. Do NOT present it as live |
| **Runtime AI cost ceilings** — §27/M13 P10 | all platform AI operations | Super Admin → **Operating Costs** (`src/config/operatingCosts.ts`) | the runtime refuses non-essential AI calls once the daily/monthly ceiling is exceeded, and **DeepSeek V4 Flash is the maximum paid runtime model**. Enter the OpenRouter key in Integrations → OpenRouter (runtime secret only — never in source, docs, prompts, sheets or the ZIP) |

**Do not** present an unconfigured provider as live: the Hub derives its mode
from the connection state, and a sandbox connection is never treated as verified.

## 5. Deploy

> **§A6 (2026-12-01) — THE THREE ADDRESSES (the split, owner-confirmed).**
> `mercenta.co.uk` = the SHOP-FRONT (public website only; starts in Coming Soon
> mode, decision D4 — nothing public until the owner says so). `app.mercenta.co.uk`
> = the PLATFORM (brand portal + admin + Super Admin; protected, §PHASE A5,
> and NOT reachable until it is genuinely ready). `demo.mercenta.co.uk` = the
> DEMONSTRATION copy of the PLATFORM (decision D11, re-confirmed 2026-12-01: the
> demo KEEPS this address). The demo is kept at the latest VERIFIED committed
> version at every task close — it never lags the code.
> The shop-front's Login / Explore Market Fit / Request Partner Access controls
> are INERT on `mercenta.co.uk` until `app.mercenta.co.uk` is live (the §DOORS
> gate, `src/config/doors.ts`, `PLATFORM_READY=false`); they work on localhost
> (dev/test) and on the demo.

1. Confirm §1's repository gate is green on the exact commit being shipped.
2. Demo (safe rehearsal, the standing target, and the ONLY address the demo
   platform is published to): `bash scripts/deploy-demo.sh` →
   `https://demo.mercenta.co.uk`. **The demo is deployed from the PLATFORM store
   (`mercenta-frontend-v1`), which opens on the sign-in entry with one-click demo
   logins; the shop-front store is NOT what the demo serves.**
3. Shop-front (mercenta.co.uk): only via the GO_LIVE playbook's own steps —
   point `scripts/deploy-demo.sh`'s FTP target at the shop-front docroot (or run
   the same `lftp mirror -R --delete dist/ .` against the host) — **do not create
   a second deploy script**; this is the only deploy path. The shop-front is
   published only after the owner's explicit go-live instruction (D4).
4. Platform (app.mercenta.co.uk): stays closed until §PHASE A5 protection is in
   place AND the platform is genuinely ready (D2 — doors fail shut).
5. Self-hosted services (Xero bridge, Social engine) use
   `scripts/deploy-docker.sh` against the Docker host; that is a separate,
   optional track from the static app deploy.
6. After the upload, hard-verify the served bundle is the one you built
   (compare the hashed asset name in `dist/index.html` with the deployed one).

> **Completion gate (added 2026-09-22):** a successful upload is **not** completion. Product work is COMPLETE only
> when the verified implementation is synchronized across local runtime, the verified committed state and
> `https://demo.mercenta.co.uk`, with the live implementation verified to match the recorded commit — see
> `.clinerules/operating-model.md` §10 (contract) and §11 (status vocabulary: a deploy that has not been live-verified
> is reported as **DEPLOYMENT EXECUTED — LIVE VERIFICATION PENDING — NOT COMPLETE**).

## 6. Post-deploy smoke test (must pass, in this order)

1. The deployed surface renders with zero console/page errors:
   - on the DEMO (`demo.mercenta.co.uk`, the platform): the sign-in entry with
     the one-click demo cards renders (the platform opens on `/login` — the
     shop-front is not inside it), and every role's nav destinations render
     clean (`scripts/runtime-sweep.mjs BASE_URL=https://<host>` is the canonical
     sweep; verified ALL CLEAN 2026-12-01: SuperAdmin 28 · Admin 17 ·
     Astonish 21 · Tapatío 21, 0 errors);
   - on the SHOP-FRONT (`mercenta.co.uk`, when published): the marketing pages
     render, and the Login / Explore Market Fit / Request Partner Access
     controls are INERT while the platform is not live (they show the doors
     notice instead of navigating).
2. Super Admin signs in and opens every Primary-nav destination **without a
   page error** (`scripts/runtime-sweep.mjs BASE_URL=https://<host>` is the
   canonical sweep for this).
3. Brand signs in; Purchase Orders, Product Catalog, UK Compliance, Inbound
   Shipments, Analytics and Reports render with the brand's OWN data only.
4. Second brand signs in and confirms it cannot see the first brand's POs,
   products, deductions or documents (tenant isolation).
5. Submit a partner application from the public site → approve it as Super Admin
   → the brand appears in the Onboarding pipeline → that brand can enter its portal.
6. Compliance gate: a brand with unapproved documents is blocked; approving them
   clears it.
7. Integration Settings reports truthful states (no simulated provider shown as
   live; sandbox connections labelled).
8. A purchase order acknowledgement round-trip completes and appears in the audit log.

If any step fails: stop, roll back (§8), fix in the repository, redeploy.

## 7. Explicitly NOT part of this go-live

- **Mercenta Social (Postiz)** — PARKED by decision. Engine capacity, provider
  OAuth and the branded hostname stay deferred; do not resize the droplet or
  start the Social roadmap as part of a core go-live.
- **Rakazo** — deliberately LAST; untouched.
- **Rocket.Chat** — retired and removed; not a dependency and not part of any
  deployment.

## 8. Rollback

1. The static app: keep the previous `dist/` artefact; re-upload it (the FTP
   mirror is destructive, so retain the prior build before each deploy).
2. Database: migrations are forward-only — restore from the project backup or
   apply a corrective migration; never edit an applied migration.
3. Edge Functions: redeploy the previous function revision from git.
4. Record every rollback in `PRODUCTION_READINESS.md` with the reason.

## 9. Standing rules for the live domain

- **§A6 (2026-12-01) — the three addresses:** `mercenta.co.uk` = the shop-front
  (Coming Soon first, nothing public until the owner says so — D4);
  `app.mercenta.co.uk` = the platform (closed + protected until genuinely ready —
  D2/D5); `demo.mercenta.co.uk` = the demonstration copy of the platform
  (decision D11, re-confirmed 2026-12-01), deployed at every task close from the
  PLATFORM store's latest VERIFIED commit — the demo never lags the code.
- The demo (platform) is deployed at task close for product work
  (`operating-model.md` §12); the SHOP-FRONT and the PLATFORM addresses are
  deployed only through this playbook, by the owner's explicit go-live decision.
- demo.mercenta.co.uk is the rehearsal target; mercenta.co.uk is live and only
  reached through this playbook.
- Never commit `.env`; never print secrets in logs or reports.
- Keep the protected baseline ancestry intact (no rebase/force-push/amend).

## 10. Release procedure

A **release** is a named, recorded cut of a VERIFIED commit. It is not the same as
a deploy (a deploy puts a build on a host). Added 2026-10-05 to make the
"release procedure" the `phase15-deployment-dns-ssl` gate declares explicit.

1. Confirm the repository gate is green on the EXACT commit being released:
   `npm run typecheck` (0 errors), `npm run lint` (0 problems), `npm run build`
   (builds), and `npm run validate:all` (every validator PASS).
2. Confirm the working tree is EMPTY (`git status --porcelain` prints nothing) and
   the commit is PUSHED to `origin/<branch>`.
3. Record the release: the commit hash in `PROJECT_STATUS.md` → `CURRENT RESUME
   STATE` (`LAST VERIFIED COMMIT`) together with the three-way status. A release
   with a dirty tree, an unverified commit, or an unpushed commit is NOT a release.
4. Deploy the released commit (§5), then OPEN the live site and verify the change
   actually runs there (`.clinerules/operating-model.md` §10/§11).
5. Record every release — commit hash, date, and the live verification — in
   `PRODUCTION_READINESS.md`.
