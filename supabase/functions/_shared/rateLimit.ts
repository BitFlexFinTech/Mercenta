/**
 * §RATE-LIMIT — THE ONE RATE LIMITER FOR THE PUBLIC EDGE FUNCTIONS.
 *
 * WHY THIS EXISTS
 * ---------------
 * Every Edge Function in this folder answers on a public HTTPS endpoint, and each
 * one exposes an UNAUTHENTICATED path (its simulation path, an OAuth callback or a
 * webhook). Until this module existed there was NO limit on how many times one
 * caller could hit any of them, so a single script could drive unbounded work —
 * the launch gate's final security audit declares rate limiting, and THIS is its
 * owner. `scripts/validate-rate-limiting.mjs` is its gate.
 *
 * WHAT IT IS — AND WHAT IT HONESTLY IS NOT
 * ----------------------------------------
 * This is a FIXED-WINDOW counter kept IN MEMORY in the function's own isolate.
 * Supabase Edge Functions run as many short-lived Deno isolates, so this limit is
 * PER INSTANCE and BEST-EFFORT: it stops one abusive caller hammering a warm
 * instance, but it is NOT a global, cluster-wide quota.
 *
 * A durable, cluster-wide limiter (Postgres or a hosted counter) plugs in through
 * the `RateLimitStore` seam below WITHOUT changing any function — the same
 * mock-first swap the rest of the platform uses. That upgrade is recorded in
 * `PRODUCTION_READINESS.md` and is deliberately NOT pretended to exist here.
 *
 * HONESTY RULES THIS MODULE KEEPS
 *   · It is DETERMINISTIC — `checkRateLimit` takes the clock as a parameter, so the
 *     gate drives it exactly instead of hoping.
 *   · It makes NO network call and uses NO randomness (asserted by the gate with
 *     comments stripped); the ONLY clock read is the guard's default when a caller
 *     supplies no clock, which is why `checkRateLimit` takes the clock explicitly.
 *   · An UNKNOWN bucket falls back to the DEFAULT policy — never unlimited. No
 *     provider mode is involved, so the "unknown is never simulation" rule is
 *     untouched.
 */

export interface RateLimitPolicy {
  /** Requests allowed per window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Seconds until the current window resets. 0 while the request is allowed. */
  retryAfterSeconds: number;
  windowMs: number;
  bucket: string;
  identity: string;
}

export interface RateLimitStore {
  /** Record one request and return the count within the current window. */
  hit(key: string, windowMs: number, now: number): { count: number; windowStart: number };
}

/**
 * The canonical bucket list — the Edge Functions that call the guard. Kept here so
 * a policy exists for every function; `scripts/validate-rate-limiting.mjs` fails if
 * a function folder has no policy or a function skips the guard.
 */
export const FUNCTION_BUCKETS: readonly string[] = [
  'spapi',
  /* §R59 (2026-12-14) — the SCHEDULED vendor feed pull. It is called once a day by the
     `pg_cron` job (migration 050), never by a browser, so its budget is deliberately small. */
  'vendor-sync',
  'dhl',
  'palletline',
  'integration-connect',
  'integration-secrets-status',
  'spapi-token-exchange',
  'xero-token',
  'xero-webhook',
  'instantly-reply-webhook',
  'send-email',
  'esign-envelope',
  'catalog-import',
  'discovery-directory',
  'payouts-transfer',
  'health-check',
  'daily-digest',
  /* §Stage 0.3b (2026-12-06) — the admin-overview server-side read. */
  'platform-admin-overview',
  /* §Stage 0.3c (2026-12-06) — the DHL shipments/pickups read. */
  'platform-dhl-shipments',
  /* §Stage 0.3d (2026-12-06) — the DHL collection-addresses read. */
  'platform-collection-addresses',
  /* §Stage 0.3e (2026-12-06) — the Marketing Studio (social + email) read. */
  'platform-marketing-studio',
  /* §Stage 0.3f (2026-12-06) — the platform-config read. */
  'platform-platform-config',
  /* §Stage 0.3g (2026-12-06) — session issuance. */
  'platform-auth-session',
  /* §Stage 0.3h (2026-12-06) — the brand partner summary (session-scoped). */
  'platform-partner-summary',
  /* §Stage 0.3i (2026-12-06) — the DHL commission config (Super-Admin only). */
  'platform-dhl-commission',
  /* §Stage 0.3k (2026-12-06) — the DHL track-by-waybill read (session-scoped). */
  'platform-dhl-track',
  /* §Stage 0.3l (2026-12-06) — the SP-API governance read. */
  'platform-spapi-governance',
  /* §Stage 0.3m (2026-12-06) — the DHL label/invoice/ASN document render. */
  'platform-dhl-document',
  /* §Stage 0.3n (2026-12-06) — the public appearance read. */
  'platform-appearance',
  /* §Stage 0.3o (2026-12-06) — the DHL rate/landed-cost quote. */
  'platform-dhl-calculate-po',
  /* §Stage 0.3p (2026-12-06) — the DHL booking WRITE (po + storage inbound). */
  'platform-dhl-book',
  /* §Stage 0.3q (2026-12-06) — the DHL pickup-scheduling WRITE. */
  'platform-dhl-pickup',
  /* §Stage 0.3s (2026-12-06) — the PUBLIC footer-badge read. */
  'platform-public-footer-badges',
  /* §Stage 0.3z (2026-12-06) — the admin campaign WRITE (CAP §18 gates). */
  'platform-admin-campaigns',
  /* §Stage 0.4a (2026-12-06) — the admin CRM-note WRITE. */
  'platform-admin-crm-notes',
  /* §Stage 0.4b (2026-12-06) — the admin CASE reply + status WRITE. */
  'platform-admin-cases',
  /* §Stage 0.4c (2026-12-06) — the admin MESSAGE + ONBOARDING-STAGE WRITE. */
  'platform-admin-messaging',
  /* §Stage 0.4d (2026-12-06) — the admin PO-STATUS WRITE. */
  'platform-admin-po-status',
  /* §Stage 0.4i (2026-12-06) — the Marketing Studio social-post WRITE. */
  'platform-marketing-writes',
  /* §Stage 0.4k (2026-12-06) — the admin TENANT fulfillment-track WRITE. */
  'platform-admin-tenant-track',
  /* §Stage 0.4l (2026-12-06) — the admin BRAND COMMERCIAL-SETTINGS WRITE. */
  'platform-admin-commercial-settings',
  /* §Stage 0.4m (2026-12-06) — the brand GROWTH-REQUEST WRITE (a brand may request for itself). */
  'platform-admin-growth-request',
  /* §Stage 0.4p (2026-12-06) — the partner PO acknowledge/decision write. */
  'platform-partner-po-decision',
  /* §Stage 0.4q (2026-12-06) — the remaining partner actions (case open/reply, chat, campaign approve). */
  'platform-partner-actions',
  /* §Stage 0.4r (2026-12-06) — the SP-API governance ACTIONS (connection test, key rotation, PII purge, staff revoke, incident drill). */
  'platform-spapi-ops',
  /* §Stage 0.4s (2026-12-06) — the AGENCY group (directory, onboarding, activation, team, talents). */
  'platform-agencies',
  /* §Stage 0.4t (2026-12-06) — the TALENT CONCEPT workflow (list, submit, review, resubmit). */
  'platform-talent',
  /* §Stage 0.4w (2026-12-06) — the Printful CDN image proxy for canvas-safe mockups. */
  'platform-cdn-img',
  /* §R8-M3 (2026-12-12) — the image UPLOAD write path (Supabase Storage, bucket `brand-media`). */
  'platform-media',
  /* §Stage 0.4x (2026-12-06) — the Super-Admin AI-keys READ (masked; never a key value). */
  'platform-super-admin-ai-keys',
  /* §STAGE 2 (2026-12-07) — the STAFF-ONLY read of the public submissions (partner applications +
     Explore-UK-Market-Fit pre-audit assessments). */
  'platform-submissions',
  /* §STAGE 3 (2026-12-07, owner decision "Option 2") — the ONE server-side read of the platform's
     OWN domain tables, so no browser reads them directly. */
  'platform-domain',
  /* §STEP B4 (2026-12-12) — the EIGHT functions the gate discovered with no declared bucket.
     Five are the §P4 shipping twins, whose guard call uses DOUBLE quotes — which the gate could
     not read until its pattern was fixed to accept both quote styles. Three are the §Stage 0.4z
     ports. A bucket here is what makes the policy below apply to them instead of the DEFAULT. */
  'platform-shipping-quote',
  'platform-shipping-book',
  'platform-shipping-ledger',
  'platform-shipping-waybill',
  'platform-dhl-config',
  'platform-ai-features',
  'platform-amazon-provider',
  'platform-catalog-feed',
  /* §R37 (2026-12-15) — the Super-Admin approved-accounts administration (list + approve/revoke), the
     screen that sets the marker `platform-auth-session` enforces. */
  'platform-admin-accounts',
];

/** Used for any bucket without a declared policy — the limiter is never unlimited. */
export const DEFAULT_RATE_LIMIT_POLICY: RateLimitPolicy = { limit: 60, windowMs: 60_000 };

/**
 * Per-function policies, declared ONCE. Read-heavy simulated proxies are generous;
 * endpoints that WRITE a credential or money are tight; external systems posting to
 * a webhook may legitimately burst, so those are loosest. A deployment may override
 * any of these with `RATE_LIMIT_<BUCKET>_LIMIT` / `RATE_LIMIT_<BUCKET>_WINDOW_MS`.
 */
export const RATE_LIMIT_POLICIES: Record<string, RateLimitPolicy> = {
  spapi: { limit: 120, windowMs: 60_000 },
  /* §R59 (2026-12-14) — the scheduled vendor feed pull: ONE caller (the pg_cron job), once
     a day. A tight budget is correct here — nothing legitimate bursts it. */
  'vendor-sync': { limit: 30, windowMs: 60_000 },
  dhl: { limit: 120, windowMs: 60_000 },
  palletline: { limit: 120, windowMs: 60_000 },
  'integration-connect': { limit: 30, windowMs: 60_000 },
  /* §PHASE B (2026-10-13) — the secrets-status probe. It reads Vault secret
     NAMES (never values) for an operator, so it is a cheap authenticated read:
     the same 60/min as the other operator reads, not the tighter write budget. */
  'integration-secrets-status': { limit: 60, windowMs: 60_000 },
  'spapi-token-exchange': { limit: 30, windowMs: 60_000 },
  'payouts-transfer': { limit: 30, windowMs: 60_000 },
  'xero-token': { limit: 60, windowMs: 60_000 },
  'send-email': { limit: 60, windowMs: 60_000 },
  /* §Stage 0.3b (2026-12-06) — the admin overview is a read-heavy operator view:
     the same generous read budget as the other read endpoints. */
  'platform-admin-overview': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.3c (2026-12-06) — the DHL shipments/pickups read (same read budget). */
  'platform-dhl-shipments': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.3d (2026-12-06) — the DHL collection-addresses read (same read budget). */
  'platform-collection-addresses': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.3e (2026-12-06) — the Marketing Studio read (same read budget). */
  'platform-marketing-studio': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.3f (2026-12-06) — the platform-config read (same read budget). */
  'platform-platform-config': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.3g (2026-12-06) — session issuance: a tight budget (it mints a credential). */
  'platform-auth-session': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.3h (2026-12-06) — the brand partner summary (a session-scoped operator read). */
  'platform-partner-summary': { limit: 60, windowMs: 60_000 },
  /* §Stage 0.3i (2026-12-06) — the DHL commission read (Super-Admin, internal config). */
  'platform-dhl-commission': { limit: 60, windowMs: 60_000 },
  /* §Stage 0.3k (2026-12-06) — the DHL track read (a session-scoped read). */
  'platform-dhl-track': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.3l (2026-12-06) — the SP-API governance read (an operator read). */
  'platform-spapi-governance': { limit: 60, windowMs: 60_000 },
  /* §Stage 0.3m (2026-12-06) — the DHL document render (a session-scoped read). */
  'platform-dhl-document': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.3n (2026-12-06) — the public appearance read. */
  'platform-appearance': { limit: 60, windowMs: 60_000 },
  /* §Stage 0.3o (2026-12-06) — the DHL quote: a read-heavy calculation (read budget). */
  'platform-dhl-calculate-po': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.3p (2026-12-06) — the DHL booking WRITE: a tight budget (it writes 5 rows). */
  'platform-dhl-book': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.3q (2026-12-06) — the DHL pickup WRITE: a tight budget (it writes 2 rows). */
  'platform-dhl-pickup': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.3s (2026-12-06) — the PUBLIC footer-badge read: a generous read budget. */
  'platform-public-footer-badges': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.3z (2026-12-06) — the admin campaign WRITE: a tight budget (it writes + audits). */
  'platform-admin-campaigns': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4a (2026-12-06) — the admin CRM-note WRITE: a tight budget (it writes + audits). */
  'platform-admin-crm-notes': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4b (2026-12-06) — the admin CASE reply/status WRITE: a tight budget. */
  'platform-admin-cases': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4c (2026-12-06) — the admin MESSAGE + ONBOARDING-STAGE WRITE: a tight budget. */
  'platform-admin-messaging': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4d (2026-12-06) — the admin PO-STATUS WRITE: a tight budget. */
  'platform-admin-po-status': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4i (2026-12-06) — the Marketing Studio social-post WRITE: a tight budget. */
  'platform-marketing-writes': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4k (2026-12-06) — the admin TENANT fulfillment-track WRITE: a tight budget. */
  'platform-admin-tenant-track': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4l (2026-12-06) — the admin BRAND COMMERCIAL-SETTINGS WRITE: a tight budget. */
  'platform-admin-commercial-settings': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4m (2026-12-06) — the brand GROWTH-REQUEST WRITE: a tight budget. */
  'platform-admin-growth-request': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4p (2026-12-06) — a brand's PO approve/reject is a deliberate act: 30/min is ample. */
  'platform-partner-po-decision': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4q (2026-12-06) — a brand's case/chat/campaign acts are deliberate: 30/min is ample. */
  'platform-partner-actions': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4r (2026-12-06) — the SP-API governance actions are deliberate: 30/min is ample. */
  'platform-spapi-ops': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4s (2026-12-06) — the agency directory is a read-heavy operator view. */
  'platform-agencies': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.4t (2026-12-06) — the talent concept workflow: a read-heavy operator view. */
  'platform-talent': { limit: 120, windowMs: 60_000 },
  /* §Stage 0.4w (2026-12-06) — the CDN image proxy: images are read-heavy, so a generous budget. */
  'platform-cdn-img': { limit: 240, windowMs: 60_000 },
  /* §R8-M3 — an image UPLOAD is far heavier than a read, so the budget is deliberately smaller. */
  'platform-media': { limit: 30, windowMs: 60_000 },
  /* §Stage 0.4x (2026-12-06) — the AI-keys read: an operator read. */
  'platform-super-admin-ai-keys': { limit: 60, windowMs: 60_000 },
  /* §STAGE 2 (2026-12-07) — the staff submissions read: an operator read. */
  'platform-submissions': { limit: 120, windowMs: 60_000 },
  /* §STAGE 3 (2026-12-07) — the platform-domain read: read-heavy (every screen read). */
  'platform-domain': { limit: 240, windowMs: 60_000 },
  'esign-envelope': { limit: 60, windowMs: 60_000 },
  'catalog-import': { limit: 60, windowMs: 60_000 },
  'discovery-directory': { limit: 60, windowMs: 60_000 },
  'xero-webhook': { limit: 300, windowMs: 60_000 },
  'instantly-reply-webhook': { limit: 300, windowMs: 60_000 },
  // §BATCH10 — the readiness/digest pair. `health-check` is a cheap operator read
  // (generous); `daily-digest` is a once-a-morning cron trigger (tight).
  'health-check': { limit: 120, windowMs: 60_000 },
  'daily-digest': { limit: 12, windowMs: 60_000 },
  /* §STEP B4 (2026-12-12) — the eight functions that had NO declared policy and fell back to the
     DEFAULT 60/min. Budgets follow the existing convention: a read-heavy calculation gets the read
     budget; a WRITE gets the tight budget; a Super-Admin config read sits in between. */
  'platform-shipping-quote': { limit: 120, windowMs: 60_000 },
  'platform-shipping-book': { limit: 30, windowMs: 60_000 },
  'platform-shipping-ledger': { limit: 120, windowMs: 60_000 },
  'platform-shipping-waybill': { limit: 120, windowMs: 60_000 },
  'platform-dhl-config': { limit: 60, windowMs: 60_000 },
  'platform-ai-features': { limit: 60, windowMs: 60_000 },
  'platform-amazon-provider': { limit: 120, windowMs: 60_000 },
  'platform-catalog-feed': { limit: 120, windowMs: 60_000 },
  /* §R37 (2026-12-15) — the approved-accounts administration. The LIST is an operator read, but
     approve/revoke changes WHO MAY SIGN IN, so the budget is deliberately tight: 30/min is ample for an
     operator working the queue and far below what a script would want. */
  'platform-admin-accounts': { limit: 30, windowMs: 60_000 },
};

/** Memory cap for the in-isolate store — bounded, swept by window (never a timer). */
const MAX_TRACKED_KEYS = 10_000;

/**
 * The in-memory fixed-window store. Deterministic: the result depends ONLY on the
 * arguments, never on wall-clock time read inside the store.
 */
export function createMemoryRateLimitStore(): RateLimitStore {
  const windows = new Map<string, { count: number; windowStart: number }>();
  return {
    hit(key, windowMs, now) {
      const windowStart = Math.floor(now / windowMs) * windowMs;
      if (windows.size >= MAX_TRACKED_KEYS) {
        // Bound memory: drop every window that has already ended.
        for (const [k, v] of windows) {
          if (v.windowStart < windowStart) windows.delete(k);
        }
      }
      const current = windows.get(key);
      if (!current || current.windowStart !== windowStart) {
        const next = { count: 1, windowStart };
        windows.set(key, next);
        return next;
      }
      current.count += 1;
      return current;
    },
  };
}

export const defaultRateLimitStore: RateLimitStore = createMemoryRateLimitStore();

/** The Supabase gateway always forwards the client address in `x-forwarded-for`. */
export function clientIdentity(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return (
    req.headers.get('x-real-ip')?.trim() ||
    req.headers.get('cf-connecting-ip')?.trim() ||
    'unknown'
  );
}

const denoEnv = (key: string): string | undefined =>
  typeof Deno !== 'undefined' ? Deno.env.get(key) : undefined;

/** The effective policy for a bucket, with the declared defaults and an env override. */
export function policyFor(
  bucket: string,
  env: (key: string) => string | undefined = denoEnv
): RateLimitPolicy {
  const base = RATE_LIMIT_POLICIES[bucket] ?? DEFAULT_RATE_LIMIT_POLICY;
  const prefix = `RATE_LIMIT_${bucket.replace(/[^a-z0-9]/gi, '_').toUpperCase()}`;
  const limit = Number(env(`${prefix}_LIMIT`));
  const windowMs = Number(env(`${prefix}_WINDOW_MS`));
  return {
    limit: Number.isFinite(limit) && limit > 0 ? limit : base.limit,
    windowMs: Number.isFinite(windowMs) && windowMs > 0 ? windowMs : base.windowMs,
  };
}

/**
 * Count one request against `bucket:identity` and decide. The clock is a PARAMETER
 * so the result is reproducible and the gate can prove every branch.
 */
export function checkRateLimit(
  store: RateLimitStore,
  bucket: string,
  identity: string,
  policy: RateLimitPolicy,
  now: number
): RateLimitDecision {
  const { count, windowStart } = store.hit(`${bucket}:${identity}`, policy.windowMs, now);
  const allowed = count <= policy.limit;
  const resetAt = windowStart + policy.windowMs;
  return {
    allowed,
    limit: policy.limit,
    remaining: Math.max(0, policy.limit - count),
    retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil((resetAt - now) / 1000)),
    windowMs: policy.windowMs,
    bucket,
    identity,
  };
}

/**
 * The one-line guard every public function calls, immediately after its CORS
 * preflight branch (OPTIONS is exempt so a browser's preflight is never blocked):
 *
 *   const limited = rateLimitGuard(req, 'spapi', corsHeaders());
 *   if (limited) return limited;
 *
 * Returns a 429 `Response` when the caller is over the limit, otherwise `null`.
 */
export function rateLimitGuard(
  req: Request,
  bucket: string,
  cors: Record<string, string>,
  opts: { store?: RateLimitStore; now?: number; policy?: RateLimitPolicy } = {}
): Response | null {
  const policy = opts.policy ?? policyFor(bucket);
  const now = opts.now ?? Date.now();
  const identity = clientIdentity(req);
  const decision = checkRateLimit(opts.store ?? defaultRateLimitStore, bucket, identity, policy, now);
  if (decision.allowed) return null;
  return new Response(
    JSON.stringify({
      ok: false,
      simulated: false,
      code: 'RATE_LIMITED',
      error:
        `Too many requests — the limit for this endpoint is ${decision.limit} per ` +
        `${Math.round(decision.windowMs / 1000)}s. Retry in ${decision.retryAfterSeconds}s.`,
      retryAfterSeconds: decision.retryAfterSeconds,
    }),
    {
      status: 429,
      headers: {
        ...cors,
        'Content-Type': 'application/json',
        'Retry-After': String(decision.retryAfterSeconds),
        'X-RateLimit-Limit': String(decision.limit),
        'X-RateLimit-Remaining': '0',
      },
    }
  );
}
