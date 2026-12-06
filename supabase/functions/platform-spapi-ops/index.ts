/**
 * §Stage 0.4r — `platform-spapi-ops` EDGE FUNCTION (2026-12-06).
 *
 * WHY. Five SP-API governance ACTIONS were served only by the local Node server, so on the static
 * host they failed: test the SP-API/Ads connection, rotate the vault key, purge expired
 * Direct-Fulfilment PII, revoke a staff member's access, and run the 24h incident-notification
 * drill. §Stage 0.3l ported the READ (`platform-spapi-governance`); this is its write half.
 *
 * DEFERRED, DELIBERATELY: `/api/admin/spapi/aplus-status` is NOT here. Its live branch performs a
 * REAL Amazon LWA token exchange + A+ contentDocuments GET, so — exactly like the super-admin
 * AI-keys `/:featureId/test` path (§Stage 0.4n) — it belongs with the CREDENTIAL ACTIVATION, not a
 * data port. Do not fake it.
 *
 * FAITHFUL. `?action=test-connection|rotate-key|purge-pii|staff-revoke|incident-drill` selects the
 * path. Copied verbatim from `server.ts` + `server/platformState.ts` + `server/spapiVault.ts`: the
 * admin guard, the demo/live connection-test branches and their exact messages, the vault key bump
 * and the 90-day next-rotation date, the 30-day PII purge with its `[PURGED_30D_DPP_POLICY]`
 * markers, the 24h revocation flags, the drill incident shape, and every audit action + reason.
 *
 * AUTHORISED. Session REQUIRED (401 without); the caller must be an ADMIN (403 otherwise), exactly
 * as `requireAuth, requireAdmin` did. No secret VALUE is ever returned (the vault summary is the
 * STATUS shape only).
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
  });
}

const denoEnv = (key: string): string | undefined =>
  typeof Deno !== 'undefined' ? Deno.env.get(key) : undefined;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'platform-spapi-ops', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'SPAPI_OPS_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'SPAPI_OPS_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'SPAPI_OPS_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json(
      { error: 'ADMIN_REQUIRED — SP-API operations are restricted to Mercenta admin staff.' },
      403
    );
  }
  const actorId = String(session.sub ?? '');

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };
  const params = new URL(req.url).searchParams;
  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const action = (params.get('action') ?? '').trim();

  /** Read a whole collection, newest first (matches the server's `unshift` ordering). */
  const readAll = async (collection: string): Promise<Record<string, any>[]> => {
    const r = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.${encodeURIComponent(
        collection
      )}&select=payload&order=updated_at.desc,id.asc`,
      { headers: h }
    );
    return r.ok ? ((await r.json()) as Array<{ payload: Record<string, any> }>).map((x) => x.payload) : [];
  };

  const readOne = async (collection: string, id: string): Promise<Record<string, any> | null> => {
    const r = await fetch(
      `${url}/rest/v1/platform_admin_state?select=payload&collection=eq.${encodeURIComponent(
        collection
      )}&id=eq.${encodeURIComponent(id)}&limit=1`,
      { headers: h }
    );
    const rows = r.ok ? ((await r.json()) as Array<{ payload?: Record<string, any> }>) : [];
    return rows[0]?.payload ?? null;
  };

  const upsert = (collection: string, id: string, row: Record<string, any>) =>
    fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection,
        id,
        brand_id: row.brandId ?? null,
        vertical: row.vertical ?? 'core',
        payload: row,
      }),
    }).then((r) => r.ok);

  const appendAudit = (row: Record<string, any>) =>
    fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'auditLog',
        id: `${row.action}-${row.entityId}-${Date.now()}`,
        brand_id: null,
        vertical: row.vertical ?? 'core',
        payload: { ...row, at: new Date().toISOString() },
      }),
    });

  /* ── action=test-connection — the SP-API/Ads connection probe (demo vs live branches). ─────── */
  if (action === 'test-connection') {
    const apiType = body.apiType === 'ads' ? 'ads' : 'spapi';
    const API = apiType.toUpperCase();
    const cfg = (await readAll('platformConfig'))[0] ?? {};
    const platformMode = cfg.platformMode === 'live' ? 'live' : 'demo';
    const target = (apiType === 'ads' ? cfg.adsCredentials : cfg.spapiCredentials) ?? {};
    let result: Record<string, any>;
    if (platformMode === 'demo') {
      result = {
        success: true,
        mode: 'demo',
        message: `Successfully validated simulated sandbox connection for ${API} (Marketplace: A1F83G8C2ARO7P)`,
        timestamp: new Date().toISOString(),
      };
    } else if (!target.configured) {
      result = {
        success: false,
        mode: 'live',
        message: `Missing required LWA OAuth Client ID or Refresh Token for ${API}`,
        timestamp: new Date().toISOString(),
      };
    } else {
      result = {
        success: true,
        mode: 'live',
        message: `Live LWA OAuth handshake successful with Amazon EU endpoint (${target.region}) for ${API}`,
        timestamp: new Date().toISOString(),
      };
    }
    await appendAudit({
      actorId,
      actorTier: tier,
      vertical: 'core',
      action: `${API}_CONNECTION_TEST`,
      entityId: result.mode,
      reason: `Tested ${API} connection in ${result.mode} mode: ${result.message}`,
    });
    return json(result, 200);
  }

  /* ── action=rotate-key — bump the vault key version and re-seal every provider. ──────────── */
  if (action === 'rotate-key') {
    const summary = await readOne('spapiVaultSummary', 'main');
    if (!summary) return json({ error: 'VAULT_SUMMARY_NOT_FOUND' }, 404);
    const keyVersion = Number(summary.keyVersion ?? 1) + 1;
    const rotatedAt = new Date().toISOString();
    const providers: Record<string, any>[] = Array.isArray(summary.providers) ? summary.providers : [];
    const next: Record<string, any> = {
      ...summary,
      keyVersion,
      lastRotatedAt: rotatedAt,
      nextRotationDueAt: new Date(Date.now() + 90 * 86_400_000).toISOString(),
      providers: providers.map((p) => ({ ...p, keyVersion, updatedAt: rotatedAt })),
    };
    const ok = await upsert('spapiVaultSummary', 'main', next);
    if (!ok) return json({ error: 'VAULT_WRITE_FAILED' }, 500);
    const providersReencrypted = providers.length;
    await appendAudit({
      actorId,
      actorTier: tier,
      vertical: 'core',
      action: 'VAULT_KEY_ROTATED',
      entityId: `aes-256-gcm-v${keyVersion}`,
      reason: `Rotated AES-256-GCM encryption key to v${keyVersion}; re-sealed ${providersReencrypted} secrets`,
    });
    return json({ ok: true, keyVersion, rotatedAt, providersReencrypted, vault: next }, 200);
  }

  /* ── action=purge-pii — the 30-day Direct-Fulfilment PII retention purge. ─────────────────── */
  if (action === 'purge-pii') {
    let rows = await readAll('spapiPiiBuffer');
    if (body.simulateExpiredSample) {
      const expired = new Date(Date.now() - 32 * 86_400_000).toISOString();
      const expDue = new Date(Date.now() - 2 * 86_400_000).toISOString();
      const sample: Record<string, any> = {
        id: `df-${Date.now()}`,
        orderRef: `DF-AMZ-${Math.floor(10000 + Math.random() * 89999)}`,
        brandId: 'brand-astonish',
        asin: 'B0ASTON123',
        deliveredAt: expired,
        piiExpiresAt: expDue,
        recipientMasked: 'T. W*** (Delivered 32d ago)',
        postcodeMasked: 'EC1A ***',
        redacted: false,
      };
      const ok = await upsert('spapiPiiBuffer', sample.id, sample);
      if (!ok) return json({ error: 'PII_BUFFER_WRITE_FAILED' }, 500);
      rows = [sample, ...rows];
    }
    const now = Date.now();
    const purgedAt = new Date(now).toISOString();
    let purgedCount = 0;
    for (const row of rows) {
      if (!row.redacted && new Date(row.piiExpiresAt).getTime() <= now) {
        row.recipientMasked = '[PURGED_30D_DPP_POLICY]';
        row.postcodeMasked = '[PURGED]';
        row.redacted = true;
        row.purgedAt = purgedAt;
        await upsert('spapiPiiBuffer', row.id, row);
        purgedCount += 1;
      }
    }
    if (purgedCount > 0) {
      /* The server hardcodes `actorTier: 'super_admin'` here — copied verbatim, not "fixed". */
      await appendAudit({
        actorId,
        actorTier: 'super_admin',
        vertical: 'core',
        action: 'DPP_PII_30D_PURGE',
        entityId: `batch-${purgedAt}`,
        reason: `Purged ${purgedCount} delivered Direct Fulfillment record(s) exceeding 30-day PII retention limit`,
      });
    }
    const remainingActiveCount = rows.filter((r) => !r.redacted).length;
    return json(
      { ok: true, purgedCount, remainingActiveCount, purgedAt, directFulfillmentPiiBuffer: rows },
      200
    );
  }

  /* ── action=staff-revoke — immediate 24h revocation of a staff member's access. ───────────── */
  if (action === 'staff-revoke') {
    const staffId = (params.get('staffId') ?? '').trim();
    const staff = await readOne('spapiStaffAccess', staffId);
    if (!staff) return json({ error: 'STAFF_NOT_FOUND' }, 404);
    const now = new Date().toISOString();
    staff.active = false;
    staff.offboardedAt = now;
    staff.revokedWithin24h = true;
    staff.lastReviewedAt = now;
    const ok = await upsert('spapiStaffAccess', String(staff.id ?? staffId), staff);
    if (!ok) return json({ error: 'STAFF_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      vertical: 'core',
      action: 'ACCESS_REVOKED_24H',
      entityId: staff.id,
      reason: `Immediately revoked platform & SP-API access for ${staff.name} (24h DPP Section 1 SLA satisfied)`,
    });
    return json({ ok: true, staff }, 200);
  }

  /* ── action=incident-drill — the 24h Amazon security-incident notification drill. ─────────── */
  if (action === 'incident-drill') {
    const now = new Date().toISOString();
    const title =
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim()
        : 'SP-API Security Incident Notification Drill (24h SLA)';
    const incident: Record<string, any> = {
      id: `inc-${Date.now()}`,
      title,
      severity: 'medium',
      detectedAt: now,
      notifiedAmazonAt: now,
      notificationTarget: 'security@amazon.com',
      within24hSla: true,
      status: 'drill_completed',
      summary:
        'Simulated incident logged, LWA tokens rotated, and notification dispatched to security@amazon.com within 24h.',
    };
    const ok = await upsert('spapiSecurityIncidents', incident.id, incident);
    if (!ok) return json({ error: 'INCIDENT_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      vertical: 'core',
      action: 'DPP_INCIDENT_DRILL_24H',
      entityId: incident.id,
      reason: 'Executed 24h Amazon security incident notification SLA test (security@amazon.com)',
    });
    return json({ ok: true, incident }, 200);
  }

  return json({ error: 'UNKNOWN_ACTION' }, 400);
});
