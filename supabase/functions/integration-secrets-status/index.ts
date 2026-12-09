/**
 * §PHASE B (2026-10-13) — `integration-secrets-status`.
 *
 * WHY THIS EXISTS
 * ---------------
 * The Integrations surface used to learn whether a provider key was present by
 * reading `import.meta.env['VITE_OPENROUTER_API_KEY']` IN THE BROWSER. Vite
 * inlines every `VITE_*` value into the public bundle, so that hint was only
 * available by shipping the key itself to every visitor. This function replaces
 * it: the answer now comes from the server, which reads Supabase Vault and
 * returns a NAME and a BOOLEAN — never a value.
 *
 * WHAT IT DELIBERATELY DOES NOT DO
 * -------------------------------
 * It never returns a secret, a fragment of one, its length, or a hash. It returns
 * `{ present: { <providerId>: true | false } }` and nothing else. A caller can
 * therefore learn only "Mercenta holds a key for this provider", which is exactly
 * what the operator hint needs and nothing more.
 *
 * AUTHORISATION: an operator session is REQUIRED (super_admin or admin_staff).
 * Knowing which providers Mercenta holds credentials for is business
 * intelligence, so it is not served to an anonymous caller. The check runs BEFORE
 * any Vault read, so an unauthorised request touches nothing.
 *
 * Deploy with JWT verification ON: `supabase functions deploy integration-secrets-status`
 * (never `--no-verify-jwt`).
 */
import { INTEGRATION_SECRET_PROVIDERS, secretPrefixFor } from '../_shared/integrationSecrets.ts';
import { listVaultSecretNames } from '../_shared/vault.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';
import { rateLimitGuard } from '../_shared/rateLimit.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    /*
     * §UI-PHASE CLICK-THROUGH FINDING (2026-12-07) — THE PREFLIGHT WAS REFUSED.
     *
     * The deployed console calls this function through the Supabase JS client, which
     * sends `x-client-info` (and `apikey`) on the request. This allowlist named only
     * `Content-Type, Authorization`, so the browser blocked the call outright:
     *
     *   Access to fetch at '.../integration-secrets-status' from origin
     *   'https://demo.mercenta.co.uk' has been blocked by CORS policy:
     *   Request header field x-client-info is not allowed by
     *   Access-Control-Allow-Headers in preflight response.
     *
     * Found by the first Playwright click-through against the deployed bundle. The
     * client's own headers are now allowed, so the presence probe can actually run.
     */
    'Access-Control-Allow-Headers':
      'Content-Type, Authorization, apikey, x-client-info, x-supabase-api-version',
  };
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'integration-secrets-status', corsHeaders());
  if (limited) return limited;
  if (req.method !== 'POST') return json({ ok: false, error: 'POST required.' }, 405);

  /* Authorisation BEFORE any Vault access. */
  /* §Stage 9 (2026-12-08) — SIGNATURE-VERIFIED, not merely decoded. See the note in
     `spapi-token-exchange`: the token used to be decoded with no signature check, which the
     gateway's rejection made unreachable. `verifyToken` checks the HMAC itself. */
  const session = await verifyToken(
    Deno.env.get('MERCENTA_SESSION_SECRET') ?? '',
    bearerOf(req.headers.get('authorization'))
  );
  const operator = session
    ? { actorId: String(session.sub ?? ''), role: String(session.tier ?? '') }
    : null;
  if (!operator) {
    return json(
      {
        ok: false,
        code: 'OPERATOR_REQUIRED',
        error:
          'OPERATOR_REQUIRED — listing Mercenta-held provider credentials requires a verified operator session.',
      },
      403
    );
  }

  let requested: string[] = [];
  try {
    const body = (await req.json()) as { providers?: unknown };
    if (Array.isArray(body.providers)) {
      requested = body.providers.filter((p): p is string => typeof p === 'string');
    }
  } catch {
    /* An empty body is allowed: the answer then covers every known provider. */
  }

  /* The ALLOWLIST is the authority — a caller may narrow it but never widen it. */
  const ids =
    requested.length > 0
      ? INTEGRATION_SECRET_PROVIDERS.filter((p) => requested.includes(p))
      : [...INTEGRATION_SECRET_PROVIDERS];

  const present: Record<string, boolean> = {};
  for (const id of ids) {
    const names = await listVaultSecretNames(secretPrefixFor(id));
    /* A boolean derived from NAMES. No value, no fragment, no length leaves here. */
    present[id] = names.length > 0;
  }

  return json({ ok: true, present }, 200);
});
