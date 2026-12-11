# PLATFORM OVERVIEW — what Mercenta is, what each workspace does, and where the money goes

> **Who this is for.** An outside reader with no prior knowledge: the owner, an accountant, a lawyer, a
> carrier account manager or an investor. It is written to be read on its own, in one pass.
>
> **How it is written.** Every statement below is taken from the project's own records — named beside it —
> not from memory. Where the project does **not** record something, this document says so plainly rather
> than filling the gap.
>
> **The document that outranks this one.** `docs/MERCENTA_BUSINESS_MODEL.md` is the canonical statement of
> the business model; if this summary and that document ever disagree, **that document wins**.

---

## 1. What Mercenta is, in one paragraph

Mercenta Partners Ltd is the **proxy, distribution and operational layer between brands and the retail
channel**. **Mercenta operates the retail-channel account** (Amazon Vendor Central); a brand does not. An
order addressed to Mercenta is identified, routed to the correct brand, and the brand's
approve / amend / decline decision is an **instruction to Mercenta**, which then communicates the outcome
back to the channel. Everything the platform does — orders, documents, shipping, compliance, cases, money,
payments, disputes, audit — has that same shape, and every human intervention is attributed and audited.
*(Source: `docs/MERCENTA_BUSINESS_MODEL.md` §1.)*

```
retail channel  →  Mercenta  →  the correct brand
brand           →  Mercenta  →  retail channel
```

## 2. The workspaces — what each one is for

One application, several **operating channels**, each with its own audience. They share **one** layout (the
single workspace shell) so they cannot drift apart *(`src/components/layout/WorkspaceShell.tsx`, §STAGE 4;
guarded by `scripts/validate-workspace-shell.mjs`)*.

| Workspace | What it does | Who uses it |
|---|---|---|
| **Core (wholesale)** | The brand's own workspace: the orders and the decision waiting on each one, products and catalogue, compliance documents, consignments and their milestones, documents, returns, money and reports, settings. | A brand's own users (pinned to that brand only) |
| **BWS** | The **drinks vertical** — wine and spirits supply, where excise duty applies; its screens carry the retail-channel excise/WePrep efficiency and margin logic. *(The acronym's expansion is **not recorded anywhere** in the repository. The project's own labels are "BWS Drinks" and "BWS Spirits & Wine" — `src/next/screens/unified/UnifiedCommandCenter.tsx`, `MarketingStudioView.tsx`. This document therefore does not guess it.)* | The drinks partners in that vertical, and Mercenta operators |
| **Talent** | The **talent / agency commerce** channel: partner (agency) portals, the agencies and the people they represent, and the commercial routes for them. | Talent agencies and their partners, and Mercenta operators |
| **Admin / Super Admin (Founder)** | The operator console: purchase orders across brands, logistics control, compliance approvals, billing, contracts, helpdesk, returns, monitoring, brand intelligence, the Super Admin sub-tabs (integrations, commercial models, DHL accounts, AI keys and spend, footer badges) and the audit log. | Mercenta staff; the Super Admin holds the sensitive operations |
| **Unified command centre** | A single command view across the channels (the newer console surfaces under `src/next/screens/unified/`). | Super Admin |

**There is no carrier login.** A carrier never signs in to Mercenta; Mercenta operates its carrier accounts
by API from its own screens. *(Owner decision **T-2**; the 3PL carrier surface was removed 2026-09-23 and
`scripts/validate-conversion-gate.mjs` asserts its absence — `docs/ARCHITECTURE.md` §2.)*

## 3. How the money flows — the four parties

Money passes through four hands: **the retail channel**, **Mercenta**, **a carrier** and **HMRC**.

### 3.1 The retail channel → Mercenta → the brand

```
retail-channel PO → goods received → the channel pays MERCENTA → Mercenta matches it to the PO
→ gross amount → Mercenta commission → shipping economics → other agreed fees
→ VAT treatment → deductions / adjustments → NET BRAND PAYABLE → payout → reconciled → audited
```

- **The channel pays Mercenta**, never the brand directly. *(`MERCENTA_BUSINESS_MODEL.md` §8.)*
- **A purchase order's VALUE and a brand's PAYOUT are TWO DIFFERENT quantities, named separately
  everywhere.** The PO's value is what the goods are worth — `poValue` in code, `po_value` in the
  database, the ONE name, declared in `src/config/purchaseOrderValue.ts` (`PO_VALUE_FIELD_NAME`). The
  payout is what Mercenta actually pays the brand: the PO's value **less** the deductions the
  commercial relationship allows (carrier/freight borne by the brand, payment fees, other agreed fees,
  the agreed commission or retention, and any deductions or chargebacks). The relationship is declared
  once in the numbers register (`numbers-register.json` → `relationships` → `poValue.vs.partnerPayout`),
  and the homepage gate `scripts/validate-po-value-migration.mjs` FAILS if either quantity is ever
  stated as the other — or if a retired alias of the PO value is used as an identifier again.
- **There are exactly two commercial models**, chosen at onboarding and stored per brand:
  - **Model A — commission / agent-style.** Mercenta keeps an agreed commission; the rest is the brand's
    economic amount. *Worked illustration: £10,000 PO at 20% ⇒ £2,000 Mercenta commission, £8,000 brand
    amount.*
  - **Model B — buy / resell / distribution.** Mercenta buys the goods from the brand and resells them.
    *Worked illustration: £10,000 channel revenue − £7,500 acquisition = £2,500 gross spread; every extra
    cost is then shown separately to reach a net Mercenta margin.*
- **The demo runs Brand A on Model A and Brand B on Model B.** Only a Super Admin may change a brand's
  model; a change needs an actor **and a reason** and writes an audit record; an unknown model is refused,
  never defaulted. *(Owners `src/config/commercialModel.ts`, `src/lib/finance/commercialModel.ts`.)*
- **The commercial documents are internal** between Mercenta and the brand, and are **separate** from the
  regulatory/compliance documents a product needs. Changing the model must never change or bypass
  compliance.
- **Payouts.** **Payoneer is the default rail; Wise is secondary.** **Xero is the accounting layer, not a
  bank.** Stripe bills the flat monthly subscription **only** and is refused as a payout rail, as is Xero.
  **No payout leaves Mercenta without explicit human approval**; a settled payout is never downgraded; a
  payout that looks wrong is blocked as `requires_review`, never paid. *(Owner decision **T-1**; owners
  `src/config/payouts.ts`, `src/lib/billing/payouts.ts`.)*
- **Deductions / chargebacks.** The channel's financial events enter Mercenta, the correct brand is
  identified, and **only an operator can resolve a dispute** — a brand can never award itself an outcome.
  *(`MERCENTA_BUSINESS_MODEL.md` §7.)*
- **Two linkable identities, never collapsed:** the external **retail-channel PO** (issued to Mercenta)
  and the **Mercenta → brand commercial PO/order** (issued per that brand's model).

### 3.2 The carrier → Mercenta → the brand

**The core rule: the CARRIER BILLS MERCENTA, and MERCENTA BILLS THE BRAND.**

| Step | What happens | Who sees it |
|---|---|---|
| The carrier carries the goods | **DHL** international; **Palletline** UK domestic — and per owner decision **D1** (2026-12-10) **Palletline is dormant for now and DHL covers the UK-domestic lane** | — |
| The carrier invoices Mercenta | the carrier's **invoice cost** is recorded and is **never overwritten** by what the brand pays | Mercenta staff only |
| Mercenta prices the movement | carrier list rate → negotiated discount → **actual carrier cost** → the declared **Freight Rate** → VAT where applicable → Mercenta's shipping margin | Mercenta staff |
| Mercenta bills the brand | the brand pays **Mercenta's final Freight Rate**, under a **Mercenta billing reference** | the brand |

- **The brand sees:** which carrier is moving its goods, the service name, the tracking number and the
  waybill — it is the brand's own shipment and it needs them.
- **The brand must NEVER see:** Mercenta's carrier **account numbers and billing group**, the **raw carrier
  cost**, negotiated rates or discounts, the **commission percentage or margin**, **EasyPost** and its
  identifiers, or any **carrier credit terms** (such as "DHL Express Credit Account" or Net-30). *(Owner's
  correction, 2026-12-12, recorded verbatim in the platform's `PROJECT_STATUS.md`; it supersedes the earlier
  "never name the carrier at all" reading.)*
- There is **no universal mark-up rule** (no "90%" rule). List rate, negotiated discount, actual cost,
  brand charge, VAT, fees, handling and surcharge are all configurable, and the freight rate has **one**
  owner — **default 15%, labelled the Freight Rate** (owner decision **D2**, 2026-12-10).
- **Shipping is PO-gated: no valid purchase order, no shipment.** A brand can never ship against another
  brand's order, and a carrier Mercenta is not wired for is refused with the reason named.

### 3.3 HMRC — duty and VAT

- **Mercenta is the Importer of Record under DDP** (owner decision **D3**, 2026-12-10): Mercenta is legally
  the importer, pays the duty, and **recovers the duty from the brand**.
- **The accounting engine is the system of record**, and every figure must carry its **basis** (HS code,
  duty rate, customs value, origin or preference claim) and its **source**. It must choose the **lowest
  lawful** amount, and must **flag an uncertain classification or value for review** rather than silently
  choosing.
- **Production filing to HMRC stays GATED OFF** until it is deliberately switched on (owner decision D3).
- **VAT is configuration, never a conclusion.** `src/config/vat.ts` is the **one** VAT-posture owner and
  ships `PRODUCTION_VAT_TREATMENT_CONFIGURED = false`, so **no production tax figure is computed** until
  the business takes that decision — every record says `configuration_required`. The **demo** uses the
  standard UK rate (**20%**) as a **labelled illustration** (`DEMO_VAT_ILLUSTRATION`) so the arithmetic is
  visible; it is never presented as a production tax determination. *(Also `MERCENTA_BUSINESS_MODEL.md`
  §8.1/§8.2.)*
- HMRC's Making Tax Digital VAT credentials are recorded as **present** (names only; values are never
  written down) in the platform's environment file, alongside Xero, Resend and Amazon SP-API.

## 4. Who sees what

| | A brand's own users | Mercenta staff | Super Admin |
|---|---|---|---|
| Its own orders, shipments, documents, money | **yes** | yes (operationally) | yes |
| **Another brand's** orders, shipments, money, contacts | **never** — the read returns nothing at all, so it cannot even confirm the other brand exists | only where their RBAC role allows | yes |
| Which carrier and service move its goods; waybill; tracking number | **yes** | yes | yes |
| The carrier's **account numbers, billing group, raw cost, negotiated discount, credit terms** | **never** | staff-guarded surface only | yes |
| The **commission percentage, mark-up or margin** | **never** | staff-guarded only | yes |
| The brand's **final Freight Rate** and Mercenta billing reference | **yes** | yes | yes |
| EasyPost and its identifiers | **never** | staff only | yes |
| Changing a brand's commercial model (Model A / Model B) | **never** — read-only view of its own relationship | **never** | **only the Super Admin**, with actor + reason + audit |
| The audit log | its own record where shown | per role | yes |
| Approving a payout | **never** | **never** | yes — and no payout leaves without it |

**Two rules sit behind that table**, and both are tested: **tenant isolation** (a brand is pinned to its own
tenant and a cross-tenant read returns empty, never a partial answer) and **fail-closed permissions** (a
sensitive operation is refused by default; an unknown state is never treated as permission).

## 5. Demo and live never mix

**The address decides the data mode** (owner decision, 2026-12-06 — owner file `src/config/activeHost.ts`):

| Address | What it is | What it shows |
|---|---|---|
| `mercenta.co.uk` and `www` | the **public marketing site** | the public pages only; no customer data |
| `demo.mercenta.co.uk` | the platform's **demonstration copy** | the platform's **own sample data** |
| `app.mercenta.co.uk` | the **live platform** | **live data only** — it starts empty; no sample data is served |

- **Supabase is the platform's single back end.** There is **no VPS and no second server**, and any
  server-side secret lives in a Supabase Function — never in the browser bundle.
- **The demo's sample data is the single source of truth for the demo** and is seeded only in demo mode;
  live returns empty. A gate on each side checks it.
- The platform's own sign-in is **gated**: until the platform is genuinely ready, the public site's
  Login / Explore / Request-access controls are inert on the live domain, and the platform is **not**
  deployed to `app.mercenta.co.uk`.

## 6. Simulation first, credentials later — and what is not live yet

- **The whole platform works end to end with no live credentials at all.** Every external provider has a
  **simulated** client and a **real** client behind the *same* interface; swapping mock → real is entering a
  credential, not a code change. *(Owner file pattern: `src/lib/<provider>/{client,mockClient,index}.ts`.)*
- **A provider is simulated only when its mode positively resolves `simulation`.** Every other state —
  unknown, not registered, disabled, configuring, available, degraded, error — **fails closed** and is never
  presented as live. *(Owner: `src/integrations/types.ts` → `isProviderSimulationSafe`.)*
- **No simulated action claims a live outcome**, and simulation makes **zero** network calls; every
  simulated identifier is unmistakably fake (`MOCK-DHL-…`, `SIM-DOC-VERIFY-…`).
- **The honest current state of the external integrations** (as recorded in the two repos'
  `PROJECT_STATUS.md`, and as of the dates there):

| Integration | Recorded state |
|---|---|
| Amazon **SP-API** | credentials **present**; the catalogue/PO paths run mock-first until the retail-channel account is enabled for them |
| **DHL** | credentials present; **quoting works against the sandbox**; **real booking is BLOCKED by DHL** — account 238152931 is refused with error **8008** (Cash-or-Free-of-Charge), so real booking waits on DHL (via Kieran) |
| **Palletline** | code and card **kept**, currently **dormant** (owner decision D1); the carrier has not responded |
| **FedEx** | **pending** — wiring in place, greyed out, and it activates by itself once a key is entered |
| **EasyPost** | **mock-first, TEST environment only**, key from the Vault, never exposed to the browser (owner decision D4) |
| **Xero** | credentials present; the accounting layer — not a bank |
| **Payoneer / Wise** | payout rails by owner decision **T-1**; no payout leaves without human approval |
| **HMRC** | MTD VAT credentials present; **production filing gated off** |
| **Companies House**, **e-signature**, **social**, **AI providers** | registered providers; unconfigured ones are labelled truthfully and never presented as live |

## 7. Where the single owners live

| The fact | The one owner |
|---|---|
| The business model itself | `docs/MERCENTA_BUSINESS_MODEL.md` (canonical) |
| Which address shows which data | `src/config/activeHost.ts` |
| The two commercial models and their arithmetic | `src/config/commercialModel.ts`, `src/lib/finance/commercialModel.ts` |
| Carrier state (active / dormant / pending) | `src/config/carrierPolicy.ts` |
| Mercenta's DHL account structure | `src/config/dhlAccounts.ts` |
| The shipping commercial numbers (incl. the Freight Rate) | `src/config/shippingCommercial.ts` |
| The shipping arithmetic and the accounting bridge | `src/lib/shipping/shippingCommercials.ts`, `src/lib/finance/shippingAccountingBridge.ts` |
| The VAT posture | `src/config/vat.ts` |
| The payout rails | `src/config/payouts.ts` |
| Company identity (name, number, VAT, EORI, address) | `src/config/company.ts` |
| The vendor codes and their Vendor Central categories | `src/config/amazonVendorCodes.ts` |
| Every business number, with its reason | `numbers-register.json` (and the generated `docs/NUMBERS_REGISTER.md`) |
| What is actually built, right now | each repo's `PROJECT_STATUS.md` |

## 8. Honest limits of this document

1. **The expansion of the acronym "BWS" is not recorded anywhere in the repository.** The project's own
   labels are "BWS Drinks" and "BWS Spirits & Wine". It is described here as the drinks vertical, which is
   what the code shows; the letters themselves are not guessed.
2. **This is a summary, and a summary cannot be more current than its sources.** The live state of what is
   built is each repo's `PROJECT_STATUS.md`; this document is corrected whenever that state changes
   (`13. RULE MAINTENANCE`).
3. **No commercial figure in this document is a production determination.** The Freight Rate, the demo
   commercial illustrations and the 20% VAT illustration are **declared, labelled figures**; the production
   VAT treatment and the HMRC filing are deliberately **not** switched on.
