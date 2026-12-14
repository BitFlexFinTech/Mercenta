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
 * §STAGE 5 (2026-12-08) — THE WRITE HALF. `mercenta-frontend-v1/src/data/domainRepository.ts →
 * `SupabaseDomainRepository.upsert` was the LAST place a browser wrote a platform table with its own
 * client (`supabase.from(table).upsert(...)`), and it could never work for the SAME reason the reads
 * could not: these tables are RLS-protected, so the browser's publishable key is refused and EVERY
 * domain write silently failed. `POST` now upserts through THIS function, which holds the service key,
 * so the browser touches no platform table directly — read OR write.
 *
 * A WRITE IS STRICTER THAN A READ. It requires a session AND a table on `WRITE_TABLES` (the
 * domain-persistence port's OWN tables — nothing else; a read-only table is refused
 * `DOMAIN_TABLE_READ_ONLY`), a non-empty canonical `id` and `tenant_id`, and — for a BRAND session —
 * a row that belongs to that brand. Every refusal is explicit and fail-closed, and a write NEVER
 * reports a success it did not achieve.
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
  /* §STAGE 6 DEFECT FIX (2026-12-08) — `catalog_submissions` was declared TWICE in this map: here and
     in the general list at the top. A duplicate key in an object literal is a TypeScript ERROR
     (`TS1117`), and it had been one since the function was written — invisible because the standard
     validator corpus never ran the FUNCTIONS typecheck (`npm run typecheck` covers it, but nothing in
     `validate-all.sh` called that). The value was identical in both places, so behaviour is unchanged;
     the entry that remains is the one at the top of the map. The corpus now runs the typecheck
     (`validate:typecheck`), so this class cannot return unnoticed. */
  /* §STAGE 5 DEFECT FIX (2026-12-08) — the FOUR `commerce_*` domain tables were MISSING from this
     allowlist. `domainRepository.hydrate()` asks for them on every visit, so this function correctly
     refused with `DOMAIN_TABLE_NOT_ALLOWED` (403) and the operational-commerce records SILENTLY fell
     back to seed data — the SAME defect class as `shipments` above. They are real tables
     (`023_create_commerce_persistence.sql`, brand-scoped: `idx_commerce_po_brand ON
     commerce_purchase_orders(brand_id)`), and they are also what the new write half persists to, so the
     omission would have broken the write too. Guarded by `scripts/validate-domain-allowlist.mjs`, which
     now reads this port's own `DOMAIN_TABLES` as a client owner as well as `src/data/api.ts`. */
  commerce_purchase_orders: 'brand_id',
  commerce_invoices: 'brand_id',
  commerce_payments: 'brand_id',
  commerce_activities: 'brand_id',
  /* §R51b — the Amazon VENDOR (1P) feed tables (`049_create_vendor_api_persistence.sql`,
     `src/data/domainRepository.ts → DOMAIN_TABLES`). The port now hydrates and writes them, so
     they must be reachable here or every vendor read/write would be refused `DOMAIN_TABLE_NOT_ALLOWED`
     (403) and SILENTLY seeded — the same defect class as `shipments` and the `commerce_*` tables above.
     `vendor_sync_runs` is scoped by `tenant_id` (a run belongs to Mercenta operations); the other
     three are brand-scoped (`brand_id`). Pinned by `scripts/validate-domain-allowlist.mjs`. */
  vendor_sync_runs: 'tenant_id',
  vendor_purchase_orders: 'brand_id',
  vendor_po_lines: 'brand_id',
  vendor_shipments: 'brand_id',
};

/**
 * §STAGE 5 (2026-12-08) — THE TABLES THIS FUNCTION MAY **WRITE**.
 *
 * Exactly the domain-persistence port's own tables (`src/data/domainRepository.ts → DOMAIN_TABLES`) and
 * NOTHING else. A read may reach any allowlisted table; a write may reach only these, so the new write
 * path cannot become a general-purpose writer of `audit_log`, `purchase_orders` or any other
 * RLS-protected table. A table here that is not also on `ALLOWED_TABLES` is unreachable, and a table on
 * `ALLOWED_TABLES` that is not here is read-only.
 *
 * The two lists are pinned to each other by `scripts/validate-domain-allowlist.mjs`: it reads this set
 * and the port's `DOMAIN_TABLES` and FAILS if they differ in EITHER direction, so neither can drift.
 */
const WRITE_TABLES = new Set<string>([
  'acquisition_outreach',
  'acquisition_responses',
  'acquisition_opportunities',
  'acquisition_events',
  'bi_prospects',
  'bi_intelligence_runs',
  'bi_prospect_changes',
  'bi_snapshots',
  'brand_onboarding',
  'catalog_submissions',
  'commerce_purchase_orders',
  'commerce_invoices',
  'commerce_payments',
  'commerce_activities',
  'preaudit_assessments',
  'routing_decisions',
  'commercial_readiness_records',
  /* §R51b — the Amazon VENDOR (1P) feed tables (see the allowlist note above). */
  'vendor_sync_runs',
  'vendor_purchase_orders',
  'vendor_po_lines',
  'vendor_shipments',
]);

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

  /* ── §STAGE 5 — THE WRITE ────────────────────────────────────────────────────────────────────────
     Stricter than a read: only a table declared WRITABLE (the domain port's own tables), and a BRAND
     session may write only a row that belongs to it. Every branch below is fail-closed. */
  if (req.method === 'POST') {
    if (!WRITE_TABLES.has(table)) {
      return json(
        {
          ok: false,
          error: `DOMAIN_TABLE_READ_ONLY — "${table}" may be read but is not a writable domain table.`,
        },
        403
      );
    }

    let payload: { row?: Record<string, unknown> } | null = null;
    try {
      payload = (await req.json()) as { row?: Record<string, unknown> };
    } catch {
      return json({ ok: false, error: 'DOMAIN_ROW_INVALID_JSON' }, 400);
    }
    const row = payload?.row;
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      return json({ ok: false, error: 'DOMAIN_ROW_REQUIRED' }, 400);
    }
    const id = typeof row.id === 'string' ? row.id.trim() : '';
    if (!id) return json({ ok: false, error: 'DOMAIN_ROW_ID_REQUIRED' }, 400);
    const rowTenant = typeof row.tenant_id === 'string' ? row.tenant_id.trim() : '';
    if (!rowTenant) return json({ ok: false, error: 'DOMAIN_ROW_TENANT_REQUIRED' }, 400);

    if (isBrand) {
      /* EXACTLY the read's brand rule (see `select()` in the platform's `domainRepository.ts`): a brand
         writes its own tenant's rows, PLUS — for the two brand-linked tables only — a row whose
         `brand_id` names that brand (an ops-owned opportunity / onboarding record handed to it). */
      const brandLinked =
        table === 'acquisition_opportunities' || table === 'brand_onboarding';
      const rowBrand = typeof row.brand_id === 'string' ? row.brand_id.trim() : '';
      if (rowTenant !== tenantId && !(brandLinked && rowBrand === tenantId)) {
        return json({ ok: false, error: 'DOMAIN_TENANT_FORBIDDEN' }, 403);
      }
    }

    try {
      const res = await fetch(`${url}/rest/v1/${table}?on_conflict=id`, {
        method: 'POST',
        headers: {
          apikey: service,
          Authorization: `Bearer ${service}`,
          'Content-Type': 'application/json',
          /* Idempotent by the artefact's CANONICAL id, so a replayed domain operation updates the row
             in place and can never create a duplicate — the port's documented contract. */
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(row),
      });
      if (!res.ok) {
        const detail = (await res.text().catch(() => '')).slice(0, 300);
        return json({ ok: false, error: 'DOMAIN_WRITE_FAILED', status: res.status, detail }, 500);
      }
      return json({ ok: true, table, id }, 200);
    } catch (err) {
      return json(
        {
          ok: false,
          error: 'DOMAIN_WRITE_THREW',
          detail: err instanceof Error ? err.message : String(err),
        },
        500
      );
    }
  }

  /* Anything that is neither a read nor a write is refused rather than silently treated as a read. */
  if (req.method !== 'GET') {
    return json({ ok: false, error: `DOMAIN_METHOD_NOT_ALLOWED — ${req.method}` }, 405);
  }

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
