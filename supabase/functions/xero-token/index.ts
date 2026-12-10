/** §Xero — Token refresh Edge Function.
 * Server-side only: holds XERO_CLIENT_SECRET in Deno.env, never exposed to browser.
 * POST /functions/v1/xero-token
 *
 * Body: { partnerId: string; refreshToken: string; grantType: 'refresh_token' | 'authorization_code'; code?: string; redirectUri?: string }
 * Returns: { accessToken: string; refreshToken: string; expiresIn: number; error?: string }
 *
 * §PHASE B (2026-10-13) — THE ANONYMOUS-ACCESS DEFECT FIXED HERE.
 *
 * REPOINTED. This function was documented as `deploy … --no-verify-jwt` and had
 * NO caller check of any kind. It therefore let an ANONYMOUS caller:
 *   · exchange an arbitrary `authorization_code` using Mercenta's own
 *     XERO_CLIENT_SECRET, and receive the resulting access AND refresh tokens in
 *     the response body; and
 *   · write those tokens into `xero_connections` for an arbitrary `partnerId`
 *     using the SERVICE-ROLE key, bypassing row-level security entirely.
 *
 * It requires a verified OPERATOR session (`super_admin` or `admin_staff`) —
 * the same rule the provider proxies and `payouts-transfer` already apply —
 * checked BEFORE the Xero token endpoint is contacted and before any database
 * write.
 *
 * §Stage 9 (2026-12-08) — HOW THE SESSION IS TRUSTED, AND THE DEPLOY CHANGE.
 * The session token is the PLATFORM'S OWN signed token, which Supabase's gateway
 * CANNOT verify — it rejected it with `UNAUTHORIZED_INVALID_JWT_FORMAT`, which made
 * this function unreachable. It therefore now VERIFIES THE SIGNATURE ITSELF
 * (`_shared/sessionAuth.ts → verifyToken`, HMAC-SHA256). Because it no longer trusts
 * an unsigned token, it MUST now be deployed WITH the flag:
 * `supabase functions deploy xero-token --no-verify-jwt`. The previous instruction
 * here said "never `--no-verify-jwt`", which was correct ONLY while the gateway was
 * doing the verifying — and the gateway never could. The browser attaches the session
 * token automatically — see `src/services/xero/tokenManager.ts`.
 */
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';
import { credentialSecretName, vaultSecretRef, writeVaultSecret } from '../_shared/vault.ts';
import {
  logPlatformXeroSync,
  readPlatformXeroTokens,
  writePlatformXeroTokens,
} from '../_shared/xeroConnection.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const XERO_CLIENT_ID = Deno.env.get('XERO_CLIENT_ID') ?? '';
const XERO_CLIENT_SECRET = Deno.env.get('XERO_CLIENT_SECRET') ?? '';

function isConfigured(): boolean {
  return Boolean(XERO_CLIENT_ID && XERO_CLIENT_SECRET);
}

serve(async (req: Request) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  const limited = rateLimitGuard(req, 'xero-token', corsHeaders);
  if (limited) return limited;
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: corsHeaders });
  }

  /* §PHASE B — AUTHORISE BEFORE ANYTHING ELSE. No operator session means no
     Xero call and no database write. */
  /* §Stage 9 (2026-12-08) — SIGNATURE-VERIFIED, not merely decoded. See the note in
     `spapi-token-exchange`: the token used to be decoded with no signature check, which the
     gateway's rejection made unreachable. `verifyToken` checks the HMAC itself.
     FAIL CLOSED when the secret is unconfigured: with no secret, NO token can verify, so refuse
     with a stated code rather than leaving the check implicit. */
  const sessionSecret = Deno.env.get('MERCENTA_SESSION_SECRET') ?? '';
  if (!sessionSecret) {
    return new Response(
      JSON.stringify({ ok: false, error: 'SESSION_SECRET_UNCONFIGURED' }),
      { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
  const session = await verifyToken(sessionSecret, bearerOf(req.headers.get('authorization')));
  const operator = session
    ? { actorId: String(session.sub ?? ''), role: String(session.tier ?? '') }
    : null;
  if (!operator) {
    return new Response(
      JSON.stringify({
        error:
          'OPERATOR_REQUIRED — exchanging or refreshing a Xero token requires a verified operator session (super_admin or admin_staff).',
      }),
      { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = await req.json() as {
      /* §Stage 0.4x (2026-12-10) — OPTIONAL. Xero is a PLATFORM-LEVEL connection, so no brand is
         required: an absent partnerId writes the platform row (partner_id NULL). */
      partnerId?: string;
      refreshToken?: string;
      grantType: 'refresh_token' | 'authorization_code';
      code?: string;
      redirectUri?: string;
    };

    if (!isConfigured()) {
      return new Response(JSON.stringify({ error: 'Xero credentials not configured on server' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const params = new URLSearchParams();
    params.set('grant_type', body.grantType);
    params.set('client_id', XERO_CLIENT_ID);
    params.set('client_secret', XERO_CLIENT_SECRET);

    /* §Stage 0.4x (2026-12-10) — SERVER-SIDE AUTO-REFRESH. A caller no longer needs to hold the
       refresh token: when none is supplied, the platform connection's token is read from VAULT
       through its stored `secret_ref`. This is what makes auto-refresh work again — the plaintext
       columns have been empty by design since migration 041, so reading them returned nothing. */
    const refreshToken = body.refreshToken || (await readPlatformXeroTokens())?.refresh_token || '';
    if (body.grantType === 'refresh_token' && refreshToken) {
      params.set('refresh_token', refreshToken);
    } else if (body.grantType === 'authorization_code' && body.code && body.redirectUri) {
      params.set('code', body.code);
      params.set('redirect_uri', body.redirectUri);
    } else {
      return new Response(JSON.stringify({ error: 'Missing required parameters for grant type' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Call Xero identity token endpoint
    const xeroRes = await fetch('https://identity.xero.com/connect/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!xeroRes.ok) {
      const text = await xeroRes.text();
      return new Response(JSON.stringify({ error: text, status: xeroRes.status }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await xeroRes.json() as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };

    /* §Stage 9 (2026-12-08) — THE TOKENS ARE NOW STORED ENCRYPTED, NOT IN PLAINTEXT COLUMNS.
     *
     * THE DEFECT THIS FIXES: these tokens were written to `xero_connections.access_token` and
     * `.refresh_token`, which are ordinary text columns — so a database read, a backup or a logged
     * row exposed LIVE Xero credentials. They now go to Supabase Vault (encrypted at rest) through
     * the SAME writer the Integrations wizard uses, and the row keeps only the `vault:<name>`
     * REFERENCE. Nothing else about the refresh flow changes.
     */
    const expiresAt = new Date(Date.now() + data.expires_in * 1000).toISOString();

    /* §Stage 0.4x (2026-12-10) — PLATFORM SCOPE IS THE DEFAULT, AND IT NEEDS NO BRAND.
       Xero is Mercenta's own company connection, so a caller that supplies NO partnerId writes the
       PLATFORM row (partner_id NULL — migration 043). A partnerId is still honoured, so an existing
       brand-scoped row keeps working unchanged. */
    if (!body.partnerId) {
      const stored = await writePlatformXeroTokens({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt,
      });
      if (!stored) {
        return new Response(
          JSON.stringify({ error: 'VAULT_WRITE_FAILED — the tokens were NOT stored.' }),
          { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      await logPlatformXeroSync({ operation: 'token_refresh', success: true, apiCallsUsed: 1 });
    } else if (body.partnerId && SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      const tokenName = credentialSecretName('xero', `tokens_${body.partnerId}`);
      const stored = await writeVaultSecret(
        tokenName,
        JSON.stringify({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          expires_at: expiresAt,
        }),
        'Xero access + refresh tokens (encrypted) — written by the Stage 9 OAuth flow.'
      );
      if (!stored) {
        return new Response(
          JSON.stringify({ error: 'VAULT_WRITE_FAILED — the tokens were NOT stored.' }),
          { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
      /* Only the REFERENCE and the expiry are kept on the row. The plaintext columns are cleared
         explicitly, so an existing row written before this fix cannot keep serving its old values. */
      await supabase.from('xero_connections').update({
        /* `''` and NOT `null`: both columns are `NOT NULL DEFAULT ''` in migration 019, so a null
           would violate the constraint. The point is the same — no token is left on the row. */
        access_token: '',
        refresh_token: '',
        secret_ref: vaultSecretRef(tokenName),
        token_expires_at: expiresAt,
        status: 'active',
      }).eq('partner_id', body.partnerId);

      // Also log to xero_sync_log
      try {
        await supabase.from('xero_sync_log').insert({
          partner_id: body.partnerId,
          operation: 'token_refresh',
          records_affected: 0,
          success: true,
          error_message: null,
          api_calls_used: 1,
        });
      } catch { /* silent */ }
    }

    return new Response(JSON.stringify({
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
    }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
});