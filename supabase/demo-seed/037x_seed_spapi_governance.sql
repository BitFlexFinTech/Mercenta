-- §R68 (2026-12-15) — MOVED, NOT REWRITTEN. This file is the DEMONSTRATION seed that used to live in
-- supabase/migrations/. Its SQL statements are UNCHANGED. It is applied ONLY to the demonstration
-- project, by scripts/seed-demo-project.sh. Where the text below calls 016/033 a "migration", read
-- "the demonstration seed file"; the technical meaning is unchanged.

-- §Stage 0.3l — SP-API governance state into platform_admin_state (2026-12-06).
--
-- WHY: `/api/admin/spapi/governance` (GET) was served ONLY by the local Node server
-- (`server.ts` → `server/platformState.ts` + `server/spapiVault.ts`, in-memory). On the static
-- host the SP-API governance screen could not load. §Stage 0.3l moves that read onto Supabase.
--
-- SHAPE: the SAME `platform_admin_state` table (§Stage 0.3b, migration 032) — the collections
-- `spapiVaultSummary` (one row), `spapiStaffAccess`, `spapiSecurityIncidents`,
-- `spapiVulnerabilities`, `spapiPiiBuffer`, `spapiAuditLog`. The `asinOwnership` part of the
-- response is DERIVED in the function from the already-seeded `tenants` — a fact is never stored
-- twice. NO new table and NO new policy.
--
-- SECRETS: the vault summary is the STATUS shape only (key version, algorithm, per-provider
-- `configured` flags) — it carries NO secret VALUE.
--
-- NON-DESTRUCTIVE: purely additive `INSERT ... ON CONFLICT`.

/* ── Seed: the SP-API governance demo fixtures, verbatim (§Stage 0.3l) ── */
INSERT INTO platform_admin_state(collection,id,brand_id,vertical,payload) VALUES
('spapiVaultSummary','main',NULL,NULL,$json${"algorithm": "AES-256-GCM", "transportSecurity": "TLS 1.2+ Enforced", "keyVersion": 1, "lastRotatedAt": "2026-12-06T08:26:30.292Z", "nextRotationDueAt": "2027-03-06T08:26:30.292Z", "secretsConfiguredCount": 0, "providers": [{"providerId": "amazon_sp_api_lwa", "label": "Amazon SP-API LWA Refresh Token", "present": true, "maskedHint": "Sandbox Sealed (Atzr••••••••oken)", "keyVersion": 1, "updatedAt": "2026-12-06T08:26:30.293Z", "source": "runtime_sealed"}, {"providerId": "amazon_sp_api_client", "label": "Amazon SP-API LWA Client Secret", "present": true, "maskedHint": "Sandbox Sealed (amzn••••••••enta)", "keyVersion": 1, "updatedAt": "2026-12-06T08:26:30.293Z", "source": "runtime_sealed"}, {"providerId": "amazon_ads_eu", "label": "Amazon Ads EU OAuth Credential", "present": true, "maskedHint": "Sandbox Sealed (ads-••••••••10jt)", "keyVersion": 1, "updatedAt": "2026-12-06T08:26:30.293Z", "source": "runtime_sealed"}, {"providerId": "dhl_express_credit", "label": "DHL Express Credit Account (#MER-DHL-UK-8841)", "present": true, "maskedHint": "Sandbox Sealed (dhl-••••••••8841)", "keyVersion": 1, "updatedAt": "2026-12-06T08:26:30.293Z", "source": "runtime_sealed"}, {"providerId": "hmrc_mtd_awrs", "label": "HMRC MTD / AWRS Excise Gateway Token", "present": true, "maskedHint": "Sandbox Sealed (hmrc••••••••xmaw)", "keyVersion": 1, "updatedAt": "2026-12-06T08:26:30.293Z", "source": "runtime_sealed"}]}$json$::jsonb),
('spapiStaffAccess','staff-001',NULL,NULL,$json${"id": "staff-001", "name": "Tadii M.", "email": "tadii@mercenta.co.uk", "role": "Super Admin", "verticalScope": "All Verticals (Core · BWS · Talent)", "active": true, "permissionTier": "full", "lastReviewedAt": "2026-11-28T08:00:00Z"}$json$::jsonb),
('spapiStaffAccess','staff-002',NULL,NULL,$json${"id": "staff-002", "name": "Oliver Bennett", "email": "oliver.bennett@mercenta.co.uk", "role": "BWS & Cross-Border Commercial Lead", "verticalScope": "Core · BWS", "active": true, "permissionTier": "full", "lastReviewedAt": "2026-11-27T14:00:00Z"}$json$::jsonb),
('spapiStaffAccess','staff-003',NULL,NULL,$json${"id": "staff-003", "name": "Amelia Clarke", "email": "amelia.clarke@mercenta.co.uk", "role": "UK HMRC & Compliance Specialist", "verticalScope": "Core · BWS · Talent", "active": true, "permissionTier": "full", "lastReviewedAt": "2026-11-26T16:30:00Z"}$json$::jsonb),
('spapiStaffAccess','staff-004',NULL,NULL,$json${"id": "staff-004", "name": "Marcus Vance (Contractor)", "email": "m.vance.ext@mercenta.co.uk", "role": "Catalog Ops Analyst", "verticalScope": "Core Only", "active": false, "permissionTier": "view_only", "lastReviewedAt": "2026-11-18T09:00:00Z", "offboardedAt": "2026-11-18T09:00:00Z", "revokedWithin24h": true}$json$::jsonb),
('spapiSecurityIncidents','inc-001',NULL,NULL,$json${"id": "inc-001", "title": "Scheduled Q4 Tabletop Incident Response Drill", "severity": "medium", "detectedAt": "2026-11-15T10:00:00Z", "notifiedAmazonAt": "2026-11-15T11:45:00Z", "notificationTarget": "security@amazon.com", "within24hSla": true, "status": "drill_completed", "summary": "Verified 1h 45m notification workflow to security@amazon.com and instant LWA token revocation."}$json$::jsonb),
('spapiVulnerabilities','vuln-001',NULL,NULL,$json${"id": "vuln-001", "title": "Enforce strict ASIN-level filtering across external BWS & Talent partner endpoints", "severity": "high", "slaDays": 30, "discoveredAt": "2026-11-20T09:00:00Z", "remediatedAt": "2026-11-28T19:30:00Z", "status": "remediated", "component": "Express RBAC & ASIN Ownership Boundary"}$json$::jsonb),
('spapiVulnerabilities','vuln-002',NULL,NULL,$json${"id": "vuln-002", "title": "Eliminate plaintext browser integration token hints & enable AES-256-GCM server vault", "severity": "critical", "slaDays": 7, "discoveredAt": "2026-11-25T10:00:00Z", "remediatedAt": "2026-11-28T19:30:00Z", "status": "remediated", "component": "Server Vault & SP-API Proxy"}$json$::jsonb),
('spapiPiiBuffer','df-001',NULL,NULL,$json${"id": "df-001", "orderRef": "DF-AMZ-88410", "brandId": "brand-astonish", "asin": "B0ASTON123", "deliveredAt": "2026-10-15T12:00:00Z", "piiExpiresAt": "2026-11-14T12:00:00Z", "recipientMasked": "[PURGED_30D_DPP_POLICY]", "postcodeMasked": "[PURGED]", "redacted": true, "purgedAt": "2026-12-06T08:26:30.292Z"}$json$::jsonb),
('spapiPiiBuffer','df-002',NULL,NULL,$json${"id": "df-002", "orderRef": "DF-AMZ-88429", "brandId": "the-glenallachie", "asin": "B0GLEN12UK", "deliveredAt": "2026-10-20T15:30:00Z", "piiExpiresAt": "2026-11-19T15:30:00Z", "recipientMasked": "[PURGED_30D_DPP_POLICY]", "postcodeMasked": "[PURGED]", "redacted": true, "purgedAt": "2026-12-06T08:26:30.292Z"}$json$::jsonb),
('spapiPiiBuffer','df-003',NULL,NULL,$json${"id": "df-003", "orderRef": "DF-AMZ-90112", "brandId": "brd-the-outset", "asin": "B0OUTSET01", "deliveredAt": "2026-11-24T11:00:00Z", "piiExpiresAt": "2026-12-24T11:00:00Z", "recipientMasked": "A. S*** (Within 30d window)", "postcodeMasked": "M1 ***", "redacted": false}$json$::jsonb),
('spapiAuditLog','aud-2',NULL,NULL,$json${"id": "aud-2", "seq": 2, "createdAt": "2026-12-06T08:26:30.292Z", "prevHash": "a0ea8c41f0e70cbfbd055a6a", "entryHash": "483adee658d3137370073d4e", "actorId": "system-retention-daemon", "actorTier": "super_admin", "vertical": "core", "action": "DPP_PII_30D_PURGE", "entityId": "batch-2026-12-06T08:26:30.292Z", "reason": "Purged 2 delivered Direct Fulfillment record(s) exceeding 30-day PII retention limit"}$json$::jsonb),
('spapiAuditLog','aud-1',NULL,NULL,$json${"id": "aud-1", "seq": 1, "createdAt": "2026-12-06T08:26:30.292Z", "prevHash": "0000000000000000", "entryHash": "a0ea8c41f0e70cbfbd055a6a", "actorId": "system-boot", "actorTier": "super_admin", "vertical": "core", "action": "VAULT_INITIALIZED", "entityId": "aes-256-gcm-v1", "reason": "Express SP-API proxy initialized with AES-256-GCM vault & TLS 1.2+ outbound policy"}$json$::jsonb)
ON CONFLICT (collection,id) DO UPDATE SET payload=EXCLUDED.payload, updated_at=now();
