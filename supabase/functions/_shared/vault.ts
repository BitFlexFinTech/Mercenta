/**
 * §BATCH1a — SUPABASE VAULT READ (server-side only).
 *
 * The Integrations wizard stores a live provider credential as a `vault:<name>`
 * secret reference; the plaintext value is read HERE with the service-role
 * client, so only the server ever sees it. Same convention as
 * `supabase/functions/send-email/index.ts → resolveToken`.
 *
 * Returns null when Vault is not wired — the caller then fails closed (503),
 * never guessing a credential.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';

/** Strip the `vault:` scheme from a secret reference. */
export function vaultSecretName(secretRef: string): string {
  return secretRef.startsWith('vault:') ? secretRef.slice('vault:'.length) : secretRef;
}

export async function readVaultSecret(secretRef: string): Promise<string | null> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const name = vaultSecretName(secretRef);
  if (!supabaseUrl || !serviceKey || !name) return null;
  try {
    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    /* §Stage 9 (2026-12-08) — THE VAULT SCHEMA IS NOT EXPOSED TO POSTGREST. `.schema('vault')` always
       failed with PGRST106 ("Invalid schema: vault" — only public and graphql_public are exposed), so
       this read never worked. Vault is reached through the narrow `public` SECURITY DEFINER wrapper
       instead, which is service_role-only. */
    const { data } = await supabase.rpc('integration_vault_read', { p_name: name });
    const value = (data as string | null) ?? '';
    return value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

/** The vault reference a stored secret is handed out as. Never the value. */
export function vaultSecretRef(name: string): string {
  return name.startsWith('vault:') ? name : `vault:${name}`;
}

/**
 * §PHASE B (2026-10-13) — the NAMES (never the values) of stored secrets whose
 * name begins with `prefix`.
 *
 * Used by `integration-secrets-status` to answer "does Mercenta hold a key for
 * this provider?" without knowing whether the connect wizard stored
 * `integration_openrouter` or `integration_openrouter_<provider>`. A name with no
 * plaintext attached is not a secret, so this is safe to compute server-side and
 * only a BOOLEAN derived from it ever leaves the server.
 *
 * Returns an empty list — never throws — when Vault is not wired, so the caller
 * fails closed rather than guessing.
 */
export async function listVaultSecretNames(prefix: string): Promise<string[]> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceKey || !prefix) return [];
  try {
    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    /* §Stage 9 — same PGRST106 defect as the read above: the `vault` schema is not exposed. */
    const { data } = await supabase.rpc('integration_vault_names', { p_prefix: prefix });
    return ((data ?? []) as string[]).filter((n) => typeof n === 'string' && n.length > 0);
  } catch {
    return [];
  }
}


/**
 * §BATCH1b — SUPABASE VAULT WRITE (server-side only).
 *
 * The connect flow's missing step 2: a real credential must be stored
 * ENCRYPTED, server-side, and the client must only ever receive the
 * `vault:<name>` REFERENCE. This is that write.
 *
 * Deterministic naming (one secret per integration+provider) so a re-connect
 * UPDATES rather than piling up secrets.
 *
 * Returns false — NEVER throws, NEVER pretends — when Vault is unreachable, so
 * the caller fails closed instead of reporting a connection it did not store.
 */
export function credentialSecretName(integrationId: string, provider: string): string {
  const safe = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return `integration_${safe(integrationId)}${provider ? `_${safe(provider)}` : ''}`;
}

export async function writeVaultSecret(
  name: string,
  value: string,
  description = ''
): Promise<boolean> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceKey || !name || !value) return false;
  try {
    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    /* §Stage 9 (2026-12-08) — THE WRITE THAT NEVER WORKED. This used `.schema('vault')`, which
       PostgREST rejects with PGRST106 because only `public` and `graphql_public` are exposed — so
       NO credential could ever be stored through the Integrations card. The narrow `public`
       SECURITY DEFINER wrapper does the update-or-create atomically and FAILS CLOSED (false), so a
       caller is never told a credential was stored when it was not. */
    const { data, error } = await supabase.rpc('integration_vault_write', {
      p_name: name,
      p_value: value,
      p_description: description,
    });
    return !error && data === true;
  } catch {
    return false;
  }
}

/**
 * §Integrations Phase 5 (2026-12-07) — SUPABASE VAULT DELETE (server-side only).
 *
 * The counterpart to `writeVaultSecret`: the Super-Admin AI panel's "Clear" control removes a
 * stored key. Returns TRUE only when the secret was genuinely gone (deleted, or never existed);
 * FALSE — never throws — when Vault is unreachable, so the caller fails closed rather than
 * reporting a clear that did not happen.
 */
export async function deleteVaultSecret(name: string): Promise<boolean> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceKey || !name) return false;
  try {
    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    /* §Stage 9 — the delete had the same PGRST106 defect. */
    const { data, error } = await supabase.rpc('integration_vault_delete', { p_name: name });
    return !error && data === true;
  } catch {
    return false;
  }
}

/**
 * Parse a stored credential blob. The wizard stores JSON; a bare string is
 * accepted only for the single-field case the caller names.
 */
export function parseCredentialBlob(
  raw: string,
  singleField?: string
): Record<string, string> | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const out: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === 'string' || typeof value === 'number') out[key] = String(value);
      }
      return Object.keys(out).length > 0 ? out : null;
    } catch {
      return null;
    }
  }
  if (singleField && trimmed.length > 0) return { [singleField]: trimmed };
  return null;
}
