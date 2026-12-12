# TENANT SECURITY AUDIT — the environment map and tenant isolation

> **For an outside reader.** Plain words; every term explained on first use. Every finding is marked
> **VERIFIED** (proved this session by reading the code or running a command), **ASSUMPTION** (believed
> but not proved) or **RECOMMENDATION** (a proposed change).
> **Date:** 2026-12-12. **Scope:** Step 2B (environment map) and Step 2C (tenant isolation).

## PART 1 — ENVIRONMENT MAP (2B)

### 1.1 How many environments, and what decides which one you get

**VERIFIED.** There is **one built application** that serves **three addresses**, and the **address
itself decides which data you see**. The single owner of that rule is `src/config/activeHost.ts`
(`resolveActiveHost()`), consumed by `src/config/environment.ts` (the single switch
`EnvironmentMode = 'demo' | 'live'`).

| Address | Mode | What it shows |
|---|---|---|
| `mercenta.co.uk` + `www` | (marketing) | the public pages only |
| `demo.mercenta.co.uk` | **demo** | the platform's own **sample data** |
| `app.mercenta.co.uk` | **live** | **live data only — starts empty**; a missing credential is *unavailable*, never silently simulated |
| `localhost` / `127.0.0.1` | **demo** by default | local development |

The build-time default is `VITE_ENVIRONMENT`; **only the exact value `live` is live**, everything else
is demo — so the demo address needs no variable at all. A Super Admin may flip the switch at runtime;
that choice is remembered in the browser's `localStorage` and wins over the build default.
**VERIFIED** by reading `src/config/environment.ts` and by the gate `validate-demo-live-separation`.

### 1.2 Do demo and app share a database, storage, auth secrets, credentials or email? — YES, mostly

**VERIFIED — the single most important environment finding.** The application has **one** Supabase
back-end: exactly one `VITE_SUPABASE_URL` (read in `src/lib/supabase.ts:15`), baked into the build at
compile time. Therefore **demo and app share**:

- **the same database** (one Supabase project — recorded as `jcjevaepsweoeiawfurr`);
- **the same server functions** (the `platform-*` Edge Functions);
- **the same server-side secrets** (they live in Supabase Function secrets, not the browser);
- **the same auth** (Supabase email + password);
- **the same file storage** (the Supabase image proxy `platform-cdn-img`).

What is **separated** is the **data mode**: in demo the platform serves its seeded sample data (the 18
agencies / 336 talents / 54 portals seed, `server/talentAgencySeed.ts`, imported only in demo mode) and
labels every provider *simulated*; in live it serves **real rows only** and an unconfigured provider is
**unavailable**. Gates: `validate-demo-live-separation`, `validate-demo-dataset`.

**§REPOINTED 2026-12-12 (owner decision, later that day) — SUPERSEDED, KEPT FOR THE RECORD.**
The owner changed the decision the same day: the two environments are separated by a **SECOND SUPABASE
PROJECT attached to the LIVE APP** — `app` gets its own Supabase project and **demo keeps the current
one** — NOT by a marker column, and NOT by giving demo its own project. So **route (a) below is SHELVED**:
`supabase/migrations/048_add_row_mode.sql` and its gate stay on file, prepared, and **are NOT applied**.
The plain report (cost, steps, separation, rollback, and what was checked) is
`PROJECT_STATUS.md` → `§THE SUPABASE SEPARATION REPORT`. The text below is kept verbatim as the
recommendation as it stood, so it cannot be re-quoted as current.

**RECOMMENDATION (safe separation, minimum change).** Because one database is shared, a **demo write**
(for example an admin approving a sample application, or a brand posting a message) writes to the **same
tables** the live site reads. The cheapest safe separation is one of: (a) a `mode` column
(`'demo' | 'live'`) on every state table with every read filtered by the current address's mode — no
second project, no second bill; or (b) a **second Supabase project** for demo, cleaner but doubling the
credentials. **Option (a) is the minimum change.** Neither is done today.

**WHAT THE SECOND OPTION ACTUALLY COSTS — MEASURED, NEVER GUESSED.** Supabase bills **per project**. Its
own pricing page (read 2026-12-12, `supabase.com/pricing`) states: **Free** — `$0 / month`,
*"Limit of 2 active projects"*, and **"Free projects are paused after 1 week of inactivity"** (500 MB
database, shared CPU, 1 GB file storage, no daily backups, community support); **Pro** —
**"From $25 / month"**, with **"First project included. Additional from $10/mo."** (the $10 is the smallest
compute unit, a Micro instance, and paid plans include $10/mo of compute credit covering one instance).
So a second project for the demonstration copy is **$0 on the free plan — but the demonstration copy would
fall asleep after a week with no visitors and would run on much smaller limits — or about $10/month extra
on the Pro plan**. It is NOT automatically a second full subscription. **NOT RECORDED, and therefore not
stated:** which Supabase plan this platform is on, so the exact extra figure cannot be given until the
account is checked. **§REPOINTED 2026-12-12 (owner decision, later that day).** The second project is now
wanted **for the live app**, not for the demonstration copy, and the figures are settled from the same two
official pages: **two projects on Pro ≈ $35/month** ($25 subscription + $10 for the second project's Micro
compute), **daily backups retained 7 days are INCLUDED in Pro**, and **point-in-time recovery is a separate
add-on at ≈ $100/month for 7 days, ≈ $200 for 14, ≈ $400 for 28**
(`supabase.com/docs/guides/platform/backups`, read 2026-12-12). Full report: `PROJECT_STATUS.md` →
`§THE SUPABASE SEPARATION REPORT`.

### 1.3 How environment variables are managed

**VERIFIED.** Names only are ever written down; **values are never printed, committed or put on a
command line.** Locations: the platform `.env.local` (gitignored); the marketing `.env` (gitignored);
`~/.config/mercenta/amazon-sp-api.env`; `~/.config/mercenta/hosting-credentials.env`. The review ZIP
**excludes** `.env*` (proved: `unzip -Z1 … | grep '^\.env'` prints nothing).

### 1.4 How deploys and rollbacks work

**VERIFIED** from the scripts present: `scripts/deploy-demo.sh` (the **only** platform deploy path, to
`demo.mercenta.co.uk`); `scripts/publish-marketing-sftp.sh` (marketing → `mercenta.co.uk`);
`scripts/audit-deployed-files.sh` (verifies every file arrived); `scripts/repair-deployed-files.sh`.
**RECOMMENDATION — there is no automated rollback script.** Rollback today means re-publishing a
previous build by hand. A committed `scripts/rollback-demo.sh` (re-publish a named build) would make it a
one-command act.

### 1.5 Can demo operations overwrite production data? — the honest answer

**VERIFIED (structural risk).** **Yes, they can**, because the two addresses share one database (§1.2).
Nothing today prevents a demo write from landing in a table the live site reads. This is a real risk and
the reason §1.2's recommendation matters. It is not exploited today only because a human is in front of
it, not because the system prevents it.

### 1.6 The marketing Login gate, and keeping the app restricted

**§REPOINTED 2026-12-12 (rule 08/10) — THE DOOR IS NOW OPEN.** This section used to say the public
site's Login control was **inert** while `PLATFORM_READY = false`. **That changed on 2026-12-12:**
`PLATFORM_READY = true` (`src/config/doors.ts`), so the public **Partner Login** button now navigates to
`app.mercenta.co.uk`, whose root shows the sign-in view when signed out — proved live by
`e2e/deployed-partner-login.spec.ts` and pinned by `scripts/validate-doors-gate.mjs` (DG4). The two
on-site features (Explore UK Market Fit, Request Partner Access) were already open.
**WHAT KEEPS PEOPLE OUT NOW:** there is no self-sign-up anywhere, and a brand sign-in is refused unless
the account carries an `app_metadata.tenant_id`.
**RECOMMENDATION — STILL OPEN.** There is **no formal "approved accounts only" gate**: an account
Mercenta did not intend to admit would still be admitted if it existed. The V1 stage ladder records this
as **Stage 1 — the approved-accounts gate** (a server-enforced allowlist of approved `tenant_id`s /
emails), the item that follows the demo/live write separation (Stage 0.4).

## PART 2 — TENANT ISOLATION (2C)

### 2.1 The rule, and where it is enforced

**VERIFIED (by reading the code).** A **tenant** is a brand; a brand must never see another brand's
data. The rule is enforced at **three** layers, all fail-closed:

1. **The API server** — `server/authMiddleware.ts:224 → resolvePinnedTenant`. A **brand** session is
   **pinned**: if a request names any brand other than the session's own, it is refused with
   **403 `CROSS_TENANT_BLOCKED`** *and* an audit row is written. A brand with **no** tenant id is also
   refused. A staff session must name a brand explicitly; it gets nothing implicitly.
2. **The Supabase functions** — `platform-partner-summary` reads **only that brand's rows**; the older
   unauthenticated hole in `platform-dhl-shipments` was closed (§Stage 0.4h: no token → 401; a brand →
   only its rows; an admin → all rows); every `platform-*` function verifies the session token's
   HMAC-SHA256 signature (`_shared/sessionAuth.ts`).
3. **The database** — **38 tables** have row-level security enabled with **70** `tenant_id` references
   across the migrations (**VERIFIED** — counted this session). A brand's rows are filtered by the
   database itself, not only by the application.

### 2.2 The Amazon-specific tenant guard

**VERIFIED.** `supabase/functions/_shared/tenantScope.ts` enforces a second isolation for Amazon data:
every ASIN in a request is checked against `brand_asin_scope`; an ASIN not belonging to the caller's
brand is **refused 403 (never filtered out**, so a caller cannot mistake a partial answer for the whole
truth); and every live ASIN access writes an `spapi_access_audit` row — **if that row cannot be written,
the call is refused (503)** rather than performed unlogged.

### 2.3 The tests the owner asked for — and their honest status

The owner asked for adversarial tests with **Proper Pecans** and **Test Brand B** (direct API calls,
altered IDs, URL manipulation, file access, server-side enforcement).

| Test | Status | Why |
|---|---|---|
| **Direct API call naming another brand's id** | **BLOCKED** | needs a **signed-in brand session token** for a test account; none is available here |
| **Altered id in the URL / body** | **BLOCKED** | same |
| **URL manipulation** | **BLOCKED** | same |
| **File access across brands** | **BLOCKED** | needs a session; the storage policy itself also needs checking |
| **Server-side enforcement** (does the *server* refuse, not just the screen) | **VERIFIED BY READING** | `resolvePinnedTenant` + the function tenant filters + RLS are server-side, and each returns **403**, not a filtered list |

**What is needed to unblock:** a **test-account login** (email + password) for one brand on `demo` and
one on `app`. With those the adversarial calls can be run for real. Until then the isolation is
**verified at the code level, not at the live level** — stated, not blurred.

### 2.4 Findings summary

| # | Finding | Mark |
|---|---|---|
| 1 | One application, three addresses; the **address decides the data mode** | VERIFIED |
| 2 | Demo and app **share one database, one auth, one storage, one set of functions, one set of secrets** | VERIFIED |
| 3 | A **demo write can reach data the live site reads** (no mode filter on writes) | VERIFIED — **DECIDED 2026-12-12: the owner chose the `mode` marker (Option A, no new cost); the build is batched 0.4-A1 … 0.4-A5 in `MASTER_TRACKER.md` §STAGE 0** |
| 4 | Brand isolation is enforced server-side **and** in the database (38 RLS tables, 70 tenant refs) | VERIFIED |
| 5 | Amazon data has a **second, stronger** tenant guard with a mandatory access audit | VERIFIED |
| 6 | **No formal "approved accounts only" gate** before Login is switched on | RECOMMENDATION |
| 7 | **No automated rollback script** | RECOMMENDATION |
| 8 | The adversarial tenant tests are **BLOCKED on test-account logins** | BLOCKED — needs credentials |
| 9 | Supabase **storage** bucket policies were not inspected (only the image proxy was) | ASSUMPTION — verify in a later batch |
