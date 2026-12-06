/**
 * §Stage 0.4i — `platform-marketing-writes` EDGE FUNCTION (2026-12-06).
 *
 * WHY. `/api/admin/marketing-studio/social` (schedule a social post),
 * `/api/admin/marketing-studio/social/:id` (change its status) and
 * `/api/admin/marketing-studio/email` (create an email campaign) were served only by the local Node
 * server; on the static host the Marketing Studio's create/edit actions failed.
 *
 * FAITHFUL. The defaults, whitelists and derived fields are copied verbatim from the server:
 * network ∈ instagram/linkedin/x/tiktok (else linkedin); vertical ∈ core/bws/talent_commerce/all;
 * status ∈ scheduled/published/draft; the email's segment whitelist, the segment → recipients count
 * rule (42/128/18/14), the sent-only open/click rates, and the computed preheader/heroTitle defaults.
 *
 * AUTHORISED. Session REQUIRED (401 without); admin only (403 otherwise).
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, PATCH, OPTIONS',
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

const NETWORKS = ['instagram', 'linkedin', 'x', 'tiktok'];
const VERTICALS = ['core', 'bws', 'talent_commerce', 'all'];
const POST_STATUSES = ['scheduled', 'published', 'draft'];
const SEGMENTS = ['all_partners', 'core', 'bws', 'talent_commerce', 'prospects'];

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  if (req.method !== 'POST' && req.method !== 'PATCH') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const limited = rateLimitGuard(req, 'platform-marketing-writes', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'MARKETING_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'MARKETING_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'MARKETING_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json({ error: 'ADMIN_REQUIRED — The Marketing Studio is restricted to Mercenta admin staff.' }, 403);
  }

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };
  const payloads = async (collection: string): Promise<Record<string, any>[]> => {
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
  const putRow = async (collection: string, id: string, vertical: string, payload: unknown) =>
    (
      await fetch(`${url}/rest/v1/platform_admin_state`, {
        method: 'POST',
        headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ collection, id, brand_id: null, vertical, payload }),
      })
    ).ok;
  const audit = async (vertical: string, brandId: string | null, action: string, entityId: string, reason: string) => {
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

  const params = new URL(req.url).searchParams;
  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;

  // ── SOCIAL POST: change status (PATCH ?postId=) ────────────────────────────────────
  if (req.method === 'PATCH') {
    const postId = (params.get('postId') ?? '').trim();
    if (!postId) return json({ error: 'POST_ID_REQUIRED' }, 400);
    const rowsRes = await fetch(
      `${url}/rest/v1/platform_admin_state?select=id,payload&collection=eq.socialPosts`,
      { headers: h }
    );
    const rows = rowsRes.ok
      ? ((await rowsRes.json()) as Array<{ id?: string; payload?: Record<string, any> }>)
      : [];
    const found = rows.find((r) => r.payload?.id === postId);
    if (!found?.id || !found.payload) return json({ error: 'POST_NOT_FOUND' }, 404);

    const post = { ...found.payload };
    if (POST_STATUSES.includes(body.status)) post.status = body.status;
    const ok = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.socialPosts&id=eq.${encodeURIComponent(found.id)}`,
      { method: 'PATCH', headers: h, body: JSON.stringify({ payload: post }) }
    ).then((r) => r.ok);
    if (!ok) return json({ error: 'POST_WRITE_FAILED' }, 500);
    return json({ ok: true, post }, 200);
  }

  // ── EMAIL CAMPAIGN: create (POST ?op=email) ────────────────────────────────────────
  if (req.method === 'POST' && params.get('op') === 'email') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const preheader = typeof body.preheader === 'string' ? body.preheader.trim() : '';
    const heroTitle = typeof body.heroTitle === 'string' ? body.heroTitle.trim() : name;
    const bodyText = typeof body.bodyText === 'string' ? body.bodyText.trim() : '';
    const ctaLabel =
      typeof body.ctaLabel === 'string' && body.ctaLabel.trim() ? body.ctaLabel.trim() : 'View Details';
    const segment = SEGMENTS.includes(body.segment) ? body.segment : 'all_partners';
    const emailVertical =
      segment === 'core' || segment === 'bws' || segment === 'talent_commerce' ? segment : 'all';
    const actionMode = body.status === 'sent' ? 'sent' : body.status === 'scheduled' ? 'scheduled' : 'draft';

    if (!name || !subject || !bodyText) {
      return json({ error: 'CAMPAIGN_NAME_SUBJECT_AND_BODY_REQUIRED' }, 400);
    }
    const recipientsCount =
      segment === 'all_partners' ? 42 : segment === 'prospects' ? 128 : segment === 'core' ? 18 : 14;
    const created = {
      id: `em-${Date.now()}`,
      name,
      subject,
      preheader: preheader || subject,
      segment,
      vertical: emailVertical,
      heroTitle,
      bodyText,
      ctaLabel,
      status: actionMode,
      recipientsCount,
      openRatePct: actionMode === 'sent' ? 62.5 : 0,
      clickRatePct: actionMode === 'sent' ? 24.0 : 0,
      sentOrScheduledAt: new Date().toISOString(),
    };
    const verticalForRow = emailVertical === 'all' ? 'core' : emailVertical;
    if (!(await putRow('emailCampaigns', created.id, verticalForRow, created))) {
      return json({ error: 'EMAIL_WRITE_FAILED' }, 500);
    }
    await audit(
      verticalForRow,
      null,
      'MARKETING_EMAIL_CAMPAIGN_CREATED',
      created.id,
      `Created ${actionMode} email campaign "${name}" targeting ${segment}`
    );
    return json({ ok: true, emailCampaign: created }, 200);
  }

  // ── SOCIAL POST: create (POST) ─────────────────────────────────────────────────────
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const copy = typeof body.copy === 'string' ? body.copy.trim() : '';
  if (!title || !copy) return json({ error: 'TITLE_AND_COPY_REQUIRED' }, 400);
  const network = NETWORKS.includes(body.network) ? body.network : 'linkedin';
  const vertical = VERTICALS.includes(body.vertical) ? body.vertical : 'all';
  const scheduledFor =
    typeof body.scheduledFor === 'string' && body.scheduledFor.trim()
      ? body.scheduledFor.trim()
      : new Date(Date.now() + 86_400_000).toISOString();
  const status = POST_STATUSES.includes(body.status) ? body.status : 'scheduled';

  const tenants = await payloads('tenants');
  const brand = typeof body.brandId === 'string' ? tenants.find((t) => t.id === body.brandId) : undefined;

  const created = {
    id: `soc-${Date.now()}`,
    title,
    vertical,
    brandId: brand?.id,
    brandName: brand?.name,
    network,
    copy,
    scheduledFor,
    status,
    impressionsEstimate: Math.floor(8000 + Math.random() * 45000),
  };
  const verticalForRow = vertical === 'all' ? 'core' : vertical;
  if (!(await putRow('socialPosts', created.id, verticalForRow, created))) {
    return json({ error: 'POST_WRITE_FAILED' }, 500);
  }
  await audit(
    verticalForRow,
    brand?.id ? String(brand.id) : null,
    'MARKETING_SOCIAL_POST_CREATED',
    created.id,
    `Scheduled ${network} post "${title}"`
  );
  return json({ ok: true, post: created }, 200);
});

