/**
 * §Stage 0.4x (2026-12-10) — THE ONE OWNER OF THE PLATFORM-LEVEL XERO CONNECTION.
 *
 * WHY THIS EXISTS. Xero is Mercenta's OWN company accounting connection: set up ONCE by the Super
 * Admin, at PLATFORM level, and NOT per brand (owner directive 2026-12-10; migration 043 makes
 * `xero_connections.partner_id` NULLABLE and a NULL `partner_id` means exactly this scope). Before
 * this module the scope was computed in four places and two of them HARDCODED a demo brand id while
 * a third used the active brand — three answers to one question.
 *
 * THE SCOPE IS A VALUE, DECLARED ONCE: `PLATFORM_XERO_SCOPE` is `null`, and every server-side reader
 * and writer asks this module rather than re-deriving it (global rule `03-single-source-of-truth`).
 *
 * EVERY FUNCTION FAILS CLOSED: it returns `null` / `false` — it never throws and never guesses a
 * credential — when Supabase or Vault is not configured.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import {
  credentialSecretName,
  parseCredentialBlob,
  readVaultSecret,
  vaultSecretRef,
  writeVaultSecret,
} from './vault.ts';

/** The PLATFORM scope is "no brand": a NULL `partner_id`. Declared once, here. */
export const PLATFORM_XERO_SCOPE: string | null = null;

/** The deterministic Vault secret name for the platform connection (one secret, updated in place). */
export function platformXeroSecretName(): string {
  return credentialSecretName('xero', 'platform');
}

function service(): { url: string; key: string } | null {
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  return url && key ? { url, key } : null;
}

/** The platform connection ROW (never the secret value), or null. */
export async function readPlatformXeroConnection(): Promise<Record<string, unknown> | null> {
  const svc = service();
  if (!svc) return null;
  try {
    const supabase = createClient(svc.url, svc.key, { auth: { persistSession: false } });
    const { data } = await supabase
      .from('xero_connections')
      .select('*')
      .is('partner_id', null)
      .maybeSingle();
    return (data as Record<string, unknown> | null) ?? null;
  } catch {
    return null;
  }
}

/**
 * The platform connection's TOKENS, read from VAULT through the row's `secret_ref`.
 * This is what makes AUTO-REFRESH work again: the browser never needs to hold a token, and the
 * function can refresh without one being supplied (the plaintext columns are empty by design).
 */
export async function readPlatformXeroTokens(): Promise<
  { access_token: string; refresh_token: string; expires_at: string } | null
> {
  const row = await readPlatformXeroConnection();
  const ref = typeof row?.secret_ref === 'string' ? row.secret_ref : '';
  if (!ref) return null;
  const raw = await readVaultSecret(ref);
  const parsed = raw ? parseCredentialBlob(raw) : null;
  if (!parsed?.refresh_token) return null;
  return {
    access_token: parsed.access_token ?? '',
    refresh_token: parsed.refresh_token,
    expires_at: parsed.expires_at ?? '',
  };
}

/**
 * Store the platform connection's tokens ENCRYPTED and record the platform ROW.
 * The plaintext columns are cleared explicitly (they are `NOT NULL DEFAULT ''`), exactly as the
 * Stage 9 fix requires. Returns false — never throws — if the Vault write did not happen.
 */
export async function writePlatformXeroTokens(args: {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  xeroTenantId?: string;
}): Promise<boolean> {
  const svc = service();
  if (!svc) return false;
  const name = platformXeroSecretName();
  const stored = await writeVaultSecret(
    name,
    JSON.stringify({
      access_token: args.accessToken,
      refresh_token: args.refreshToken,
      expires_at: args.expiresAt,
    }),
    'Xero platform-level access + refresh tokens (encrypted) — Mercenta company accounting.'
  );
  if (!stored) return false;

  const row = {
    /* '' and NOT null: both columns are `NOT NULL DEFAULT ''` in migration 019. */
    access_token: '',
    refresh_token: '',
    secret_ref: vaultSecretRef(name),
    token_expires_at: args.expiresAt,
    status: 'active',
    ...(args.xeroTenantId ? { xero_tenant_id: args.xeroTenantId } : {}),
  };

  try {
    const supabase = createClient(svc.url, svc.key, { auth: { persistSession: false } });
    const existing = await readPlatformXeroConnection();
    if (existing) {
      const { error } = await supabase
        .from('xero_connections')
        .update(row)
        .is('partner_id', null);
      return !error;
    }
    /* No platform row yet: create it. `partner_id` is NULL — the PLATFORM scope (migration 043). */
    const { error } = await supabase.from('xero_connections').insert({
      partner_id: null,
      xero_tenant_id: args.xeroTenantId ?? 'platform',
      ...row,
    });
    return !error;
  } catch {
    return false;
  }
}

/** Record a platform-scope sync-log row (partner_id NULL). Best-effort; never throws. */
export async function logPlatformXeroSync(args: {
  operation: 'invoice_push' | 'contact_sync' | 'full_resync' | 'token_refresh';
  success: boolean;
  errorMessage?: string | null;
  apiCallsUsed?: number;
}): Promise<void> {
  const svc = service();
  if (!svc) return;
  try {
    const supabase = createClient(svc.url, svc.key, { auth: { persistSession: false } });
    await supabase.from('xero_sync_log').insert({
      partner_id: null,
      operation: args.operation,
      records_affected: 0,
      success: args.success,
      error_message: args.errorMessage ?? null,
      api_calls_used: args.apiCallsUsed ?? 1,
    });
  } catch {
    /* silent — a sync-log write must never break the operation it records */
  }
}
