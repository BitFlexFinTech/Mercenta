/**
 * §Stage-7 — REAL integration test calls.
 *
 * Each "Test Connection & Save" performs an actual authenticated ping to the
 * provider. No fake success messages: success requires the API to accept the
 * key; anything else is reported verbatim as "Needs attention".
 *
 * `fetchImpl` is injectable for tests; production uses the browser fetch.
 */

export interface PingResult {
  ok: boolean;
  httpStatus?: number;
  /** Authentic failure text — surfaced verbatim in the card, never replaced. */
  error?: string;
  data?: unknown;
}

export type PingFetch = (url: string, init?: RequestInit) => Promise<Response>;

async function fetchWithTimeout(
  fetchImpl: PingFetch,
  url: string,
  init: RequestInit,
  ms = 9000
): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetchImpl(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function classify(res: Response, data: unknown): PingResult {
  const anyData = data as { error?: string; ok?: boolean } | undefined;
  const apiError =
    anyData && typeof anyData === 'object'
      ? anyData.error ?? (anyData.ok === false ? 'API reported an error' : undefined)
      : undefined;
  const ok = res.ok && !apiError;
  return {
    ok,
    httpStatus: res.status,
    ...(ok ? { data } : { error: apiError ?? `HTTP ${res.status}` }),
  };
}

export async function pingOpenRouter(
  key: string,
  fetchImpl: PingFetch = fetch
): Promise<PingResult> {
  try {
    const res = await fetchWithTimeout(
      fetchImpl,
      'https://openrouter.ai/api/v1/auth/key',
      { method: 'GET', headers: { Authorization: `Bearer ${key}` } }
    );
    return classify(res, await res.json().catch(() => undefined));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * §IMAGERY (2026-11-20) — Google Gemini.
 *
 * Lists one model, which proves the key is accepted by the Generative Language
 * API while generating nothing. A key that can list models is a key the imagery
 * generator can then use.
 */
export async function pingGemini(
  key: string,
  fetchImpl: PingFetch = fetch
): Promise<PingResult> {
  try {
    const res = await fetchWithTimeout(
      fetchImpl,
      'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1',
      { method: 'GET', headers: { 'x-goog-api-key': key } }
    );
    return classify(res, await res.json().catch(() => undefined));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function pingHunter(
  key: string,
  fetchImpl: PingFetch = fetch
): Promise<PingResult> {
  try {
    const res = await fetchWithTimeout(
      fetchImpl,
      `https://api.hunter.io/v2/account?api_key=${encodeURIComponent(key)}`,
      { method: 'GET' }
    );
    return classify(res, await res.json().catch(() => undefined));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function pingInstantly(
  key: string,
  fetchImpl: PingFetch = fetch
): Promise<PingResult> {
  try {
    const res = await fetchWithTimeout(
      fetchImpl,
      `https://api.instantly.ai/api/v1/account/list?api_key=${encodeURIComponent(key)}`,
      { method: 'GET' }
    );
    return classify(res, await res.json().catch(() => undefined));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function pingApollo(
  key: string,
  fetchImpl: PingFetch = fetch
): Promise<PingResult> {
  try {
    const res = await fetchWithTimeout(fetchImpl, 'https://api.apollo.io/v1/auth/health', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: key }),
    });
    return classify(res, await res.json().catch(() => undefined));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * §Stage Integrations-1 (2026-12-07) — RESEND REPLACES POSTMARK / SENDGRID.
 *
 * The platform SENDS through Resend (`server/mailSend.ts` →
 * `https://api.resend.com/emails`), so the Email card's ping is now Resend's.
 * Postmark and SendGrid were removed rather than left beside it: keeping a ping
 * for a provider the platform does not use is the same defect as the card naming
 * the wrong provider.
 *
 * The call reads the sending-domain list and sends no email.
 */
export async function pingResend(
  key: string,
  fetchImpl: PingFetch = fetch
): Promise<PingResult> {
  try {
    const res = await fetchWithTimeout(fetchImpl, 'https://api.resend.com/domains', {
      headers: { Authorization: `Bearer ${key}` },
    });
    return classify(res, await res.json().catch(() => undefined));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * §BATCH1b — DOES THIS PROVIDER HAVE A SERVER-SIDE LIVE TEST?
 *
 * The wizard must NOT try to verify a provider that has no API at all (CSV import),
 * and must NOT claim one is verified. This is the CLIENT's declaration of which
 * providers have a harmless live test.
 *
 * It must stay IDENTICAL to the server's declared set
 * (`supabase/functions/_shared/providerConnect.ts → PROVIDER_TESTS`), and
 * `scripts/validate-connect-wizard-backend.mjs` DERIVES BOTH and fails if they
 * diverge — so the two can never drift into a state where the wizard asks for a
 * verification the backend will refuse, or vice versa.
 */
export const LIVE_TEST_ENDPOINTS: ReadonlyArray<{ integrationId: string; provider: string }> = [
  { integrationId: 'openrouter', provider: '' },
  { integrationId: 'gemini', provider: '' },
  { integrationId: 'hunter', provider: '' },
  { integrationId: 'instantly', provider: '' },
  /* §Stage Integrations-1 (2026-12-07) — email is RESEND, and the seven cards
     that previously had NO declared test (so their Save always failed) plus the
     two that had no form fields at all are now declared here too. This list must
     stay IDENTICAL to the server's PROVIDER_TESTS. */
  { integrationId: 'email', provider: 'resend' },
  { integrationId: 'lead_sourcing', provider: 'apollo' },
  { integrationId: 'lead_sourcing', provider: 'instantly' },
  { integrationId: 'keepa', provider: '' },
  { integrationId: 'firecrawl', provider: '' },
  { integrationId: 'companies_house', provider: '' },
  { integrationId: 'hmrc', provider: '' },
  { integrationId: 'wise', provider: '' },
  { integrationId: 'usertour', provider: '' },
  { integrationId: 'dhl', provider: '' },
  { integrationId: 'payoneer', provider: '' },
  { integrationId: 'xero', provider: '' },
  /* §Stage Integrations-2 (2026-12-07) — the two new cards WITH a real test.
     Palletline, Delta Fulfillment and Rakazo are deliberately ABSENT: no harmless
     endpoint is evidenced for them, so they take the wizard's manual path rather
     than being given an invented one. */
  { integrationId: 'printful', provider: '' },
  { integrationId: 'sentry', provider: '' },
  /* §Stage 9 (2026-12-08) — EasyPost. The declared harmless test is a read-only GET of the account's
     ADDRESS BOOK with HTTP Basic auth (the key as the username, an EMPTY password).
     §CORRECTED THE SAME DAY: the first version used `/v2/users`, which EasyPost answers
     `403 MODE.UNAUTHORIZED — "This resource requires a production API Key to access."`, so a valid
     TEST key could never pass. `/v2/addresses` answers `200 {"addresses":[],"has_more":false}` with a
     test key. A bad key answers `403 APIKEY.INACTIVE`; `401` only when no credential is sent — so
     ONLY a 2xx counts as verified and every other status is reported verbatim. */
  { integrationId: 'easypost', provider: '' },
  /* §Stage Integrations-4 (2026-12-07) — the two Amazon cards: the live test is
     Login With Amazon's own token exchange. */
  { integrationId: 'amazon_sp_api', provider: '' },
  { integrationId: 'amazon_ads', provider: '' },
];

export function hasLiveTestEndpoint(integrationId: string, provider: string): boolean {
  const p = provider.toLowerCase();
  return LIVE_TEST_ENDPOINTS.some(
    (e) => e.integrationId === integrationId && e.provider.toLowerCase() === p
  );
}

/** Dispatch a real ping for an integration card + chosen provider. */

export async function pingForService(
  integrationId: string,
  provider: string,
  key: string,
  fetchImpl?: PingFetch
): Promise<PingResult | null> {
  const p = provider.toLowerCase();
  switch (integrationId) {
    case 'openrouter':
      return pingOpenRouter(key, fetchImpl);
    case 'hunter':
      return pingHunter(key, fetchImpl);
    case 'instantly':
      return pingInstantly(key, fetchImpl);
    case 'email':
      return pingResend(key, fetchImpl);
    case 'lead_sourcing':
      if (p === 'apollo') return pingApollo(key, fetchImpl);
      if (p === 'instantly') return pingInstantly(key, fetchImpl);
      return null; // CSV import: no live API to ping
    default:
      return null;
  }
}
