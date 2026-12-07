/**
 * §BATCH1b — the client side of the connect backend.
 *
 * ONE place builds the Edge-Function URL and ONE shape is returned, so the wizard
 * never hand-rolls a fetch and can never mistake a network failure for a success.
 *
 * FAIL-CLOSED BY CONSTRUCTION: anything that is not a parsed `{ ok: true }` from the
 * function is reported as a failure. An unreachable/deployed-elsewhere function
 * yields `CONNECT_SERVICE_UNAVAILABLE` — never a pretend connection.
 *
 * The credential is sent ONCE, server-side only; it is never persisted here.
 */

export interface ServerConnectResult {
  ok: boolean;
  mode?: 'real' | 'simulation' | string;
  simulated?: boolean;
  secretRef?: string;
  httpStatus?: number;
  marketplaceId?: string;
  expiresIn?: number;
  code?: string;
  error?: string;
  /* §Stage Integrations-3 — rotation. NAMES only; a value is never returned. */
  keyVersion?: number;
  rotatedAt?: string;
  rotated?: string[];
  skipped?: string[];
  failed?: string[];
  metaPersisted?: boolean;
}

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

/** `${supabaseUrl}/functions/v1/...`, or the same-origin proxy fallback. */
export function functionsBase(): string {
  const supabaseUrl =
    typeof import.meta !== 'undefined' && import.meta.env.VITE_SUPABASE_URL
      ? (import.meta.env.VITE_SUPABASE_URL as string).replace(/\/$/, '')
      : '';
  return supabaseUrl ? `${supabaseUrl}/functions/v1` : '/api/functions/v1';
}

function anonKey(): string {
  return typeof import.meta !== 'undefined' && import.meta.env.VITE_SUPABASE_ANON_KEY
    ? (import.meta.env.VITE_SUPABASE_ANON_KEY as string)
    : '';
}

async function postFunction(
  name: string,
  payload: Record<string, unknown>,
  fetchImpl: FetchLike,
  accessToken?: string | null
): Promise<ServerConnectResult> {
  try {
    /* §Stage Integrations-3 (2026-12-07) — SEND THE OPERATOR TOKEN, NOT THE ANON KEY.
       These functions are deployed with JWT verification ON and read the operator role
       from the token's `app_metadata`. This used to fall back to the ANON key, so the
       function saw an anonymous caller and refused every live connect and every rotation
       with OPERATOR_REQUIRED — the browser was never signed in as far as it could tell.
       The Supabase session token is now fetched here, the same way
       `src/lib/catalog/csvImport.ts` already does it. Fail-closed: if there is no
       session the anon key is still sent, and the function refuses honestly. */
    let token = accessToken ?? null;
    if (!token) {
      try {
        const mod = await import('@/lib/supabase');
        token = (await mod.supabase?.auth.getSession())?.data.session?.access_token ?? null;
      } catch {
        token = null;
      }
    }
    const res = await fetchImpl(`${functionsBase()}/${name}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token ?? anonKey()}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as ServerConnectResult;
    if (typeof data?.ok !== 'boolean') throw new Error('unexpected response shape');
    return data;
  } catch (err) {
    return {
      ok: false,
      code: 'CONNECT_SERVICE_UNAVAILABLE',
      error:
        `The connect service (${name}) could not be reached, so NOTHING was verified or stored. ` +
        `Deploy the Supabase Edge Function first. (${err instanceof Error ? err.message : String(err)})`,
    };
  }
}

/** Harmless provider test + Vault write, server-side. */
export function connectProvider(args: {
  integrationId: string;
  provider: string;
  fields: Record<string, string>;
  accessToken?: string | null;
  simulate?: boolean;
  fetchImpl?: FetchLike;
}): Promise<ServerConnectResult> {
  return postFunction(
    'integration-connect',
    {
      integrationId: args.integrationId,
      provider: args.provider,
      fields: args.fields,
      ...(args.simulate ? { simulate: true } : {}),
    },
    args.fetchImpl ?? fetch,
    args.accessToken
  );
}

/** SP-API authorization-code exchange + Vault write, server-side. */
export function exchangeSpapiCode(args: {
  code: string;
  clientId: string;
  redirectUri: string;
  marketplaceId: string;
  accessToken?: string | null;
  simulate?: boolean;
  fetchImpl?: FetchLike;
}): Promise<ServerConnectResult> {
  return postFunction(
    'spapi-token-exchange',
    {
      code: args.code,
      clientId: args.clientId,
      redirectUri: args.redirectUri,
      marketplaceId: args.marketplaceId,
      ...(args.simulate ? { simulate: true } : {}),
    },
    args.fetchImpl ?? fetch,
    args.accessToken
  );
}

/**
 * §Stage Integrations-3 (2026-12-07) — ROTATE ONE CARD'S CREDENTIAL.
 *
 * Re-encrypts the stored secret (a fresh IV under the current vault key) and bumps
 * the recorded key version. Returns NAMES and a version — never a value. A card with
 * nothing stored is reported as `skipped`, not as rotated.
 */
export function rotateIntegrationCredential(args: {
  integrationId: string;
  accessToken?: string | null;
  fetchImpl?: FetchLike;
}): Promise<ServerConnectResult> {
  return postFunction(
    `integration-connect?action=rotate&integrationId=${encodeURIComponent(args.integrationId)}`,
    {},
    args.fetchImpl ?? fetch,
    args.accessToken
  );
}

/** §Stage Integrations-3 — ROTATE EVERY STORED CREDENTIAL ("Rotate All"). */
export function rotateAllIntegrationCredentials(
  args: { accessToken?: string | null; fetchImpl?: FetchLike } = {}
): Promise<ServerConnectResult> {
  return postFunction(
    'integration-connect?action=rotate-all',
    {},
    args.fetchImpl ?? fetch,
    args.accessToken
  );
}

