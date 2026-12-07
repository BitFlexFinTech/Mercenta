/**
 * §Stage 0.4s — `platform-agencies` EDGE FUNCTION (2026-12-06).
 *
 * WHY. The seven agency paths were served only by the local Node server, so on the static host the
 * Talent Agency surfaces failed: list the directory (`GET /api/agencies`), apply to onboard
 * (`POST /api/agencies/onboard`), activate a tenant (`POST /api/agencies/:id/activate`), add/update a
 * team member (`POST|PATCH .../team[...]`), add a talent (`POST .../talents`) and set a talent's
 * portal access (`POST .../talents/:talentId/access`).
 *
 * FAITHFUL. `?action=list|onboard|activate|team-add|team-update|talent-add|talent-access` selects the
 * path. Copied verbatim from `server.ts` + `server/platformState.ts`: the THREE-tier directory view
 * (agency_admin sees ONLY its own agency; admin staff sees ALL; anyone else gets the PUBLIC masked
 * shape with every contact email blanked), the onboarding validation + generated ids, the activation
 * status, the team-member shape and role whitelist, the talent shape + its tenant row, the portal
 * access statuses, and every audit action + reason.
 *
 * AUTHORISED. `list` and `onboard` are PUBLIC (exactly as the server: a login selector and a public
 * application form). `activate` is ADMIN-only; the other four are AGENCY-OR-ADMIN and refuse a brand
 * (403) and a cross-agency call (403 `CROSS_AGENCY_ACCESS_BLOCKED`), exactly as the server's
 * `requireAgencyOrMercentaAdmin` + the per-route agency check did.
 *
 * ONE DEFECT NOT MIRRORED (rule 07): the server's `activate` calls `getCommercialSettings()` for
 * EVERY talent, and a seeded talent's `primaryBrandId` is the EMPTY string — so it lazily created a
 * junk settings entry keyed `''`. Here the settings are ensured ONLY for a NON-EMPTY brand id.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

const VALID_TEAM_ROLES = new Set(['agency_admin', 'design_team', 'marketing_team', 'talent_manager']);
const VALID_TALENT_VERTICALS = ['Film & TV', 'Sports', 'Digital Creators', 'Music', 'Podcasts & Media'];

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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-agencies', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !service) return json({ error: 'AGENCY_SERVICE_UNAVAILABLE' }, 503);

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };
  const params = new URL(req.url).searchParams;
  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
  const action = (params.get('action') ?? '').trim();

  /* The session is OPTIONAL — `list` and `onboard` are public, exactly as the server's routes are. */
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  const session = secret ? await verifyToken(secret, bearerOf(req.headers.get('authorization'))) : null;
  const tier = String(session?.tier ?? '');
  const sessionAgencyId = String(session?.agencyId ?? '');
  const actorId = String(session?.sub ?? '');

  const readAll = async (collection: string): Promise<Record<string, any>[]> => {
    const r = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.${encodeURIComponent(collection)}&select=payload&order=updated_at.desc,id.asc`,
      { headers: h }
    );
    return r.ok ? ((await r.json()) as Array<{ payload: Record<string, any> }>).map((x) => x.payload) : [];
  };
  const readOne = async (collection: string, id: string): Promise<Record<string, any> | null> => {
    const r = await fetch(
      `${url}/rest/v1/platform_admin_state?select=payload&collection=eq.${encodeURIComponent(collection)}&id=eq.${encodeURIComponent(id)}&limit=1`,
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
  const ensureCommercialSettings = async (brandId: string) => {
    if (!brandId) return; // §0.4s — never create the junk '' entry the server did
    if (await readOne('commercialSettings', brandId)) return;
    await upsert('commercialSettings', brandId, {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: false, marketingPackagesEnabled: true },
    });
  };

  /* ── action=list — the agency directory, at THREE levels of visibility. ───────────────────── */
  if (action === 'list') {
    const agencies = await readAll('agencies');
    if (tier === 'agency_admin') {
      return json({ ok: true, agencies: agencies.filter((a) => a.id === sessionAgencyId) }, 200);
    }
    if (tier === 'super_admin' || tier === 'admin_staff') {
      return json({ ok: true, agencies }, 200);
    }
    const publicAgencies = agencies.map((a) => ({
      id: a.id,
      name: a.name,
      shortCode: a.shortCode,
      region: a.region,
      headquarters: a.headquarters,
      logoVariant: a.logoVariant,
      customLogoUrl: a.customLogoUrl,
      accentHex: a.accentHex,
      onboardingStatus: a.onboardingStatus,
      specialties: a.specialties,
      leadContactName: a.leadContactName,
      leadContactEmail: '',
      authorizedSignatory: a.authorizedSignatory,
      teamMembers: (Array.isArray(a.teamMembers) ? a.teamMembers : []).map((m: Record<string, any>) => ({
        ...m,
        email: '',
      })),
      talents: a.talents,
    }));
    return json({ ok: true, agencies: publicAgencies }, 200);
  }

  /* ── action=onboard — a PUBLIC agency application. ────────────────────────────────────────── */
  if (action === 'onboard') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const leadContactName = typeof body.leadContactName === 'string' ? body.leadContactName.trim() : '';
    const leadContactEmail = typeof body.leadContactEmail === 'string' ? body.leadContactEmail.trim() : '';
    if (!name || !leadContactName || !leadContactEmail) {
      return json(
        { error: 'AGENCY_ONBOARDING_FIELDS_REQUIRED — Agency name, contact name, and email are required.' },
        400
      );
    }
    const id = `ag-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 18)}-${Date.now().toString().slice(-4)}`;
    const shortCode = String(body.shortCode || name.slice(0, 4)).trim().toUpperCase();
    const brandId = `brd-${shortCode.toLowerCase()}-${Date.now().toString().slice(-3)}`;
    const talentId = `tal-${shortCode.toLowerCase()}-${Date.now().toString().slice(-3)}`;
    const region = typeof body.region === 'string' && body.region ? body.region : 'Global';
    const headquarters =
      typeof body.headquarters === 'string' && body.headquarters.trim()
        ? body.headquarters.trim()
        : 'London, UK';
    const specialties =
      Array.isArray(body.specialties) && body.specialties.length
        ? body.specialties
        : ['Talent IP & UK Merchandising'];
    const authorizedSignatory =
      typeof body.authorizedSignatory === 'string' && body.authorizedSignatory.trim()
        ? body.authorizedSignatory.trim()
        : name;
    const initialTalentName = typeof body.initialTalentName === 'string' ? body.initialTalentName.trim() : '';
    const initialBrandName = typeof body.initialBrandName === 'string' ? body.initialBrandName.trim() : '';

    const agency: Record<string, any> = {
      id,
      name,
      shortCode,
      region,
      headquarters,
      logoVariant: 'custom',
      customLogoUrl:
        typeof body.customLogoUrl === 'string' && body.customLogoUrl.trim()
          ? body.customLogoUrl.trim()
          : undefined,
      accentHex: typeof body.accentHex === 'string' && body.accentHex ? body.accentHex : '#FF6A00',
      onboardingStatus: 'pending_review',
      specialties,
      leadContactName,
      leadContactEmail,
      authorizedSignatory,
      teamMembers: [
        {
          id: `tm-${Date.now()}`,
          agencyId: id,
          fullName: leadContactName,
          email: leadContactEmail,
          teamRole: 'agency_admin',
          department: 'Agency Commercial Lead',
          status: 'active',
          createdAt: new Date().toISOString().slice(0, 10),
        },
      ],
      talents: initialTalentName
        ? [
            {
              id: talentId,
              agencyId: id,
              name: initialTalentName,
              vertical: 'Digital Creators',
              primaryMarket: region || 'United Kingdom',
              roleSummary: 'Signed Talent Partner',
              portraitUrl: '/images/talent/alex-cooper.jpg',
              primaryBrandId: brandId,
              brandNames: [initialBrandName || `${initialTalentName} Official`],
              ownedAsins: [`B0${shortCode.slice(0, 4)}001`],
              portalAccessStatus: 'unprovisioned',
              invitedBy: leadContactName,
              ukOpportunityType: 'Type A — No UK Presence',
              ukOpportunitySummary: 'New agency roster prospect prepared for Amazon UK storefront onboarding.',
            },
          ]
        : [],
    };

    const ok = await upsert('agencies', agency.id, agency);
    if (!ok) return json({ error: 'AGENCY_WRITE_FAILED' }, 500);
    if (initialTalentName) {
      await upsert('tenants', brandId, {
        id: brandId,
        name: initialBrandName || `${initialTalentName} Official`,
        vertical: 'talent_commerce',
        country: region || 'United Kingdom',
        category: 'Talent Lifestyle & Merch',
        vendorCode: 'SURX3',
        commercialModel: 'model_a_commission',
        fulfillmentTrack: 'local_storage_weprep',
        complianceStatus: 'in_review',
        fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
        ownedAsins: [`B0${shortCode.slice(0, 4)}001`],
        monthlyWholesaleGbp: 0,
        payoutYtdGbp: 0,
        internalMarginPct: 14,
        accountManager: `${leadContactName} (${shortCode})`,
        portalEmail: leadContactEmail,
        collectionAddresses: [],
      });
    }
    await appendAudit({
      actorId: 'agency-onboarding-portal',
      actorTier: 'agency_admin',
      vertical: 'talent_commerce',
      brandId: agency.id,
      action: 'AGENCY_ONBOARDED_PENDING_REVIEW',
      entityId: agency.id,
      reason: `Agency "${agency.name}" (${shortCode}) submitted onboarding application`,
    });
    return json({ ok: true, agency }, 201);
  }

  /* ── action=activate — an ADMIN activates an agency tenant. ───────────────────────────────── */
  if (action === 'activate') {
    if (tier !== 'super_admin' && tier !== 'admin_staff') {
      return json({ error: 'ADMIN_REQUIRED — Agency activation is restricted to Mercenta admin staff.' }, 403);
    }
    const agencyId = (params.get('agencyId') ?? '').trim();
    const agency = await readOne('agencies', agencyId);
    if (!agency) return json({ error: 'AGENCY_NOT_FOUND' }, 404);
    agency.onboardingStatus = 'active';
    for (const tal of Array.isArray(agency.talents) ? agency.talents : []) {
      await ensureCommercialSettings(String(tal.primaryBrandId ?? ''));
    }
    const ok = await upsert('agencies', agency.id, agency);
    if (!ok) return json({ error: 'AGENCY_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      vertical: 'talent_commerce',
      brandId: agency.id,
      action: 'AGENCY_TENANT_ACTIVATED',
      entityId: agency.id,
      reason: `Super Admin activated Agency Admin tenant "${agency.name}" (${agency.shortCode})`,
    });
    return json({ ok: true, agency }, 200);
  }

  /* ── action=team-add — add a team member (agency-or-admin). ───────────────────────────────── */
  if (action === 'team-add') {
    if (!session) return json({ error: 'UNAUTHENTICATED' }, 401);
    if (tier === 'brand') {
      return json({ error: 'FORBIDDEN — Partner sessions cannot access Agency or Mercenta administration.' }, 403);
    }
    const agencyId = (params.get('agencyId') ?? '').trim();
    const agency = await readOne('agencies', agencyId);
    if (!agency) return json({ error: 'AGENCY_NOT_FOUND' }, 404);
    if (tier === 'agency_admin' && sessionAgencyId !== agency.id) {
      return json({ error: 'CROSS_AGENCY_ACCESS_BLOCKED' }, 403);
    }
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const teamRole = VALID_TEAM_ROLES.has(body.teamRole) ? body.teamRole : 'design_team';
    const department =
      typeof body.department === 'string' && body.department.trim()
        ? body.department.trim()
        : teamRole === 'design_team'
          ? 'Merch Design Studio'
          : teamRole === 'marketing_team'
            ? 'Brand & Social Growth'
            : 'Talent Commercial';
    if (!fullName || !email) return json({ error: 'TEAM_MEMBER_NAME_AND_EMAIL_REQUIRED' }, 400);
    const member: Record<string, any> = {
      id: `tm-${Date.now()}`,
      agencyId: agency.id,
      fullName,
      email,
      teamRole,
      department,
      status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    if (!Array.isArray(agency.teamMembers)) agency.teamMembers = [];
    agency.teamMembers.push(member);
    const ok = await upsert('agencies', agency.id, agency);
    if (!ok) return json({ error: 'AGENCY_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      vertical: 'talent_commerce',
      brandId: agency.id,
      action: 'AGENCY_TEAM_MEMBER_ADDED',
      entityId: member.id,
      reason: `Added ${fullName} (${teamRole}) to ${agency.shortCode} workspace`,
    });
    return json({ ok: true, member, agency }, 201);
  }

  /* ── action=team-update — update a team member (agency-or-admin). No audit, as the server. ── */
  if (action === 'team-update') {
    if (!session) return json({ error: 'UNAUTHENTICATED' }, 401);
    if (tier === 'brand') {
      return json({ error: 'FORBIDDEN — Partner sessions cannot access Agency or Mercenta administration.' }, 403);
    }
    const agencyId = (params.get('agencyId') ?? '').trim();
    const memberId = (params.get('memberId') ?? '').trim();
    const agency = await readOne('agencies', agencyId);
    if (!agency) return json({ error: 'AGENCY_NOT_FOUND' }, 404);
    if (tier === 'agency_admin' && sessionAgencyId !== agency.id) {
      return json({ error: 'CROSS_AGENCY_ACCESS_BLOCKED' }, 403);
    }
    const members: Record<string, any>[] = Array.isArray(agency.teamMembers) ? agency.teamMembers : [];
    const member = members.find((m) => m.id === memberId);
    if (!member) return json({ error: 'TEAM_MEMBER_NOT_FOUND' }, 404);
    if (['active', 'invited', 'suspended'].includes(body.status)) member.status = body.status;
    if (VALID_TEAM_ROLES.has(body.teamRole)) member.teamRole = body.teamRole;
    const ok = await upsert('agencies', agency.id, agency);
    if (!ok) return json({ error: 'AGENCY_WRITE_FAILED' }, 500);
    return json({ ok: true, member, agency }, 200);
  }

  /* ── action=talent-add — add a talent (agency-or-admin); also creates its tenant row. ─────── */
  if (action === 'talent-add') {
    if (!session) return json({ error: 'UNAUTHENTICATED' }, 401);
    if (tier === 'brand') {
      return json({ error: 'FORBIDDEN — Partner sessions cannot access Agency or Mercenta administration.' }, 403);
    }
    const agencyId = (params.get('agencyId') ?? '').trim();
    const agency = await readOne('agencies', agencyId);
    if (!agency) return json({ error: 'AGENCY_NOT_FOUND' }, 404);
    if (tier === 'agency_admin' && sessionAgencyId !== agency.id) {
      return json({ error: 'CROSS_AGENCY_ACCESS_BLOCKED' }, 403);
    }
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) return json({ error: 'TALENT_NAME_REQUIRED' }, 400);
    const brandName =
      typeof body.brandName === 'string' && body.brandName.trim() ? body.brandName.trim() : `${name} Official`;
    const primaryMarket =
      typeof body.primaryMarket === 'string' && body.primaryMarket.trim()
        ? body.primaryMarket.trim()
        : 'United Kingdom';
    const vertical = VALID_TALENT_VERTICALS.includes(body.vertical) ? body.vertical : 'Digital Creators';
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 18);
    const brandId = `brd-${slug}-${Date.now().toString().slice(-3)}`;
    const talentId = `tal-${slug}-${Date.now().toString().slice(-3)}`;
    const shortCode = String(agency.shortCode ?? '');
    const asin = `B0${shortCode.slice(0, 4)}${Math.floor(100 + Math.random() * 899)}`;
    const grantAccessNow = Boolean(body.grantAccessNow);

    const talent: Record<string, any> = {
      id: talentId,
      agencyId: agency.id,
      name,
      vertical,
      primaryMarket,
      roleSummary:
        typeof body.roleSummary === 'string' && body.roleSummary.trim()
          ? body.roleSummary.trim()
          : 'Signed Talent Partner',
      portraitUrl:
        typeof body.portraitUrl === 'string' && body.portraitUrl.trim()
          ? body.portraitUrl.trim()
          : '/images/talent/alex-cooper.jpg',
      primaryBrandId: brandId,
      brandNames: [brandName],
      ownedAsins: [asin],
      portalAccessStatus: grantAccessNow ? 'active' : 'unprovisioned',
      invitedBy: agency.leadContactName,
      ...(grantAccessNow ? { portalEnabledAt: new Date().toISOString().slice(0, 10) } : {}),
      ukOpportunityType: 'Type A — No UK Presence',
      ukOpportunitySummary:
        typeof body.ukOpportunitySummary === 'string' && body.ukOpportunitySummary.trim()
          ? body.ukOpportunitySummary.trim()
          : 'Agency-sponsored UK Amazon Brand Store & capsule merch expansion.',
    };
    if (!Array.isArray(agency.talents)) agency.talents = [];
    agency.talents.push(talent);
    const ok = await upsert('agencies', agency.id, agency);
    if (!ok) return json({ error: 'AGENCY_WRITE_FAILED' }, 500);
    await upsert('tenants', brandId, {
      id: brandId,
      name: brandName,
      vertical: 'talent_commerce',
      country: primaryMarket,
      category: 'Talent Lifestyle & Merch',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'in_review',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: [asin],
      monthlyWholesaleGbp: 0,
      payoutYtdGbp: 0,
      internalMarginPct: 14,
      accountManager: `${agency.leadContactName} (${shortCode})`,
      portalEmail: `talent-${slug}@${shortCode.toLowerCase()}.mercenta.co.uk`,
      collectionAddresses: [],
    });
    return json({ ok: true, talent, agency }, 201);
  }

  /* ── action=talent-access — set a talent's portal access (agency-or-admin). ───────────────── */
  if (action === 'talent-access') {
    if (!session) return json({ error: 'UNAUTHENTICATED' }, 401);
    if (tier === 'brand') {
      return json({ error: 'FORBIDDEN — Partner sessions cannot access Agency or Mercenta administration.' }, 403);
    }
    const agencyId = (params.get('agencyId') ?? '').trim();
    const talentId = (params.get('talentId') ?? '').trim();
    const agency = await readOne('agencies', agencyId);
    if (!agency) return json({ error: 'AGENCY_NOT_FOUND' }, 404);
    if (tier === 'agency_admin' && sessionAgencyId !== agency.id) {
      return json({ error: 'CROSS_AGENCY_ACCESS_BLOCKED' }, 403);
    }
    const talents: Record<string, any>[] = Array.isArray(agency.talents) ? agency.talents : [];
    const talent = talents.find((t) => t.id === talentId);
    if (!talent) return json({ error: 'TALENT_NOT_FOUND' }, 404);
    const status = body.portalAccessStatus;
    if (!['active', 'invited', 'unprovisioned', 'revoked'].includes(status)) {
      return json({ error: 'INVALID_PORTAL_ACCESS_STATUS' }, 400);
    }
    talent.portalAccessStatus = status;
    if (status === 'active') talent.portalEnabledAt = new Date().toISOString().slice(0, 10);
    const ok = await upsert('agencies', agency.id, agency);
    if (!ok) return json({ error: 'AGENCY_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      vertical: 'talent_commerce',
      brandId: talent.primaryBrandId,
      action: status === 'active' ? 'TALENT_PORTAL_ACCESS_GRANTED' : 'TALENT_PORTAL_ACCESS_UPDATED',
      entityId: talent.id,
      reason: `${agency.shortCode} set Talent Dashboard access for ${talent.name} to ${status}`,
    });
    return json({ ok: true, talent, agency }, 200);
  }

  return json({ error: 'UNKNOWN_ACTION' }, 400);
});
