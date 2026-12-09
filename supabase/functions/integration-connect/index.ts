/**
 * §BATCH1b — THE `integration-connect` EDGE FUNCTION (the wizard's steps 2 + 3).
 *
 * The ONE server-side connect endpoint the Integrations wizard calls for an
 * API-key provider. It runs the harmless provider test, stores the credential in
 * Vault on success, and returns ONLY the reference — the browser never holds a
 * real secret and never has to reach the provider directly.
 *
 * AUTHORISATION: a LIVE connect writes a credential and performs a provider call,
 * so it requires a verified operator session — the same rule `payouts-transfer`
 * and the provider proxies apply. SIMULATION needs no role: it makes no call and
 * stores nothing, which is what keeps the demo usable without credentials.
 *
 * Deploy with JWT verification ON: `supabase functions deploy integration-connect`
 * (never --no-verify-jwt).
 */
import { handleProviderConnect, type ConnectRequest } from '../_shared/providerConnect.ts';
import { credentialSecretName, writeVaultSecret, readVaultSecret, listVaultSecretNames } from '../_shared/vault.ts';
import { rotateCredentials, CREDENTIAL_PREFIX } from '../_shared/credentialRotation.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { defaultLiveFetch } from '../_shared/liveFetch.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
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
  const limited = rateLimitGuard(req, 'integration-connect', corsHeaders());
  if (limited) return limited;
  if (req.method !== 'POST') return json({ ok: false, error: 'POST required.' }, 405);

  const params = new URL(req.url).searchParams;
  const action = (params.get('action') ?? '').trim();

  /* ═══ §Stage Integrations-3 (2026-12-07) — ROTATE ═══════════════════════════
   * `?action=rotate&integrationId=<id>` rotates ONE card's credential;
   * `?action=rotate-all` rotates every stored credential.
   *
   * Rotation RE-WRITES each stored secret (which re-encrypts it with a fresh IV
   * under the current vault key) and BUMPS the recorded key version — the same
   * contract `platform-spapi-ops?action=rotate-key` already uses for the SP-API
   * vault. A credential that is not stored is SKIPPED, never counted as rotated,
   * and a failed write makes the whole rotation NOT complete (`ok:false`, 500).
   *
   * Operator-only, exactly like a live connect: this touches Mercenta's own
   * credentials for every provider. No value is read out, printed or returned.
   * ═══════════════════════════════════════════════════════════════════════════ */
  if (action === 'rotate' || action === 'rotate-all') {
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
            'OPERATOR_REQUIRED — rotating a stored credential requires a verified operator session (super_admin or admin_staff).',
        },
        403
      );
    }

    const url = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/$/, '');
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!url || !service) return json({ ok: false, code: 'ROTATION_SERVICE_UNAVAILABLE' }, 503);
    const svcHeaders = {
      apikey: service,
      Authorization: `Bearer ${service}`,
      'Content-Type': 'application/json',
    };

    const prefix =
      action === 'rotate-all'
        ? CREDENTIAL_PREFIX
        : credentialSecretName((params.get('integrationId') ?? '').trim(), '');
    if (action === 'rotate' && prefix === CREDENTIAL_PREFIX) {
      return json(
        { ok: false, code: 'INTEGRATION_REQUIRED', error: 'Name the integration to rotate.' },
        400
      );
    }

    /* The version the NEXT one continues from — read, never invented. */
    const readMeta = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.credentialRotation&id=eq.main&select=payload&limit=1`,
      { headers: svcHeaders }
    );
    const meta = readMeta.ok
      ? ((await readMeta.json()) as Array<{ payload?: { keyVersion?: number } }>)[0]?.payload
      : null;
    const previous = Number(meta?.keyVersion ?? 1);

    const result = await rotateCredentials(
      previous,
      {
        listNames: listVaultSecretNames,
        readSecret: readVaultSecret,
        writeSecret: (name, value) =>
          writeVaultSecret(name, value, 'Mercenta integration credential (rotated)'),
        now: () => new Date().toISOString(),
      },
      prefix
    );

    const metaPersisted = await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...svcHeaders, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'credentialRotation',
        id: 'main',
        brand_id: null,
        vertical: 'core',
        payload: {
          keyVersion: result.keyVersion,
          rotatedAt: result.rotatedAt,
          lastPrefix: prefix,
          rotatedCount: result.rotated.length,
        },
      }),
    }).then((r) => r.ok);

    return json(
      {
        ok: result.ok,
        keyVersion: result.keyVersion,
        rotatedAt: result.rotatedAt,
        /* NAMES only — a rotated secret's VALUE is never returned. */
        rotated: result.rotated,
        skipped: result.skipped,
        failed: result.failed,
        metaPersisted,
        actorId: operator.actorId,
      },
      result.ok ? 200 : 500
    );
  }

  let body: ConnectRequest;
  try {
    body = (await req.json()) as ConnectRequest;
  } catch {
    return json({ ok: false, code: 'BAD_REQUEST', error: 'A JSON body is required.' }, 400);
  }

  const simulate = body.simulate === true;
  if (!simulate) {
    /* §Stage 9 (2026-12-08) — SIGNATURE-VERIFIED, not merely decoded (see the note above). */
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
          simulated: false,
          code: 'OPERATOR_REQUIRED',
          error:
            'OPERATOR_REQUIRED — connecting a live provider requires a verified operator session (super_admin or admin_staff).',
        },
        403
      );
    }
  }

  const outcome = await handleProviderConnect(body, {
    transport: defaultLiveFetch,
    writeSecret: writeVaultSecret,
    secretName: credentialSecretName,
    now: () => new Date().toISOString(),
  });

  return json(outcome.body, outcome.status);
});
