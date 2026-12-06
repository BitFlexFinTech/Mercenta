/**
 * §Stage 0.4d — THE ONE SESSION-VERIFIER for the platform Edge Functions.
 *
 * WHY THIS EXISTS. Every `platform-*` function needs the same small block: base64url helpers, an
 * HMAC key derived from `MERCENTA_SESSION_SECRET`, and a token verifier. That block had been COPIED
 * into twenty functions — twenty chances for them to drift apart (global rule
 * `03-single-source-of-truth`). This is its single owner.
 *
 * CONSOLIDATION IS IN PROGRESS: the functions written from §Stage 0.4d onwards import THIS module.
 * The twenty earlier functions still carry their own byte-identical copy and are repointed to this
 * one as each is next touched (recorded in PROJECT_STATUS.md so it cannot be forgotten).
 */

export function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64urlDecode(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  return atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
}

export async function hmacKey(secret: string): Promise<CryptoKey> {
  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  );
  return crypto.subtle.importKey('raw', digest, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function verifyToken(
  secret: string,
  token: string
): Promise<Record<string, any> | null> {
  if (!token || !token.includes('.')) return null;
  const [bodyB64, sigB64] = token.split('.');
  if (!bodyB64 || !sigB64) return null;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), new TextEncoder().encode(bodyB64));
  if (b64url(new Uint8Array(sig)) !== sigB64) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(bodyB64)) as Record<string, any>;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** The bearer token from an Authorization header, or '' — case-insensitive, as the server is. */
export function bearerOf(headerValue: string | null): string {
  const auth = headerValue ?? '';
  return auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
}
