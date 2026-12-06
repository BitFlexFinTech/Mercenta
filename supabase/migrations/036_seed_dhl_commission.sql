-- §Stage 0.3i — DHL commission config into platform_admin_state (2026-12-06).
--
-- WHY: `/api/dhl/commission` (GET) was served ONLY by the local Node server
-- (`server/dhlApiProxy.ts`, in-memory), and the server restricts it to SUPER ADMIN. On the
-- static host the call failed and the My-DHL portal (Super Admin view) could not read it.
-- §Stage 0.3i moves it onto Supabase.
--
-- SHAPE: the SAME `platform_admin_state` table (§Stage 0.3b, migration 032) — the collection
-- `dhlCommission` holds ONE row (`main`). NO new table and NO new policy.
--
-- ACCESS: the read function VERIFIES the session token and REQUIRES tier `super_admin`,
-- matching the server — the commission config is internal and is not served openly.
--
-- NON-DESTRUCTIVE: purely additive `INSERT ... ON CONFLICT`.

/* ── Seed: the DHL commission config, verbatim (§Stage 0.3i) ── */
INSERT INTO platform_admin_state(collection,id,brand_id,vertical,payload) VALUES
('dhlCommission','main',NULL,NULL,$json${"enabled": true, "mode": "percentage", "ratePct": 12.5, "flatFeeGbp": 8.5, "totalCommissionRevenueGbp": 412.8, "shipmentsCommissioned": 2, "updatedAt": "2026-12-06T07:59:55.947Z", "updatedBy": "super_admin"}$json$::jsonb)
ON CONFLICT (collection,id) DO UPDATE SET payload=EXCLUDED.payload, updated_at=now();
