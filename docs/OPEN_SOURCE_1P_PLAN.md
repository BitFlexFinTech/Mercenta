# OPEN_SOURCE_1P_PLAN.md — Mercenta's 1P brand portal, built on open-source engines

> **Who this is for.** The owner (Tadii) and any outside reviewer (an accountant, a lawyer, an
> investor). Plain words; every technical term is explained in brackets the first time it is used.
>
> **Status: PLAN.** Nothing in this file has been built. The only writes made so far are this file
> and the `MASTER_TRACKER.md` update.
>
> **The rule this plan obeys** (owner instruction, 2026-12-13): *use open-source repositories first,
> and customise them*. See `.clinerules/11-open-source-first.md`.
>
> **The business model it must serve** (`.clinerules/mercenta-business-model.md`): Mercenta is the
> single **Amazon UK Vendor Central** supplier (a *1P vendor*). Brands are Mercenta's **clients**.
> The **tenant is the brand**. Each brand must see **only its own** ASINs, purchase orders and money,
> enforced on the server.

## 0. THE COLOUR & THEME RULE — PERMANENT (owner instruction, 2026-12-14)

Every screen of the brand portal — whether built new or adopted — uses **Mercenta's own brand colours
and nothing else**:

- **Obsidian Black `#000000`**, **Signal Orange `#FF6A00`**, and **white**; neutral greys are derived
  from those three.
- The colours come from **one owner only** — the brand-token file already used by the sign-in
  (`THEMES['brand-dark']`, and the CSS variables `--mr-accent`, `--mr-bg-deep` and the rest).
- **No hardcoded colour values** and **no library default palettes**. Any adopted component (Tremor,
  TanStack Table, …) is **themed through our tokens** (the Tailwind config and the CSS variables).
- **Orange is the single accent** — used for primary actions, active states and the main chart series.
  Secondary chart series use neutral greys.
- **Status badges** — New · Acknowledged · Shipped to Amazon FC · Closed · Paid · Submitted · Shortage
  Claim · Live · Cached · Mock · Unavailable — each get **one defined style**, from the same token set.
- **Dark is the default**, matching the sign-in. A light variant reuses the same token owner and is
  **not built** until the owner asks.
- A **gate** fails the build if a portal file contains a hardcoded colour or a library default palette;
  a **screenshot check** renders every view at desktop and mobile widths. (Gate: R53, below.)

## 1. THE SUMMARY IN PLAIN WORDS

There is **no ready-made open-source "Amazon Vendor Central brand portal"** to drop in. The one
dashboard repository the owner named is a **seller** demo (not vendor), runs on **fake sample data**,
has **two saved versions**, and carries **no licence** (which legally means its code may not be
copied). What *is* genuinely reusable open-source is the **engine** — the code that talks to Amazon —
plus the **building blocks** the platform already runs: **Supabase** (database, login, isolation, file
storage, messaging) and **React/Vite/Tailwind** for screens. This plan therefore does **not** build a
portal from scratch; it **assembles licensed open-source engines**, and writes only the two things that
do not exist anywhere: the **Vendor (1P) calls** and the **four screens**.

## 2. WHAT WAS TESTED — EVIDENCE (read-only, 2026-12-14)

Against the live Amazon Vendor Central account (credentials read from the machine, **names only** ever
written down). Region: **Europe** — `https://sellingpartnerapi-eu.amazon.com`.

| Call | Result | Meaning |
|---|---|---|
| Login-with-Amazon token exchange | **HTTP 200**, access token issued (expires in 3600s) | **Credentials are valid.** |
| `GET /vendor/orders/v1/purchaseOrders` | **200** `{"orders":[]}` | Purchase orders: **work, but the account holds none yet.** |
| ↳ same, states `New` / `Acknowledged` / `Closed` | **200**, all empty | Genuinely no POs — not a filter artefact. |
| `GET /vendor/orders/v1/purchaseOrdersStatus` | **200** `{"ordersStatus":[]}` | PO status: works, empty. |
| `GET /vendor/shipments/v1/shipments` | **403** Unauthorized | **Shipments: role not granted to the app.** |
| `GET /vendor/transactions/v1/transactions` | **403** Unauthorized | **Invoices/payments feed: role not granted.** |
| `GET /vendor/invoices/v1/invoices` | **403** Unauthorized | **Invoices: role not granted.** |
| `GET /reports/2021-06-30/reports` (vendor report types) | **200** for `GET_VENDOR_INVENTORY_REPORT`, `_SALES_`, `_TRAFFIC_`, `_FORECASTING_`, `_REAL_TIME_INVENTORY_`, `_NET_PURE_PRODUCT_MARGIN_` | **Reports (inventory/sales/traffic/margin): authorised.** |

**Conclusion:** the connection is sound; the account simply holds no POs yet, and Amazon has not yet
granted the **shipments / invoices / transactions** roles to the app. Those are an **activation** step
(§9), never a build blocker — the portal shows "Unavailable, awaiting Amazon permission".

## 3. THE REPOSITORIES, ASSESSED (each read at its own source, 2026-12-14)

| Repository | Licence | 1P/3P | Maintained | Decision |
|---|---|---|---|---|
| `saleweaver/python-amazon-sp-api` | **MIT** | both | 695 stars, 3.5k commits | **Adopt** — the sync engine (proven on our account) |
| `bizon/selling-partner-api-sdk` | **MIT** | **1P** | 50 stars, 2.2k commits, regen 2x/day | **Adopt in-app** if reads run in TypeScript |
| `tian1504/amazon-seller-dashboard` | **none** | 3P | 2 commits, demo | **Pattern only** — no code copied (unlicensed) |
| `saras-daton/AmazonVendorCentral` | **none** | 1P | 51 commits | **Reference only** — dbt/Snowflake, not Postgres |
| `amzn/selling-partner-api-samples` | **MIT-0** | both | official | **Adapt** (Data Kiosk, recipes) |
| `amzn/selling-partner-api-sdk` | **Apache-2.0** | both | official | **Skip** (JS lacks RDT; Python lacks rate limiter) |
| `amzn/selling-partner-api-models` | **Apache-2.0** | both | official | **Reference** (source of every SDK) |
| `spiohq/awesome-selling-partner-api` | **CC0-1.0** | — | 1 star | **Map** |
| `denisneuf/python-amazon-ad-api` | **MIT** | Ads | 207 stars | **Adopt for Ads** (later) |
| `resend/react-email` | **MIT** | email | 20.1k stars | **Adopt** (after R52) |

**Rule:** adopt only **MIT / Apache-2.0 / MIT-0**. Never copy code from the two unlicensed repositories.

## 4. THE RECOMMENDED STACK

**Supabase** (database, login, isolation, storage, messaging) + **React/Vite/Tailwind** + **TanStack Table**
(MIT) + **Tremor** (Apache-2.0, themed through our tokens) + **React Email** (MIT). The Amazon engine is
`python-amazon-sp-api` (sync) and/or `bizon` (in-app). No new host; no second UI framework.

## 5. THE FOUR VIEWS — and where each number comes from

**(a) Purchase Orders and Shipments**

| Field | Source | Label |
|---|---|---|
| PO number, order date, delivery window, ordered units, lines | Vendor Orders API | **live** (empty today) |
| Total cost GBP | derived (qty x cost) | **derived** |
| Vendor code | `src/config/amazonVendorCodes.ts` | **live (config)** |
| Accepted units / Acknowledged | PO status API (read) + acknowledgement (write) | **live read; write = activation** |
| Shipped to Amazon FC + ASN tracking | Vendor Shipments API | **unavailable (403)** |

**(b) ASIN Catalog and Inventory Health**

| Field | Source | Label |
|---|---|---|
| ASIN, sellable on-hand, aged 90+ | `GET_VENDOR_INVENTORY_REPORT` | **live** |
| Open PO units | Vendor Orders API | **live** |
| Weeks of cover | derived (sales / inventory) | **derived** |
| EAN and thumbnail | our own product data | **merchant-data / TBC** |

**(c) Returns, Invoices and Deductions**

| Field | Source | Label |
|---|---|---|
| Return units / rate by ASIN | Vendor Transaction Status | **unavailable (403)** |
| Invoice status (Paid/Submitted/Shortage Claim) | Vendor Invoices API | **unavailable (403)** |
| Deductions (shown separately from margin) | transactions / remittance | **unavailable (403)** |
| Margin / COGS (for the separation) | `GET_VENDOR_NET_PURE_PRODUCT_MARGIN_REPORT` | **live** |

**(d) Executive Overview**

| Field | Source | Label |
|---|---|---|
| Ordered Revenue GBP, Shipped COGS GBP | `GET_VENDOR_SALES_REPORT` | **live** |
| PO Fill Rate % | derived (accepted / ordered) | **derived** |
| Customer Return Rate % | returns feed | **unavailable (403)** |
| Ad Spend and ROAS | Amazon Ads API | **unavailable (no Ads credentials)** |
| 30/90-day trend | Supabase snapshots over time | **cached** |

**Never invent data.** Where Amazon refuses us, the view says **"Unavailable, awaiting Amazon permission"**.

## 6. THE SYNC — the repository's own mechanism

From `tian1504/amazon-seller-dashboard`'s own workflow (`dashboard-refresh.yml`), in shape (not code):

- A **scheduled GitHub Actions job** (a daily cron) runs a small **Node** script that pulls SP-API data and writes it into **Supabase** — that is the whole moving part, no separate server.
- **Secrets** are **encrypted GitHub Actions secrets** — acceptable **only** in a **private** repository with restricted access (confirm first; otherwise a small hosted worker or Supabase Vault).
- **Failure and rate-limit handling:** exponential backoff and **idempotent upserts** on a stable key (`purchaseOrderNumber` + line id), a **`sync_runs`** log row, and **fail closed** — a partial pull is never shown as complete.
- **Simulation first:** with no credentials the sync returns clearly-labelled simulated data and makes zero live calls; with credentials it makes real calls.

## 7. WHAT CARRIES ACROSS FROM THE OLD PLATFORM — plumbing only, no screens

| Carried | Evidence it works |
|---|---|
| Domain + release path to `app.mercenta.co.uk` (`scripts/deploy-app.sh`) | R38/R39 |
| The `Mercenta App` Supabase project (separate database, own keys) | R38 |
| Approved-accounts gate + the two TEST brands | R34/R35/R44 |
| Resend + verified `mercenta.co.uk` domain | EMAILS |
| Sign-in design assets (cover artwork, white lockup) | R43/R49 |
| SP-API mock/real seam, commercial-model config, host/project owners | R8/R17/R38 |

Everything else stays in the existing repository as **reference, tracked, never shipped to a brand**. Nothing in the old repo is needed by the brand journey beyond the plumbing above.

## 8. EXECUTION ORDER AND THE FASTEST PATH

1. Brand sign-in, onboarding, approval, isolation (carry the plumbing, no rebuild).
2. The Amazon sync (GitHub Actions -> Node -> Supabase).
3. The four screens (TanStack Table + Tremor, brand-scoped by Row-Level Security).

**Fastest path:** a brand logs in and sees its own, correctly-scoped PO table once sign-in/isolation (carried) and the sync (proven) are wired — but the table is **empty** until POs exist (none today), and the shipments/invoices/returns columns stay blank until Amazon grants the roles. The full four views with real numbers are blocked on: (i) the app roles; (ii) real POs; (iii) Ads credentials.

## 9. THE AMAZON ROLES (UK vendor) — the activation step

- Vendor console: **Vendor Central -> Integration -> API Integration** (`https://vendorcentral.amazon.co.uk`); app management is in the **Solution Provider Portal** (`https://solutionproviderportal.amazon.com/`). App **Mercenta Partners Vendor ERP**, ID `amzn1.sp.solution.6526a5b9-7816-4aaf-a792-7c59daaf52fd`, self-authorised for MERCENTA PARTNERS LTD (Vendor), UK.
- Roles: **requested on the Solution Provider Profile** (Amazon approves; non-restricted ~1-2 weeks), then **selected on the app** (Develop Apps -> app -> Edit app -> Roles -> Save), then the app is **re-authorised**.
- Vendor roles: Finance and Accounting, Inventory and Order Tracking, Brand Analytics, Amazon Fulfillment, Product Listing (+ restricted AWD / Direct-to-Consumer Shipping).
- While refused: the calls stay `403`, and the views show **"Unavailable, awaiting Amazon permission"**. A case is open (category **API Issue**, section **Vendor Retail**).

## 10. FIT WITH THE TRACKER

- **R46** — upgrade `Mercenta App` to Pro before the first real brand.
- **R44** — remove the two TEST brands in the **same step** as the Pro upgrade.
- No real brand while `Mercenta App` is on Free (`validate-app-release-plan.mjs`).

## 11. OPEN ITEMS / NOT DONE

- **R51a DONE (2026-12-14):** the vendor persistence FOUNDATION is built — migration `supabase/migrations/049_create_vendor_api_persistence.sql` + gate `scripts/validate-vendor-persistence.mjs` (20/20, mutation-proved). **No view code yet.**
- `esbuild`/`vite` peer conflict - RESOLVED (R52, 2026-12-14): esbuild bumped to ^0.27.0, React Email installed and renders.
- The Amazon roles for shipments/invoices/transactions — blocked on Amazon.
- The Amazon Ads credentials — not supplied yet.
- The existing screens are not the foundation and were not deleted.

## 12. THE FIRST SLICE — CONCRETE SPEC (R51a → R51c)

The plan above is the "what"; this is the "how", decided here so the build is mechanical.

**Data — R51a — DONE (2026-12-14).** Four brand-isolated tables in the homepage repo's
`supabase/migrations/049_create_vendor_api_persistence.sql`, following the 022/023 text-key
pattern: `vendor_sync_runs` · `vendor_purchase_orders` · `vendor_po_lines` · `vendor_shipments`
— canonical **TEXT** ids, **RLS** (brand-own + staff-only) on every table, `simulated NOT NULL`
everywhere. Proved by **`scripts/validate-vendor-persistence.mjs` (20/20, mutation-proved)**.
**The migration is NOT applied** — it reaches a project only through that project's migration path.

**Sync — R51b — DONE (2026-12-14).** `src/lib/vendor/vendorSync.ts` (platform repo), gated by `scripts/validate-vendor-sync.mjs` (**9 checks incl. an EXECUTED probe; mutation-proved**). ONE owner that:
- reads through the **EXISTING** mock-first seam (`src/lib/spapi`) — the MockAmazon client until
  real credentials exist, then the real client, with **zero** changes in the owner;
- **derives the brand tenant from the PO's own lines**, never from a caller, so a PO cannot be
  filed against another brand;
- writes **idempotently** (TEXT canonical id = an upsert that updates in place), records ONE
  `vendor_sync_runs` row per pull, and **fails closed** (a partial pull is never shown as complete);
- makes **zero live calls** without credentials and labels simulated rows unmistakably.
A gate EXECUTES that owner against a durable adapter injected through the existing port
(save → reload → idempotent replay → refusal), wired into `validate:all`.

**View — R51c — after R51b.** The **Purchase Orders & Shipments** view, built with
**TanStack Table** (MIT) for the engine and Mercenta's OWN presentation
(`src/next/components/ConsolePrimitives`), themed **only** through the brand tokens (§0). Its
columns and their sources are §5(a). A brand session sees only its own rows (RLS + the seam);
where Amazon refuses a read the cell says **"Unavailable, awaiting Amazon permission"** — never
invented data. A gate plus a render check at desktop and mobile widths follow §0's rule.

**Release.** Nothing is released to `app` without the owner's explicit approval (R51's own condition).
