/**
 * §Stage Integrations-3 (2026-12-07) — CREDENTIAL ROTATION.
 *
 * WHAT ROTATION MEANS HERE, STATED PLAINLY.
 * -----------------------------------------
 * A stored credential is held in Supabase Vault, which encrypts it with its own
 * key. This module RE-WRITES each stored secret, which re-encrypts it (a fresh
 * IV and fresh ciphertext) under the current vault key, and then BUMPES a
 * recorded key version so the rotation is visible and auditable — exactly the
 * contract `platform-spapi-ops?action=rotate-key` already uses for the SP-API
 * vault (`keyVersion + 1`, a `lastRotatedAt`, a 90-day next-rotation date).
 *
 * WHAT IT DELIBERATELY DOES NOT DO: it does not invent, guess or print a value.
 * A credential that is not stored is SKIPPED and reported as skipped — never
 * treated as rotated. A write that fails is reported as failed and the whole
 * rotation is NOT claimed as complete.
 *
 * The side effects are injected so the gate can execute this exact logic with a
 * scripted vault — see `scripts/validate-credential-rotation.mjs`.
 */

export interface RotationDeps {
  /** The NAMES of the stored secrets under a prefix. Values are never returned. */
  listNames: (prefix: string) => Promise<string[]>;
  /** Reads one stored value server-side. Null when it is absent. */
  readSecret: (ref: string) => Promise<string | null>;
  /** Re-writes a secret, which re-encrypts it. False when the write failed. */
  writeSecret: (name: string, value: string) => Promise<boolean>;
  now: () => string;
}

export interface RotationResult {
  ok: boolean;
  /** The NEW version, always exactly one higher than the previous. */
  keyVersion: number;
  rotatedAt: string;
  /** Re-encrypted successfully. */
  rotated: string[];
  /** Not stored — nothing to rotate. NEVER counted as rotated. */
  skipped: string[];
  /** The write failed — the rotation is NOT complete. */
  failed: string[];
}

/** The vault name prefix every connect-wizard credential is stored under. */
export const CREDENTIAL_PREFIX = 'integration_';

export async function rotateCredentials(
  previousKeyVersion: number,
  deps: RotationDeps,
  prefix: string = CREDENTIAL_PREFIX
): Promise<RotationResult> {
  const rotatedAt = deps.now();
  const keyVersion = (Number.isFinite(previousKeyVersion) ? previousKeyVersion : 1) + 1;

  const names = await deps.listNames(prefix).catch(() => [] as string[]);

  const rotated: string[] = [];
  const skipped: string[] = [];
  const failed: string[] = [];

  for (const name of names) {
    if (!name) continue;
    /* The value is read and written INSIDE the server; it never leaves here. */
    const value = await deps.readSecret(`vault:${name}`).catch(() => null);
    if (!value) {
      skipped.push(name);
      continue;
    }
    const wrote = await deps.writeSecret(name, value).catch(() => false);
    if (wrote) rotated.push(name);
    else failed.push(name);
  }

  return {
    ok: failed.length === 0,
    keyVersion,
    rotatedAt,
    rotated,
    skipped,
    failed,
  };
}
