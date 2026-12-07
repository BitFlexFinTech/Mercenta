/**
 * §Stage 0.4x — `platform-super-admin-ai-keys` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `GET /api/super-admin/ai-keys` was served only by the local Node server, so on the static host
 * the Super-Admin AI-keys screen could not load.
 *
 * SECURITY — THE WHOLE POINT OF THIS FUNCTION. The screen lists the AI features and, for each, ONLY
 * whether a key is set and its MASKED form. **A key VALUE is never returned, never logged and never
 * echoed.** The catalog + the masker are copied VERBATIM from the platform's own `server/aiRegistry.ts`
 * (`_shared/aiRegistry.ts`), so the masking rule is the same one the server used.
 *
 * AUTHORISED. Session REQUIRED (401 without); the caller must be a SUPER ADMIN (403 otherwise), exactly
 * as `requireAuth, requireSuperAdmin` did.
 *
 * DEFERRED, DELIBERATELY — the two WRITE paths (`POST …/:featureId` and `POST …/:featureId/test`):
 *   · the POST **stores an API key**, and in this architecture there is NO settled home for a
 *     runtime-set key — a Supabase FUNCTION SECRET cannot be written by the app, and this project keeps
 *     secret VALUES out of the database by design. That is an OWNER DECISION (recorded in
 *     PROJECT_STATUS.md), not something to guess at.
 *   · the `/:featureId/test` path calls the PROVIDER (OpenRouter), so it belongs with the credential
 *     activation.
 * Neither is faked here.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';
import {
  OPENROUTER_MAX_PAID_MODEL,
  OPENROUTER_MODEL_OPTIONS,
  OPENROUTER_RATE_LIMIT_NOTE,
  createInitialAiFeatureStore,
  serializeAiFeaturesPublic,
  type AiFeatureId,
  type AiFeatureSecretEntry,
} from '../_shared/aiRegistry.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
  });
}

const denoEnv = (key: string): string | undefined =>
  typeof Deno !== 'undefined' ? Deno.env.get(key) : undefined;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-super-admin-ai-keys', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'AI_KEYS_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'AI_KEYS_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'AI_KEYS_UNAUTHORIZED' }, 401);
  if (String(session.tier ?? '') !== 'super_admin') {
    return json(
      { error: 'SUPER_ADMIN_REQUIRED — AI keys are restricted to Super Admin.' },
      403
    );
  }

  /* The store STARTS EMPTY (the server's own fresh state). Any stored entries are read from
     `platform_admin_state` and are serialised MASKED — a raw key never leaves this function. */
  const store = createInitialAiFeatureStore();
  try {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.aiFeatureKeys&select=payload&limit=100`,
      { headers: { apikey: service, Authorization: `Bearer ${service}` } }
    );
    if (res.ok) {
      for (const row of (await res.json()) as Array<{ payload?: AiFeatureSecretEntry }>) {
        const p = row.payload;
        if (p && typeof p.featureId === 'string' && p.featureId in store) {
          store[p.featureId as AiFeatureId] = { ...store[p.featureId as AiFeatureId], ...p };
        }
      }
    }
  } catch {
    /* a missing table/row is not an error — the store stays at its defaults */
  }

  return json(
    {
      ok: true,
      maxPaidModel: OPENROUTER_MAX_PAID_MODEL,
      rateLimitNote: OPENROUTER_RATE_LIMIT_NOTE,
      modelOptions: OPENROUTER_MODEL_OPTIONS,
      hasServerMasterFallback: Boolean((denoEnv('OPENROUTER_MASTER_API_KEY') ?? '').trim()),
      features: serializeAiFeaturesPublic(store),
    },
    200
  );
});
