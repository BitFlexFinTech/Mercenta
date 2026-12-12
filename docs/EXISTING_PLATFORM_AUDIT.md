# EXISTING PLATFORM AUDIT — architecture, problem areas, and refactoring strategy

> **For an outside reader.** Plain words; every term explained on first use. Every finding is marked
> **VERIFIED** · **ASSUMPTION** · **RECOMMENDATION**.
> **Date:** 2026-12-12. **Repos:** the platform (`mercenta-frontend-v1`) and the homepage (`1. Mercenta`,
> which also carries a copy of the platform app under `src/`).

## 1. What the platform is, structurally

**VERIFIED.** The platform is a **React single-page application** (the screen is drawn in the browser)
with **two different server halves**:

| Half | Where it runs | What it does |
|---|---|---|
| **The Express server** (`server.ts`, ~143 KB / ~2,500+ lines) | **local development only** | serves the `/api/*` HTTP paths during `npm run dev` |
| **Supabase Edge Functions** (`supabase/functions/platform-*`) | the deployed site | serve the same `/api/*` paths on `demo`/`app` |

The browser reaches the server through **one seam** (`src/lib/api/platformClient.ts` + `apiBase.ts`).
The rule "no browser reads a database table directly" is enforced by a gate
(`validate-no-browser-table-reads`).

## 2. Problem areas

### 2.1 A very large single server file — **VERIFIED**
`server.ts` is **~143 KB in one file**. It holds every route (auth, admin, DHL, shipping, SP-API,
partner, talent, agencies). This is the hardest file to change safely: a mistake in it can affect many
features at once. **RECOMMENDATION:** split it by domain (`server/routes/*.ts`) behind the same routes —
behaviour unchanged, reviewability much improved. This is a *refactor*, not a rewrite; it should be done
after the bare-bones loop is proven, not before.

### 2.2 Two server implementations of the same paths — **VERIFIED (structural)**
The same `/api/*` paths exist in **both** the Express server **and** the Supabase functions. A change to
one can silently differ from the other (the platform's own notes record this class of defect — a stale
deployed function caused a live crash found by the click-through). **RECOMMENDATION:** treat the
**Supabase function as the single source of truth** for the deployed behaviour and shrink the Express
server to a thin local proxy, or generate one from the other. Until then, every API change must be made
twice.

### 2.3 A duplicate copy of the whole app in the homepage repo — **VERIFIED**
`1. Mercenta/src/` is a copy of the platform's app. The two have **already drifted** (a 50% vs 15%
freight rate was found). Every shared change must be made twice. This is a recorded owner decision to
revisit after the platform is complete. **RECOMMENDATION:** reduce the homepage copy to only the public
modules it actually uses (marketing), or delete it. *Owner decision.*

### 2.4 Two staff consoles (Core and BWS) — **VERIFIED**
The Core staff menu has **34** items; the BWS staff menu has **23** different items; 22 BWS views are
unique. Folding BWS into Core would risk losing those views unless they are moved first. **This is a
business decision, not a coding task** (recorded, blocks nothing).

### 2.5 Dead code left in place — **VERIFIED (per the records)**
Removing `NextShell.tsx` left `src/next/navConfig.ts` referenced by nothing; `AdminShell.tsx` and
`BrandShell.tsx` are never rendered anywhere. These are dead, not broken. **RECOMMENDATION:** remove
them in a dedicated cleanup with an absence guard, once the owner authorises it.

### 2.6 The homepage validation command is slow / appears to stall — **VERIFIED (observed)**
The homepage corpus (`bash scripts/validate-all.sh`, **233 checks**) took **more than 15 minutes** and
produced **no output** in two fresh runs this session (one earlier run reached the E6 gate). At least one
check opens a **dev server** (`createServer`) that may not close promptly. **RECOMMENDATION:** have each
validator exit deterministically and print a heartbeat, so a stall is visible and the close-out command
cannot hang. This directly slows every future close-out.

### 2.7 A stale deployed function once caused a live crash — **VERIFIED (per the records)**
The P12 click-through found that `platform-dhl-calculate-po` on the host returned an older shape than the
screen expected, blanking the Logistics Hub. It was fixed by redeploying from source. **RECOMMENDATION:**
the deploy step should redeploy the functions **and** the site together, so a stale function cannot be
served.

## 3. Refactoring strategy (functionality unchanged)

Ordered, smallest-risk first, and **after** the bare-bones loop is proven:

1. **Deploy coherence** (§2.7) — one step deploys site + functions; verify after. *Low risk, high value.*
2. **Validator heartbeat / exit** (§2.6) — make the close-out command finish and be visible. *Low risk.*
3. **Split `server.ts`** (§2.1) by domain behind unchanged routes. *Medium risk; needs the full corpus.*
4. **Unify the two server halves** (§2.2) — Supabase functions as the source of truth. *Higher risk.*
5. **Resolve the duplicate app copy** (§2.3) — *owner decision.*
6. **Remove the dead code** (§2.5) — with absence guards. *Low risk; owner-authorised.*

## 4. What this audit did NOT do (honest limits)

- It did **not** measure performance (that is B-4) — the ~2.7 MB main bundle is **ASSUMPTION**
  from the owner's message, not yet measured here.
- It did **not** run the app in a browser (no test logins) — so "behaviour unchanged" for the
  refactorings above is **planned**, not yet proved.
- It did **not** inspect every screen in every workspace; the per-screen truth is in
  `docs/PLATFORM_TRUTH_REPORT.md`, completed across the batches.
