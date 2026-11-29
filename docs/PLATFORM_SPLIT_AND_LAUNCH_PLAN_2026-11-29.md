# PLATFORM SPLIT AND LAUNCH PLAN — 2026-11-29

> **Status: ACTIVE.** The owner's decisions from the 2026-11-29 session are recorded here so no
> future session can re-open them, and so the next session can resume without the transcript
> (`.clinerules/operating-model.md` §12 — CHAT IS NOT PROJECT MEMORY).
>
> Where this document and a chat transcript disagree, **this document wins.** Where it and
> `.clinerules/operating-model.md` disagree, **the rule file wins** and this document is corrected.

---

## 1. What the owner asked for

Separate the **shop-front** from the **platform**, so each has its own home, and make sure real users
never see anything unfinished or pretend.

```
mercenta.co.uk      →  the shop-front (public website only). It links partners to the platform.
app.mercenta.co.uk  →  the platform (brand portal + admin + Super Admin)
demo.mercenta.co.uk →  a demonstration copy of the platform, showing SAMPLE data
```

**Stores** (`repository` = the shared folder of code on GitHub):

| Store | Holds | Serves |
|---|---|---|
| `BitFlexFinTech/Mercenta` | the shop-front only, after the split | `mercenta.co.uk` |
| `BitFlexFinTech/mercenta-frontend-v1` | the platform | `app.mercenta.co.uk` and `demo.mercenta.co.uk` |

---

## 2. Decisions taken (each confirmed by the owner on 2026-11-29)

| # | Decision | Why |
|---|---|---|
| D1 | `app.mercenta.co.uk` opens on the **sign-in** screen — not a second copy of the shop-front | The Nexo pattern the owner named: arriving at the app means you want to sign in |
| D2 | The platform's "doors" **fail shut** — if the switch breaks, the platform stays closed to visitors | An unfinished platform can never be seen by accident |
| D3 | **"Request Partner Access" stays on the shop-front** | It is a sales enquiry, and it keeps working while the platform is shut |
| D4 | `mercenta.co.uk` starts in **"Coming Soon"** mode | Nothing is public until the owner says so |
| D5 | The doors switch is a **prominent card at the top of the Super Admin dashboard** | The owner must not have to hunt for it |
| D6 | The Coming Soon page carries a **"register your interest"** box | So enquiries are not lost while the doors are shut |
| D7 | **One database.** The platform keeps Supabase; no second application, no second store of data | Solo founder: the thing that costs time is *how many systems you run* |
| D8 | The `@mercenta.co.uk` mailbox is read **inside the platform**, in the Super Admin | "I want to view the mails in the Mercenta platform, I don't want to leave the platform" |
| D9 | **EspoCRM is NOT adopted** | Dropped once D7/D8 were chosen. The platform already holds the partner records |
| D10 | The real platform is **always "real data"** — the demo setting is **physically absent** from it | Users must never see sample data |
| D11 | `demo.mercenta.co.uk` is the **demonstration copy of the platform** (unchanged from today) | The shop-front needs no demo copy — it shows no data |
| D12 | **Production readiness comes first** — it gates the Amazon SP-API and Amazon Ads applications, DHL, Xero and everything else | Amazon will not grant interface access to a platform that is not production-ready |

### The two separate switches (do not confuse them)

| Switch | The question it answers | States |
|---|---|---|
| **Site doors** (on `mercenta.co.uk`) | Can a visitor reach the platform? | Coming Soon · Website live, platform closed · Fully live |
| **Data setting** (in the platform) | Are we showing sample data or real data? | Sample · Real |

---

## 3. What Batch A1 found — the platform store is INCOMPLETE

Measured 2026-11-29 with `find` + `comm` against `.reference/mercenta-frontend-v1`:

- This store: **626** files under `src/`. Platform store: **580**.
- The platform store is a **strict subset** — it holds **nothing** this store does not.
- **46 files exist here but NOT in the platform store**, including:
  - whole business areas: `src/data/bws/*` (7 files), `src/data/talent/*` (7 files),
    `src/types/bws.ts`, `src/types/talent.ts`, `src/lib/talent/intelligenceEngine.ts`,
    `src/data/verticalData.ts`
  - admin screens: `AdminFounderCentreScreen/View`, `AdminPartnershipsScreen/View`,
    `src/next/screens/admin/controlCentrePanels.ts`
  - console parts: `src/next/components/ConsolePageHeader.tsx`, `ConsolePanels.tsx`
  - `src/components/ads/*`, `src/components/lovable/*`,
    `src/components/marketing/CategoryPage.tsx`, `PublicImage.tsx`,
    `src/config/categoryGuides.ts`, `src/config/verticals.ts`, `src/content/mercenta.ts`,
    `src/testing/TestProviders.tsx`
- The platform store is missing **all** engineering scaffolding: `supabase/` (36 tables, 59 policies,
  18 server functions), `scripts/` (307 checks), `e2e/` (110 browser tests), `.clinerules/`,
  `.agents/`, `design/`, `deploy/`, `tailwind.config.js`, `playwright.config.ts`,
  `tsconfig.app.json`, `tsconfig.e2e.json`, `tsconfig.functions.json`, `GO_LIVE.md`,
  `PRODUCTION_READINESS.md`, `requirements-registry.json`, `PROJECT_STATUS.md`, `HANDOFF.md`.
- The platform store carries a **copy of 31 `docs/` files** which will describe the wrong state —
  a "describers must match reality" risk (rule `10-describers-must-match-reality.md`).
- The platform store's remote is reachable (`git ls-remote` answered), so it can be updated.

**Conclusion (as measured on 2026-11-29 at §PHASE A1):** "the platform is in `mercenta-frontend-v1`"
was **not yet true**. Completing it is a copying job — the missing material all exists here — not a
rebuilding job.

> **§PHASE A2 — THE PARAGRAPH ABOVE IS SUPERSEDED, DATED, AND KEPT AS HISTORY (2026-11-29).** It was
> correct when written and is **not the current state**. §PHASE A2 completed the copy: the platform
> store now holds the whole platform, and it installs, type-checks, builds, passes its own automatic
> checks and runs its browser tests. The measured record is §3b below. This banner exists so the
> paragraph above cannot be read as today's truth (rule 10 — dated is not historical).

### 3b. What Batch A2 did — the platform store is COMPLETE and proved running (2026-11-29)

Measured, never assumed. All of this is in the platform store
(`~/Desktop/1. Mercenta/.reference/mercenta-frontend-v1`, remote
`git@github.com:BitFlexFinTech/mercenta-frontend-v1.git`):

- **1659** engineering files were copied in from this store (`git ls-files`), taking that store from
  **656** tracked files to **1653**: the 46 missing source files, plus `supabase/` (36 tables, 59
  policies, 18 server functions), `scripts/` (247 validators), `e2e/` (111 spec files, 704 tests),
  `.clinerules/`, `.agents/`, `design/`, `deploy/`, the TypeScript project files (`tsconfig.json` ·
  `.app` · `.node` · `.e2e` · `.functions`) and the tailwind/playwright/eslint/postcss configs.
- **27** files were deliberately NOT copied: the owner's business documents (`Amazon Vendor Central/`,
  `Distribution Prospects/`, `Mercenta Brand Intelligence/`, `Products/`) and the generated
  `Review Zip/` folder. No code references those paths (checked), and none is needed for the store's
  checks.
- Two obsolete AI-Studio leftovers were removed: `bun.lock` (a second lockfile competing with
  `package-lock.json`) and `metadata.json` (a stale AI-Studio descriptor naming a Gemini capability).
- That store's own dev port is **5184** (`strictPort: true`), registered in `~/.cline/DEV_PORTS.md`, so
  it can never share this store's 5182.
- **PROVED RUNNING IN THAT STORE:** `npm ci` installed; `npm run typecheck` **0** errors;
  `npm run build` **ok** (7.7s); the whole automatic-check corpus **218 PASS / 0 FAIL**; the browser
  suite **704 tests — 702 passed, 2 skipped, 0 failed (6.2m)** — the same 702/704 this store records.
- Its git history was un-shallowed (it had held only one grafted commit), so the store is complete
  rather than a snapshot.
- ONE gate needed repointing, never weakening: `validate-data-preservation.mjs` pinned its baseline at a
  commit of **this** store's history, which the platform store's history does not contain, so the gate
  correctly FAILED (rule 10 §5). Its baseline now names that store's own adoption commit (`65c2bda`),
  and the move is provably a no-op for protection — every protected path is **byte-identical** between
  the old baseline and what was adopted (measured: zero files differ).
- Both commits are pushed to `origin/main` there: `65c2bda` (the adoption) and `a8e3660` (the state
  record). This store's own application runtime is **unchanged** by A2.

---

## 4. The plan

### Part A — the split
| Batch | Goal | Acceptance evidence |
|---|---|---|
| A1 | Inventory both stores | **DONE** — §3 above |
| A2 | Complete the platform store (the 46 files + all scaffolding) and prove it runs | **DONE — 2026-11-29 (§3b).** 1659 engineering files copied in (the 46 source files + all scaffolding); only 27 files deliberately left out (the owner's business documents and `Review Zip/`); the store's own checks pass: `npm ci` · typecheck **0** · build **ok** · corpus **218 PASS / 0 FAIL** · browser suite **702 passed / 2 skipped / 0 failed of 704**. Its own dev port is **5184**, registered in `~/.cline/DEV_PORTS.md`. |
| A3 | Platform opens on sign-in; shop-front removed from it; a real `/login` address | Sign-in renders; the address survives a refresh |
| A4 | Strip this store to shop-front only — every dependent updated, and the checks that asserted the removed screens turned into "prove it is gone" guards | The shop-front builds and renders; a check fails if platform code returns |
| A5 | Protect `app.mercenta.co.uk` while it is being built (username + password, and kept out of search engines) | The challenge appears |
| A6 | Update `.clinerules/protection-rules.md` + `GO_LIVE.md` — they currently forbid these addresses | The rule files and the project state agree |

### Part B — the mailbox inside the platform
| Batch | Goal |
|---|---|
| B1 | Check the mailbox can be connected (read-only). Nothing exists today: a search of the whole project for mail-collection code returns **zero** results |
| B2 | Build the collection: a scheduled task in the platform reads the mailbox into the **existing** messages store |
| B3 | Build the inbox screen in the Super Admin — every `@mercenta.co.uk` address, threaded, searchable |
| B4 | Replies sent from the platform, with replies routed back in |
| B5 | Declare it in the data inventory and the privacy policy (mandatory — it holds personal data) |
| B6 | Publish and verify |

*Already built and reused by Part B:* the `Message` model (`src/types.ts`), the `messages` table
(`supabase/migrations/011_create_messages.sql`, hardened in `026`), the Messages and Helpdesk screens,
and outgoing email (`supabase/functions/send-email`). **The only missing piece is collection.**

### Part C — the Coming Soon page and the doors switch
| Batch | Goal |
|---|---|
| C1 | Coming Soon page — Mercenta colours, animated, honours "reduce motion" |
| C2 | Doors switch: three states, fails shut, prominent card at the top of the Super Admin dashboard |
| C3 | "Register your interest" writing into the same platform store as the application form |

### Part D — production readiness (the gate for Amazon and everything else)
| Batch | Goal |
|---|---|
| D-1 | A real database — create it, apply the 36 tables and 59 policies, back it up |
| D-2 | Real accounts — proper sign-in, each person's role and company assigned |
| D-3 | Isolation proven — a test that one brand demonstrably cannot see another's data |
| D-4 | Persistence for what matters — brands, applications, purchase orders, compliance, messages |
| D-5 | Failure monitoring + a backup schedule with a restore rehearsal |
| D-6 | The CRM rebuilt — proper layout, real search, a page per brand tying emails, purchase orders, compliance and history together |
| D-7 | Soft launch — two or three friendly brands only |

---

## 5. Inputs needed from the owner (NOT blockers)

1. Whether a new address can be created on the hosting for the platform's demonstration copy — or
   whether `demo.mercenta.co.uk` stays as the only demonstration address.
2. The incoming-mail settings for `@mercenta.co.uk` when the mailbox is connected (Batch B1).
3. Whether Supabase is switched on as part of this programme or later (recommended: **later** — the
   platform runs on sample data meanwhile, and only the owner and testers can reach it).

**Credentials are never a build blocker** (`.clinerules/mercenta-business-model.md`). Every external
path has a working simulation behind the same door, so the platform stays buildable, demonstrable and
testable with no credential at all.

---

## 6. Explicitly NOT in this programme

- **EspoCRM** (or any second CRM / helpdesk application) — dropped by decision D9, recorded so it
  cannot be quietly resurrected.
- Buying or adding a second database system of any kind — decision D7.
- Moving the `@mercenta.co.uk` mail hosting itself. We connect **to** the existing mailbox; changing
  where mail is hosted is a separate, riskier job because it touches the domain's mail routing.
- Any claim of Amazon approval, programme or partnership — forbidden until it is real
  (`src/lib/intelligence/amazonWording.ts`, `AMAZON_PROGRAMME_STATUS = 'not_confirmed_with_amazon'`).
- Making the platform reachable at a public address before it is genuinely finished.
