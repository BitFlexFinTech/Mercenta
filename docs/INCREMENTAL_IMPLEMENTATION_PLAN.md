# INCREMENTAL IMPLEMENTATION PLAN — the bare-bones loop first, everything else after

> **For an outside reader.** Plain words; every term explained on first use. This is a **plan**; nothing
> is built until a milestone is approved.
> **The goal (the owner's words):** a brand can **apply and be approved → receive its activation email →
> log in and out on the live app → have its data kept → message Mercenta and use the deal room → see its
> own Amazon purchase orders → accept a PO → create a shipment and ship into Amazon → upload SKUs and
> images.** Nothing else starts until this loop works.

## How every milestone is delivered (the same gate each time)

```
IMPLEMENT → TEST in demo → OWNER APPROVAL → DEPLOY to app.mercenta.co.uk (restricted)
→ VERIFY there → RECORD a rollback plan → next milestone
```
Rules that apply to every milestone: **one deploy at a time**; **test accounts and a safe inbox only**;
**no real partner emails**; **demo and live never mix**; **secrets never printed**; **brands never see the
back office** (carrier account numbers, raw cost, commission, EasyPost, credit terms).

## The milestones

| # | Milestone | Depends on | Complexity | Acceptance criteria (what must be true) |
|---|---|---|---|---|
| **M1** | **Brand application and persistence** — submit the form; store it durably; the owner can see it | none | Medium | a real submission lands in the database and survives a reload; the owner sees it in the admin panel; a duplicate is refused; the form validates |
| **M2** | **Admin review and approval** — approve / reject / ask for more information, with who-did-what recorded | M1 | Medium | each decision changes the record's state and writes an audit row naming the actor; a double-approval is prevented |
| **M3** | **Account creation, activation and all emails** — create the brand's account and email it a way in | M2 | Medium-High | a real email arrives in a **safe inbox** with a working link; the link works on the **right address**; the link expires; a duplicate send is prevented. **This milestone must also fix the email mismatch** (the deployed sender supports Postmark/SendGrid while the credential is Resend) |
| **M4** | **Brand login/logout, profile, uploads, messaging and the deal room** — plus the tenant tests | M3 | High | the brand logs in and out on the live app; its data persists; it uploads a SKU and an image; it and Mercenta exchange messages; **the deal room is built** (it does not exist today); the adversarial tenant tests pass (needs test logins) |
| **M5** | **Amazon POs, acceptance, shipping and analytics** | M4 | High | the brand sees **its own** POs; it accepts one; a shipment is created (EasyPost test + DHL quotes); an ASN is recorded; basic analytics render. **This milestone must first WIRE THE LIVE SP-API credential into the read path** — today the read is seeded (see the truth report) |

**Complexity key:** Medium = days; Medium-High = 1–2 weeks; High = 2–4 weeks (estimates, **ASSUMPTION**).

**M5 risk (the big one):** the live Amazon account currently holds **zero purchase orders** (measured).
So M5 must prove the plumbing works, and a brand cannot "see its own POs" until orders exist — which is
an **Amazon-side** matter, not a build item. The honest acceptance test for M5 is: *when the account has
an order, the brand sees it*; prove that with a test record first.

## After M5 (the rest, in order) — every Step-1 item appears here

1. **Accounting engine completion** — the remaining PO-total display fields; the second store (a product
   decision); finish the reconciliation.
2. **The rest of the Shipping Portal** — DHL real booking (when Kieran fixes account `238152931`),
   EasyPost end-to-end, Amazon Freight AF-1 and AF-2, the four EasyPost verifications.
3. **Xero and HMRC filing preparation** — the Xero callback handler and platform-level fix; HMRC filing
   preparation (production filing stays gated off until the owner decides).
4. **Performance fixes** — lazy-load the workspace shells; add cache headers; add a CDN. (See
   `PERFORMANCE_FINDINGS.md`.)
5. **Hosting decision** — keep Namecheap; the recommendation is **stay + add a CDN** (see
   `HOSTING_ASSESSMENT.md`). Revisit openship only if Mercenta wants a real server.
6. **Amazon logos on the marketing homepage** — **DONE** (STEP A).
7. **Talent Commerce and Chase & Status** — audit, then plan (T-2).
8. **Prodigi migration** (replace Printful) — audit, then plan (T-3).
9. **Mercenta Liftoff** — audit, conflicting figures for the owner's decision (T-4).
10. **Free-model AI build** — as if live, free models only, one Super-Admin-editable owner, gated (T-11).
11. **Customer.io** — only if the owner approves (T-1).
12. **Homepage rewrite** — **last**; audit + plan only (T-5).
13. **Cross-cutting, still owed:** the open-source adoption decision (B-5), the WhatsApp preview (T-9),
    the two prospects Predo and Magic Spoon (T-10), the two failing-validator class and the slow homepage
    close-out (`EXISTING_PLATFORM_AUDIT.md` §2.6), and the demo/live `mode` fix
    (`TENANT_SECURITY_AUDIT.md` §1.2).

## The first milestone proposal (for the owner's approval)

**Start with M4's missing pieces? No — start where the value is:** the loop is **untested end to end**,
and two of its steps (**deal room**, **activation email**) **do not exist**. So the honest first
milestone is **M1 + M2 together** (apply → approve), because they are the front of the chain, they need
no Amazon and no carrier, and they can be proven in **demo** without any risk to live data.

**What is needed to begin:** approval of this plan, and **test-account logins** for `demo` (one brand)
so the loop can be driven for real in a browser.
