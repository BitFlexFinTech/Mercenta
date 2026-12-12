/**
 * §R8-M3 — `platform-media` EDGE FUNCTION (2026-12-12). THE IMAGE UPLOAD WRITE PATH.
 *
 * WHY THIS EXISTS. The platform had NO way to upload an image. The only image path was the READ
 * proxy `platform-cdn-img` (a passthrough to Printful's public CDN), so "upload SKUs and images" —
 * part of the bare-basics brand loop — could not be done AT ALL. This function IS the write path.
 *
 * WHERE THE BYTES LIVE. Supabase Storage (the platform's single back-end — no VPS, no second
 * server), bucket `brand-media`. The BROWSER NEVER writes Storage directly: this function holds the
 * service key, verifies the caller's own signature, derives the tenant from the VERIFIED session and
 * refuses anything outside that tenant's prefix — the same rule `platform-domain` applies to tables.
 *
 * AUTHENTICATION IS ITS OWN (hence `--no-verify-jwt`): the platform's session token is a custom
 * HMAC token the Supabase gateway cannot verify, so `verifyToken(MERCENTA_SESSION_SECRET, …)` is the
 * only check that means anything here (`scripts/validate-platform-function-deploys.mjs` pins both halves).
 *
 * FAIL-CLOSED, every check before any write:
 *   · no verified session            → 401 MEDIA_IDENTITY_REQUIRED
 *   · no tenant on the session       → 403 MEDIA_TENANT_REQUIRED
 *   · a type other than jpeg/png/webp→ 415 MEDIA_TYPE_NOT_ALLOWED
 *   · empty or invalid base64        → 400
 *   · bytes over the cap             → 413 MEDIA_TOO_LARGE
 *   · no storage credentials         → 503 MEDIA_STORAGE_UNAVAILABLE
 *   · an upstream write failure      → 502 MEDIA_WRITE_FAILED (never reported as success)
 *
 * PUBLIC BUCKET, STATED PLAINLY. `brand-media` is PUBLIC, so the returned https URL is durable and
 * the existing `ProductThumb` primitive renders it with NO change. The object key carries the tenant
 * (`<tenantId>/<sku>__<slot>.<ext>`) and is not enumerable, and catalogue imagery is the same class
 * the platform already serves publicly through `platform-cdn-img`. The trade-off is recorded in
 * PROJECT_STATUS.md; a private bucket with signed reads is the recorded upgrade path.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { bearerOf, verifyToken } from '../_shared/sessionAuth.ts';

const BUCKET = 'brand-media';
const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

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

function supabaseEnv(): { url: string; key: string } | null {
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  return url && key ? { url, key } : null;
}

/** A key segment that cannot escape the tenant prefix: lowercase, `[a-z0-9_-]` only, capped. */
function safeSegment(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

/** Decode base64 (a bare value or a `data:` URL) to bytes. Throws on invalid input. */
function base64ToBytes(input: string): Uint8Array {
  const raw = input.includes(',') ? input.slice(input.indexOf(',') + 1) : input;
  const bin = atob(raw.replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

/** Create the bucket if it is not there yet. Idempotent: 409 means it already exists. */
async function ensureBucket(env: { url: string; key: string }): Promise<void> {
  await fetch(`${env.url}/storage/v1/bucket`, {
    method: 'POST',
    headers: {
      apikey: env.key,
      Authorization: `Bearer ${env.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      id: BUCKET,
      name: BUCKET,
      public: true,
      file_size_limit: MAX_BYTES,
      allowed_mime_types: Object.keys(ALLOWED),
    }),
  }).catch(() => null);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-media', corsHeaders());
  if (limited) return limited;
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);

  const secret = Deno.env.get('MERCENTA_SESSION_SECRET') ?? '';
  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'MEDIA_IDENTITY_REQUIRED' }, 401);
  const meta = (session.app_metadata ?? {}) as Record<string, unknown>;
  const tenantId = String(session.tenantId ?? session.tenant_id ?? meta.tenant_id ?? '').trim();
  if (!tenantId) return json({ error: 'MEDIA_TENANT_REQUIRED' }, 403);

  let body: Record<string, unknown> | null = null;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: 'MEDIA_BODY_INVALID_JSON' }, 400);
  }
  const mimeType = String(body?.mimeType ?? '').trim().toLowerCase();
  const ext = ALLOWED[mimeType];
  if (!ext) return json({ error: 'MEDIA_TYPE_NOT_ALLOWED', allowed: Object.keys(ALLOWED) }, 415);

  const sku = safeSegment(body?.sku);
  const slot = safeSegment(body?.slot) || 'main';
  if (!sku) return json({ error: 'MEDIA_SKU_REQUIRED' }, 400);

  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(String(body?.dataBase64 ?? ''));
  } catch {
    return json({ error: 'MEDIA_DATA_INVALID_BASE64' }, 400);
  }
  if (bytes.byteLength === 0) return json({ error: 'MEDIA_DATA_EMPTY' }, 400);
  if (bytes.byteLength > MAX_BYTES) return json({ error: 'MEDIA_TOO_LARGE', maxBytes: MAX_BYTES }, 413);

  const env = supabaseEnv();
  if (!env) return json({ error: 'MEDIA_STORAGE_UNAVAILABLE' }, 503);

  await ensureBucket(env);
  const path = `${tenantId}/${sku}__${slot}.${ext}`;
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  const up = await fetch(`${env.url}/storage/v1/object/${BUCKET}/${encoded}`, {
    method: 'POST',
    headers: {
      apikey: env.key,
      Authorization: `Bearer ${env.key}`,
      'Content-Type': mimeType,
      'x-upsert': 'true',
    },
    body: bytes,
  }).catch(() => null);
  if (!up || !up.ok) return json({ error: 'MEDIA_WRITE_FAILED', status: up ? up.status : 502 }, 502);

  return json(
    {
      ok: true,
      path,
      url: `${env.url}/storage/v1/object/public/${BUCKET}/${encoded}`,
      bytes: bytes.byteLength,
      mimeType,
    },
    200
  );
});

