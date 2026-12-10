/**
 * §Stage 0.4z (2026-12-10) — `platform-ai-features` EDGE FUNCTION.
 *
 * WHY THIS EXISTS. Five of the client's `/api/*` AI paths — `/api/ai/status`, `/api/ai/proxy`,
 * `/api/campaigns/generate`, `/api/research/brief`, `/api/outreach/generate` — were served only by
 * the local Node dev fallback. On the STATIC host that fallback does not exist, so an `/api/*` call
 * answered the SITE'S OWN HTML PAGE and the caller read HTML as JSON (the "Unexpected token '<'"
 * class the whole Stage 0 exists to remove). This function serves those five paths on Supabase.
 *
 * THE OWNER'S RULE FOR THIS SET (2026-12-10, binding): **the AI paths STAY ON SIMULATION, and this
 * function makes ZERO OpenRouter calls.** That is not a promise here — it is a property of the
 * code: this file contains NO provider host at all (no provider address, no provider fetch), so
 * there is no path by which a call could be made.
 *
 *   · `op=status`    — a REAL read. It reports truthfully whether a server-side OpenRouter key is
 *                      configured, and that AI Mode is Simulation. It calls nothing.
 *   · every GENERATION op (`proxy`, `campaign`, `research-brief`, `outreach`) — FAILS CLOSED with a
 *                      labelled refusal (HTTP 501 `AI_LIVE_NOT_ENABLED`). It never invents a
 *                      provider answer and never spends the owner's credits. The Simulation the
 *                      product shows is produced client-side by the AI seam's Mock and is labelled
 *                      as simulated; this endpoint simply tells the truth about Live AI.
 *
 * HOW IT IS SECURE. The caller's session is verified with the ONE verifier
 * (`_shared/sessionAuth.ts` → `verifyToken`, HMAC-SHA256), exactly as `platform-submissions` and
 * `platform-spapi-governance` do — never by decoding an unverified token.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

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

/** The ops this function serves, and the client `/api/*` path each replaces (the contract). */
const OP_TO_CLIENT_PATH: Record<string, string> = {
  status: '/api/ai/status',
  proxy: '/api/ai/proxy',
  campaign: '/api/campaigns/generate',
  'research-brief': '/api/research/brief',
  outreach: '/api/outreach/generate',
  /* §Stage 0.4z Batch 2 (2026-12-10) — the two DISCOVERY paths join the same seam. Both are
     generation ops, so both fail closed (no OpenRouter call) exactly like the others. */
  'discovery-scout': '/api/discovery/scout',
  'discovery-lookup': '/api/discovery/lookup',
};

/** The one label every refusal carries, so a refusal can never be read as a live provider answer. */
const SIMULATION_NOTE =
  'AI Mode is Simulation. This endpoint makes NO OpenRouter call and holds no provider client.';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-ai-features', corsHeaders());
  if (limited) return limited;

  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!secret) return json({ ok: false, error: 'AI_FEATURES_SESSION_SECRET_UNCONFIGURED' }, 503);
  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ ok: false, error: 'AI_FEATURES_UNAUTHORIZED' }, 401);

  const op = new URL(req.url).searchParams.get('op') ?? 'status';
  if (!(op in OP_TO_CLIENT_PATH)) {
    return json(
      { ok: false, error: 'AI_FEATURES_UNKNOWN_OP', supported: Object.keys(OP_TO_CLIENT_PATH) },
      400
    );
  }

  /* ── op=status — a REAL read; it calls no provider. ─────────────────────────────────────── */
  if (op === 'status') {
    const openrouterConfigured = Boolean(denoEnv('OPENROUTER_API_KEY'));
    return json(
      {
        ok: true,
        mode: 'simulation',
        simulated: true,
        openrouterConfigured,
        engineUsed: 'simulation',
        note: SIMULATION_NOTE,
        features: Object.keys(OP_TO_CLIENT_PATH),
      },
      200
    );
  }

  /* ── every GENERATION op — FAIL CLOSED, truthfully, with no provider call. ─────────────── */
  return json(
    {
      ok: false,
      simulated: false,
      error: 'AI_LIVE_NOT_ENABLED',
      clientPath: OP_TO_CLIENT_PATH[op],
      message:
        'Live AI generation is NOT enabled on the server. AI Mode is Simulation, so the product produces a labelled simulated result through the AI seam and no OpenRouter call is made. Enable Live only with a server-side key and the provider seam wired.',
    },
    501
  );
});
