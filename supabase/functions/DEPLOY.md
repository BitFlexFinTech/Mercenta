# EDGE FUNCTION DEPLOY COMMANDS

EVERY `platform-*` function authenticates the caller **ITSELF**: it verifies the platform's own
HMAC session token (`_shared/sessionAuth.ts`) and checks the tier. Supabase's gateway JWT check
would reject that custom token **before the code runs**, so each MUST be deployed with
`--no-verify-jwt`:

    supabase functions deploy <name> --no-verify-jwt

## The defect this prevents (§STAGE 2, 2026-12-07)

Two functions were deployed WITHOUT the flag. They answered
`{"code":"UNAUTHORIZED_INVALID_JWT_FORMAT","message":"Invalid JWT"}` for EVERY real session — the
gateway's reply, not the function's — so the Super Admin AI panel and the new submissions panel
rendered **EMPTY** on the deployed site while every source-level check passed. It was found ONLY by
the mandatory deployed click-through, and it was reproduced twice before being fixed by adding the
flag.

`scripts/validate-platform-function-deploys.mjs` FAILS if a `platform-*` function folder is not
named below, so a new function cannot be added without declaring its deploy command.

## The functions (one line each — a new one MUST be added here in the same change)

- `platform-admin-campaigns` — `supabase functions deploy platform-admin-campaigns --no-verify-jwt`
- `platform-admin-accounts` — `supabase functions deploy platform-admin-accounts --no-verify-jwt`
- `platform-ai-features` — `supabase functions deploy platform-ai-features --no-verify-jwt`
- `platform-amazon-provider` — `supabase functions deploy platform-amazon-provider --no-verify-jwt`
- `platform-catalog-feed` — `supabase functions deploy platform-catalog-feed --no-verify-jwt`
- `platform-admin-cases` — `supabase functions deploy platform-admin-cases --no-verify-jwt`
- `platform-admin-commercial-settings` — `supabase functions deploy platform-admin-commercial-settings --no-verify-jwt`
- `platform-admin-crm-notes` — `supabase functions deploy platform-admin-crm-notes --no-verify-jwt`
- `platform-admin-growth-request` — `supabase functions deploy platform-admin-growth-request --no-verify-jwt`
- `platform-admin-messaging` — `supabase functions deploy platform-admin-messaging --no-verify-jwt`
- `platform-admin-overview` — `supabase functions deploy platform-admin-overview --no-verify-jwt`
- `platform-admin-po-status` — `supabase functions deploy platform-admin-po-status --no-verify-jwt`
- `platform-admin-tenant-track` — `supabase functions deploy platform-admin-tenant-track --no-verify-jwt`
- `platform-agencies` — `supabase functions deploy platform-agencies --no-verify-jwt`
- `platform-appearance` — `supabase functions deploy platform-appearance --no-verify-jwt`
- `platform-auth-session` — `supabase functions deploy platform-auth-session --no-verify-jwt`
- `platform-cdn-img` — `supabase functions deploy platform-cdn-img --no-verify-jwt`
- `platform-collection-addresses` — `supabase functions deploy platform-collection-addresses --no-verify-jwt`
- `platform-media` — `supabase functions deploy platform-media --no-verify-jwt`
- `platform-shipping-book` — `supabase functions deploy platform-shipping-book --no-verify-jwt`
- `platform-shipping-ledger` — `supabase functions deploy platform-shipping-ledger --no-verify-jwt`
- `platform-shipping-quote` — `supabase functions deploy platform-shipping-quote --no-verify-jwt`
- `platform-shipping-waybill` — `supabase functions deploy platform-shipping-waybill --no-verify-jwt`
- `platform-dhl-config` — `supabase functions deploy platform-dhl-config --no-verify-jwt`
- `platform-dhl-book` — `supabase functions deploy platform-dhl-book --no-verify-jwt`
- `platform-dhl-calculate-po` — `supabase functions deploy platform-dhl-calculate-po --no-verify-jwt`
- `platform-dhl-commission` — `supabase functions deploy platform-dhl-commission --no-verify-jwt`
- `platform-dhl-document` — `supabase functions deploy platform-dhl-document --no-verify-jwt`
- `platform-dhl-pickup` — `supabase functions deploy platform-dhl-pickup --no-verify-jwt`
- `platform-dhl-shipments` — `supabase functions deploy platform-dhl-shipments --no-verify-jwt`
- `platform-dhl-track` — `supabase functions deploy platform-dhl-track --no-verify-jwt`
- `platform-domain` — `supabase functions deploy platform-domain --no-verify-jwt`
- `platform-marketing-studio` — `supabase functions deploy platform-marketing-studio --no-verify-jwt`
- `platform-marketing-writes` — `supabase functions deploy platform-marketing-writes --no-verify-jwt`
- `platform-partner-actions` — `supabase functions deploy platform-partner-actions --no-verify-jwt`
- `platform-partner-po-decision` — `supabase functions deploy platform-partner-po-decision --no-verify-jwt`
- `platform-partner-summary` — `supabase functions deploy platform-partner-summary --no-verify-jwt`
- `platform-platform-config` — `supabase functions deploy platform-platform-config --no-verify-jwt`
- `platform-public-footer-badges` — `supabase functions deploy platform-public-footer-badges --no-verify-jwt`
- `platform-spapi-governance` — `supabase functions deploy platform-spapi-governance --no-verify-jwt`
- `platform-spapi-ops` — `supabase functions deploy platform-spapi-ops --no-verify-jwt`
- `platform-submissions` — `supabase functions deploy platform-submissions --no-verify-jwt`
- `platform-super-admin-ai-keys` — `supabase functions deploy platform-super-admin-ai-keys --no-verify-jwt`
- `platform-talent` — `supabase functions deploy platform-talent --no-verify-jwt`

## §Stage 9 (2026-12-08) — THE FUNCTIONS THE APP CALLS THAT WERE NEVER DECLARED

The gate below previously inspected only folders named `platform-*`, so these were covered by
NOTHING — and the `UNAUTHORIZED_INVALID_JWT_FORMAT` defect duly recurred in one of them: the
deployed `spapi-token-exchange` answered `401 UNAUTHORIZED_INVALID_JWT_FORMAT` to the app's own
session token.

**ALL SEVEN now carry `--no-verify-jwt`, and that is now SAFE, because each VERIFIES THE TOKEN'S
SIGNATURE ITSELF.** Previously they merely DECODED the token (`_shared/operatorAuth.ts →
operatorFromAuthorization`, which reads the payload without checking the signature), so the gateway's
check was the only thing making them safe — and the gateway REJECTS this platform's token, so they
were unreachable. They now call `_shared/sessionAuth.ts → verifyToken`, which checks the HMAC-SHA256
signature, exactly as `platform-submissions` does. Because they no longer trust an unsigned token,
`--no-verify-jwt` is now REQUIRED (the gateway cannot verify a custom token) and is no longer
dangerous. `scripts/validate-platform-function-deploys.mjs` FAILS in BOTH directions: it demands the
flag for a self-verifying function, and FAILS LOUDLY ("PRIVILEGE ESCALATION") if the flag is added to
one that does NOT verify its own signature.

- `dhl` — `supabase functions deploy dhl --no-verify-jwt`
- `palletline` — `supabase functions deploy palletline --no-verify-jwt`
- `spapi` — `supabase functions deploy spapi --no-verify-jwt`
- `integration-connect` — `supabase functions deploy integration-connect --no-verify-jwt`
- `integration-secrets-status` — `supabase functions deploy integration-secrets-status --no-verify-jwt`
- `spapi-token-exchange` — `supabase functions deploy spapi-token-exchange --no-verify-jwt`
- `xero-token` — `supabase functions deploy xero-token --no-verify-jwt`
- `send-email` — `supabase functions deploy send-email` (does NOT self-verify, so the gateway check is the only thing authenticating it — it must NOT carry the flag)


