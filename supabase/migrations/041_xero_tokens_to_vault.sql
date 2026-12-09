-- §Stage 9 (2026-12-08) — XERO TOKENS MOVE OUT OF PLAINTEXT COLUMNS INTO VAULT.
--
-- THE DEFECT THIS FIXES (found while adding the one-click Xero sign-in).
-- `019_create_xero_tables.sql` declares `access_token` and `refresh_token` with the comment
-- "encrypted at rest (app-level or PGSQL pgcrypto)" — but NOTHING ever encrypted them. The OAuth
-- flow wrote the live tokens straight into those ordinary text columns, so a database read, a
-- backup or a logged row exposed working Xero credentials. The comment was a FALSE DESCRIBER: it
-- promised encryption that did not exist.
--
-- THE FIX. The tokens now live in Supabase Vault (encrypted at rest), written through the same
-- `_shared/vault.ts → writeVaultSecret` path the Integrations wizard uses. This migration adds the
-- column that holds the non-secret `vault:<name>` REFERENCE, and CORRECTS the misleading comments so
-- the table no longer claims an encryption it does not perform.
--
-- The plaintext columns are KEPT (not dropped): dropping them would break any reader still selecting
-- them, and this change must not alter behaviour beyond where the secret lives. They are now cleared
-- to '' by the function and must never hold a token again.

ALTER TABLE xero_connections
  ADD COLUMN IF NOT EXISTS secret_ref text;

COMMENT ON COLUMN xero_connections.access_token IS
  'DEPRECATED and MUST stay empty — the access token now lives in Vault (see secret_ref). '
  'This column previously held a LIVE token in PLAINTEXT while its comment claimed encryption.';
COMMENT ON COLUMN xero_connections.refresh_token IS
  'DEPRECATED and MUST stay empty — the refresh token now lives in Vault (see secret_ref). '
  'This column previously held a LIVE token in PLAINTEXT while its comment claimed encryption.';
COMMENT ON COLUMN xero_connections.secret_ref IS
  'The `vault:<secret name>` reference to the encrypted Xero access + refresh token set. '
  'A reference is not a secret: it names where the encrypted value lives.';

-- Defence in depth: an index so a lookup by reference is cheap, and a constraint that the reference,
-- when present, is a Vault reference rather than anything else.
CREATE INDEX IF NOT EXISTS idx_xero_connections_secret_ref ON xero_connections(secret_ref);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'xero_connections_secret_ref_is_vault'
  ) THEN
    ALTER TABLE xero_connections
      ADD CONSTRAINT xero_connections_secret_ref_is_vault
      CHECK (secret_ref IS NULL OR secret_ref LIKE 'vault:%');
  END IF;
END $$;
