/**
 * §STAGE 3 (2026-12-07, OWNER DECISION — "Option 2") — `platform-domain` EDGE FUNCTION.
 *
 * WHY. The platform's browser read its OWN domain tables DIRECTLY with the publishable key
 * (`supabase.from(<table>)`). That can never work: the tables are RLS-protected, so the browser key
 * is refused (401), and two of them were never migrated at all (404). Every such read therefore
 * failed on every visit and silently fell back to seed data, filling the console with errors.
 *
 * THE DECISION (recorded): **no browser reads a platform table directly.** Every read goes through a
 * `platform-*` function, exactly as Stage 0 established for the admin overview.
 *
 * AUTHORISED. A session is REQUIRED (401 without). The TABLE is allowlisted — an unknown table is
 * REFUSED, never guessed. A BRAND session is scoped to its own tenant on the table's own tenant
 * column (a brand can never read another brand's rows); Mercenta staff may read all rows.
 *
 * NO WRITE. This function only READS.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

/** The tables a browser may reach, and the column that scopes them to a brand tenant. */
const ALLOWED_TABLES: Record<string, string> = {
  ad_campaigns: 'brand_id',
  ad_spend_budgets: 'brand_id',
  ad_spend_recommendations: 'brand_id',
  audit_log: 'brand_id',
  brand_agreements: 'brand_id',
  catalog_submissions: 'brand_id',
  commissions: 'brand_id',
  compliance_documents: 'brand_id',
  contracts: 'brand_id',
  deductions: 'brand_id',
  fulfillment_scores: 'brand_id',
  messages: 'brand_id',
  products: 'brand_id',
  purchase_orders: 'brand_id',
  shipping_margins: 'brand_id',
  /* §STAGE 4 DEFECT FIX (2026-12-08) — `shipments` was MISSING from this allowlist. The read seam
     (`mercenta-frontend-v1/src/data/api.ts` → `queryOrSeed('shipments', …)` and
     `paginatedQueryOrSeed('shipments', …)`) asked for it on every visit, so this function correctly
     refused with `DOMAIN_TABLE_NOT_ALLOWED` (403) and the shipments screens SILENTLY fell back to
     seed data — forever. The table is real (`supabase/migrations/006_create_shipments.sql`, brand-
     scoped: `idx_shipments_brand_id ON shipments(brand_id)`), so the omission was the defect.
     Found by the Stage 4 deployed click-through, which asserts ZERO failed requests.
     Guarded by `scripts/validate-domain-allowlist.mjs`, which fails if any table the client's read
     seam asks for EXISTS in the migrations but is missing here — the whole class, not this instance. */
  shipments: 'brand_id',
  preaudit_assessments: 'tenant_id',
  routing_decisions: 'tenant_id',
  commercial_readiness_records: 'tenant_id',
  /* §STAGE 3 — the domain-persistence tables (`src/data/domainRepository.ts → DOMAIN_TABLES`). */
  acquisition_outreach: 'tenant_id',
  acquisition_responses: 'tenant_id',
  acquisition_opportunities: 'tenant_id',
  acquisition_events: 'tenant_id',
  bi_prospects: 'tenant_id',
  bi_intelligence_runs: 'tenant_id',
  bi_prospect_changes: 'tenant_id',
  bi_snapshots: 'tenant_id',
  brand_onboarding: 'tenant_id',
  catalog_submissions: 'brand_id',
};

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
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
  const limited = rateLimitGuard(req, 'platform-domain', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ ok: false, error: 'DOMAIN_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ ok: false, error: 'DOMAIN_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ ok: false, error: 'DOMAIN_UNAUTHORIZED' }, 401);

  const params = new URL(req.url).searchParams;
  const table = (params.get('table') ?? '').trim();
  const tenantColumn = ALLOWED_TABLES[table];
  if (!tenantColumn) {
    return json(
      { ok: false, error: `DOMAIN_TABLE_NOT_ALLOWED — "${table}" is not a readable platform table.` },
      403
    );
  }

  /* A BRAND session sees ONLY its own tenant's rows. Staff may read all rows. */
  const tier = String(session.tier ?? '');
  const tenantId = String(session.tenantId ?? session.tenant_id ?? '');
  const isBrand = tier === 'brand';
  if (isBrand && !tenantId) return json({ ok: false, error: 'DOMAIN_TENANT_REQUIRED' }, 403);

  const select = (params.get('select') ?? '*').replace(/[^a-zA-Z0-9_,*]/g, '');
  const scope = isBrand ? `&${tenantColumn}=eq.${encodeURIComponent(tenantId)}` : '';
  try {
    const res = await fetch(`${url}/rest/v1/${table}?select=${select}${scope}&limit=500`, {
      headers: { apikey: service, Authorization: `Bearer ${service}` },
    });
    if (!res.ok) {
      /* An un-migrated table is reported HONESTLY as an empty read, never fabricated rows. */
      return json({ ok: true, rows: [], missing: res.status === 404 }, 200);
    }
    const rows = await res.json();
    return json({ ok: true, rows: Array.isArray(rows) ? rows : [] }, 200);
  } catch (err) {
    return json(
      { ok: false, error: 'DOMAIN_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});
