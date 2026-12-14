# LIBRARIES.md — THE ONE OWNER LIST OF APPROVED OPEN-SOURCE LIBRARIES

> **Rule:** .clinerules/11-open-source-first.md. **Only MIT, Apache-2.0, MIT-0 and BSD libraries may be
> listed, and every licence below was read from each package on its own registry page (its own manifest),
> never guessed.** scripts/validate-open-source-first.mjs reads the machine-readable block below and
> FAILS any new or changed file under a governed area that neither imports one of these libraries nor is
> recorded in BUILD-EXCEPTIONS.md.

## Why this file exists

The rule (2026-12-14): **the default is ADOPT** — find a maintained library and use it as the
implementation; write only the thin glue (branding, brand isolation, wiring to our own tables). This file
is the single place that says WHICH libraries are approved and under WHICH licence. A library is added
here only after its licence is checked at source.

## The approved libraries

| Library | Version | Licence (from its own page) | Used for |
|---|---|---|---|
| @sp-api-sdk/vendor-orders-api-v1 | 4.2.4 | **MIT** | Amazon Vendor Orders (1P) — the live read path (R54). |
| @sp-api-sdk/auth | 3.1.6 | **MIT** | LWA access-token handling for the SP-API SDK (R54). |
| @sp-api-sdk/vendor-shipments-api-v1 | 6.1.7 | **MIT** | Amazon Vendor Shipments (ASN) (R51c/R54). |
| @sp-api-sdk/vendor-invoices-api-v1 | latest | **MIT** | Amazon Vendor Invoices (R57). |
| @sp-api-sdk/vendor-transaction-status-api-v1 | latest | **MIT** | Amazon Vendor Transaction Status (R57). |
| @tanstack/react-table | 9.3.1 | **MIT** | Data tables (R51c/R55). |
| recharts | 3.11.3 | **MIT** | Charts — already installed (R55). |
| @react-email/components | 1.0.12 | **MIT** | Email templates (R4/EM-B2) — installed under R52. |
| @supabase/supabase-js | 2.x | **MIT** | Authentication, database, storage, functions (already installed). |

## The machine-readable owner block (the gate reads ONLY this block)

```json libraries
{
  "governedFrom": "818a496",
  "approved": [
    { "package": "@sp-api-sdk/vendor-orders-api-v1", "version": "4.2.4", "license": "MIT" },
    { "package": "@sp-api-sdk/auth", "version": "3.1.6", "license": "MIT" },
    { "package": "@sp-api-sdk/vendor-shipments-api-v1", "version": "6.1.7", "license": "MIT" },
    { "package": "@sp-api-sdk/vendor-invoices-api-v1", "version": "latest", "license": "MIT" },
    { "package": "@sp-api-sdk/vendor-transaction-status-api-v1", "version": "latest", "license": "MIT" },
    { "package": "@tanstack/react-table", "version": "9.3.1", "license": "MIT" },
    { "package": "recharts", "version": "3.11.3", "license": "MIT" },
    { "package": "@react-email/components", "version": "1.0.12", "license": "MIT" },
    { "package": "@supabase/supabase-js", "version": "2.x", "license": "MIT" }
  ]
}
```