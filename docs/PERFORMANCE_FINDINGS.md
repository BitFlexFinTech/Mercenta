# PERFORMANCE FINDINGS — measured numbers, causes, and a ranked fix list

> **For an outside reader.** Plain words; every term explained on first use. Every number below was
> **measured this session (2026-12-12)** with a real command; nothing is estimated except where it says
> **ASSUMPTION**. Findings are marked **VERIFIED** / **ASSUMPTION** / **RECOMMENDATION**.

## 1. The headline numbers (all VERIFIED)

| What was measured | Number | How |
|---|---|---|
| **Main bundle** (`dist/assets/index-A2ZhC9NH.js`) | **2,795,995 bytes ≈ 2.80 MB** | `ls -laS dist/assets/*.js` |
| What the browser actually downloads for it | **≈ 774 KB** (Brotli-compressed) | `curl` with `Accept-Encoding: br` returned `content-encoding: br`, 792,519 bytes |
| Built JavaScript files | **106 files, 14 MB total** | `du -sh dist/assets` |
| Second-largest chunk | 464,759 B (`esm-*.js`) | `ls -laS` |
| Largest screen chunk | 250,772 B (`ControlCentreScreen`) | `ls -laS` |
| **Host TTFB** (time to first byte, demo) | **≈ 1.07–1.29 s** | `curl -w '%{time_starttransfer}'` × 3 |
| Host TTFB (app) | ≈ 1.05–1.16 s | same |
| TCP connect time (shared host) | ≈ 0.32–0.77 s | `curl -w '%{time_connect}'` |
| `Cache-Control` header on the HTML and the asset | **absent** | `curl -I` shows only `last-modified` + `server: LiteSpeed` |

## 2. The causes

1. **The initial bundle is very large (2.80 MB on disk).** **VERIFIED cause:** `src/App.tsx` imports the
   four workspace shells **eagerly** — `CoreWorkspace`, `BwsWorkspace`, `TalentWorkspace`, `Login`,
   `HomeShell` — and has **0** `lazy()` calls. So every visitor downloads all workspaces before seeing
   anything, even though most are split into separate 106 chunks that never get used on first load.
   **Heavy libraries verified inside the main chunk:** Supabase (7 references), Sentry (3), Motion (1),
   Google GenAI (1), lucide icons (1). (`recharts` is correctly **not** in the main chunk — 0 hits.)
2. **No caching instructions are sent.** **VERIFIED:** neither the page nor the hashed asset carries a
   `Cache-Control` header, so a returning visitor may re-validate the 2.8 MB bundle instead of reusing it.
3. **The shared host is slow to first byte (≈ 1.1 s).** **VERIFIED:** TTFB ≥ 1.0 s on all three
   addresses for a static page; connect alone is 0.32–0.77 s. There is no CDN in front (a CDN would
   serve from an edge near the visitor and cut this sharply).

## 3. Ranked fix list (highest value first)

| # | Fix | Expected effect | Risk | Mark |
|---|---|---|---|---|
| 1 | **Lazy-load the workspace shells** in `App.tsx` (`React.lazy` + `Suspense`) so only the signed-in workspace is fetched | Removes several hundred KB from first load; the 106 chunks already exist | Low — behaviour unchanged, add a loading state | RECOMMENDATION |
| 2 | **Add long-lived cache headers** for hashed assets (`Cache-Control: public, max-age=31536000, immutable`) and a bounded one for `index.html` | Repeat visits stop re-downloading the bundle | Low — host config only | RECOMMENDATION |
| 3 | **Put a CDN in front** (e.g. Cloudflare free tier) | Cuts the ~1.1 s TTFB to tens of ms for most visitors | Low; needs DNS control | RECOMMENDATION |
| 4 | **Defer Sentry** — load it only after first paint (it is already behind `queueMicrotask`, but it still ships in the main chunk) | Shrinks the initial bundle | Low | RECOMMENDATION |
| 5 | **Import lucide icons individually** rather than the barrel | Shrinks the bundle | Low | RECOMMENDATION |
| 6 | Ensure the build emits **Brotli/gzip** (the host already serves Brotli — confirm at every deploy) | Keeps the ~774 KB transfer | Low | RECOMMENDATION |

## 4. What was NOT measured (honest limits)

- **Request count on first load** — not counted (needs a browser/network panel). **ASSUMPTION:** the
  106 chunk split means the browser fetches the main bundle plus a few chunks.
- **Supabase calls on first load** — not measured against the live project (needs a session token).
- **Mobile / slow-network timings** — not measured.
- The main-bundle numbers are from the local `dist/`; the deployed file's size is confirmed by the
  host's own `content-length: 2795995` for the same filename. **ASSUMPTION:** the deployed build equals
  the local build (both dated 2026-12-12).

## 5. The single most valuable change

**Lazy-loading the workspace shells (fix #1).** It is the only item that reduces what an *unauthenticated
visitor* downloads, and the code-splitting is already 90% done — the four shells simply need to be
imported lazily instead of eagerly. It should be done after the bare-bones loop is proven, as its own
small, gated change.
