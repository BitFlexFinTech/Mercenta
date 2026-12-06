-- §Stage 0.3f — platform config into platform_admin_state (2026-12-06).
--
-- WHY: `/api/admin/platform-config` (GET) was served ONLY by the local Node server
-- (`server.ts` → `server/platformState.ts`, in-memory). On the static host the call failed
-- and the SP-API governance screen (which reads it) errored. §Stage 0.3f moves it onto Supabase.
--
-- SHAPE: the SAME `platform_admin_state` table (§Stage 0.3b, migration 032) — the collection
-- `platformConfig` holds ONE row (`main`) whose payload is EXACTLY the endpoint's response.
-- NO new table and NO new policy.
--
-- SECRETS: the payload carries ONLY what the endpoint returns (clientId, region, configured)
-- — NEVER `clientSecret` or `refreshToken`, which stay server-side.
--
-- NON-DESTRUCTIVE: purely additive `INSERT ... ON CONFLICT`.

/* ── Seed: the platform config, verbatim as the endpoint returns it (§Stage 0.3f) ── */
INSERT INTO platform_admin_state(collection,id,brand_id,vertical,payload) VALUES
('platformConfig','main',NULL,NULL,$json${"platformMode": "demo", "spapiCredentials": {"clientId": "", "region": "eu-west-1", "configured": false}, "adsCredentials": {"clientId": "", "region": "eu-west-1", "configured": false}}$json$::jsonb)
ON CONFLICT (collection,id) DO UPDATE SET payload=EXCLUDED.payload, updated_at=now();
