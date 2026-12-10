import {
  INITIAL_INTEGRATIONS,
  modeForState,
  type IntegrationDefinition,
  type IntegrationCategory,
  type IntegrationId,
  type IntegrationMode,
  type ProviderResolutionMode,
} from './types';

/**
 * Registry of every §14 integration card. Order = display order.
 * Amazon SP-API first — it is the core of the whole platform.
 */
export const INTEGRATION_REGISTRY: Record<IntegrationId, IntegrationDefinition> = {
  /**
   * §Stage Integrations-4 (2026-12-07) — THE SP-API CARD GETS ITS CREDENTIAL SET.
   *
   * It declared `authMethod: 'oauth'` with `fields: []`, so an operator had NO WAY to
   * enter the credential Mercenta actually holds. What Mercenta holds is a Login-With-
   * Amazon REFRESH TOKEN plus the app's client id and secret — a static credential set,
   * so the card now renders a form, stores the set in Vault, and proves it through
   * LWA's own token exchange (probed 2026-12-07: 401 `invalid_client` for a bad one).
   *
   * The `oauth` block is RETAINED as declared metadata for the one-time Seller Central
   * consent flow, which happens outside this wizard.
   */
  amazon_sp_api: {
    id: 'amazon_sp_api',
    name: 'Amazon Selling Partner API',
    description:
      'Vendor catalog submission, purchase orders and invoicing. Enter the LWA credential set here — it is stored encrypted and verified against Login With Amazon.',
    authMethod: 'api_key',
    fields: [
      { key: 'api_key', label: 'LWA Refresh Token', placeholder: 'Atzr|…', secret: true },
      {
        key: 'client_id',
        label: 'LWA Client ID',
        placeholder: 'amzn1.application-oa2-client.…',
        secret: false,
      },
      {
        key: 'client_secret',
        label: 'LWA Client Secret',
        placeholder: 'amzn1.oa2-cs.v1.…',
        secret: true,
      },
    ],
    testCallDescription: 'Exchange the refresh token for an access token (Login With Amazon)',
    oauth: {
      authorizeUrlBase: 'https://sellercentral.amazon.com/apps/authorize/consent',
      clientIdParam: 'application_id',
      clientIdLabel: 'Application ID (from Seller Central)',
    },
  },
  /**
   * §Stage Integrations-4 (2026-12-07) — THE ADS CARD GETS ITS CREDENTIAL SET.
   *
   * Same defect and same fix as SP-API above: `fields: []` meant no way to enter the
   * credential, so the card now takes the LWA refresh token + client id/secret and
   * validates them through Login With Amazon.
   */
  amazon_ads: {
    id: 'amazon_ads',
    name: 'Amazon Ads API',
    description:
      'Ad spend dashboard (§12). Enter the LWA credential set here — it is stored encrypted and validated through Login With Amazon.',
    authMethod: 'api_key',
    fields: [
      { key: 'api_key', label: 'LWA Refresh Token', placeholder: 'Atzr|…', secret: true },
      {
        key: 'client_id',
        label: 'LWA Client ID',
        placeholder: 'amzn1.application-oa2-client.…',
        secret: false,
      },
      {
        key: 'client_secret',
        label: 'LWA Client Secret',
        placeholder: 'amzn1.oa2-cs.v1.…',
        secret: true,
      },
    ],
    testCallDescription: 'Exchange the refresh token for an access token (Login With Amazon)',
  },
  stripe: {
    id: 'stripe',
    name: 'Stripe',
    description:
      'Flat monthly brand subscriptions (§11). Commission billing does NOT use Stripe — it is event-driven from real purchase orders.',
    authMethod: 'oauth',
    fields: [],
    testCallDescription: 'Account balance read (read-only scope)',
  },
  esignature: {
    id: 'esignature',
    name: 'E-Signature',
    description:
      'Contract send/sign flow (§4). Confirm with the account owner which provider they hold an account with before wiring the live adapter.',
    authMethod: 'oauth',
    providerOptions: [
      { id: 'docusign', label: 'DocuSign' },
      { id: 'pandadoc', label: 'PandaDoc' },
    ],
    fields: [],
    testCallDescription: 'Fetch account/profile details',
  },
  /**
   * §Stage Integrations-1 (2026-12-07) — THE EMAIL CARD NOW NAMES RESEND.
   *
   * It offered Postmark and SendGrid, but the platform SENDS through Resend
   * (`server/mailSend.ts` → `https://api.resend.com/emails`), so the card named
   * providers the code does not use. Resend is the declared provider.
   */
  email: {
    id: 'email',
    name: 'Transactional Email',
    description:
      'Outreach sequencing and messaging hub power-sends (§7/§9). Mercenta sends through Resend.',
    authMethod: 'api_key',
    providerOptions: [{ id: 'resend', label: 'Resend' }],
    fields: [
      {
        key: 'api_key',
        label: 'Resend API Key',
        placeholder: 'Paste the Resend API key (starts with re_)',
        secret: true,
      },
    ],
    testCallDescription: 'List the sending domains (sends no email)',
  },
  lead_sourcing: {
    id: 'lead_sourcing',
    name: 'Lead Sourcing',
    description:
      'Prospecting feed behind the Marketing hub (§7). CSV import is the zero-API launch path; Apollo.io / Instantly.ai are confirmed-API backups.',
    authMethod: 'api_key',
    providerOptions: [
      { id: 'csv_import', label: 'CSV Import (no API needed)' },
      { id: 'apollo', label: 'Apollo.io' },
      { id: 'instantly', label: 'Instantly.ai' },
    ],
    fields: [
      {
        key: 'api_key',
        label: 'API Key',
        placeholder: 'Leave blank for CSV import',
        secret: true,
      },
    ],
    testCallDescription: 'Fetch one page of recent leads (or validate CSV source)',
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    description:
      'LLM access for grounded discovery research and outreach-copy generation (§7 discovery engine).',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'API Key',
        placeholder: 'Paste the OpenRouter API key',
        secret: true,
      },
    ],
    testCallDescription: 'Validate the key against the OpenRouter auth endpoint',
  },
  /**
   * §IMAGERY (2026-11-20) — Google Gemini.
   *
   * Generates the public site's marketing imagery (the four homepage designs).
   * A single API-key field, stored in Supabase Vault by the connect wizard, so
   * the key never reaches the browser bundle.
   *
   * HONEST LIMIT (verified 2026-11-20 against the live API): the free tier
   * returns `limit: 0` for image generation — `429 RESOURCE_EXHAUSTED` on
   * `generate_content_free_tier_requests`. Image generation therefore requires
   * billing enabled on the Google Cloud project. Text models are unaffected.
   */
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    description:
      'Image generation for the public site (four homepage designs). Requires billing enabled on the Google Cloud project — the free tier allows zero image requests.',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'API Key',
        placeholder: 'Paste the Google AI Studio API key (starts with AQ. or AIza)',
        secret: true,
      },
    ],
    testCallDescription: 'List one model from the Generative Language API to verify the key',
  },
  hunter: {
    id: 'hunter',
    name: 'Hunter.io',
    description:
      'Email finding and verification for discovered leads (§7 discovery engine).',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'API Key',
        placeholder: 'Paste the Hunter.io API key',
        secret: true,
      },
    ],
    testCallDescription: 'Account read to verify the key',
  },
  instantly: {
    id: 'instantly',
    name: 'Instantly.ai',
    description:
      'Outreach sending on a dedicated cold domain (§7). Sending-only — replies come back via webhook.',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'API Key',
        placeholder: 'Paste the Instantly API key',
        secret: true,
      },
    ],
    testCallDescription: 'Account list read to verify the key',
  },
  keepa: {
    id: 'keepa',
    name: 'Keepa API',
    description:
      'Amazon UK marketplace data for the Product Research Agent (§Batch-6). Tracks prices, sales ranks, and review history to identify product gaps. Requires a Keepa API token (free tier available).',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'API Key',
        placeholder: 'Paste the Keepa API token',
        secret: true,
      },
    ],
    testCallDescription: 'Fetch one page of top sellers from the UK marketplace to verify the key',
  },
  firecrawl: {
    id: 'firecrawl',
    name: 'Firecrawl',
    description:
      'Web-fetching layer for the discovery engine (§Batch-8). Crawls company websites and returns clean structured content for LLM-grounded research. Handles JS-rendered pages. Requires a Firecrawl API key.',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'API Key',
        placeholder: 'Paste the Firecrawl API key',
        secret: true,
      },
    ],
    testCallDescription: 'Crawl a single test URL to verify the API key works',
  },
  /**
   * §Stage Integrations-1 (2026-12-07) — USERTOUR IS HOSTED, AND ITS TEST IS REAL.
   *
   * Two defects fixed here. (1) The card was seeded `status:'connected'` while the
   * address it named, `usertour.mercenta.co.uk`, does NOT resolve — verified
   * 2026-12-07 (curl returns 000, no DNS answer). A card claimed a connection to a
   * service that does not exist. (2) The `api_url` field was collected but no test
   * could use it, so the key box failed on Save. The card is now hosted-only and
   * the harmless test reads the authenticated identity from the hosted API.
   */
  usertour: {
    id: 'usertour',
    name: 'Usertour',
    description:
      'Onboarding tours, checklists, hotspots and resource centres. NOTE: the Mercenta self-hosted address (usertour.mercenta.co.uk) does NOT resolve — verified 2026-12-07 — so this card connects to the hosted API at api.usertour.io.',
    authMethod: 'api_key',
    fields: [
      { key: 'api_key', label: 'API Key', placeholder: 'Usertour API key', secret: true },
    ],
    testCallDescription: 'Read the authenticated API identity (changes no tour)',
  },
  // §Phase 4 — registered so their MODE is authoritative for scenario safety.
  // Deliberately NOT added to INTEGRATION_ORDER: they have dedicated
  // non-wizard integration paths (Xero: services/xero + AccountingPanel;
  // DHL: provider adapter to be wired when credentials arrive). The wizard
  // must not render an API-key form for an OAuth/enterprise provider.
  /**
   * §Stage Integrations-1 (2026-12-07) — DHL GETS ITS MISSING FIELDS.
   *
   * It declared `authMethod: 'api_key'` with `fields: []`, so the wizard rendered
   * an EMPTY form: there was nothing to enter and nothing to save. DHL MyDHL
   * authenticates with a key AND a secret (HTTP Basic), and every account-scoped
   * call also needs the account number.
   */
  dhl: {
    id: 'dhl',
    name: 'DHL UK',
    description: 'Logistics / shipment API. Simulated until production credentials are configured.',
    authMethod: 'api_key',
    fields: [
      { key: 'api_key', label: 'DHL API Key', placeholder: 'MyDHL API key', secret: true },
      { key: 'api_secret', label: 'DHL API Secret', placeholder: 'MyDHL API secret', secret: true },
      {
        key: 'account_number',
        label: 'DHL Account Number',
        placeholder: 'e.g. 8841XXXXX',
        secret: false,
      },
    ],
    testCallDescription: 'Validate one fixed UK postcode (books nothing)',
  },
  palletline: {
    id: 'palletline',
    name: 'Palletline',
    description:
      "UK-domestic palletised-freight carrier — Mercenta's Palletline account, used for UK domestic shipments by the canonical routing rule. Simulated end-to-end (booking, label, collection, depot milestones, exception and failed-delivery recovery, carrier invoice) until real Palletline credentials are entered; the live adapter activates with no code change.",
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'API credential (via Edge Function)',
        placeholder: 'Palletline account credential',
        secret: true,
      },
    ],
    testCallDescription: 'Palletline consignment query against the connected Mercenta account',
  },
  /**
   * §PHASE 3 — the 3PL FULFILMENT partner. A 3PL fulfils, it does NOT carry, so
   * this card sits beside the carriers but is not one of them; goods still move on
   * DHL (international) and Palletline (UK domestic). Simulated end-to-end until
   * real credentials are entered.
   */
  delta_fulfillment: {
    id: 'delta_fulfillment',
    name: 'Delta Fulfillment (3PL)',
    description:
      "Mercenta's 3PL fulfilment partner — UK warehousing, an inventory buffer, consolidation and the final-mile hand-off to the channel's fulfilment centre. A 3PL fulfils, it does not carry: goods still move on DHL (international) and Palletline (UK domestic). Simulated end-to-end (inbound receipt, putaway, inventory buffer, outbound dispatch, exception recovery, fulfilment invoice) until real Delta Fulfillment credentials are entered; the live adapter activates with no code change.",
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'Account credential (via Edge Function)',
        placeholder: 'Delta Fulfillment account credential',
        secret: true,
      },
    ],
    testCallDescription:
      'Delta Fulfillment inventory query against the connected Mercenta account',
  },
  /**
   * §Stage Integrations-1 (2026-12-07) — XERO GETS ITS MISSING FIELDS.
   *
   * Same defect as DHL: `authMethod: 'api_key'` with `fields: []` rendered an
   * empty form. Xero is an OAuth app, so what Mercenta configures is the APP
   * credential pair; the harmless test validates that pair against Xero's own
   * identity server (probed live: 411 Length Required = the endpoint exists).
   */
  xero: {
    id: 'xero',
    name: 'Xero',
    description:
      'Accounting / financial records. Demo mode (28-day reset + auto-reseed) until live OAuth credentials are configured.',
    authMethod: 'api_key',
    fields: [
      { key: 'api_key', label: 'Xero Client ID', placeholder: 'Xero app client id', secret: false },
      {
        key: 'api_secret',
        label: 'Xero Client Secret',
        placeholder: 'Xero app client secret',
        secret: true,
      },
    ],
    testCallDescription: 'Validate the app credentials against Xero identity (posts no invoice)',
  },
  /**
   * §Stage Integrations-2 (2026-12-07) — PRINTFUL.
   *
   * The provider behind the talent mock-up/catalogue path (`/api/catalog-feed`,
   * the CDN image proxy, `files.cdn.printful.com`). The code USED Printful but
   * there was no Integrations card for it at all.
   */
  printful: {
    id: 'printful',
    name: 'Printful',
    description:
      'Print-on-demand catalogue and mock-up generation for Talent Commerce (the catalogue feed and the canvas-safe CDN images). Simulated until a Printful API token is entered.',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'Printful API Token',
        placeholder: 'Paste the Printful API token',
        secret: true,
      },
    ],
    testCallDescription: 'List the stores on the account (creates no order)',
  },
  /**
   * §Stage Integrations-2 (2026-12-07) — SENTRY.
   *
   * Error monitoring. The browser only ever held a DSN (`VITE_SENTRY_DSN`), which
   * is a WRITE-ONLY reporting address and not an API credential — so there was
   * nothing an operator could configure. This card holds an API token, which is
   * what the read below actually needs.
   */
  sentry: {
    id: 'sentry',
    name: 'Sentry',
    description:
      'Error monitoring and crash reporting. The public site reports through a DSN; this card holds the API token used for reads.',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'Sentry Auth Token',
        placeholder: 'Paste the Sentry API auth token',
        secret: true,
      },
    ],
    testCallDescription: 'List the organisations the token can read',
  },
  /**
   * §Stage 9 (2026-12-08) — EASYPOST.
   *
   * Shipping rates, labels and tracking. The card holds ONE secret — the EasyPost
   * API key — and accepts a TEST key or a PRODUCTION key: EasyPost's own test and
   * production keys are the same shape (`EZTK…`), so the card does not distinguish
   * them and the field is deliberately NOT validated for a prefix. Nothing ships
   * until a key is entered.
   *
   * §PROBED 2026-12-08 — the declared harmless test is
   * `GET https://api.easypost.com/v2/users` with HTTP Basic auth (the key as the
   * USERNAME and an EMPTY password), which reads the account record and buys no
   * label. THE PROBE FOUND EASYPOST DOES NOT ANSWER 401 FOR A BAD KEY: a bad key
   * of any shape answers **403 `APIKEY.INACTIVE`**, and 401 `UNAUTHORIZED` is
   * returned only when NO credential is presented at all. The test therefore
   * treats ONLY a 2xx as success and reports every other status verbatim — the
   * Printful/Sentry "probed 401" wording is NOT copied here, because it would be
   * false for this provider.
   */
  easypost: {
    id: 'easypost',
    name: 'EasyPost',
    description:
      'Shipping rates, labels and tracking. This card holds the EasyPost API key; a test key and a production key are both accepted, and nothing ships until a key is entered.',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'EasyPost API Key',
        placeholder: 'Paste the EasyPost API key (test or production)',
        secret: true,
      },
    ],
    testCallDescription: "List the account's addresses (buys no label, ships nothing)",
  },
  /**
   * §Stage Integrations-2 (2026-12-07) — RAKAZO.
   *
   * The Super-Admin bot-fleet dashboard. It is EMBEDDED in the console
   * (`RakazoPanel` renders it in an iframe) rather than called through an API, so
   * it has no harmless endpoint to test and the card records the dashboard
   * address instead.
   *
   * §Stage Integrations-3 — THE ADDRESS IS CONFIGURED HERE AND NOWHERE ELSE. The
   * panel no longer holds a default: it renders whatever is saved on this card and
   * shows "not configured" while the field is empty. Nothing is hardcoded.
   */
  rakazo: {
    id: 'rakazo',
    name: 'Rakazo (bot fleet dashboard)',
    description:
      'The Rakazo bot-fleet dashboard, embedded in the Super-Admin console. Paste the host URL here when the server is ready — the panel reads this value and shows "not configured" until it is set.',
    authMethod: 'api_key',
    fields: [
      {
        key: 'dashboard_url',
        label: 'Dashboard URL',
        placeholder: 'https://your-rakazo-host',
        secret: false,
      },
      {
        key: 'api_key',
        label: 'API Key (optional)',
        placeholder: 'Rakazo API key, if the host requires one',
        secret: true,
      },
    ],
    testCallDescription: 'No harmless endpoint is declared — connects manually',
  },
  companies_house: {
    id: 'companies_house',
    name: 'Companies House',
    description:
      'UK company registry — brand company verification and incorporation lookups (compliance workflow). Simulated registrar until a real API key is configured. Free-tier API key from Companies House.',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'API Key (free tier)',
        placeholder: 'Paste the Companies House API key',
        secret: true,
      },
    ],
    testCallDescription: 'Search the registrar for the company record',
  },
  hmrc: {
    id: 'hmrc',
    name: 'HMRC (Making Tax Digital)',
    description:
      'HMRC — VAT registration status and VAT/CT return filing for the compliance workflow. Simulated until real MTD OAuth credentials are configured. Requires an HMRC developer account + fraud-prevention headers.',
    authMethod: 'api_key',
    fields: [
      /* §Stage 9 (2026-12-09) — THE CLIENT ID AND SECRET, which is what HMRC's VAT API actually
         authenticates with. `api_key` IS the client id: the connect flow requires a credential, and
         a separate `client_id` field holding the same value would let the two disagree. The declared
         test reads this plus `client_secret`. */
      {
        key: 'api_key',
        label: 'HMRC Client ID',
        placeholder: 'HMRC developer app client id',
        secret: false,
      },
      {
        key: 'client_secret',
        label: 'HMRC Client Secret',
        placeholder: 'HMRC developer app client secret',
        secret: true,
      },
    ],
    testCallDescription: 'Mint a read:vat token on the HMRC sandbox (files no return)',
  },
  // §Canonical model §6 / T-1 — payout rails. Mercenta pays the BRAND through
  // Payoneer (the canonical PRIMARY/default business + retail-channel payment
  // account) and Wise as the secondary rail. Both are simulated until real
  // credentials are configured; the transfer NEVER auto-sends (human approval).
  wise: {
    id: 'wise',
    name: 'Wise (secondary payout rail)',
    description:
      'Secondary rail, used only when deliberately selected. Simulated until real Wise API credentials are configured; a payout is only ever submitted after Founder / Super Admin approval.',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'API token (via Edge Function)',
        placeholder: 'Wise API token',
        secret: true,
      },
    ],
    testCallDescription: 'Read the Mercenta Wise business profile (read-only)',
  },
  payoneer: {
    id: 'payoneer',
    name: 'Payoneer (default payout rail)',
    description:
      'Default rail Mercenta pays brand settlements through, and the canonical retail-channel payment account. Simulated until real Payoneer program credentials are configured; never auto-sent without Founder / Super Admin approval.',
    authMethod: 'api_key',
    fields: [
      {
        key: 'api_key',
        label: 'Program credentials (via Edge Function)',
        placeholder: 'Payoneer program credentials',
        secret: true,
      },
    ],
    testCallDescription: 'Read the Mercenta Payoneer program status (read-only)',
  },
  /**
   * §21 (M13 Phase 8) — Google. OAuth only (never an API-key form): the founder
   * authorizes the personal account and the tokens stay server-side. The setup
   * wizard in Super Admin drives the flow and creates the Drive structure.
   */
  google: {
    id: 'google',
    name: 'Google (Drive, Docs, Sheets, Slides, Calendar)',
    description:
      'The founder\'s personal Google account (mercentapartners@gmail.com). OAuth only — Mercenta never asks for or stores the Google password, and the refresh token is held by the server-side secret store, never the browser.',
    authMethod: 'oauth',
    fields: [],
    testCallDescription: 'Create a test document and read it back through the Drive API',
    oauth: {
      authorizeUrlBase: 'https://accounts.google.com/o/oauth2/v2/auth',
      clientIdParam: 'client_id',
      clientIdLabel: 'Google OAuth Client ID (from Google Cloud Console)',
    },
  },
};

export const INTEGRATION_ORDER: IntegrationId[] = [
  'amazon_sp_api',
  'stripe',
  'esignature',
  'email',
  'amazon_ads',
  'lead_sourcing',
  'openrouter',
  // §IMAGERY (2026-11-20) — Gemini's key lives in Vault like the other API-key
  // providers, so it must be in the probe order for integration-secrets-status.
  'gemini',
  'hunter',
  'instantly',
  'keepa',
  'firecrawl',
  'usertour',
  // §Stage Integrations-2 (2026-12-07) — the cards this phase adds, in the wizard
  // order. Printful and Sentry are testable; Rakazo is an embedded dashboard.
  'printful',
  'sentry',
  /* §Stage 9 (2026-12-08) — EasyPost, in the SAME position in both registries so
     the display order cannot drift (pinned by the parity gate). */
  'easypost',
  'rakazo',
  // §Priority-1 — provider control-plane coverage: logistics + compliance +
  // finance providers with authoritative simulation defaults.
  'dhl',
  'palletline',
  'delta_fulfillment',
  'xero',
  'companies_house',
  'hmrc',
  // §Canonical model §6 — payout rails, default first.
  'wise',
  'payoneer',
  // §21 (M13 Phase 8) — Google drives the Docs/Sheets/Slides/Drive integration,
  // so its card belongs in the wizard order (OAuth connect).
  'google',
];

/**
 * §2A — per-integration operating metadata (single source of truth for the
 * Integrations Hub). `defaultMode` is what the integration reports while it
 * has never been connected or explicitly configured. `liveCredentialHint`
 * reflects only the absence/presence of a developer-provided demo key — it is
 * NOT a verified live connection.
 */
export interface IntegrationMeta {
  category: IntegrationCategory;
  defaultMode: IntegrationMode;
  /**
   * §PHASE B (2026-10-13) — the NAME of the server-side Vault secret that holds
   * this provider's key, or absent when the provider needs none.
   *
   * REPOINTED from `demoKeyHint`, which named a BROWSER environment variable
   * (`VITE_OPENROUTER_API_KEY`, …). Every `VITE_*` value is inlined into the
   * public bundle at build time, so naming one here and reading it in the browser
   * meant a provider key would be readable by anyone who opened the site. The
   * browser now never holds a provider secret: it asks the server whether one
   * EXISTS (`integration-secrets-status`) and receives a name and a boolean.
   */
  serverSecretName?: string;
}

export const INTEGRATION_META: Record<IntegrationId, IntegrationMeta> = {
  /* §Stage Integrations-4 (2026-12-07) — the two Amazon cards hold a real credential set. */
  amazon_sp_api: { category: 'commerce', defaultMode: 'simulation', serverSecretName: 'SPAPI_REFRESH_TOKEN' },
  amazon_ads: { category: 'marketing', defaultMode: 'available', serverSecretName: 'AMAZON_ADS_REFRESH_TOKEN' },
  stripe: { category: 'finance', defaultMode: 'simulation' },
  esignature: { category: 'commerce', defaultMode: 'available' },
  /* §Stage Integrations-1 (2026-12-07) — every provider whose key the connect
     wizard can write is declared here AND in the server allowlist
     (`supabase/functions/_shared/integrationSecrets.ts`); the two lists are
     pinned EQUAL by `scripts/validate-no-browser-secrets.mjs`. Email is RESEND. */
  email: { category: 'communications', defaultMode: 'available', serverSecretName: 'RESEND_API_KEY' },
  lead_sourcing: { category: 'marketing', defaultMode: 'available', serverSecretName: 'APOLLO_API_KEY' },
  openrouter: { category: 'ai', defaultMode: 'available', serverSecretName: 'OPENROUTER_API_KEY' },
  // §IMAGERY (2026-11-20) — Gemini holds the imagery-generation key server-side.
  gemini: { category: 'ai', defaultMode: 'available', serverSecretName: 'GEMINI_API_KEY' },
  /* §Stage Integrations-2 (2026-12-07) — the three cards this phase adds. */
  printful: { category: 'commerce', defaultMode: 'simulation', serverSecretName: 'PRINTFUL_API_TOKEN' },
  /* §Stage 9 (2026-12-08) — EasyPost. `available`, not `simulation`: there is no
     EasyPost mock or adapter in this codebase, so claiming a simulated shipping
     path would be a lie. The credential is the card's whole value, exactly as for
     Sentry. The secret name is owned here and pinned EQUAL to the server allowlist
     (`supabase/functions/_shared/integrationSecrets.ts`). */
  easypost: { category: 'logistics', defaultMode: 'available', serverSecretName: 'EASYPOST_API_KEY' },
  sentry: { category: 'infrastructure', defaultMode: 'available', serverSecretName: 'SENTRY_AUTH_TOKEN' },
  rakazo: { category: 'infrastructure', defaultMode: 'simulation', serverSecretName: 'RAKAZO_API_KEY' },
  hunter: { category: 'data', defaultMode: 'available', serverSecretName: 'HUNTER_API_KEY' },
  instantly: { category: 'marketing', defaultMode: 'available', serverSecretName: 'INSTANTLY_API_KEY' },
  keepa: { category: 'data', defaultMode: 'available', serverSecretName: 'KEEPA_API_KEY' },
  firecrawl: { category: 'data', defaultMode: 'available', serverSecretName: 'FIRECRAWL_API_KEY' },
  usertour: { category: 'communications', defaultMode: 'simulation', serverSecretName: 'USERTOUR_API_KEY' },
  // §Phase 4 — scenario-required providers. Docs-verified simulation state:
  // DHL waiting/simulation, Xero demo/simulation. Registered so every scenario
  // provider resolves authoritatively (never falls to UNKNOWN).
  /* §Stage 9 (2026-12-08) — DHL now holds a REAL credential, verified against the provider's
     SANDBOX, so it is no longer `simulation` and must not claim `live`. */
  dhl: { category: 'logistics', defaultMode: 'test_environment', serverSecretName: 'DHL_API_KEY' },
  // §Canonical model §11/§13 — the UK-domestic Mercenta carrier account. The
  // mock/real adapter now EXISTS (`src/lib/palletline`), so simulation is the
  // authoritative state: a simulated Palletline consignment is fully demoable
  // with zero network calls, and entering credentials activates the live path.
  palletline: { category: 'logistics', defaultMode: 'simulation', serverSecretName: 'PALLETLINE_API_KEY' },
  // §PHASE 3 — the 3PL fulfilment partner (Delta Fulfillment). The mock/real
  // adapter now EXISTS (`src/lib/fulfillment/`), so simulation is the
  // authoritative state: a simulated 3PL route is fully demoable with zero
  // network calls, and entering credentials activates the live path.
  delta_fulfillment: { category: 'logistics', defaultMode: 'simulation', serverSecretName: 'DELTA_FULFILLMENT_API_KEY' },
  xero: { category: 'finance', defaultMode: 'simulation', serverSecretName: 'XERO_CLIENT_SECRET' },
  // §Priority-1 — compliance providers. No live credentials held today;
  // simulation is the authoritative documented state.
  companies_house: { category: 'compliance', defaultMode: 'simulation', serverSecretName: 'COMPANIES_HOUSE_API_KEY' },
  hmrc: { category: 'compliance', defaultMode: 'simulation', serverSecretName: 'HMRC_CLIENT_SECRET' },
  // §21 (M13 Phase 8) — Google. No OAuth exchange has been completed, so the
  // authoritative documented state is simulation (the setup wizard's mock client).
  google: { category: 'infrastructure', defaultMode: 'simulation' },
  // §Canonical model §6 — payout rails. Simulation is authoritative until real
  // rail credentials exist, and a simulated transfer is unmistakably labelled.
  wise: { category: 'finance', defaultMode: 'simulation', serverSecretName: 'WISE_API_TOKEN' },
  payoneer: { category: 'finance', defaultMode: 'simulation', serverSecretName: 'PAYONEER_CLIENT_SECRET' },
};

export function integrationMeta(id: IntegrationId): IntegrationMeta {
  return INTEGRATION_META[id];
}

/**
 * §M2 — THE canonical default provider-mode resolution for any provider id.
 *
 * Previously this logic existed only inside the investor-demo orchestration.
 * M2's document-verification seam needs the same answer, so it lives here —
 * with the rest of the provider metadata — and the demo delegates to it. One
 * implementation, so a provider can never resolve differently in two places.
 *
 * `not_registered` for anything unknown: never silently simulated.
 */
export function defaultIntegrationMode(providerId: string): ProviderResolutionMode {
  const id = INTEGRATION_ORDER.find((x) => x === providerId);
  if (!id) return 'not_registered';
  return modeForState(INITIAL_INTEGRATIONS[id], integrationMeta(id).defaultMode);
}

/**
 * §PHASE B (2026-10-13) — the SERVER-side Vault secret NAME for a provider, or
 * null when it needs none.
 *
 * REPOINTED from `hasLiveCredentialHint(id)`, which read `import.meta.env[hint]`
 * in the BROWSER — a `VITE_*` value is inlined into the public bundle, so a
 * provider key held that way was readable by anyone who opened the site.
 *
 * The browser can no longer observe a provider secret at all. Whether one EXISTS
 * is asked of the server (`src/integrations/serverSecrets.ts` →
 * `integration-secrets-status`), which answers with a boolean. This function is
 * PURE and returns only the name, so it is safe to render.
 */
export function serverSecretNameFor(id: IntegrationId): string | null {
  return INTEGRATION_META[id]?.serverSecretName ?? null;
}
