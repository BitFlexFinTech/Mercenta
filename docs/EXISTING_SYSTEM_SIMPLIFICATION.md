# EXISTING SYSTEM SIMPLIFICATION — KEEP / FIX / SIMPLIFY / REPLACE / REMOVE / BUILD

> **For an outside reader.** Plain words; every term explained on first use. Each row says what the
> system is, the verdict, and **the consequence** of taking it. Nothing here is a licence to rewrite;
> it is a proposal for the owner to approve. **Date:** 2026-12-12.

## The verdicts

| System | What it is | Verdict | Consequence if taken |
|---|---|---|---|
| **Supabase back-end** | the one database + server functions | **KEEP** | none — it is the smallest correct choice (no VPS, no second server) |
| **The mock-first seam** (a simulated client and a real client behind one interface) | how every external provider is isolated | **KEEP** | none — it is why the platform runs with no credentials |
| **The single-owner config pattern** (one file owns each fact) | e.g. `vat.ts`, `company.ts`, `shippingCommercial.ts` | **KEEP** | none — it removes duplicates; continue it |
| **The Express server (`server.ts`)** | a ~143 KB single file serving `/api/*` in local dev | **SIMPLIFY** | split it by domain; behaviour unchanged; big reviewability gain; needs the full corpus to prove |
| **The two server halves** (Express vs Supabase functions) | the same paths built twice | **SIMPLIFY** | make the Supabase function the source of truth; every API change then has one home |
| **The duplicate app copy in the homepage repo** | `1. Mercenta/src/` mirrors the platform app | **REMOVE (or shrink)** | ends double edits; the homepage keeps only the marketing modules; **owner decision** |
| **Dead code** (`next/navConfig.ts`, `AdminShell`, `BrandShell`) | files nothing references | **REMOVE** | a cleaner tree; requires an absence guard and owner authorisation |
| **The slow / silent homepage close-out** | 233 checks, >15 min, no output while running | **FIX** | a heartbeat + deterministic exit; future sessions stop waiting blind |
| **No cache headers / no CDN** | static assets re-validated; TTFB ≈1.1 s | **FIX** | faster repeat visits and first load (see `PERFORMANCE_FINDINGS.md`) |
| **The deal room** | (does not exist) | **BUILD** | required by the bare-bones loop (M4) |
| **The activation email** | (does not exist) | **BUILD** | required by the loop (M3); also fix the email-provider mismatch |
| **The live SP-API wiring** | credential not connected to the read path | **BUILD** | required by the loop (M5); the credential itself already works |
| **Two staff consoles (Core + BWS)** | 34 vs 23 menu items; 22 BWS-only views | **KEEP (for now)** | folding them is a business decision, not a coding task |
| **openship.io hosting migration** | a container host, not a CDN | **SKIP (for now)** | keep Namecheap; add a CDN instead (see `HOSTING_ASSESSMENT.md`) |
| **Adopting a full SP-API SDK** | e.g. `bizon/selling-partner-api-sdk` | **SKIP (for now)** | the hand-written client already covers the need (see `OPEN_SOURCE_REPOSITORY_RESEARCH.md`) |

## What is deliberately NOT covered in this file (owed, tracked)

These four briefs each need their own audit and are **not** begun — recorded here so they cannot be
forgotten (they are **T-2, T-3, T-4, T-5** in `MASTER_TRACKER.md`):

1. **Talent Commerce** — audit of the existing agency directory, talent profiles, SPEED proof of concept,
   and the five real Amazon artist storefront references (Drake, Mariah Carey, Doja Cat, Billie Eilish,
   Jack Harlow), each to be verified at its real URL; first example Frame Artists and Chase & Status.
2. **Prodigi migration** — replace Printful; trace every Printful path and map the 18 capabilities.
3. **Mercenta Liftoff** — the 10-week programme, compliance certificate uploads for 11 categories, the
   optional UKIPO trademark service, and any figures that conflict with recorded decisions (e.g. a 10%
   logistics margin against the 15% Freight Rate) for the owner's decision.
4. **Homepage rewrite** — page-by-page audit of `mercenta.co.uk` versus `rosettabrands.co.uk`,
   keeping Mercenta's positioning and colour system. **Last.**

**Customer.io (T-1)** is also owed: an audit only (verify capabilities and pricing from official docs,
including the "250 active vs 250 stored profiles" question), classifying each Mercenta function as
Replace / Integrate / Keep / investigate. **Not begun.**
