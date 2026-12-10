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
  writeVaultSecret,
  deleteVaultSecret,
  readVaultSecret,
} from '../_shared/vault.ts';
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

/* ── §Integrations Phase 5 — THE AI MODE (Simulation | Live) ────────────────────────────────────
   Stored in `platform_admin_state` (collection `aiConfig`, id `aiMode`). The DEFAULT is
   `simulation`. The MODE READ is PUBLIC — it is a single non-sensitive word that every user's AI
   seam needs to know — and returns ONLY `{ aiMode }`; the MODE WRITE is SUPER-ADMIN only. */
type AiMode = 'simulation' | 'live';
const AI_CONFIG_COLLECTION = 'aiConfig';

/** §Integrations Phase 5 — the Vault secret name for a feature's OpenRouter key. */
function aiKeySecretName(featureId: string): string {
  return `ai_openrouter_${featureId}`;
}

async function readAiMode(url: string, service: string): Promise<AiMode> {
  try {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?select=payload&collection=eq.${AI_CONFIG_COLLECTION}&id=eq.aiMode&limit=1`,
      { headers: { apikey: service, Authorization: `Bearer ${service}` } }
    );
    if (!res.ok) return 'simulation';
    const rows = (await res.json()) as Array<{ payload?: { aiMode?: string } }>;
    return rows[0]?.payload?.aiMode === 'live' ? 'live' : 'simulation';
  } catch {
    return 'simulation';
  }
}

async function writeAiMode(url: string, service: string, mode: AiMode): Promise<boolean> {
  return fetch(`${url}/rest/v1/platform_admin_state`, {
    method: 'POST',
    headers: {
      apikey: service,
      Authorization: `Bearer ${service}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      collection: AI_CONFIG_COLLECTION,
      id: 'aiMode',
      brand_id: null,
      vertical: 'core',
      payload: { aiMode: mode, updatedAt: new Date().toISOString() },
    }),
  })
    .then((r) => r.ok)
    .catch(() => false);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-super-admin-ai-keys', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'AI_KEYS_SERVICE_UNAVAILABLE' }, 503);

  const params = new URL(req.url).searchParams;

  /* §Integrations Phase 5 — the PUBLIC mode read. Deliberately BEFORE the auth check, and it
     returns ONLY the mode word (never a key, never a catalogue). */
  if (params.get('scope') === 'mode') {
    return json({ aiMode: await readAiMode(url, service) }, 200);
  }

  if (!secret) return json({ error: 'AI_KEYS_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'AI_KEYS_UNAUTHORIZED' }, 401);
  if (String(session.tier ?? '') !== 'super_admin') {
    return json(
      { error: 'SUPER_ADMIN_REQUIRED — AI keys are restricted to Super Admin.' },
      403
    );
  }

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
    /* §Stage 0.4y — a key MAY still be a DEPLOYMENT SECRET set outside the app: its presence is read
       from this function's OWN environment. §Integrations Phase 5 — a key may ALSO be entered on the
       Super-Admin screen and stored in Supabase Vault: its presence is read from Vault. Either way a
       raw key NEVER leaves this function — only a presence boolean and a mask are returned, and the
       value read here is used solely to compute that mask. */
    for (const def of AI_FEATURES_CATALOG) {
      const envKey = (denoEnv(`OPENROUTER_KEY_${def.id.toUpperCase()}`) ?? '').trim();
      if (envKey) store[def.id] = { ...store[def.id], rawApiKey: envKey };
    }
    try {
      for (const def of AI_FEATURES_CATALOG) {
        if (store[def.id].rawApiKey) continue; /* an environment key already answered */
        const value = await readVaultSecret(aiKeySecretName(def.id));
        if (value) store[def.id] = { ...store[def.id], rawApiKey: value };
      }
    } catch {
      /* Vault not wired — presence falls back to the environment only */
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
    /* §Integrations Phase 5 — THE KEY BOX RETURNS. This SUPERSEDES §Stage 0.4y's option B (a key as a
       deployment secret with the box removed). A key entered here is written to Supabase Vault,
       server-side, ENCRYPTED; the value is never echoed back to the screen. `clearKey` removes it. */
    if (typeof body.apiKey === 'string' && body.apiKey.trim()) {
      const stored = await writeVaultSecret(
        aiKeySecretName(featureId),
        body.apiKey.trim(),
        `OpenRouter key for ${featureId} (set from the Super-Admin AI panel)`
      );
      if (!stored) return json({ error: 'AI_KEY_VAULT_WRITE_FAILED' }, 502);
    } else if (body.clearKey === true) {
      const cleared = await deleteVaultSecret(aiKeySecretName(featureId));
      if (!cleared) return json({ error: 'AI_KEY_VAULT_CLEAR_FAILED' }, 502);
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

  /* ── action=set-mode — the AI MODE write (Super-Admin only). ──────────────────────────────────── */
  if (params.get('action') === 'set-mode') {
    const body = ((await req.json().catch(() => ({}))) ?? {}) as { aiMode?: string };
    const mode: AiMode = body.aiMode === 'live' ? 'live' : 'simulation';
    const ok = await writeAiMode(url, service, mode);
    if (!ok) return json({ error: 'AI_MODE_WRITE_FAILED' }, 500);
    return json({ ok: true, aiMode: mode }, 200);
  }

  /* ── action=test-key — THE AI KEY TEST (Super-Admin only, enforced above). ──────────────────────
   * §Stage 0.4z AI RULE (2026-12-10). THE OWNER'S RULE: "no AI key tests that make an outbound
   * request." This branch therefore makes NO provider request at all — it holds no provider address
   * and no outbound call of any kind — and returns a TRUTHFUL simulated verification. A real key
   * check only becomes possible once the owner sets AI Mode to Live AND the provider seam is wired.
   *
   * BEFORE THIS OP the client's `/api/super-admin/ai-keys/:id/test` path had no server behind it on
   * the static host, so it answered the site's own HTML page. */
  if (params.get('action') === 'test-key') {
    const featureId = (params.get('featureId') ?? '').trim();
    return json(
      {
        ok: true,
        simulated: true,
        featureId: featureId || null,
        verification: {
          message:
            `Simulated key check for ${featureId || 'this feature'} — AI Mode is Simulation, so no ` +
            'provider request was made and no key was sent anywhere. Flip to Live to verify a key for real.',
        },
      },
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
      aiMode: await readAiMode(url, service),
      features: serializeAiFeaturesPublic(await loadStore()),
    },
    200
  );
});
