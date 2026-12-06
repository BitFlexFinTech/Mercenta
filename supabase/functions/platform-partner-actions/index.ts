/**
 * §Stage 0.4q — `platform-partner-actions` EDGE FUNCTION (2026-12-06).
 *
 * WHY. Four brand-partner actions were served ONLY by the local Node server, so on the live static
 * host (which runs no server) they fail: open a support case (`POST /api/partner/cases`), reply to a
 * case (`POST /api/partner/cases/:caseId/reply`), post in the live team chat
 * (`POST /api/partner/messages`), and approve a campaign
 * (`POST /api/partner/campaigns/:campaignId/approve`). These are the rest of the BUSINESS CORE whose
 * first half (PO acknowledge/decision) shipped in §Stage 0.4p.
 *
 * FAITHFUL. `action=cases|case-reply|messages|campaign-approve` selects the path. Copied verbatim
 * from `server.ts`: the guard order, the cross-tenant behaviour (cases/reply/campaign AUDIT the
 * attempt), the exact refusal codes and reasons, the generated ids/case-refs, the audit actions and
 * their reasons, and the response shapes. Where the server wrote NO audit (a partner case reply),
 * none is written here either — inventing an audit action the canonical vocabulary does not contain
 * would be a new behaviour, not a port.
 *
 * AUTHORISED. Session REQUIRED (401 without). A brand is PINNED to its own tenant from the TOKEN
 * (mirrors `resolvePinnedTenant`): naming another brand is refused AND audited. An admin names the
 * brand; an admin naming none is refused with 400 `BRAND_ID_REQUIRED` — the server's silent `return`
 * (which hangs the request) is a defect this port does not mirror, and `server.ts` is corrected too.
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
  const limited = rateLimitGuard(req, 'platform-partner-actions', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'PARTNER_ACTIONS_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'PARTNER_ACTIONS_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'PARTNER_ACTIONS_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };
  const params = new URL(req.url).searchParams;
  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const action = (params.get('action') ?? '').trim();

  /** Read ONE row of `platform_admin_state` by (collection, id) and return its payload, or null. */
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

  /** Upsert ONE row of `platform_admin_state`. Returns true on success. */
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
        brand_id: row.brandId ?? null,
        vertical: row.vertical ?? 'core',
        payload: { ...row, at: new Date().toISOString() },
      }),
    });

  // ── Tenancy: a brand is PINNED to its own tenant (the token decides), an admin names the brand.
  // Mirrors `resolvePinnedTenant`: for a brand, naming another brand is refused AND audited.
  let pinnedTenantId = '';
  if (tier === 'brand') {
    const requestedBrand =
      (params.get('brandId') ?? '') ||
      (typeof body.brandId === 'string' ? body.brandId : '') ||
      String(session.tenantId ?? '');
    if (!session.tenantId || requestedBrand !== session.tenantId) {
      await appendAudit({
        actorId: String(session.sub ?? ''),
        actorTier: tier,
        vertical: String(session.operatingVertical ?? 'core'),
        brandId: String(session.tenantId ?? ''),
        action: 'CROSS_TENANT_BLOCKED',
        entityId: String(requestedBrand || 'unknown'),
        reason: `Partner "${String(session.tenantId ?? '')}" attempted cross-tenant read/mutation for "${String(
          requestedBrand
        )}"`,
      });
      return json(
        { error: 'CROSS_TENANT_BLOCKED — Access is strictly pinned to your authenticated tenant.' },
        403
      );
    }
    pinnedTenantId = String(session.tenantId);
  } else {
    pinnedTenantId = (
      (params.get('brandId') ?? '') ||
      (typeof body.brandId === 'string' ? body.brandId : '')
    ).trim();
    if (!pinnedTenantId) return json({ error: 'BRAND_ID_REQUIRED' }, 400);
  }

  const sessionVertical = String(session.operatingVertical ?? 'core');
  const actorId = String(session.sub ?? '');

  /* ── action=cases — a brand opens a support case. ─────────────────────────────────────────── */
  if (action === 'cases') {
    const tenant = await readOne('tenants', pinnedTenantId);
    if (!tenant) return json({ error: 'TENANT_NOT_FOUND' }, 404);

    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const category =
      typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'general';
    const relatedPoNumber =
      typeof body.relatedPoNumber === 'string' && body.relatedPoNumber.trim()
        ? body.relatedPoNumber.trim()
        : undefined;
    if (!subject || !description) return json({ error: 'SUBJECT_AND_DESCRIPTION_REQUIRED' }, 400);

    const now = new Date().toISOString();
    const prefix =
      tenant.vertical === 'bws' ? 'BWS' : tenant.vertical === 'talent_commerce' ? 'TAL' : 'CORE';
    const created: Record<string, any> = {
      id: `case-${Date.now()}`,
      caseRef: `MRC-${prefix}-${Math.floor(300 + Math.random() * 699)}`,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      category,
      subject,
      status: 'open',
      priority: 'medium',
      relatedPoNumber,
      slaDeadline: new Date(Date.now() + 48 * 3_600_000).toISOString(),
      updatedAt: now,
      messages: [
        {
          id: `cm-${Date.now()}`,
          senderType: 'partner',
          senderName: tenant.name,
          body: description,
          createdAt: now,
        },
      ],
    };

    const writeOk = await upsert('cases', created.id, created);
    if (!writeOk) return json({ error: 'CASE_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'PARTNER_CASE_CREATED',
      entityId: created.caseRef,
      reason: `${tenant.name} opened support case ${created.caseRef}`,
    });
    return json({ ok: true, item: created }, 200);
  }

  /* ── action=case-reply — a brand replies on its own case. ─────────────────────────────────── */
  if (action === 'case-reply') {
    const caseId = (params.get('caseId') ?? '').trim();
    const target = await readOne('cases', caseId);
    if (!target) return json({ error: 'CASE_NOT_FOUND' }, 404);
    if (target.brandId !== pinnedTenantId) {
      await appendAudit({
        actorId,
        actorTier: tier,
        vertical: sessionVertical,
        brandId: pinnedTenantId,
        action: 'CROSS_TENANT_BLOCKED',
        entityId: target.id,
        reason: `Partner "${pinnedTenantId}" attempted to reply to case belonging to "${target.brandId}"`,
      });
      return json({ error: 'CROSS_TENANT_BLOCKED' }, 403);
    }

    const text = typeof body.body === 'string' ? body.body.trim() : '';
    if (!text) return json({ error: 'MESSAGE_BODY_REQUIRED' }, 400);

    const now = new Date().toISOString();
    if (!Array.isArray(target.messages)) target.messages = [];
    target.messages.push({
      id: `cm-${Date.now()}`,
      senderType: 'partner',
      senderName: target.brandName,
      body: text,
      createdAt: now,
    });
    target.updatedAt = now;

    const writeOk = await upsert('cases', target.id, target);
    if (!writeOk) return json({ error: 'CASE_WRITE_FAILED' }, 500);
    /* No audit row: the server did not audit a partner case reply (copied verbatim). */
    return json({ ok: true, item: target }, 200);
  }

  /* ── action=messages — a brand posts in the live team chat. ───────────────────────────────── */
  if (action === 'messages') {
    const tenant = await readOne('tenants', pinnedTenantId);
    const text = typeof body.body === 'string' ? body.body.trim() : '';
    if (!tenant || !text) return json({ error: 'MESSAGE_BODY_REQUIRED' }, 400);

    const msg: Record<string, any> = {
      id: `msg-u-${Date.now()}`,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      senderType: 'partner',
      senderName: tenant.name,
      body: text,
      createdAt: new Date().toISOString(),
    };
    const writeOk = await upsert('liveMessages', msg.id, msg);
    if (!writeOk) return json({ error: 'MESSAGE_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'PARTNER_CHAT_SENT',
      entityId: msg.id,
      reason: `${tenant.name} posted message in live team chat`,
    });
    return json({ ok: true, message: msg }, 200);
  }

  /* ── action=campaign-approve — a brand approves its own campaign. ──────────────────────────── */
  if (action === 'campaign-approve') {
    const campaignId = (params.get('campaignId') ?? '').trim();
    const camp = await readOne('campaigns', campaignId);
    if (!camp) return json({ error: 'CAMPAIGN_NOT_FOUND' }, 404);
    if (camp.brandId !== pinnedTenantId) {
      await appendAudit({
        actorId,
        actorTier: tier,
        vertical: sessionVertical,
        brandId: pinnedTenantId,
        action: 'CROSS_TENANT_BLOCKED',
        entityId: camp.id,
        reason: `Partner "${pinnedTenantId}" attempted to approve campaign for "${camp.brandId}"`,
      });
      return json({ error: 'CROSS_TENANT_BLOCKED' }, 403);
    }
    camp.status = 'active';
    const writeOk = await upsert('campaigns', camp.id, camp);
    if (!writeOk) return json({ error: 'CAMPAIGN_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      vertical: camp.vertical,
      brandId: camp.brandId,
      action: 'PARTNER_CAMPAIGN_APPROVED',
      entityId: camp.id,
      reason: `${camp.brandName} approved campaign "${camp.name}"`,
    });
    return json({ ok: true, campaign: camp }, 200);
  }

  return json({ error: 'UNKNOWN_ACTION' }, 400);
});
