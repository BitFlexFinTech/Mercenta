/**
 * §Stage 0.3z — `platform-admin-campaigns` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/campaigns` (create) and `/api/admin/campaigns/:id` (edit) were served only by the
 * local Node server; on the static host the admin's campaign actions failed.
 *
 * COMPLIANCE-CRITICAL, SO PORTED CAREFULLY. This is not an ordinary write: for a drinks brand it
 * enforces **UK CAP Section 18** alcohol-advertising rules, in the SAME order as the server:
 *   1. any `adFormat`+`channel` containing "alexa voice"  → 400 BWS_COMPLIANCE_BLOCKED
 *   2. `ageGate18Plus` must be true                       → 400 BWS_COMPLIANCE_BLOCKED
 *   3. name+headline must not match the prohibited-copy pattern → 400 BWS_CAP18_COPY_VIOLATION
 * It also refuses an ASIN the named brand does not own (403) and a budget under £100 (400).
 *
 * AUTHORISED. The session token is REQUIRED (401 without); the caller must be an admin
 * (`admin_staff` or `super_admin`) — 403 otherwise, matching the server's `requireAdmin`.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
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

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  return atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  );
  return crypto.subtle.importKey('raw', digest, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function verifyToken(secret: string, token: string): Promise<Record<string, any> | null> {
  if (!token || !token.includes('.')) return null;
  const [bodyB64, sigB64] = token.split('.');
  if (!bodyB64 || !sigB64) return null;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), new TextEncoder().encode(bodyB64));
  if (b64url(new Uint8Array(sig)) !== sigB64) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(bodyB64)) as Record<string, any>;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Copied VERBATIM from server.ts — the UK CAP Section 18 prohibited-copy test. */
const PROHIBITED_ALCOHOL_COPY =
  /\b(get drunk|binge|irresponsible|youth|teen|underage|cure|health benefit|therapeutic)\b/i;

const CAMPAIGN_STATUSES = ['active', 'awaiting_approval', 'paused', 'draft'];

/* ── Handler ─────────────────────────────────────────────────────────────────────────── */

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST' && req.method !== 'PATCH') {
    return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  }
  const limited = rateLimitGuard(req, 'platform-admin-campaigns', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'CAMPAIGNS_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'CAMPAIGNS_SESSION_SECRET_UNCONFIGURED' }, 503);

  const auth = req.headers.get('authorization') ?? '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const session = await verifyToken(secret, bearer);
  if (!session) return json({ error: 'CAMPAIGNS_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json({ error: 'ADMIN_REQUIRED — Campaign management is restricted to Mercenta admin staff.' }, 403);
  }

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };
  const rowsOf = async (collection: string): Promise<Record<string, any>[]> => {
    const res = await fetch(
      `${url}/rest/v1/platform_admin_state?select=payload&collection=eq.${collection}`,
      { headers: h }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{ payload?: unknown }>;
    return rows
      .map((r) => r.payload)
      .filter((p): p is Record<string, any> => Boolean(p) && typeof p === 'object');
  };
  const writeAudit = async (
    vertical: string,
    brandId: string | null,
    action: string,
    entityId: string,
    reason: string
  ) => {
    await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'auditLog',
        id: `${action}-${entityId}-${Date.now()}`,
        brand_id: brandId,
        vertical,
        payload: {
          actorId: String(session.sub ?? ''),
          actorTier: tier,
          vertical,
          brandId,
          action,
          entityId,
          reason,
          at: new Date().toISOString(),
        },
      }),
    });
  };

  const tenants = await rowsOf('tenants');
  const campaigns = await rowsOf('campaigns');

  // ── CREATE ─────────────────────────────────────────────────────────────────────────
  if (req.method === 'POST') {
    const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
    const brandId = typeof body.brandId === 'string' ? body.brandId.trim() : '';
    const tenant = tenants.find((t) => t.id === brandId);
    if (!tenant) return json({ error: 'BRAND_TENANT_NOT_FOUND' }, 404);

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const asin = typeof body.asin === 'string' ? body.asin.trim() : '';
    const adFormat = typeof body.adFormat === 'string' ? body.adFormat.trim() : '';
    const channel = typeof body.channel === 'string' ? body.channel.trim() : '';
    const headline = typeof body.headline === 'string' ? body.headline.trim() : '';
    const monthlyBudgetGbp = Number(body.monthlyBudgetGbp ?? 0);
    const ageGate18Plus = Boolean(body.ageGate18Plus);
    const rightsSignOffConfirmed = Boolean(body.rightsSignOffConfirmed);

    if (!name || !asin || !adFormat || !headline || !Number.isFinite(monthlyBudgetGbp) || monthlyBudgetGbp < 100) {
      return json(
        { error: 'INVALID_CAMPAIGN_FIELDS — Name, owned ASIN, format, headline, and budget >= £100 required.' },
        400
      );
    }
    if (!(tenant.ownedAsins ?? []).includes(asin)) {
      return json(
        { error: 'ASIN_NOT_OWNED_BY_BRAND — Cannot create ads for an ASIN not registered to the selected brand.' },
        403
      );
    }

    // THE COMPLIANCE GATES — the same three, in the same order as the server.
    if (tenant.vertical === 'bws') {
      const formatAndChannel = `${adFormat} ${channel}`.toLowerCase();
      if (formatAndChannel.includes('alexa voice')) {
        return json(
          {
            error:
              'BWS_COMPLIANCE_BLOCKED — Alexa Voice ads are prohibited for alcohol workspaces under UK CAP Section 18 & Amazon BWS policy.',
          },
          400
        );
      }
      if (!ageGate18Plus) {
        return json(
          { error: 'BWS_COMPLIANCE_BLOCKED — Mandatory 18+ age-gate targeting must be enabled for alcohol campaigns.' },
          400
        );
      }
      if (PROHIBITED_ALCOHOL_COPY.test(`${name} ${headline}`)) {
        return json(
          { error: 'BWS_CAP18_COPY_VIOLATION — Campaign copy violates UK CAP Section 18 alcohol advertising standards.' },
          400
        );
      }
    }

    const policyGateLabel =
      tenant.vertical === 'bws'
        ? 'CAP/ASA 18+ Passed · Alexa Blocked'
        : tenant.vertical === 'talent_commerce'
          ? rightsSignOffConfirmed
            ? 'Rights-Holder & ASA Verified'
            : 'Requires CAA Rights-Holder Sign-Off'
          : 'Core ASA UK Verified';
    const status =
      tenant.vertical === 'talent_commerce' && !rightsSignOffConfirmed ? 'awaiting_approval' : 'active';

    const created = {
      id: `ucmp-${tenant.vertical}-${Date.now()}`,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      name,
      channel:
        channel || (tenant.vertical === 'bws' ? 'Amazon Store + Prime Video (18+)' : 'Amazon.co.uk Advertising'),
      adFormat,
      headline,
      asin,
      monthlyBudgetGbp: Math.round(monthlyBudgetGbp),
      spendGbp: 0,
      attributedSalesGbp: 0,
      acosPct: 0,
      status,
      policyGateLabel,
      compliancePassed: true,
    };

    const ins = await fetch(`${url}/rest/v1/platform_admin_state`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        collection: 'campaigns',
        id: created.id,
        brand_id: tenant.id,
        vertical: tenant.vertical,
        payload: created,
      }),
    });
    if (!ins.ok) return json({ error: 'CAMPAIGN_WRITE_FAILED', status: ins.status }, 500);
    await writeAudit(
      String(tenant.vertical),
      String(tenant.id),
      'UNIFIED_CAMPAIGN_CREATED',
      created.id,
      `Created ${String(tenant.vertical).toUpperCase()} campaign "${created.name}" for ${tenant.name} (${asin})`
    );
    return json({ ok: true, campaign: created }, 200);
  }

  // ── EDIT ───────────────────────────────────────────────────────────────────────────
  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const id = (new URL(req.url).searchParams.get('id') ?? '').trim();
  if (!id) return json({ error: 'CAMPAIGN_ID_REQUIRED' }, 400);
  const row = campaigns.find((c) => c.id === id);
  if (!row) return json({ error: 'CAMPAIGN_NOT_FOUND' }, 404);

  const next: Record<string, any> = { ...row };
  if (typeof body.status === 'string' && CAMPAIGN_STATUSES.includes(body.status)) {
    next.status = body.status;
  }
  if (typeof body.monthlyBudgetGbp === 'number' && body.monthlyBudgetGbp > 0) {
    next.monthlyBudgetGbp = Math.round(body.monthlyBudgetGbp);
  }

  const upd = await fetch(
    `${url}/rest/v1/platform_admin_state?collection=eq.campaigns&id=eq.${encodeURIComponent(id)}`,
    { method: 'PATCH', headers: h, body: JSON.stringify({ payload: next }) }
  );
  if (!upd.ok) return json({ error: 'CAMPAIGN_WRITE_FAILED', status: upd.status }, 500);
  await writeAudit(
    String(next.vertical ?? 'core'),
    next.brandId ? String(next.brandId) : null,
    'CAMPAIGN_UPDATED',
    String(next.id),
    `Updated ${next.brandName} campaign "${next.name}" (${next.status})`
  );
  return json({ ok: true, campaign: next }, 200);
});



