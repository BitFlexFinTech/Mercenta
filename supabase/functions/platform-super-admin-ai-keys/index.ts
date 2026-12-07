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
  AI_FEATURES_CATALOG,
  ALLOWED_OPENROUTER_MODEL_IDS,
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
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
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

  const params = new URL(req.url).searchParams;

  /** The store the SCREEN sees: the NON-SECRET config from the database + each key's presence and mask
   *  read from THIS function's own environment. A raw key never leaves this function. */
  const loadStore = async (): Promise<Record<AiFeatureId, AiFeatureSecretEntry>> => {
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
            /* the DB holds CONFIG only — a stored key value is discarded here, never trusted */
            store[p.featureId as AiFeatureId] = { ...store[p.featureId as AiFeatureId], ...p, rawApiKey: '' };
          }
        }
      }
    } catch {
      /* a missing table/row is not an error — the store stays at its defaults */
    }
    /* §Stage 0.4y — THE OWNER'S DECISION (option B): an API key is a DEPLOYMENT SECRET, set OUTSIDE the
       app. Its presence + mask are read from the function's OWN environment, never from the database. */
    for (const def of AI_FEATURES_CATALOG) {
      const envKey = (denoEnv(`OPENROUTER_KEY_${def.id.toUpperCase()}`) ?? '').trim();
      if (envKey) store[def.id] = { ...store[def.id], rawApiKey: envKey };
    }
    return store;
  };

  /* ── action=update — the NON-SECRET config write (the server's `POST …/ai-keys/:featureId`). ──── */
  if (params.get('action') === 'update') {
    const featureId = (params.get('featureId') ?? '').trim();
    const def = AI_FEATURES_CATALOG.find((d) => d.id === featureId);
    if (!def) return json({ error: 'AI_FEATURE_NOT_FOUND' }, 404);
    const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
    if (typeof body.selectedModel === 'string' && !ALLOWED_OPENROUTER_MODEL_IDS.has(body.selectedModel.trim())) {
      return json(
        {
          error: `MODEL_EXCEEDS_POLICY — Allowed OpenRouter models are free tiers or up to ${OPENROUTER_MAX_PAID_MODEL}.`,
        },
        400
      );
    }
    /* §Stage 0.4y — REFUSED, never silently ignored: a key is NOT saved from this screen (owner option B). */
    if (body.apiKey !== undefined || body.clearKey !== undefined) {
      return json(
        {
          error:
            'API_KEY_IS_A_DEPLOYMENT_SECRET — An OpenRouter key is NOT saved from this screen. It is set as a Supabase function secret named OPENROUTER_KEY_<FEATURE> (and OPENROUTER_MASTER_API_KEY for the fallback) by the operator.',
        },
        400
      );
    }
    const readRow = await fetch(
      `${url}/rest/v1/platform_admin_state?select=payload&collection=eq.aiFeatureKeys&id=eq.${encodeURIComponent(
        featureId
      )}&limit=1`,
      { headers: { apikey: service, Authorization: `Bearer ${service}` } }
    );
    const existing = readRow.ok
      ? ((await readRow.json()) as Array<{ payload?: Record<string, any> }>)[0]?.payload
      : null;
    const next: Record<string, any> = {
      featureId,
      selectedModel:
        typeof body.selectedModel === 'string' && body.selectedModel.trim()
          ? body.selectedModel.trim()
          : existing?.selectedModel ?? def.defaultModel,
      allowMasterFallback:
        typeof body.allowMasterFallback === 'boolean'
          ? body.allowMasterFallback
          : existing?.allowMasterFallback ?? true,
      updatedAt: new Date().toISOString(),
      lastVerifiedAt: existing?.lastVerifiedAt ?? null,
      lastVerificationOk: existing?.lastVerificationOk ?? null,
      lastVerificationMessage: existing?.lastVerificationMessage ?? null,
      openRouterLabel: existing?.openRouterLabel ?? null,
      isFreeTierKey: existing?.isFreeTierKey ?? null,
    };
    const writeOk = await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: {
        apikey: service,
        Authorization: `Bearer ${service}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        collection: 'aiFeatureKeys',
        id: featureId,
        brand_id: null,
        vertical: 'core',
        payload: next,
      }),
    }).then((r) => r.ok);
    if (!writeOk) return json({ error: 'AI_FEATURE_WRITE_FAILED' }, 500);
    const masked = serializeAiFeaturesPublic(await loadStore());
    return json(
      { ok: true, feature: masked.find((f) => f.featureId === featureId) ?? null, features: masked },
      200
    );
  }

  return json(
    {
      ok: true,
      maxPaidModel: OPENROUTER_MAX_PAID_MODEL,
      rateLimitNote: OPENROUTER_RATE_LIMIT_NOTE,
      modelOptions: OPENROUTER_MODEL_OPTIONS,
      hasServerMasterFallback: Boolean((denoEnv('OPENROUTER_MASTER_API_KEY') ?? '').trim()),
      features: serializeAiFeaturesPublic(await loadStore()),
    },
    200
  );
});
