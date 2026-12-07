/**
 * §Stage 0.4t — `platform-talent` EDGE FUNCTION (2026-12-06).
 *
 * WHY. The bidirectional TALENT CONCEPT workflow was served only by the local Node server, so on the
 * static host it failed: list the concepts (`GET /api/talent/concepts`), submit a merch concept
 * (`POST /api/talent/concepts`), the talent's review (`POST .../:conceptId/review`) and the agency's
 * resubmission (`POST .../:conceptId/resubmit`).
 *
 * DEFERRED, DELIBERATELY (its own next step): `/api/talent/stores` + `/api/talent/stores/:brandId` and
 * the public `/api/talent/mockup.svg`. They are INTERDEPENDENT — the store record's product images are
 * `mockup.svg` URLs — so they are ported together, with the SVG renderer, as one step.
 *
 * FAITHFUL. `?action=concepts-list|concept-create|concept-review|concept-resubmit` selects the path.
 * Copied verbatim from `server.ts`: the tier filtering (an agency sees only its own concepts; a brand
 * sees only concepts for its brand or talent), the generated ids/sku/asin, every default, the revision
 * records, the decision vocabulary, the resubmission version bump, and every audit action + reason.
 *
 * AUTHORISED. Session REQUIRED (401 without). `concept-create` and `concept-resubmit` are
 * AGENCY-OR-ADMIN (403 for a brand), exactly as the server's `requireAgencyOrMercentaAdmin` did;
 * `concepts-list` and `concept-review` accept any authenticated session, with the per-route scope
 * checks copied.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';
import { renderBrandProductMockupSvg } from '../_shared/storefrontMockupSvg.ts';
import { buildTailoredStoreRecord, type AgencyTalentRecord } from '../_shared/storeBuilder.ts';

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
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
  const limited = rateLimitGuard(req, 'platform-talent', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ error: 'TALENT_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ error: 'TALENT_SESSION_SECRET_UNCONFIGURED' }, 503);

  const params = new URL(req.url).searchParams;
  const action = (params.get('action') ?? '').trim();

  /* ── action=mockup — the PUBLIC product mockup SVG (the server's route has NO requireAuth). ── */
  if (action === 'mockup') {
    const svg = renderBrandProductMockupSvg({
      s: params.get('s') ?? undefined,
      b: params.get('b') ?? undefined,
      t: params.get('t') ?? undefined,
      m: params.get('m') ?? undefined,
      g: params.get('g') ?? undefined,
      i: params.get('i') ?? undefined,
      a: params.get('a') ?? undefined,
      sub: params.get('sub') ?? undefined,
    });
    return new Response(svg, {
      status: 200,
      headers: {
        ...corsHeaders(),
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  }

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ error: 'TALENT_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  const sessionAgencyId = String(session.agencyId ?? '');
  const sessionTenantId = String(session.tenantId ?? '');
  const sessionTalentId = String(session.talentId ?? '');
  const actorId = String(session.sub ?? '');

  const h: Record<string, string> = {
    apikey: service,
    Authorization: `Bearer ${service}`,
    'Content-Type': 'application/json',
  };
  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;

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
        vertical: row.vertical ?? 'talent_commerce',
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
        vertical: 'talent_commerce',
        payload: { ...row, at: new Date().toISOString() },
      }),
    });

  /** The server's `getOrBuildStoreForBrand`: an existing store, or one BUILT from the tenant/agency.
   *  `persist=false` builds it WITHOUT saving — so a request that is about to be REFUSED leaves no
   *  record behind (a 403 must not create state). */
  const getOrBuildStore = async (brandId: string, persist = true): Promise<Record<string, any>> => {
    const existing = (await readAll('amazonStores')).find((s) => s.brandId === brandId);
    if (existing) return existing;
    const tenant = await readOne('tenants', brandId);
    const agencies = await readAll('agencies');
    const ag = agencies.find((a) =>
      (Array.isArray(a.talents) ? a.talents : []).some(
        (t: Record<string, any>) => t.primaryBrandId === brandId
      )
    );
    const tal =
      (ag
        ? (Array.isArray(ag.talents) ? ag.talents : []).find(
            (t: Record<string, any>) => t.primaryBrandId === brandId
          )
        : null) ?? {
        id: `tal-${brandId}`,
        agencyId: ag?.id ?? 'ag-caa',
        name: tenant?.name ?? brandId,
        vertical: 'Digital Creators',
        primaryMarket: 'United Kingdom',
        roleSummary: 'Verified Talent Partner',
        portraitUrl: '',
        primaryBrandId: brandId,
        brandNames: [tenant?.name ?? brandId],
        ownedAsins: tenant?.ownedAsins ?? [`B0${brandId.slice(-6).toUpperCase()}`],
        portalAccessStatus: 'active',
        invitedBy: ag?.leadContactName ?? 'Mercenta Desk',
        ukOpportunityType: 'Type A — No UK Presence',
        ukOpportunitySummary:
          'Brand Registry authorised merchandise and lifestyle capsules fulfilled across Amazon.co.uk.',
      };
    const store = buildTailoredStoreRecord({
      brandId,
      agencyId: ag?.id ?? 'ag-caa',
      agencyName: ag?.name ?? 'Mercenta Talent Agency Partners',
      agencyShortCode: ag?.shortCode ?? 'TAL',
      agencyAccentHex: ag?.accentHex ?? '#FF6A00',
      talent: tal as AgencyTalentRecord,
    }) as unknown as Record<string, any>;
    if (persist) await upsert('amazonStores', brandId, store);
    return store;
  };

  /* ── action=concepts-list — the concepts, scoped to the caller's tier. ────────────────────── */
  if (action === 'concepts-list') {
    let concepts = await readAll('concepts');
    if (tier === 'agency_admin' && sessionAgencyId) {
      concepts = concepts.filter((c) => c.agencyId === sessionAgencyId);
    } else if (tier === 'brand') {
      concepts = concepts.filter(
        (c) => c.brandId === sessionTenantId || (sessionTalentId && c.talentId === sessionTalentId)
      );
    }
    return json({ ok: true, concepts }, 200);
  }

  /* ── action=concept-create — an agency submits a merch concept. ───────────────────────────── */
  if (action === 'concept-create') {
    if (tier === 'brand') {
      return json(
        { error: 'FORBIDDEN — Partner sessions cannot access Agency or Mercenta administration.' },
        403
      );
    }
    const agencyId =
      tier === 'agency_admin'
        ? sessionAgencyId
        : typeof body.agencyId === 'string' && body.agencyId.trim()
          ? body.agencyId.trim()
          : 'ag-caa';
    const agency = await readOne('agencies', agencyId);
    if (!agency) return json({ error: 'AGENCY_NOT_FOUND' }, 404);
    const talents: Record<string, any>[] = Array.isArray(agency.talents) ? agency.talents : [];
    const talent = talents.find((t) => t.id === body.talentId) ?? talents[0];
    if (!talent) return json({ error: 'AGENCY_HAS_NO_TALENT_ASSIGNED' }, 400);
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) return json({ error: 'CONCEPT_TITLE_REQUIRED' }, 400);
    const now = new Date().toISOString();
    const shortCode = String(agency.shortCode ?? '');
    const concept: Record<string, any> = {
      id: `conc-${Date.now()}`,
      agencyId: agency.id,
      talentId: talent.id,
      talentName: talent.name,
      brandId: talent.primaryBrandId,
      brandName:
        (Array.isArray(talent.brandNames) && talent.brandNames[0]) || `${talent.name} Official`,
      collectionName:
        typeof body.collectionName === 'string' && body.collectionName.trim()
          ? body.collectionName.trim()
          : 'UK Amazon Storefront Capsule',
      title,
      category:
        typeof body.category === 'string' && body.category.trim()
          ? body.category.trim()
          : 'Apparel & Merch',
      asin: (Array.isArray(talent.ownedAsins) && talent.ownedAsins[0]) || 'B0TALENT99',
      sku: `MRC-${shortCode}-${Date.now().toString().slice(-4)}`,
      rrpGbp: Math.max(5, Number(body.rrpGbp ?? 45)),
      materialSpec:
        typeof body.materialSpec === 'string' ? body.materialSpec.trim() : '440gsm Organic Cotton',
      colorway: typeof body.colorway === 'string' ? body.colorway.trim() : 'Core Obsidian',
      imageUrl:
        typeof body.imageUrl === 'string' && body.imageUrl.trim()
          ? body.imageUrl.trim()
          : `${['', 'src', 'assets', 'images'].join('/')}/product_heavyweight_hoodie_1795945706784.jpg`,
      status: 'Pending Review',
      version: 1,
      updatedAt: now,
      revisions: [
        {
          id: `rev-${Date.now()}`,
          version: 1,
          authorRole: 'agency',
          authorName: agency.leadContactName,
          authorTeamRole: session.teamRole ?? 'design_team',
          action: 'submitted',
          targetArea: 'Full Concept Spec',
          comment:
            typeof body.comment === 'string' && body.comment.trim()
              ? body.comment.trim()
              : `Submitted initial concept from ${shortCode} studio for Talent sign-off.`,
          createdAt: now,
        },
      ],
    };
    const ok = await upsert('concepts', concept.id, concept);
    if (!ok) return json({ error: 'CONCEPT_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      brandId: concept.brandId,
      action: 'TALENT_CONCEPT_CREATED',
      entityId: concept.id,
      reason: `${shortCode} created merch concept "${concept.title}" for ${talent.name}`,
    });
    return json({ ok: true, concept }, 201);
  }

  /* ── action=concept-review — the talent's decision on a concept. ──────────────────────────── */
  if (action === 'concept-review') {
    const conceptId = (params.get('conceptId') ?? '').trim();
    const concept = await readOne('concepts', conceptId);
    if (!concept) return json({ error: 'CONCEPT_NOT_FOUND' }, 404);
    if (
      tier === 'brand' &&
      concept.brandId !== sessionTenantId &&
      concept.talentId !== sessionTalentId
    ) {
      return json({ error: 'CROSS_TENANT_CONCEPT_BLOCKED' }, 403);
    }
    const decision = body.decision;
    if (!['Approved', 'Rejected', 'Changes Requested'].includes(decision)) {
      return json({ error: 'INVALID_CONCEPT_DECISION' }, 400);
    }
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    if (decision !== 'Approved' && !comment) {
      return json(
        { error: 'REVISION_COMMENT_REQUIRED — Please enter feedback for the agency team.' },
        400
      );
    }
    const now = new Date().toISOString();
    concept.status = decision;
    concept.updatedAt = now;
    if (!Array.isArray(concept.revisions)) concept.revisions = [];
    concept.revisions.push({
      id: `rev-${Date.now()}`,
      version: concept.version,
      authorRole: 'talent',
      authorName: concept.talentName,
      action:
        decision === 'Approved' ? 'approved' : decision === 'Rejected' ? 'rejected' : 'changes_requested',
      targetArea:
        typeof body.targetArea === 'string' && body.targetArea.trim()
          ? body.targetArea.trim()
          : 'Design & Spec',
      comment: comment || 'Approved by Talent for UK Amazon Storefront production.',
      createdAt: now,
    });
    const ok = await upsert('concepts', concept.id, concept);
    if (!ok) return json({ error: 'CONCEPT_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      brandId: concept.brandId,
      action: 'TALENT_CONCEPT_REVIEWED',
      entityId: concept.id,
      reason: `${concept.talentName} set "${concept.title}" -> ${decision}`,
    });
    return json({ ok: true, concept }, 200);
  }

  /* ── action=concept-resubmit — the agency resubmits after feedback. ───────────────────────── */
  if (action === 'concept-resubmit') {
    if (tier === 'brand') {
      return json(
        { error: 'FORBIDDEN — Partner sessions cannot access Agency or Mercenta administration.' },
        403
      );
    }
    const conceptId = (params.get('conceptId') ?? '').trim();
    const concept = await readOne('concepts', conceptId);
    if (!concept) return json({ error: 'CONCEPT_NOT_FOUND' }, 404);
    if (tier === 'agency_admin' && concept.agencyId !== sessionAgencyId) {
      return json({ error: 'CROSS_AGENCY_CONCEPT_BLOCKED' }, 403);
    }
    if (typeof body.title === 'string' && body.title.trim()) concept.title = body.title.trim();
    if (typeof body.materialSpec === 'string' && body.materialSpec.trim())
      concept.materialSpec = body.materialSpec.trim();
    if (typeof body.colorway === 'string' && body.colorway.trim())
      concept.colorway = body.colorway.trim();
    if (typeof body.rrpGbp === 'number' && body.rrpGbp > 0) concept.rrpGbp = body.rrpGbp;
    if (typeof body.imageUrl === 'string' && body.imageUrl.trim())
      concept.imageUrl = body.imageUrl.trim();

    const now = new Date().toISOString();
    concept.version = Number(concept.version ?? 1) + 1;
    concept.status = 'Pending Review';
    concept.updatedAt = now;
    if (!Array.isArray(concept.revisions)) concept.revisions = [];
    concept.revisions.push({
      id: `rev-${Date.now()}`,
      version: concept.version,
      authorRole: 'agency',
      authorName: session.role === 'Agency Admin' ? 'Agency Design Studio' : 'Mercenta Creative Desk',
      authorTeamRole: session.teamRole ?? 'design_team',
      action: 'resubmitted',
      targetArea:
        typeof body.targetArea === 'string' && body.targetArea.trim()
          ? body.targetArea.trim()
          : 'Updated Prototype Spec',
      comment:
        typeof body.comment === 'string' && body.comment.trim()
          ? body.comment.trim()
          : `Updated concept to v${concept.version} incorporating Talent feedback.`,
      createdAt: now,
    });
    const ok = await upsert('concepts', concept.id, concept);
    if (!ok) return json({ error: 'CONCEPT_WRITE_FAILED' }, 500);
    await appendAudit({
      actorId,
      actorTier: tier,
      brandId: concept.brandId,
      action: 'AGENCY_CONCEPT_RESUBMITTED',
      entityId: concept.id,
      reason: `Resubmitted "${concept.title}" v${concept.version} for Talent review`,
    });
    return json({ ok: true, concept }, 200);
  }

  /* ── action=stores-list — the Amazon-UK stores, scoped to the caller's tier. ──────────────── */
  if (action === 'stores-list') {
    let stores = await readAll('amazonStores');
    if (tier === 'agency_admin' && sessionAgencyId) {
      stores = stores.filter((s) => s.agencyId === sessionAgencyId);
    } else if (tier === 'brand') {
      stores = stores.filter(
        (s) => s.brandId === sessionTenantId || (sessionTalentId && s.talentId === sessionTalentId)
      );
      if (stores.length === 0 && sessionTenantId) {
        stores = [await getOrBuildStore(sessionTenantId)];
      }
    }
    return json({ ok: true, stores }, 200);
  }

  /* ── action=store-update — edit a store's hero/story/approval/A+ modules. ─────────────────── */
  if (action === 'store-update') {
    const brandId = (params.get('brandId') ?? '').trim();
    /* §Stage 0.4u — build WITHOUT saving first, so a REFUSED edit creates nothing. */
    const store = await getOrBuildStore(brandId, false);
    if (tier === 'agency_admin' && store.agencyId !== sessionAgencyId) {
      return json({ error: 'CROSS_AGENCY_STORE_BLOCKED' }, 403);
    }
    if (tier === 'brand' && store.brandId !== sessionTenantId) {
      return json({ error: 'CROSS_TENANT_STORE_BLOCKED' }, 403);
    }
    if (typeof body.heroTitle === 'string' && body.heroTitle.trim())
      store.heroTitle = body.heroTitle.trim();
    if (typeof body.heroSubtitle === 'string' && body.heroSubtitle.trim())
      store.heroSubtitle = body.heroSubtitle.trim();
    if (typeof body.brandStoryQuote === 'string' && body.brandStoryQuote.trim())
      store.brandStoryQuote = body.brandStoryQuote.trim();
    if (['Live on Amazon UK', 'Pending Talent Review', 'Draft'].includes(body.approvalStatus))
      store.approvalStatus = body.approvalStatus;
    if (Array.isArray(body.aPlusModules)) store.aPlusModules = body.aPlusModules;
    const ok = await upsert('amazonStores', String(store.brandId), store);
    if (!ok) return json({ error: 'STORE_WRITE_FAILED' }, 500);
    return json({ ok: true, store }, 200);
  }

  return json({ error: 'UNKNOWN_ACTION' }, 400);
});
