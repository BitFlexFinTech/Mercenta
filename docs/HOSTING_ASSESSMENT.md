# HOSTING ASSESSMENT — should the platform move from Namecheap to openship.io?

> **For an outside reader.** Plain words; every term explained on first use. Findings are **VERIFIED**
> (read from the vendor's own site this session, 2026-12-12), **ASSUMPTION** or **RECOMMENDATION**.
> **Scope:** research only. **Nothing was migrated.**

## 1. What openship.io is (VERIFIED, from its own site)

- An **open-source deployment platform** — a tool that takes your code and runs it as a **container**
  (a sealed, self-contained copy of your app), published by **Oblien LLC**, licensed **Apache 2.0**
  (free to use, modify and self-host).
- Its pricing starts **"from $12/month"** on **OpenShip Cloud**, monthly or annual. Plans named
  **Hobby, Starter, Pro, Scale**. Uptime figures quoted: **99% monthly for Hobby and Starter**,
  **99.9% for Pro and Scale**. You can also **self-host it for free** on your own server, or mix both.
- It runs **apps, databases, workers and public endpoints** in one project. Supported stacks listed:
  **Next.js, Node, Python, Go, Rust, Docker, Postgres, Redis, Ruby on Rails, Laravel, Django, Bun**.
- Features it advertises: **Compose / multi-service**, **Databases**, **Domains & SSL** (Let's Encrypt /
  ACME), **Actions & CI** ("GitHub-compatible workflows"), **scheduled jobs**, **logs, metrics &
  incidents**, **backups & restore** (to S3 or SFTP), and **"Roll back a bad deploy"** from the
  dashboard, CLI or MCP.
- Standards it follows: **Docker, OCI, Let's Encrypt, ACME, S3, SMTP**.

## 2. What Mercenta runs on today (VERIFIED)

- A **static site** on **Namecheap shared hosting** over **FTP** (`server: LiteSpeed`), deployed by
  `scripts/publish-marketing-sftp.sh` / `scripts/deploy-demo.sh`, verified by
  `scripts/audit-deployed-files.sh`. There is **no server** on the host — the `/api/*` calls go to
  **Supabase Edge Functions**.
- **No CDN** in front: TTFB is **≈ 1.1 s** (measured — see `PERFORMANCE_FINDINGS.md`).

## 3. Is openship a good fit? — the honest answer

**It is an app *container* host, not a static host.** That matters because:

- **For the marketing site and the platform SPA, it is not obviously better than Namecheap.** A static
  site's speed comes from a **CDN** (edge copies near the visitor); openship makes no CDN claim on its
  site. Moving static files onto a container host would not, by itself, fix the 1.1 s TTFB.
- **It could, however, run the platform's Express server** (`server.ts`) as a container. That would let
  Mercenta remove the **duplicated API** (the dev Express server vs the deployed Supabase functions —
  see `EXISTING_PLATFORM_AUDIT.md` §2.2). But that is an **architecture change**, and it contradicts the
  recorded decision **D2 — "no VPS, no second server"**.
- **Deployment is by repository (git) or CLI, not by SFTP.** So adopting openship would mean changing
  the deploy method, not keeping it.

**ASSUMPTION (not verified):** the exact per-plan prices above $12, and whether openship offers a true
static/edge mode. The vendor's documentation site (`docs.openship.io`) **did not load** during this
assessment, so the detail beyond the marketing page is unconfirmed.

## 4. Recommendation: **KEEP — do not migrate now**

**RECOMMENDATION.** Keep Namecheap and do **not** migrate. Reasons:

1. The **immediate, cheap win** for the slowness is a **CDN** (e.g. Cloudflare's free tier) plus the
   cache headers in `PERFORMANCE_FINDINGS.md` — not a host migration. That is a day's work and no
   re-architecture.
2. Migrating now would **fight decision D2** (no second server) and the platform's whole Supabase-based
   design, for no measured benefit to a static site.
3. openship is a credible **future** candidate **only if** Mercenta decides it wants a real server (to
   unify the two API halves) — which is a product decision, not a hosting one.

**If that decision is ever taken**, the migration would be: (1) containerise the Express server;
(2) point a domain at openship with SSL; (3) run both hosts side by side and compare; (4) cut traffic
over; (5) roll back by reverting DNS. openship's own rollback (dashboard/CLI) covers the app version,
and DNS is the outer rollback.

## 5. What was verified vs not

| Claim | Mark |
|---|---|
| openship is open-source (Apache 2.0), container-based, from $12/mo, with rollback, CI, SSL, backups | VERIFIED (its own site) |
| openship is **not** a CDN/static host and makes no CDN claim | VERIFIED (its own site) |
| Mercenta is on Namecheap/LiteSpeed, FTP-deployed, no CDN, TTFB ≈1.1 s | VERIFIED (measured) |
| Exact higher-tier pricing and any static/edge mode | ASSUMPTION (docs site unavailable) |
| Migrating would improve speed | **NOT SUPPORTED** — a CDN is the right lever |
