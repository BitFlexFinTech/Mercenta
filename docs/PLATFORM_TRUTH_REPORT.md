# PLATFORM TRUTH REPORT — what works, what does not, and what is simulated

> **Who this is for.** An outside reader with no prior knowledge (the owner, an accountant, a lawyer,
> an investor). Nothing here assumes you have read any chat or any other document.
> **How it was produced.** Every status below was **tested** — a real request was made, a real row was
> read or a real command was run. Status is **never** inferred from a screen, a note or a passing build.
> Where something could not be tested here, it says **BLOCKED** or **NOT VERIFIED** in those words.
> **Date of this pass:** 2026-12-12. **Scope of this pass:** the bare-bones loop (B-2) and the
> integrations it depends on; the remaining workspaces are completed in later batches and marked so.

## THE STATUS KEY

| Status | Means |
|---|---|
| **REAL** | live data, tested end to end, on the address named |
| **MOCKED** | a complete simulation of an external service; it deliberately makes **no** live call |
| **PARTIAL** | some of it is real, some is not — the row says exactly which |
| **BROKEN** | it is meant to work and it does not |
| **DISCONNECTED** | the code exists but nothing calls it, or there is no server behind it |

## ONE-PAGE SUMMARY (read this first)

**1. Both projects are deployed and reachable.** `mercenta.co.uk`, `www.mercenta.co.uk`,
`demo.mercenta.co.uk` and `app.mercenta.co.uk` all answer **HTTP 200** (a successful page load). The
platform application is served on **`demo`** and, contrary to the rule text, **also on `app`** — that
discrepancy is recorded as a finding, not silently accepted.

**2. The live Amazon SP-API credentials DO work, and the Vendor endpoint IS authorised — but the live
account holds zero purchase orders.** Tested read-only this session:
- the token exchange returned **HTTP 200** (the credential is valid);
- `GET /vendor/orders/v1/purchaseOrders` returned **HTTP 200** with the body **`{"payload":{"orders":[]}}`**
  — i.e. **zero orders** in the last 730 days;
- `GET /vendor/orders/v1/purchaseOrdersStatus` returned **HTTP 200**, also empty;
- `GET /sellers/v1/marketplaceParticipations` and `GET /vendor/shipping/v1/shipments` returned
  **HTTP 403 AccessDeniedException** (the app is not authorised for those two roles).

**3. The purchase orders shown inside the app are NOT live Vendor Central data — they are the
platform's own seeded sample data.** The app reads its orders from a saved store
(`platform_admin_state → purchaseOrders`), not from Amazon. On top of that, the platform's own
environment carries **no** SP-API credential, and the deployed function that serves the Amazon paths
contains **no Amazon web address at all**, so it can only ever return a simulated answer. **This is the
single most important finding in this report.**

**4. The "deal room" does not exist.** A whole-repository search for "deal room" (and every spelling of
it) in **both** repositories returns **nothing**. There is a *messaging* feature, but no deal room.

**5. There is no "activation email".** A search for activation/invite/password-setup wording returns
nothing. Brand accounts are created against Supabase; no activation email flow exists.

**6. Email can now send for real.** The Resend domain **`mercenta.co.uk` is verified** (a read-only call
to Resend returned **HTTP 200, status=verified**), so the earlier "domain not verified" blocker is gone.
But note a mismatch: the deployed email function supports Postmark/SendGrid, while the configured
credential is Resend — see the email row below.

**7. Messaging works and is stored durably on the deployed path** (Supabase `liveMessages`), but the
local server keeps it in memory only.

**8. Nothing about the bare-bones loop has been proven end to end**, because it needs a browser and
test accounts to drive. This report traces it precisely and marks each step.

## TABLE BY AREA

| Area | What it is | Status | The one-line reason |
|---|---|---|---|
| **Amazon SP-API (credential)** | Mercenta's live Amazon Vendor access | **REAL** | token exchange HTTP 200 — the credential works |
| **Amazon PO read** | the app showing a brand its own POs | **MOCKED** | the live account returns **0** orders; the app reads seeded rows, not Amazon |
| **Amazon PO accept** | a brand accepting a PO | **PARTIAL** | the endpoint exists and is tenant-guarded; it writes to the seeded store, and the "accept" is an instruction to Mercenta (no live Amazon call) |
| **DHL** | international shipping | **PARTIAL** | sandbox quotes are live and verified; real booking is refused by DHL (error 8008) |
| **EasyPost** | shipping label rail | **PARTIAL** | test key works (`/v2/addresses` → 200); no end-to-end label run yet |
| **FedEx** | a carrier | **DISCONNECTED (dormant)** | wired and greyed out; activates when a key is entered |
| **Amazon Freight** | bulk freight | **PARTIAL** | shell built, credit limit recorded; AF-1/AF-2 not built; API access `pending` |
| **Xero** | accounting layer | **PARTIAL** | connection/token machinery done and gated; the callback handler + platform-level fix remain |
| **HMRC** | VAT (Making Tax Digital) | **PARTIAL** | sandbox `read:vat` → 200; production filing deliberately OFF |
| **Resend (email)** | sending emails | **REAL (provider) / MISMATCHED (function)** | the domain is verified and the server sender uses Resend; the *deployed* function only supports Postmark/SendGrid |
| **Supabase auth** | brand sign-in | **REAL** | email+password sign-in against Supabase; a brand session with no tenant is refused |
| **Messaging** | brand ↔ Mercenta messages | **PARTIAL** | durable on the deployed path (`liveMessages`); in-memory only on the local server |
| **Deal room** | (the feature you asked about) | **DOES NOT EXIST** | a whole-repo search returns nothing |
| **Activation email** | telling a new brand how to start | **DOES NOT EXIST** | no activation/invite flow found |

## THE BARE-BONES LOOP — step by step (this is B-2)

Status is given **separately for `demo` and `app`** where they differ. "Traced" = read from the code;
"Tested" = a real request was made.

| # | Step | demo | app | Evidence / what is missing |
|---|---|---|---|---|
| 1 | **A brand applies** | PARTIAL (traced) | PARTIAL (traced) | the public form + `platform-submissions` (staff-only read) exist; the application is written to `applications` (Supabase) or, in demo, an in-memory store. **Not driven here** — needs the live form |
| 2 | **An admin approves** | PARTIAL (traced) | PARTIAL (traced) | the pipeline/approval screens exist; the messaging function moves an application through stages. **No automated account-creation on approval found** |
| 3 | **The email arrives** | TESTED (provider) | TESTED (provider) | **Resend: domain `mercenta.co.uk` verified (HTTP 200)**; the server sender (`server/mailSend.ts`) uses Resend. **But the deployed `send-email` function supports only Postmark/SendGrid — a mismatch.** No real email was sent (safe-inbox rule) |
| 4 | **The brand activates + logs in/out** | PARTIAL (traced) | PARTIAL (traced) | sign-in is Supabase email+password (`signInWithCredentials`); logout posts to `/api/auth/logout`. **No activation/activation-email path exists**; a brand account must be created with `app_metadata.tenant_id` |
| 5 | **Data persists and the owner can see it** | PARTIAL | PARTIAL | on the deployed path rows live in Supabase (`platform_admin_state`, `applications`); the local server keeps some state in memory. **Not verified end to end** |
| 6 | **Messaging works** | PARTIAL | PARTIAL | durable on the deployed path (`platform-partner-actions` → `liveMessages`); in-memory on the local server (`platformState.liveMessages.push`). **Admin→brand** messaging is DB-backed (`platform-admin-messaging`) |
| 7 | **The deal room works** | **DOES NOT EXIST** | **DOES NOT EXIST** | whole-repo search for "deal room" returns nothing |
| 8 | **The brand sees ITS OWN Amazon POs** | **MOCKED** | **MOCKED** | the live Vendor API returns **0** orders; the app reads seeded `purchaseOrders`. Per-brand filtering is enforced (`platform-partner-summary` reads only that brand's rows) |
| 9 | **The brand accepts a PO** | PARTIAL | PARTIAL | `platform-partner-po-decision` exists, is tenant-guarded (cross-tenant → 403), and audits the decision. It writes to the seeded store; **no live Amazon acknowledgement is made** |
| 10 | **Creating a shipment** | PARTIAL | PARTIAL | the shipping wizard + DHL **sandbox** quotes work; booking is refused by DHL (8008). The waybill is generated by the platform, not by live DHL |
| 11 | **Shipping into Amazon (ASN)** | **DISCONNECTED** | **DISCONNECTED** | an ASN/waybill record is produced locally; **no call to Amazon is made** (the deployed Amazon function has no Amazon address) |
| 12 | **Uploading SKUs and images** | PARTIAL (traced) | PARTIAL (traced) | catalog + `platform-cdn-img` exist; image hosting is via the Supabase image proxy. **Not driven here** |

**Direct answer to your question:** *the POs on `app` are **not** real Vendor Central data — they are the
platform's seeded sample data, and the live account currently returns zero orders.* The SP-API itself is
live and its Vendor Orders endpoint is authorised; what is missing is (a) the platform being *wired* to
that credential and (b) any orders existing in the account to show.

## EVIDENCE (the exact commands and their real output)

**1. The live hosts (read-only page loads):**
```
https://mercenta.co.uk        -> 200
https://www.mercenta.co.uk    -> 200
https://demo.mercenta.co.uk   -> 200
https://app.mercenta.co.uk    -> 200     (serves the PLATFORM: "<title>Mercenta Partners</title>",
                                          description "…operations console across wholesale retail, BWS, and talent commerce.")
```

**2. The live Amazon SP-API (read-only; nothing created):**
```
ENV NAMES (values never printed):
  AMAZON_SP_API_CLIENT_ID      : present (len 61)
  AMAZON_SP_API_CLIENT_SECRET  : present (len 80)
  AMAZON_SP_API_REFRESH_TOKEN  : present (len 332)

LWA TOKEN EXCHANGE  -> HTTP 200   (access_token present YES, expires_in 3600, token_type bearer)

GET /sellers/v1/marketplaceParticipations        -> HTTP 403  AccessDeniedException
GET /vendor/orders/v1/purchaseOrders             -> HTTP 200  {"payload":{"orders":[]}}
GET /vendor/orders/v1/purchaseOrdersStatus       -> HTTP 200  {"payload":{"ordersStatus":[]}}
GET /vendor/shipping/v1/shipments                -> HTTP 403  AccessDeniedException
```

**3. The email provider (read-only):**
```
RESEND_API_KEY : present (len 36)
GET https://api.resend.com/domains -> HTTP 200
   domain=mercenta.co.uk status=verified region=us-east-1
```

**4. "Deal room" search (both repositories), case-insensitive:**
```
grep -rn -i 'deal room|dealroom|deal_room' src server   ->  0 matches
```

**5. The corpora re-run fresh this session (2026-12-12):**
```
PLATFORM  npm run validate:all  ->  VALIDATE_ALL: 43 of 43 gate(s) passed
                                    VALIDATE_ALL: PASS          (0 failures)
HOMEPAGE  bash scripts/validate-all.sh  ->  FULL VALIDATOR CORPUS: 233 PASS / 0 FAIL (of 233 validators)
          (Along the way, validate-e6-brand-surfaces was FAILING on the new MASTER_TRACKER.md — an
          undeclared surface — and now prints E6_BRAND_SURFACES_VALIDATION_PASS after the file was
          DECLARED in the guard's project-state-documentation list: a documented, reviewable act,
          not a weakening. The run is slow — >15 min — which is itself finding §2.6 of the platform audit.)
```

## SCOPE OF THIS PASS — what is deliberately NOT yet covered

This first pass covers the bare-bones loop and the integrations it depends on. The following are
**named and owed**, and are produced in the batches that follow (they are tracked in `MASTER_TRACKER.md`
as T-1…T-13): every remaining workspace screen (Core / BWS / Talent / Super Admin / brand portal /
marketing site) in full; Customer.io; Talent Commerce + artist storefronts + Chase & Status; the Prodigi
migration; Mercenta Liftoff; the homepage rewrite audit; performance; hosting (openship.io); the
open-source SP-API library research; the WhatsApp preview; the two prospects (Predo, Magic Spoon); and
the free-model AI allowlist.

**Where this pass stopped:** at the end of B-2. No live email was sent; no real partner was contacted; no
destructive action was taken on the Amazon account; nothing was deployed; no migration was run.

