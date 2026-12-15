-- §R68 (2026-12-15) — MOVED, NOT REWRITTEN. This file is the DEMONSTRATION seed that used to live in
-- supabase/migrations/. Its SQL statements are UNCHANGED. It is applied ONLY to the demonstration
-- project, by scripts/seed-demo-project.sh. Where the text below calls 016/033 a "migration", read
-- "the demonstration seed file"; the technical meaning is unchanged.

-- §Stage 0.3e — Marketing Studio fixtures into platform_admin_state (2026-12-06).
--
-- WHY: `/api/admin/marketing-studio` (social posts + email campaigns) was served ONLY by
-- the local Node server (`server.ts` → `server/platformState.ts`, in-memory). On the static
-- host the call failed and the Marketing Studio screen errored. §Stage 0.3e moves it onto
-- Supabase — no VPS.
--
-- SHAPE: the SAME `platform_admin_state` table (§Stage 0.3b, migration 032) — new collections
-- `socialPosts` / `emailCampaigns`, the artefact verbatim in `payload jsonb`. NO new table and
-- NO new policy.
--
-- NON-DESTRUCTIVE: purely additive `INSERT ... ON CONFLICT`, seeded from the platform's OWN
-- demo fixtures (§Stage 0.3e), reproduced verbatim.

/* ── Seed: the platform's OWN Marketing Studio demo fixtures, verbatim (§Stage 0.3e) ── */
INSERT INTO platform_admin_state(collection,id,brand_id,vertical,payload) VALUES
('socialPosts','soc-1','the-glenallachie','bws',$json${"id": "soc-1", "title": "The GlenAllachie Q4 Speyside Gifting Spotlight", "vertical": "bws", "brandId": "the-glenallachie", "brandName": "The GlenAllachie", "network": "instagram", "copy": "Small-batch Speyside heritage now stocked via Amazon UK Prime. Strictly 18+.", "scheduledFor": "2026-12-01T18:00:00Z", "status": "scheduled", "impressionsEstimate": 24500}$json$::jsonb),
('socialPosts','soc-2',NULL,'core',$json${"id": "soc-2", "title": "Mercenta Direct-to-Vendor UK Distribution Case Study", "vertical": "core", "network": "linkedin", "copy": "How fast-scaling FMCG brands convert US & EU catalogues into Amazon UK Vendor Central POs in under 21 days.", "scheduledFor": "2026-12-02T09:30:00Z", "status": "scheduled", "impressionsEstimate": 14200}$json$::jsonb),
('socialPosts','soc-3','brd-speed-store','talent_commerce',$json${"id": "soc-3", "title": "iShowSpeed · speed.store Official UK Drop Teaser", "vertical": "talent_commerce", "brandId": "brd-speed-store", "brandName": "iShowSpeed · speed.store", "network": "tiktok", "copy": "Official heavyweight UK Matchday Hoodie live on Amazon UK Storefront this Friday.", "scheduledFor": "2026-11-29T17:00:00Z", "status": "published", "impressionsEstimate": 86000}$json$::jsonb),
('emailCampaigns','em-1',NULL,'all',$json${"id": "em-1", "name": "Q4 Peak FC Inbound Cut-Offs & ASN Guide", "subject": "Action Required: Amazon UK December FC Cut-Off Dates & ASN Dispatch Windows", "preheader": "Lock in BHX4, LCY2 and WePrep Ipswich slots ahead of peak replenishments.", "segment": "all_partners", "vertical": "all", "heroTitle": "Peak Season Fulfilment & ASN Dispatch Windows", "bodyText": "Ensure all active Purchase Orders are confirmed and booked 72 hours ahead of delivery window end. Direct Shipment brands can generate DHL waybills and Vendor Central ASNs in one click.", "ctaLabel": "Open Partner Fulfilment Hub", "status": "sent", "recipientsCount": 42, "openRatePct": 68.4, "clickRatePct": 29.1, "sentOrScheduledAt": "2026-11-26T10:00:00Z"}$json$::jsonb),
('emailCampaigns','em-2',NULL,'bws',$json${"id": "em-2", "name": "BWS UK Duty-Paid WePrep Storage Expansion", "subject": "Fast-Track Spirits & Wine Replenishment via WePrep Ipswich Hub", "preheader": "Eliminate customs bottlenecks for 18+ Amazon UK Prime alcohol supply.", "segment": "bws", "vertical": "bws", "heroTitle": "Duty-Paid Storage Buffer for UK BWS Partners", "bodyText": "Pre-stage 12YO whisky and reserve wines at WePrep Ipswich so Mercenta can acknowledge and dispatch weekly Amazon POs seamlessly.", "ctaLabel": "Book WePrep Inbound", "status": "scheduled", "recipientsCount": 16, "openRatePct": 0, "clickRatePct": 0, "sentOrScheduledAt": "2026-12-03T09:00:00Z"}$json$::jsonb)
ON CONFLICT (collection,id) DO UPDATE SET brand_id=EXCLUDED.brand_id, vertical=EXCLUDED.vertical, payload=EXCLUDED.payload, updated_at=now();
