-- §Stage 0.3n — appearance config into platform_admin_state (2026-12-06).
--
-- WHY: `/api/appearance` (GET, PUBLIC — no auth) was served only by the local Node server
-- (`server.ts` → `server/platformState.ts`); on the static host the call fell back to a default.
-- §Stage 0.3n moves it onto Supabase so the real logo-shape config is served.
--
-- SHAPE: the SAME `platform_admin_state` table (§Stage 0.3b, migration 032) — the collection
-- `appearanceConfig` holds ONE row (`main`). NO new table and NO new policy.
--
-- NON-DESTRUCTIVE: purely additive `INSERT ... ON CONFLICT`.

INSERT INTO platform_admin_state(collection,id,brand_id,vertical,payload) VALUES
('appearanceConfig','main',NULL,NULL,$json${"ok": true, "logoShape": "rounded"}$json$::jsonb)
ON CONFLICT (collection,id) DO UPDATE SET payload=EXCLUDED.payload, updated_at=now();
