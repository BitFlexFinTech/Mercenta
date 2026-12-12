# EMAIL AUDIT AND PLAN — what email exists today, and what the brand journey needs

> **For an outside reader.** Plain words; every technical term explained on first use. Written
> 2026-12-12. This document is the owner's **EM-1 (audit)**, **EM-2 (the proposed set)** and
> **EM-4 (the tooling decision)**. It is **report-only: NOTHING here is wired to a trigger and no
> email was sent.** The owner approves the previews before any trigger is connected.

---

## PART 1 (EM-1) — WHAT EMAIL EXISTS TODAY

### 1.1 The short answer

There are **four separate pieces of email code**, they name **three different providers**, and **only
one of them can actually send** — and **nothing in the app calls it**. So today the platform has **no
working email path from the screens a person uses**.

### 1.2 The four seams, measured

| # | File (platform repo) | Provider it names | Can it send today? | Who calls it |
|---|---|---|---|---|
| 1 | `server/mailSend.ts` (93 lines) | **Resend** — reads `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_REPLY_TO_EMAIL` | **YES** (the only working path) | **NOBODY** — `sendTransactionalEmail()` has **zero callers** |
| 2 | `src/lib/mail/mail.ts` (108 lines) | comments say *"Postmark / SendGrid"*; the connection provider is `'postmark' \| 'sendgrid'` | No — mock unless a "verified connection with a secret reference" exists, which **no screen sets** | `ApplicationsPanel.tsx`, `SuperAdminScreen.tsx` |
| 3 | `src/lib/messaging/email.ts` (86 lines) | comments say *"Postmark or SendGrid"* | No — mock/sandbox | `components/shared/BrandComm.tsx` |
| 4 | `supabase/functions/send-email/index.ts` (201 lines) | **`ALLOWED_PROVIDERS = ['postmark','sendgrid']`** — **no Resend at all** | It is deployed, but only reachable with a secret reference nothing provides | — |

**This is the "email mismatch" the plan recorded**, and it is worse than recorded: the one path that
works (Resend, server-side) is **dead code**, and the paths the screens use point at **providers that
are not the configured credential**.

### 1.3 The copy that exists (the ONE owner)

`src/lib/mail/templates.ts` — *"THE ONE OWNER OF TRANSACTIONAL EMAIL TEMPLATES"*, plain text only,
guarded by `scripts/validate-email-templates.mjs`. Four templates:

| Template | Subject | Body (verbatim, shortened) |
|---|---|---|
| `welcomeEmailTemplate(contactName)` | *Welcome to Mercenta Partners* | `Hi {name},\n\nYour brand account is ready. Log in at: https://mercenta.co.uk` |
| `applicationApprovedTemplate(companyName)` | *Your Mercenta Partners application has been approved* | `Dear {brand},\n\nYour application has been approved! Log in at: https://mercenta.co.uk` |
| `applicationRejectedTemplate(companyName)` | *Update on your Mercenta Partners application* | `Dear {brand},\n\nThank you for your interest. We're not able to onboard your brand at this time.` |
| `applicationInfoRequestedTemplate(companyName, notes)` | *Additional information required* | `Dear {brand},\n\nWe need: {notes}` |

**There is no HTML anywhere** — a search for an HTML body in the mail code returns nothing. No design,
no colour, no logo, no button, no footer, no unsubscribe, no plain-text alternative, no tracking.

### 1.4 Where email is triggered today (all admin-side)

| Where | What it sends | Recipient actually used |
|---|---|---|
| `src/components/admin/ApplicationsPanel.tsx:75` | the welcome email (manual brand creation) | the **real** address the admin typed ✔ |
| `src/components/admin/ApplicationsPanel.tsx:139-147` | approved / rejected / more-info | **`{company-name}@example.com`** — a **made-up address** ✘ |
| `src/next/screens/admin/SuperAdminScreen.tsx:571-585` | approved / rejected / more-info | **`{company-name}@example.com`** ✘ |
| `src/next/screens/admin/SuperAdminScreen.tsx:623` | the welcome email (manual creation) | the **real** address ✔ |
| `src/lib/commerce/poAcknowledgementNotifications.ts:238` | a PO acknowledgement | (not audited in depth here) |
| `src/lib/founder/partnerOutreach.ts:118` | founder outreach drafts | (founder-facing; never to real prospects in demo) |

### 1.5 THE DEFECTS THIS AUDIT FOUND (each needs a disposition)

| # | Defect | Why it matters |
|---|---|---|
| **D1** | **The decision emails go to a made-up address.** Approve / reject / more-info are sent to `{companyName}@example.com` — `example.com` is a reserved domain that can never receive mail. The applicant's **real** address is already on the record (`src/data/applicationStore.ts:236` — `email: string`). | A brand that is approved is **never told**; the message is thrown away. |
| **D2** | **The links point at the wrong place.** Both "log in" links go to `https://mercenta.co.uk` — the **public marketing site** — not the platform (`https://app.mercenta.co.uk`, or the demo host). | "Log in at mercenta.co.uk" cannot log anyone in. |
| **D3** | **Three providers, one working, none called.** The screens' path names Postmark/SendGrid; the deployed function supports only Postmark/SendGrid; the configured credential is Resend; and the Resend sender has no caller. | Email cannot work from the app at all. |
| **D4** | **No HTML, no design, no footer, no plain-text pair, no unsubscribe, no tracking policy.** | The emails look like plain notes and carry no legal footer. |
| **D5** | **No send log and no duplicate prevention** in the screens' path (the deployed function has an optional idempotency key that nothing uses). | A retry can double-send; nothing records what was sent. |
| **D6** | **Two of the six required emails do not exist at all:** *application received* (to the brand) and *new application notice* (to Mercenta). | A brand gets no acknowledgement; the admin is never told an application arrived. |
| **D7** | **No activation email and no password reset from our side.** `docs/PLATFORM_TRUTH_REPORT.md` records *"There is no activation email"*; Supabase Auth's own emails are managed in the Supabase dashboard and are not in the repository. | A new brand is not shown how to start. |
| **D8** | **The audit found no demo safety allowlist.** Nothing stops a demo action emailing a real address. | The owner's rule: in demo, send only to the allowlist. |

**NOTHING WAS FIXED IN THIS PASS — this is the audit.** Each defect is fixed in the build batches
(EM-3/EM-5), each with a gate.

---

## PART 2 (EM-2) — THE PROPOSED SET

**Copy rules applied to every email below:** plain English, written to the brand's contact by name,
**no developer notes, no internal process detail, no mention of tools or providers**. Every link is
built from the ONE host owner (`src/config/activeHost.ts → resolvePlatformOrigin()`), so a demo email
links to the demo and an app email links to the app — never the other way round. Every email has an
HTML version and a plain-text version.

### E1 · Application received — to the brand

| | |
|---|---|
| **Trigger** | a partner application is submitted on the public site and the row is **really recorded** |
| **Recipient** | the applicant — **the real address on the application** |
| **Sender** | **our own sender (Resend)** |
| **Subject** | `We've received your application — Mercenta Partners` |
| **Body** | Hi {contactName},\n\nThank you for applying to work with Mercenta Partners.\n\nWe have your application for {companyName} and our team is reviewing it. We will come back to you within two working days.\n\nIf anything changes in the meantime, just reply to this email.\n\n— Mercenta Partners |
| **CTA** | *Reply to this email* (a reply address, not a button) |

### E2 · New application notice — to Mercenta

| | |
|---|---|
| **Trigger** | the same submission |
| **Recipient** | the Mercenta team's own inbox (one internal address, taken from the company details owner) |
| **Sender** | **our own sender (Resend)** |
| **Subject** | `New partner application: {companyName}` |
| **Body** | A new application has arrived.\n\nCompany: {companyName}\nContact: {contactName}\nEmail: {email}\nCountry: {country}\nCategory: {category}\nReceived: {date}\n\nOpen the platform to review it. |
| **CTA** | *Review it in the platform* → the applications screen on the **current environment's** platform address |

### E3 · Approved — welcome and activation

| | |
|---|---|
| **Trigger** | an admin **approves** the application |
| **Recipient** | the applicant — **the real address on the application** |
| **Sender** | **Supabase Auth** (an invite / recovery link) **with our template** — see EM-4b |
| **Subject** | `You're approved — welcome to Mercenta Partners` |
| **Body** | Hi {contactName},\n\nGood news — {companyName} has been approved.\n\nTo get started, set your password using the button below. For your security the link expires in 24 hours.\n\nOnce you're in, the platform will walk you through your onboarding step by step. If the link has expired, you can ask for a new one from the sign-in screen.\n\nWelcome aboard.\n\n— Mercenta Partners |
| **CTA** | *Set your password* → the platform's activation link, **environment-correct and expiring** |

### E4 · Password reset

| | |
|---|---|
| **Trigger** | the person chooses *Forgot password* on the sign-in screen |
| **Recipient** | the account's own email address |
| **Sender** | **Supabase Auth** (the reset link must be minted by the sign-in system) |
| **Subject** | `Reset your Mercenta Partners password` |
| **Body** | Hi {name},\n\nWe received a request to reset your Mercenta Partners password.\n\nUse the button below to choose a new one. For your security the link expires in 1 hour.\n\nIf you didn't ask for this, you can ignore this email — your password will not change.\n\n— Mercenta Partners |
| **CTA** | *Choose a new password* → the platform's reset link, **environment-correct and expiring** |

### E5 · More information needed

| | |
|---|---|
| **Trigger** | an admin asks for more information |
| **Recipient** | the applicant — **the real address on the application** |
| **Sender** | **our own sender (Resend)** |
| **Subject** | `A quick question about your Mercenta Partners application` |
| **Body** | Hi {contactName},\n\nThank you for your application for {companyName}.\n\nBefore we can take it further we need one thing:\n\n{what we need}\n\nJust reply to this email and we'll pick it up from there.\n\n— Mercenta Partners |
| **CTA** | *Reply to this email* |

### E6 · Not taken forward

| | |
|---|---|
| **Trigger** | an admin declines the application |
| **Recipient** | the applicant — **the real address on the application** |
| **Sender** | **our own sender (Resend)** |
| **Subject** | `Your Mercenta Partners application` |
| **Body** | Hi {contactName},\n\nThank you for taking the time to apply for {companyName}.\n\nWe're not able to take this forward at the moment — our approved categories and capacity are limited, and this isn't a reflection of your business.\n\nWe'd be glad to hear from you again in future.\n\n— Mercenta Partners |
| **CTA** | none (a reply is welcome but not asked for) |

### The later set (recorded, not built yet)

| # | Email | Trigger | Recipient | Sender |
|---|---|---|---|---|
| **E7** | New purchase order available | a PO is routed to the brand | the brand's users | our own |
| **E8** | Purchase order accepted | the brand accepts a PO | the brand + Mercenta | our own |
| **E9** | Shipment booked | a shipment is booked and a label issued | the brand | our own |
| **E10** | New deal-room message | a message is posted in the deal room | the other side | our own |

---

## PART 3 (EM-3) — THE DESIGN (one layout, one owner)

| Requirement | How it is met |
|---|---|
| **One shared layout** | ONE layout component every email renders through — header (Mercenta wordmark), content, footer. No email has its own layout. |
| **Colours** | **Mercenta black, signal orange, white** — read from the project's ONE design-token owner at build time and written **inline** into the HTML (email clients strip stylesheets). No colour is typed into a template by hand. |
| **Mobile friendly** | a single column; body text ≥16px; one full-width button per email; no fixed widths; tested at 390 and 1440 wide. |
| **Plain-text version** | generated from the SAME content as the HTML, so the two cannot drift. Both are sent (`text` + `html`). |
| **Legal footer** | company **name, registered number and address**, taken from the ONE company-details owner (`src/config/company.ts`) — never retyped in a template — plus an **unsubscribe** line and the reason the email was sent. |
| **No external tracking** | no pixels, no third-party scripts. Only what is needed to know a send succeeded (the provider's own message id). |
| **One owner for the templates** | the existing owner, `src/lib/mail/templates.ts`, is EXTENDED (not duplicated) so the current gate `validate-email-templates.mjs` keeps its force. |

## PART 4 (EM-4) — THE TOOLING DECISION (verified from official sources, 2026-12-12)

### EM-4a · React Email — **FITS. Recommend ADOPT.**

Read from its own repository (`github.com/resend/react-email`):

- **Licence: MIT** (the repository states *"Brought to you by Resend, MIT License"* and *"MIT license"*).
- **Maintained by Resend** — the email provider we already use — and actively maintained: **20,106 stars**, **2,706 commits**, 1,106 forks.
- It is a set of components for building emails in **React and TypeScript**, and it *"takes care of inconsistencies between Gmail, Outlook, and other email clients"* and supports **dark mode**; components are tested against **Gmail, Apple Mail, Outlook, Yahoo! Mail, HEY and Superhuman**.
- It converts a template to **HTML and plain text** (the plain-text version the owner requires comes from the same source).
- It works with **any** provider — Resend first, and also Nodemailer, SendGrid, Mailgun, Postmark, AWS SES and others — so it does not lock us to one sender.
- **Stack fit:** the platform is React + TypeScript built with Vite — exactly what React Email targets. **Fit confirmed.**

### EM-4b · Can Supabase Auth's own emails go through Resend with our templates? — **YES**

Read from Supabase's own guide, *"Send emails with custom SMTP"* (updated 2026-12-08):

- Supabase Auth sends **confirm sign-up, passwordless/one-time links, invitations, social sign-in confirmation** — and the guide states that for these *"you will need to set up a custom SMTP server to handle the delivery of messages to your users"*. **Resend provides SMTP**, so this is the route.
- The **email templates are customisable** (Supabase's Email Templates settings).
- Supabase also provides a **Send Email Auth Hook** for full control, and its own documentation lists exactly our case as a reason to use it: *"You want to use React or a different email templating engine."* **That is the mechanism for "our template through Supabase Auth".**
- **Caveats recorded, not glossed:** the built-in SMTP is for testing only and is rate-limited — production **must** use custom SMTP; keep emojis and images low; **avoid putting user-supplied data (names, emails) into auth messages, or sanitise it**; and the sending domain must be verified (it is — `mercenta.co.uk` is verified).

### EM-4c · The decision

**Adopt React Email (MIT) for the design, keep Resend as the sender, and route Supabase Auth's own emails (activation, password reset) through Resend** — either by custom SMTP or by the Send Email Auth Hook, so our ONE layout is used there too. **One template owner, one layout, one company-details source, two senders (Resend direct for our emails; Supabase Auth for the ones that must mint a secure link).**

---

## PART 5 (EM-5) — THE SAFETY RULES (each becomes a gate)

| Rule | How it is enforced |
|---|---|
| **In demo, send ONLY to the allowlist** | ONE allowlist owner (the owner's safe addresses: `mercentapartners@gmail.com` and test inboxes). **A gate, proved able to fail, that FAILS if any send path can reach a non-allowlisted recipient while the mode is `demo`.** |
| **Never to real brands or prospects in demo** | the allowlist above is the only recipient source in demo; the send refuses with a stated reason otherwise. |
| **Links point to the correct environment** | every link is built from the ONE host owner (`resolvePlatformOrigin()`), so demo links to demo and app links to app — **never** the other way round. A gate fails if a template hardcodes a hostname. |
| **Expiry on activation and reset links** | the links are Supabase Auth's own (24 hours for activation, 1 hour for reset), so expiry is the sign-in system's, not ours to get wrong. |
| **Log every send** | one record per send (who, what template, which address, which environment, the outcome, the provider's id). |
| **Prevent duplicate sends** | one idempotency key per event, so a retry cannot double-send (the deployed function already accepts a key; nothing uses it — that changes). |
| **Handle failures** | a failed send is recorded and surfaced; it is **never** reported as delivered. |

## PART 6 (EM-6) — THE PREVIEWS, AND THE APPROVAL GATE

- Every email's **rendered HTML is saved into `docs/`** and **shown in the report**, together with its
  plain-text version, before any trigger is connected.
- **No trigger is wired until the owner approves the previews.** This is the owner's explicit gate.

---

## WHAT THIS PASS DID **NOT** DO — stated plainly

- **EM-1 (audit): DONE** — the four seams, the copy, the triggers, and **eight defects (D1–D8)** are
  recorded above.
- **EM-2 (the set): DONE** — the six required emails (E1–E6) with trigger, recipient, subject, body,
  CTA and sender, plus the four later ones (E7–E10).
- **EM-3 (the design): SPECIFIED, NOT BUILT** — the layout, colours, mobile rules, plain-text pairing,
  footer and tracking policy are described; **no template file exists yet**.
- **EM-4 (tooling): SUPERSEDED 2026-12-12 (owner instruction) — "NO NEW PACKAGES".** The layout is built as
  **plain HTML and text from code**, ONE owner, the company details coming from the company owner;
  **Mercenta black, signal orange and white**; mobile friendly. **React Email is NOT used**, and nothing is
  installed. Sending stays **Resend**. The superseded line is kept verbatim so it cannot be re-quoted as
  current: *"React Email (MIT) fits; Supabase Auth can send through Resend with our template."*
- **EM-5 (the safety gate): SPECIFIED, NOT BUILT.**
- **EM-6 (previews): NOT PRODUCED** — no rendered HTML exists yet, so there is nothing to approve.
- **NO email was sent. NO trigger is wired. The eight defects D1–D8 remain OPEN.**

## THE BUILD BATCHES (for the next session, in order)

| Batch | What it does | Gate |
|---|---|---|
| **EM-B1** | Fix **D1/D2/D3** at source: send the decision emails to the **real** address; build every link from the ONE host owner; make ONE send path (Resend) and retire the Postmark/SendGrid naming | a gate that fails if a template hardcodes a hostname or a call site fabricates a recipient |
| **EM-B2** | Build **EM-3**: the ONE layout + the six templates as **plain HTML and text from code** (§REPOINTED 2026-12-12 — the owner's instruction is **NO NEW PACKAGES**, so **React Email is NOT used**), footer from the company owner | the existing `validate-email-templates.mjs`, extended |
| **EM-B3** | Build **EM-5**: the demo allowlist + environment-correct links + expiry + send log + duplicate prevention + failure handling | **a new gate, proved able to fail** |
| **EM-B4** | Build **EM-6**: render every email's HTML into `docs/` and show it — then **STOP for the owner's approval** before wiring triggers | the previews themselves |





