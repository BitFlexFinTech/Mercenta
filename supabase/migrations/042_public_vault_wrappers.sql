-- §Stage 9 (2026-12-08) — THE VAULT WRITE THAT NEVER WORKED.
--
-- THE DEFECT THIS FIXES, AND WHY IT MATTERED.
-- `_shared/vault.ts` reached Vault through PostgREST with `.schema('vault')`. PostgREST only serves
-- the schemas it is configured to expose, and on this project that is `public` and `graphql_public`
-- ONLY — verified against the live API:
--
--     GET /rest/v1/secrets   →  406  {"code":"PGRST106",
--                                    "hint":"Only the following schemas are exposed: public, graphql_public",
--                                    "message":"Invalid schema: vault"}
--
-- So EVERY Vault operation failed with PGRST106: the write, the read, the name list and the delete.
-- The Integrations wizard's "Test Connection & Save" therefore could never store a credential — it
-- correctly reported `VAULT_WRITE_FAILED`, which is exactly why the Vault held ZERO rows at the start
-- of Stage 9. The defect was invisible because the failure is honest (it never claimed success); what
-- was missing was anyone asking WHY the write failed.
--
-- THE FIX, AND WHY NOT THE OBVIOUS ONE. Exposing the `vault` schema in PostgREST would publish
-- `vault.secrets` and `vault.decrypted_secrets` to the Data API surface — a far worse trade than the
-- bug. Instead these four NARROW functions live in `public`, are SECURITY DEFINER, and are executable
-- ONLY by `service_role` (revoked from public, anon and authenticated). The `vault` schema stays
-- unexposed, the API surface does not grow, and the Edge Functions reach Vault through a door whose
-- width we chose.
--
-- Each function is deliberately the smallest thing that does the job: no dynamic SQL, a fixed
-- `search_path`, and no way to read a secret's VALUE except by the exact name asked for.

/* ── WRITE — update-or-create, so a re-connect updates rather than duplicates ── */
CREATE OR REPLACE FUNCTION public.integration_vault_write(
  p_name text,
  p_value text,
  p_description text DEFAULT ''
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = vault, public
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF p_name IS NULL OR p_name = '' OR p_value IS NULL THEN
    RETURN false;
  END IF;
  SELECT id INTO v_id FROM vault.secrets WHERE name = p_name;
  IF v_id IS NOT NULL THEN
    PERFORM vault.update_secret(v_id, p_value);
  ELSE
    PERFORM vault.create_secret(p_value, p_name, COALESCE(p_description, ''));
  END IF;
  RETURN true;
EXCEPTION WHEN OTHERS THEN
  /* FAIL CLOSED: a caller must never be told a credential was stored when it was not. */
  RETURN false;
END;
$$;

/* ── READ ONE VALUE, BY ITS EXACT NAME ──────────────────────────────────────── */
CREATE OR REPLACE FUNCTION public.integration_vault_read(p_name text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = vault, public
AS $$
DECLARE
  v text;
BEGIN
  IF p_name IS NULL OR p_name = '' THEN
    RETURN NULL;
  END IF;
  SELECT decrypted_secret INTO v FROM vault.decrypted_secrets WHERE name = p_name;
  RETURN v;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

/* ── LIST NAMES UNDER A PREFIX (names only — never a value) ─────────────────── */
CREATE OR REPLACE FUNCTION public.integration_vault_names(p_prefix text)
RETURNS SETOF text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = vault, public
AS $$
BEGIN
  IF p_prefix IS NULL OR p_prefix = '' THEN
    RETURN;
  END IF;
  RETURN QUERY
    SELECT s.name FROM vault.secrets s WHERE s.name LIKE p_prefix || '%' ORDER BY s.name;
EXCEPTION WHEN OTHERS THEN
  RETURN;
END;
$$;

/* ── DELETE — the Super-Admin "Clear" control ───────────────────────────────── */
CREATE OR REPLACE FUNCTION public.integration_vault_delete(p_name text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = vault, public
AS $$
BEGIN
  IF p_name IS NULL OR p_name = '' THEN
    RETURN false;
  END IF;
  DELETE FROM vault.secrets WHERE name = p_name;
  RETURN true;
EXCEPTION WHEN OTHERS THEN
  RETURN false;
END;
$$;

/* ── LOCK EVERY DOOR EXCEPT THE ONE WE MEANT TO OPEN ─────────────────────────── */
REVOKE ALL ON FUNCTION public.integration_vault_write(text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.integration_vault_read(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.integration_vault_names(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.integration_vault_delete(text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.integration_vault_write(text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.integration_vault_read(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.integration_vault_names(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.integration_vault_delete(text) TO service_role;

COMMENT ON FUNCTION public.integration_vault_write(text, text, text) IS
  'The ONLY write path into Supabase Vault for the platform. service_role only; SECURITY DEFINER; '
  'fails closed (returns false) so a caller is never told a credential was stored when it was not.';
