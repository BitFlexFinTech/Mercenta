/**
 * §BATCH1b — THE CONNECT WIZARD'S BACKEND HALF (steps 2 and 3).
 *
 * WHAT WAS MISSING
 * ----------------
 * The wizard's "Test Connection & Save" ran a test IN THE BROWSER
 * (`src/lib/integrations/testCalls.ts`) and then held the key in memory only.
 * There was no server-side exchange, no encrypted storage, and — for every
 * provider except the six the browser happened to know — no test at all. So a
 * real key could never become a real connection.
 *
 * WHAT THIS DOES
 *   1. performs the harmless test call SERVER-SIDE with the submitted key (the
 *      browser never has to reach the provider, so CORS and key exposure both go);
 *   2. on a genuine 2xx, writes the credential to Supabase Vault and returns ONLY
 *      the `vault:<name>` reference — exactly what `src/integrations/connections.ts`
 *      needs to hand the real provider clients their credentials;
 *   3. on a provider whose harmless test endpoint is NOT declared, REFUSES with a
 *      stated code naming the exact missing input. It never invents an endpoint and
 *      never fakes a success;
 *   4. SIMULATION is never implicit: it happens only when the caller explicitly
 *      asks (`simulate: true`), performs ZERO network calls, stores NOTHING, and is
 *      labelled `simulated: true` with a `mock:` reference the live factories
 *      reject.
 *
 * The handler takes its side effects as DEPENDENCIES so the fake-key rehearsal
 * gate can execute this exact code with a scripted transport and a recording
 * vault writer — see `scripts/validate-connect-wizard-backend.mjs`.
 */

export interface ConnectTransportResponse {
  ok: boolean;
  status: number;
  text: () => Promise<string>;
}

export type ConnectTransport = (
  url: string,
  init: { method: string; headers: Record<string, string>; body?: string }
) => Promise<ConnectTransportResponse>;

export interface ConnectDeps {
  transport: ConnectTransport;
  /** Writes the credential to Vault. Returns false when Vault is unreachable. */
  writeSecret: (name: string, value: string, description?: string) => Promise<boolean>;
  /** Deterministic secret naming so a re-connect updates rather than duplicates. */
  secretName: (integrationId: string, provider: string) => string;
  now: () => string;
}

export interface ConnectRequest {
  integrationId?: string;
  provider?: string;
  /** Wizard field values. `api_key` is the credential; others are configuration. */
  fields?: Record<string, string>;
  /** Explicit, never implied. */
  simulate?: boolean;
}

export interface ConnectOutcome {
  status: number;
  body: Record<string, unknown>;
  /** Proved for the gate: a simulation must make zero network calls. */
  networkCalls: number;
  /** Proved for the gate: nothing may be stored unless a test genuinely passed. */
  secretsWritten: string[];
}

/**
 * A harmless (read-only, zero-side-effect) endpoint that proves a key is valid.
 * `harmless` is REQUIRED and is the reason the call is safe to repeat.
 */
export interface ProviderTest {
  url: string;
  method: 'GET' | 'POST';
  headers: (credential: string, fields: Record<string, string>) => Record<string, string>;
  body?: (credential: string, fields: Record<string, string>) => unknown;
  /**
   * §Stage 9 (2026-12-09) — A FORM-ENCODED BODY, for providers that reject anything else.
   *
   * HMRC's token endpoint REQUIRES `application/x-www-form-urlencoded` and REFUSES credentials in
   * the query string outright — measured: the same request with the parameters in the query returns
   * `403 {"message":"Blocked due to sensitive data being incorrectly passed as a query parameter"}`,
   * while the identical request with a form body returns **200**. `body` is JSON-encoded, so it
   * cannot express that shape; this can, and it is the ONLY reason it exists.
   */
  formBody?: (credential: string, fields: Record<string, string>) => Record<string, string>;
  /** Why this call cannot change anything at the provider. */
  harmless: string;
}

const bearer = (credential: string) => ({ Authorization: `Bearer ${credential}` });
const jsonHeaders = { 'Content-Type': 'application/json' } as Record<string, string>;
/**
 * §Stage Integrations-1 (2026-12-07) — HTTP Basic auth built from TWO form fields.
 *
 * Several providers authenticate with a PAIR rather than one key: DHL MyDHL
 * (`API key` + `API secret`), Payoneer (`client id` + `client secret`) and
 * Companies House (the key as the username, with an empty password). Before
 * this, a card could only ever test with a single `api_key`, which is exactly
 * why those cards had no usable test.
 */
const basic = (user: string, pass: string) => ({
  Authorization: `Basic ${btoa(`${user}:${pass}`)}`,
});
/** The pair a two-part provider authenticates with, read from its form fields. */
const pair = (credential: string, fields: Record<string, string>) => ({
  user: credential,
  pass: (fields.api_secret ?? fields.client_secret ?? '').trim(),
});

/**
 * THE DECLARED TEST REGISTRY — one entry per provider whose harmless endpoint is
 * EVIDENCED IN THIS REPOSITORY (`src/lib/integrations/testCalls.ts`, the project's
 * own canonical harmless-test module).
 *
 * A provider NOT listed here has no declared test: the wizard refuses it with
 * `TEST_ENDPOINT_NOT_DECLARED` rather than guessing a URL or faking success.
 * `declaredTests()` is asserted by the gate so this list cannot silently shrink.
 */
export const PROVIDER_TESTS: Record<string, Record<string, ProviderTest>> = {
  openrouter: {
    '': {
      url: 'https://openrouter.ai/api/v1/auth/key',
      method: 'GET',
      headers: bearer,
      harmless: 'Reads key metadata for the submitted key. Changes nothing.',
    },
  },
  /**
   * §IMAGERY (2026-11-20) — Google Gemini.
   *
   * The harmless test LISTS ONE MODEL: it proves the key is accepted by the
   * Generative Language API without generating anything, so connecting the
   * wizard costs nothing and cannot burn image quota. Generating an image to
   * "test" would be the opposite of harmless.
   */
  gemini: {
    '': {
      url: 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1',
      method: 'GET',
      headers: (credential) => ({ 'x-goog-api-key': credential }),
      harmless: 'Lists one model the key can reach. Generates nothing and changes nothing.',
    },
  },
  hunter: {
    '': {
      url: 'https://api.hunter.io/v2/account?api_key={credential}',
      method: 'GET',
      headers: () => ({}),
      harmless: 'Reads the account record. Changes nothing.',
    },
  },
  instantly: {
    '': {
      url: 'https://api.instantly.ai/api/v1/account/list?api_key={credential}',
      method: 'GET',
      headers: () => ({}),
      harmless: 'Lists the sending accounts. Changes nothing.',
    },
  },
  /**
   * §Stage Integrations-1 (2026-12-07) — TRANSACTIONAL EMAIL IS **RESEND**.
   *
   * The card offered Postmark and SendGrid, but the platform SENDS through
   * Resend (`server/mailSend.ts` → `https://api.resend.com/emails`), so the card
   * named providers this code does not use. Resend is now the declared provider;
   * the harmless test reads the domain list and sends no email.
   */
  email: {
    resend: {
      url: 'https://api.resend.com/domains',
      method: 'GET',
      headers: bearer,
      harmless: 'Lists the sending domains on the account. Sends no email.',
    },
  },
  lead_sourcing: {
    apollo: {
      url: 'https://api.apollo.io/v1/auth/health',
      method: 'POST',
      headers: () => jsonHeaders,
      body: (credential) => ({ api_key: credential }),
      harmless: 'Auth health check. Reads nothing and changes nothing.',
    },
    instantly: {
      url: 'https://api.instantly.ai/api/v1/account/list?api_key={credential}',
      method: 'GET',
      headers: () => ({}),
      harmless: 'Lists the sending accounts. Changes nothing.',
    },
  },

  /* ─────────────────────────────────────────────────────────────────────────
   * §Stage Integrations-1 (2026-12-07) — THE NINE CARDS THAT COULD NOT SAVE.
   *
   * Seven cards (Keepa, Firecrawl, Usertour, Companies House, HMRC, Wise,
   * Payoneer) rendered a key box whose "Test Connection & Save" ALWAYS failed
   * with TEST_ENDPOINT_NOT_DECLARED, because no harmless endpoint was declared
   * for them. DHL and Xero declared `api_key` with NO form fields at all, so
   * there was nothing to submit.
   *
   * Every endpoint below is EVIDENCED, not invented: each was taken from the
   * provider's own documentation or from this repository's existing call sites,
   * and then PROBED with a deliberately invalid credential — the recorded answer
   * (400/401/403 = the endpoint exists and demands auth; 404 = wrong path) is in
   * the comment beside it. Nothing here guesses a URL.
   *
   * `harmless` is mandatory: each call reads, and cannot change anything at the
   * provider. None of them books, sends, files, transfers or pays.
   * ───────────────────────────────────────────────────────────────────────── */

  /** Keepa — probed 400 (the endpoint exists and rejects a bad key). */
  keepa: {
    '': {
      url: 'https://api.keepa.com/token?key={credential}',
      method: 'GET',
      headers: () => ({}),
      harmless: 'Reads the token balance for the submitted key. Reads no product data.',
    },
  },
  /** Firecrawl — probed 401. Path is from the provider docs (Account → Credit Usage). */
  firecrawl: {
    '': {
      url: 'https://api.firecrawl.dev/v2/team/credit-usage',
      method: 'GET',
      headers: bearer,
      harmless: 'Reads remaining credits for the team. Crawls nothing.',
    },
  },
  /** Companies House — probed 401. The key is the Basic username, password blank. */
  companies_house: {
    '': {
      url: 'https://api.company-information.service.gov.uk/search/companies?q=mercenta&items_per_page=1',
      method: 'GET',
      headers: (credential) => basic(credential, ''),
      harmless: 'Runs one fixed company search. Registers and files nothing.',
    },
  },
  /** Wise — probed 401 on the host this repository already calls (api.transferwise.com). */
  wise: {
    '': {
      url: 'https://api.transferwise.com/v1/profiles',
      method: 'GET',
      headers: bearer,
      harmless: 'Lists the account profiles. Creates no transfer and moves no money.',
    },
  },
  /* §Stage 9 (2026-12-09) — REPOINTED TO THE VAT API'S OWN AUTH, AND HERE IS WHY.
   *
   * The declared test was `GET https://api.service.hmrc.gov.uk/hello/application` with a bearer
   * token. Measured against the credentials the project holds, it answers
   * `403 RESOURCE_FORBIDDEN — "The application is not subscribed to the API which it is attempting
   * to invoke"`, so it could NEVER pass: Mercenta's HMRC app is subscribed to the VAT API, not to
   * hello/application.
   *
   * It now proves what the Amazon card proves — that the stored credential is ACCEPTED — against the
   * SANDBOX VAT API's own token endpoint, with the `read:vat` scope the app IS subscribed to.
   * Read-only: it mints a short-lived token and files no return, submits nothing and reads no
   * taxpayer record.
   *
   * THE PARAMETERS GO IN A FORM BODY, NOT THE QUERY STRING. Measured: the identical request with the
   * parameters in the query answers
   * `403 "Blocked due to sensitive data being incorrectly passed as a query parameter"`,
   * while the form body answers **200**. That is the only reason `formBody` exists.
   */
  hmrc: {
    '': {
      url: 'https://test-api.service.hmrc.gov.uk/oauth/token',
      method: 'POST',
      headers: () => ({}),
      formBody: (credential, fields) => ({
        grant_type: 'client_credentials',
        scope: 'read:vat',
        client_id: credential.trim(),
        client_secret: (fields.client_secret ?? fields.api_secret ?? '').trim(),
      }),
      harmless:
        'Exchanges the app credentials for a short-lived read:vat token on the HMRC SANDBOX. Files no return and reads no taxpayer record.',
    },
  },
  /** Usertour — probed 401 against the HOSTED API. */
  usertour: {
    '': {
      url: 'https://api.usertour.io/v2/me',
      method: 'GET',
      headers: bearer,
      harmless: 'Reads the authenticated API identity. Changes no tour.',
    },
  },
  /**
   * DHL MyDHL — probed 401 with `Authorization: Basic key:secret`.
   *
   * REPOINTED from the connectivity path the card implied (`/mydhlapi/test`),
   * which returns **404** — it does not exist. `address-validate` is a genuine
   * GET and is the harmless read: it validates one fixed UK postcode and can
   * neither book nor move anything.
   */
  /* §Stage 9 (2026-12-08) — POINTED AT THE SANDBOX, AND IT NEEDS `type`.
   *
   * The declared URL was the PRODUCTION base (`/mydhlapi/address-validate`). Measured with the
   * sandbox credentials the project holds: production answers **401 Unauthorized**, while the
   * sandbox accepts them — so the test could never have passed as written.
   *
   * The sandbox base is `/mydhlapi/test`, and `address-validate` REQUIRES the `type` parameter:
   * without it the API answers `400 — Required parameter 'type' is not present`. With it:
   *
   *   GET /mydhlapi/test/address-validate?type=delivery&countryCode=GB&postalCode=SW1A1AA
   *   → 200 {"address":[{"countryCode":"GB","postalCode":"SW1A1","cityName":"LONDON",…}]}
   *
   * Still read-only: it validates one fixed UK postcode and can neither book nor move anything.
   * The rate-quote endpoint was also probed and is NOT usable here — it answers
   * `422 #/accounts/0/number: expected minLength: 1`, i.e. it requires an ACCOUNT NUMBER, which
   * Mercenta has not supplied. A harmless test must work without one, so address-validate is used.
   */
  dhl: {
    '': {
      url: 'https://express.api.dhl.com/mydhlapi/test/address-validate?type=delivery&countryCode=GB&postalCode=SW1A1AA',
      method: 'GET',
      headers: (credential, fields) => {
        const p = pair(credential, fields);
        return basic(p.user, p.pass);
      },
      harmless: 'Validates one fixed UK postcode on the DHL sandbox. Books no shipment and moves no parcel.',
    },
  },
  /**
   * Payoneer — probed 403 on the program path. Every Payoneer call is scoped to a
   * program, so the program id travels in the path via `{field:program_id}`.
   */
  payoneer: {
    '': {
      url: 'https://api.payoneer.com/v2/programs/{field:program_id}',
      method: 'GET',
      headers: (credential, fields) => {
        const p = pair(credential, fields);
        return basic(p.user, p.pass);
      },
      harmless: 'Reads the program record. Submits no payout and pays nobody.',
    },
  },
  /** Xero — probed 401. Read-only organisation read; posts no invoice. */
  xero: {
    '': {
      url: 'https://api.xero.com/api.xro/2.0/Organisation',
      method: 'GET',
      headers: bearer,
      harmless: 'Reads the connected organisation. Posts no invoice and no journal.',
    },
  },

  /* ─────────────────────────────────────────────────────────────────────────
   * §Stage Integrations-2 (2026-12-07) — THE TWO NEW CARDS WITH A REAL TEST.
   *
   * The other three cards added in this phase (Palletline, Delta Fulfillment,
   * Rakazo) deliberately have NO entry here: no harmless endpoint is evidenced
   * for them anywhere in this repository or in the provider's public docs, and
   * an invented endpoint is forbidden. They therefore take the wizard's
   * MANUAL-connect path, which records the choice and claims nothing verified.
   * See the note at the foot of this file.
   * ───────────────────────────────────────────────────────────────────────── */

  /** Printful — probed 401. The platform's mock-up/catalogue provider. */
  printful: {
    '': {
      url: 'https://api.printful.com/stores',
      method: 'GET',
      headers: bearer,
      harmless: 'Lists the stores on the account. Creates no order and prints nothing.',
    },
  },
  /** Sentry — probed 401. Error monitoring; reads the organisation list only. */
  sentry: {
    '': {
      url: 'https://sentry.io/api/0/organizations/',
      method: 'GET',
      headers: bearer,
      harmless: 'Lists the organisations the token can read. Resolves no issue and changes nothing.',
    },
  },
  /* ─────────────────────────────────────────────────────────────────────────
   * §Stage 9 (2026-12-08) — EASYPOST.
   *
   * Shipping rates, labels and tracking. The harmless test is a READ-ONLY account read: it buys no
   * label, creates no shipment and moves no parcel.
   *
   * §CORRECTED THE SAME DAY — THE ENDPOINT WAS WRONG, NOT THE KEY. The first version of this entry
   * probed `GET /v2/users`, which EasyPost answers with
   * `403 {"error":{"code":"MODE.UNAUTHORIZED","message":"This resource requires a production API Key
   * to access."}}`. That endpoint is PRODUCTION-ONLY, so a perfectly valid TEST key can never
   * succeed there — and a test key is exactly what the card invites. Measured against a real test
   * key: `/v2/users` 403 MODE.UNAUTHORIZED, while `/v2/addresses`, `/v2/shipments` and `/v2/trackers`
   * each answer `200 {"…":[],"has_more":false}`. `/v2/addresses` is used because it reads the
   * account's address book and creates nothing.
   *
   * AUTH SHAPE — HTTP Basic with the KEY AS THE USERNAME AND AN EMPTY PASSWORD (`-u <key>:`), which
   * is why this entry builds its header from the credential alone rather than from a two-field pair.
   *
   * PROBED with a bad key of any shape: `403 APIKEY.INACTIVE`. `401 UNAUTHORIZED` is returned only
   * when NO credential is presented at all — so ONLY a 2xx counts as verified.
   * ───────────────────────────────────────────────────────────────────────── */
  easypost: {
    '': {
      url: 'https://api.easypost.com/v2/addresses',
      method: 'GET',
      headers: (credential) => basic(credential, ''),
      harmless:
        "Lists the account's addresses. Buys no label, creates no shipment and ships nothing.",
    },
  },

  /* ─────────────────────────────────────────────────────────────────────────
   * §Stage Integrations-4 (2026-12-07) — THE TWO AMAZON CARDS.
   *
   * Both authenticate with the SAME Login-With-Amazon credential set Mercenta
   * actually holds: a REFRESH TOKEN plus the app's client id and secret. The
   * harmless test is LWA's own token exchange — it proves the credential is
   * accepted and changes NOTHING (no order is read, no catalogue touched).
   *
   * PROBED 2026-12-07: `POST https://api.amazon.com/auth/o2/token` answers
   * `401 {"error":"invalid_client"}` for a bad credential, and it accepts the
   * parameters as a QUERY STRING as well as a form body — so no request-body
   * plumbing is needed here.
   * ───────────────────────────────────────────────────────────────────────── */

  /** Amazon Selling Partner API — the platform's core provider. */
  amazon_sp_api: {
    '': {
      url: 'https://api.amazon.com/auth/o2/token?grant_type=refresh_token&refresh_token={credential}&client_id={field:client_id}&client_secret={field:client_secret}',
      method: 'POST',
      headers: () => ({}),
      harmless:
        "Exchanges the stored refresh token for a short-lived access token — Login With Amazon's own credential check. Reads no order and changes nothing.",
    },
  },
  /** Amazon Ads API — the same LWA credential set, a separate app registration. */
  amazon_ads: {
    '': {
      url: 'https://api.amazon.com/auth/o2/token?grant_type=refresh_token&refresh_token={credential}&client_id={field:client_id}&client_secret={field:client_secret}',
      method: 'POST',
      headers: () => ({}),
      harmless:
        'Validates the Ads credential through the same LWA token exchange. Reads no campaign and changes nothing.',
    },
  },
};

/** Every declared `integrationId/provider` pair — asserted by the gate. */
export function declaredTests(): string[] {
  const out: string[] = [];
  for (const [id, byProvider] of Object.entries(PROVIDER_TESTS)) {
    for (const provider of Object.keys(byProvider)) out.push(`${id}/${provider}`);
  }
  return out.sort();
}

export function resolveProviderTest(
  integrationId: string,
  provider: string
): ProviderTest | null {
  const byProvider = PROVIDER_TESTS[integrationId];
  if (!byProvider) return null;
  return byProvider[provider] ?? byProvider[''] ?? null;
}

/**
 * `{credential}` becomes the URL-encoded submitted key; `{field:<name>}` becomes
 * that form field, URL-encoded.
 *
 * §Stage Integrations-1 (2026-12-07) — the `{field:…}` form was added because two
 * providers need a value IN THE PATH that is not the key: Payoneer scopes every
 * call to a `program_id`, and DHL MyDHL scopes some reads to an account number.
 * Without it, those cards could only be tested by hard-coding an id, which would
 * be a guess about the operator's account.
 */
function materialise(text: string, credential: string, fields: Record<string, string> = {}): string {
  return text
    .replace(/\{credential\}/g, encodeURIComponent(credential))
    .replace(/\{field:([a-z0-9_]+)\}/gi, (_m, name: string) =>
      encodeURIComponent((fields[name] ?? '').trim())
    );
}

/** Short, honest error text — the provider's own words where they exist. */
function honestError(status: number, raw: string): string {
  const trimmed = raw.trim().slice(0, 300);
  if (!trimmed) return `Provider rejected the credential (HTTP ${status}).`;
  return `Provider rejected the credential (HTTP ${status}): ${trimmed}`;
}


export async function handleProviderConnect(
  req: ConnectRequest,
  deps: ConnectDeps
): Promise<ConnectOutcome> {
  const integrationId = (req.integrationId ?? '').trim();
  const provider = (req.provider ?? '').trim();
  const fields = req.fields ?? {};
  const credential = (fields.api_key ?? '').trim();

  if (!integrationId) {
    return {
      status: 400,
      networkCalls: 0,
      secretsWritten: [],
      body: { ok: false, code: 'INTEGRATION_REQUIRED', error: 'No integration was named.' },
    };
  }

  const test = resolveProviderTest(integrationId, provider);

  /* ── SIMULATION — explicit only, zero network, nothing stored ──────────── */
  if (req.simulate === true) {
    return {
      status: 200,
      networkCalls: 0,
      secretsWritten: [],
      body: {
        ok: true,
        mode: 'simulation',
        simulated: true,
        integrationId,
        provider,
        httpStatus: 200,
        secretRef: `mock:${integrationId}${provider ? `-${provider}` : ''}`,
        testedAt: deps.now(),
        note: 'Simulated connect — no provider call was made and no credential was stored.',
      },
    };
  }

  /* ── FAIL CLOSED — no declared harmless test, so no claim can be made ──── */
  if (!test) {
    return {
      status: 400,
      networkCalls: 0,
      secretsWritten: [],
      body: {
        ok: false,
        code: 'TEST_ENDPOINT_NOT_DECLARED',
        error:
          `No harmless test endpoint is declared for '${integrationId}/${provider || '(default)'}'. ` +
          'Nothing was stored. Declare an evidence-backed endpoint in ' +
          'supabase/functions/_shared/providerConnect.ts before a real key can be verified.',
      },
    };
  }

  if (!credential) {
    return {
      status: 400,
      networkCalls: 0,
      secretsWritten: [],
      body: {
        ok: false,
        code: 'CREDENTIAL_REQUIRED',
        error: 'An API key is required. Nothing was stored.',
      },
    };
  }

  /* ── REAL TEST — a genuine call, then (only on success) a vault write ──── */
  let networkCalls = 0;
  let res: ConnectTransportResponse;
  try {
    networkCalls += 1;
    /* §Stage 9 — a FORM body wins over a JSON one, and sets its own Content-Type. HMRC refuses
       credentials in a query string and accepts nothing but `x-www-form-urlencoded`. */
    const form = test.formBody ? test.formBody(credential, fields) : null;
    const requestHeaders = form
      ? { ...test.headers(credential, fields), 'Content-Type': 'application/x-www-form-urlencoded' }
      : test.headers(credential, fields);
    const requestBody = form
      ? new URLSearchParams(form).toString()
      : test.body
      ? JSON.stringify(test.body(credential, fields))
      : undefined;
    res = await deps.transport(materialise(test.url, credential, fields), {
      method: test.method,
      headers: requestHeaders,
      ...(requestBody !== undefined ? { body: requestBody } : {}),
    });
  } catch (err) {
    return {
      status: 502,
      networkCalls,
      secretsWritten: [],
      body: {
        ok: false,
        mode: 'real',
        simulated: false,
        code: 'PROVIDER_UNREACHABLE',
        error: `Could not reach ${test.url}: ${err instanceof Error ? err.message : String(err)}`,
      },
    };
  }

  if (!res.ok) {
    const raw = await res.text().catch(() => '');
    return {
      status: 400,
      networkCalls,
      secretsWritten: [],
      body: {
        ok: false,
        mode: 'real',
        simulated: false,
        httpStatus: res.status,
        code: 'CREDENTIAL_REJECTED',
        error: honestError(res.status, raw),
      },
    };
  }

  /* The test passed. Store it — and if storage fails, say so: a verified key
     that was NOT stored is not a connection. */
  const name = deps.secretName(integrationId, provider);
  /**
   * §Stage Integrations-1 (2026-12-07) — STORE EVERY SUBMITTED FIELD, NOT JUST THE KEY.
   *
   * This was a real defect. The write stored `credential` (`fields.api_key`) and
   * nothing else, so a provider that authenticates with a PAIR — DHL MyDHL
   * (`api_key` + `api_secret`), Payoneer (`api_key` + `client_secret` +
   * `program_id`) — would have been stored with its second half SILENTLY DROPPED.
   * The provider client would then be handed an incomplete credential, and the
   * reader (`parseCredentialBlob`) already EXPECTS a JSON blob, so the two halves
   * of the design disagreed.
   *
   * One field (the common case) still stores the bare value, byte-for-byte as
   * before, so every existing single-key connection is unchanged. Two or more
   * fields store a JSON blob — which is exactly what `parseCredentialBlob` reads.
   */
  const blob = Object.fromEntries(
    Object.entries(fields)
      .map(([k, v]) => [k, String(v ?? '').trim()] as const)
      .filter(([, v]) => v.length > 0)
  );
  const storedValue = Object.keys(blob).length > 1 ? JSON.stringify(blob) : credential;
  const stored = await deps.writeSecret(
    name,
    storedValue,
    `Mercenta integration credential for ${integrationId}${provider ? ` (${provider})` : ''}`
  );
  if (!stored) {
    return {
      status: 502,
      networkCalls,
      secretsWritten: [],
      body: {
        ok: false,
        mode: 'real',
        simulated: false,
        httpStatus: res.status,
        code: 'VAULT_WRITE_FAILED',
        error:
          'The key was accepted by the provider but could NOT be stored in Vault, so no connection ' +
          'was created. Check the Supabase service-role key and the vault extension.',
      },
    };
  }

  return {
    status: 200,
    networkCalls,
    secretsWritten: [name],
    body: {
      ok: true,
      mode: 'real',
      simulated: false,
      integrationId,
      provider,
      httpStatus: res.status,
      secretRef: `vault:${name}`,
      testedAt: deps.now(),
      note: 'Real test call succeeded and the credential was stored server-side in Vault.',
    },
  };
}
