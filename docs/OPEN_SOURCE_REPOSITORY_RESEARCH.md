# OPEN SOURCE REPOSITORY RESEARCH — should we adopt an existing SP-API library?

> **Rule applied:** before building or fixing anything, check for a mature library that already does it.
> **For an outside reader.** Plain words; every term explained on first use. Findings marked
> **VERIFIED** (read from the vendor's own page this session, 2026-12-12) · **ASSUMPTION** ·
> **RECOMMENDATION**. **Nothing was installed.**

## 1. What Mercenta's own SP-API code is today (VERIFIED)

`src/lib/spapi/{client.ts, mockClient.ts, index.ts, transform.ts}` — a **small, hand-written client**
behind a **swappable seam**: a `MockAmazonSPAPIClient` and a `Real` client with identical method
signatures; the caller never chooses. It covers the whole Vendor surface Mercenta needs
(`fetchPurchaseOrders`, `submitAcknowledgement`, `getPurchaseOrdersStatus`, `submitShipmentRequest`,
`submitShipmentConfirmations`, `submitInvoices`, `submitInventoryUpdate`). The real client POSTs through
a server-side proxy (the Edge Function), so **no Amazon secret is in the browser**.

**Assessment:** the code is clean and small. Its weakness is not structure — it is that **the live
credential is not wired to the read path** (see `PLATFORM_TRUTH_REPORT.md`).

## 2. The libraries, assessed (VERIFIED from each project's own page)

| Library | Language | Licence | Maintained | **Vendor (1P) coverage** | Verdict |
|---|---|---|---|---|---|
| **amzn/selling-partner-api-sdk** (official) | Java, PHP, **JavaScript**, Python, C# | **Apache-2.0** | official; 694 commits | full (generated) | **REFERENCE** — the JS SDK lacks RDT support; Mercenta needs RDT |
| **bizon/selling-partner-api-sdk** | **TypeScript** | **MIT** | **active; 2,222 commits; regenerated daily** | **explicit Vendor clients** (`vendor-orders-api-v1`, `vendor-shipments-api-v1`, `vendor-invoices-api-v1`, `vendor-direct-fulfillment-*`, `vendor-transaction-status-api-v1`) | **BEST FIT** |
| **jlevers/selling-partner-api** | PHP | BSD-3-Clause | active; 438★ | yes | **SKIP** — language mismatch |
| **lineofflight/peddler** | Ruby | MIT | active; 1,496 commits | yes **+ Data Kiosk `VendorAnalytics`** | **SKIP** — language mismatch |
| **spiohq/awesome-selling-partner-api** | (list) | CC0-1.0 | small (1★) | (index) | **USE AS A MAP** |

**The clear TypeScript candidate is `bizon/selling-partner-api-sdk`:** same language as the platform,
MIT licence, regenerated daily from Amazon's own OpenAPI models, and it names the **Vendor Central**
APIs explicitly.

## 3. Recommendation: **ADAPT (later), do not adopt now**

**RECOMMENDATION.** Do **not** swap the client now. Reasons:

1. **The current gap is not the client.** It is that the **live credential is not wired** and the
   account has **zero orders** (measured). A better SDK would change nothing until that is fixed.
2. **Mercenta's need is narrow** (Vendor orders, acknowledgement, shipment, invoice, inventory). The
   hand-written client already covers exactly those; a full SDK is a large dependency for a small need.
3. **If a library is adopted**, `bizon/selling-partner-api-sdk` is the one to adopt, and it must go
   **inside the existing `Real` client only**, behind the unchanged seam — so the mock path and every
   caller stay identical (the mock-first rule).

**What to do instead, now:** (a) wire the live credential into the read path; (b) keep the hand-written
client; (c) if the client ever needs many more endpoints, adopt the `bizon` SDK behind the seam.

## 4. Other libraries named by the owner — honest status

| Repo | Status |
|---|---|
| amzn/selling-partner-api-models | **VERIFIED as the official OpenAPI models** source (Amazon uses it to generate every SDK) |
| saleweaver/python-amazon-sp-api | not fetched — **Python** (language mismatch for a TypeScript platform) |
| abuzuhri/Amazon-SP-API-CSharp | not fetched — **C#** (language mismatch) |
| iogeardev/Amazon-REST-APIs- | **NOT VERIFIED** — not read this session; licence and contents unconfirmed |
| KuudoAI/amazon-vendor-central-mcp | **NOT VERIFIED** — not read this session; "MCP" is an AI-tool connector, likely not a fit for the app |

Neither unverified repo should be relied on until read.

## 5. Other domains (EasyPost, DHL, Xero, HMRC)

**ASSESSMENT:** Mercenta's EasyPost call is a single documented HTTP endpoint; DHL, Xero and HMRC each
have their own official REST APIs already reached by Mercenta's own mock-first clients. A third-party
wrapper would add a dependency for little gain. **RECOMMENDATION:** keep Mercenta's own thin clients;
revisit only if a specific protocol (e.g. DHL's XML) becomes painful.

**Honest limit:** the npm registry state of `bizon/selling-partner-api-sdk` (whether it installs cleanly
on the platform's Node version) was **not tested** — installation was out of scope for this batch.
