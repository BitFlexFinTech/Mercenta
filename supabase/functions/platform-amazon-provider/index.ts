/**
 * §Stage 0.4z Batch 3 (2026-12-10) — `platform-amazon-provider` EDGE FUNCTION. MOCK-FIRST.
 *
 * WHY THIS EXISTS. The seven Amazon SP-API client paths had no server behind them on the static host,
 * so an `/api/*` request answered the site's own HTML page. This function serves them on Supabase.
 *
 * THE OWNER'S RULE FOR THIS SET (2026-12-10, binding): **AMAZON STAYS MOCK-FIRST.** A real SP-API
 * call happens only when the Amazon provider POSITIVELY resolves to `live`, and no Amazon credential
 * is held — so the working path is the platform's own SIMULATION. That is a property of this file,
 * not a promise: **it contains NO Amazon host and performs no outbound network call at all**, so no SP-API call is
 * possible from it, and every answer is labelled simulated.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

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

/** The one label every simulated Amazon answer carries. */
export const AMAZON_SIMULATION_LABEL = 'Simulated — no live Amazon/Printful call was made';

/** The ops this function serves, and the client `/api/*` path each replaces (the contract). */
const OP_TO_CLIENT_PATH: Record<string, string> = {
  'rdt-check': '/api/spapi/rdt-check',
  'aplus-status': '/api/admin/spapi/aplus-status',
  'vine-validate': '/api/amazon/vine/validate',
  'vine-nominate': '/api/amazon/vine/nominate',
  'vine-enroll': '/api/amazon/vine/:id/enroll',
  aplus: '/api/amazon/aplus',
  'marketing-packages': '/api/amazon/marketing-packages',
};

const MARKETPLACE_ID = 'A1F83G8C2ARO7P';
const now = () => new Date().toISOString();

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-amazon-provider', corsHeaders());
  if (limited) return limited;

  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!secret) return json({ ok: false, error: 'AMAZON_PROVIDER_SESSION_SECRET_UNCONFIGURED' }, 503);
  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ ok: false, error: 'AMAZON_PROVIDER_UNAUTHORIZED' }, 401);

  const url = new URL(req.url);
  const op = url.searchParams.get('op') ?? '';
  if (!(op in OP_TO_CLIENT_PATH)) {
    return json(
      { ok: false, error: 'AMAZON_PROVIDER_UNKNOWN_OP', supported: Object.keys(OP_TO_CLIENT_PATH) },
      400
    );
  }
  const payload = req.method === 'GET'
    ? {}
    : (await req.json().catch(() => ({}))) as Record<string, unknown>;

  switch (op) {
    case 'rdt-check':
      return json({
        ok: true,
        simulated: true,
        rdtPolicy:
          'Restricted Role — Server-Only Memory; Redacted on Partner APIs; Auto-Purged <= 30d Post-Delivery (SIMULATED)',
        label: AMAZON_SIMULATION_LABEL,
      }, 200);

    case 'aplus-status':
      return json({
        ok: true,
        simulated: true,
        status: 'awaiting_credentials',
        message: 'Simulated — awaiting live Amazon SP-API credentials (no real call was made).',
        configured: false,
        httpStatus: null,
        marketplaceId: MARKETPLACE_ID,
        label: AMAZON_SIMULATION_LABEL,
      }, 200);

    case 'vine-validate': {
      const reviewCount = Number(payload.reviewCount ?? 0);
      const inStockUnits = Number(payload.inStockUnits ?? 0);
      const blockingReasons: string[] = [];
      if (reviewCount >= 30) blockingReasons.push('Simulated: the ASIN already has 30+ reviews.');
      if (inStockUnits < 5) blockingReasons.push('Simulated: fewer than 5 in-stock units.');
      if (payload.isAdultProduct) blockingReasons.push('Simulated: adult products are not Vine-eligible.');
      if (payload.isDigitalOrSoftware) blockingReasons.push('Simulated: digital/software products are not Vine-eligible.');
      if (payload.isBulkyFurniture) blockingReasons.push('Simulated: bulky furniture is not Vine-eligible.');
      return json({
        ok: true,
        simulated: true,
        check: { eligible: blockingReasons.length === 0, blockingReasons },
        label: AMAZON_SIMULATION_LABEL,
      }, 200);
    }

    case 'vine-nominate':
      return json({
        ok: true,
        simulated: true,
        nomination: {
          id: `vine-sim-${Date.now()}`,
          brandId: String(payload.brandId ?? 'simulated-brand'),
          brandName: String(payload.brandName ?? 'Simulated Brand'),
          vertical: 'core',
          asin: String(payload.asin ?? 'B0SIMULATED'),
          productTitle: String(payload.productTitle ?? 'Simulated ASIN'),
          reviewCount: Number(payload.reviewCount ?? 0),
          inStockUnits: Number(payload.inStockUnits ?? 0),
          browseNode: String(payload.browseNode ?? 'UK Retail Node'),
          tierRequested: String(payload.tierRequested ?? 'free_2_units'),
          eligible: true,
          blockingReasons: [],
          status: 'nominated_for_vor',
          updatedAt: now(),
        },
        label: AMAZON_SIMULATION_LABEL,
      }, 200);

    case 'vine-enroll':
      return json({
        ok: true,
        simulated: true,
        nomination: {
          id: String(url.searchParams.get('nominationId') ?? payload.id ?? `vine-sim-${Date.now()}`),
          brandId: 'simulated-brand',
          brandName: 'Simulated Brand',
          vertical: 'core',
          asin: 'B0SIMULATED',
          productTitle: 'Simulated ASIN',
          reviewCount: 0,
          inStockUnits: 10,
          browseNode: 'UK Retail Node',
          tierRequested: 'free_2_units',
          eligible: true,
          blockingReasons: [],
          status: 'enrolled_in_vendor_central',
          vendorCentralRefId: String(payload.vendorCentralRefId ?? 'SIM-VOR-REF'),
          updatedAt: now(),
        },
        label: AMAZON_SIMULATION_LABEL,
      }, 200);

    case 'aplus': {
      const saveAsDraft = payload.saveAsDraft === true;
      return json({
        ok: true,
        simulated: true,
        doc: {
          id: `apdoc-sim-${Date.now()}`,
          brandId: String(payload.brandId ?? 'simulated-brand'),
          brandName: 'Simulated Brand',
          vertical: 'core',
          title: String(payload.title ?? 'Simulated A+ Content'),
          targetAsins: Array.isArray(payload.targetAsins) ? payload.targetAsins : ['B0SIMULATED'],
          headline: String(payload.headline ?? 'Simulated headline'),
          bodySections: Array.isArray(payload.bodySections) ? payload.bodySections : [],
          containsSyntheticPeopleAi: Boolean(payload.containsSyntheticPeopleAi),
          submissionPath: 'managed_review',
          status: saveAsDraft ? 'draft' : 'submitted_sp_api',
          tosPassed: true,
          tosViolations: [],
          tosWarnings: ['Simulated: content passed the Amazon UK A+ Terms pre-screen.'],
          updatedAt: now(),
        },
        audit: {
          passed: true,
          violations: [],
          warnings: ['Simulated A+ pre-screen — no live Amazon call was made.'],
        },
        label: AMAZON_SIMULATION_LABEL,
      }, 200);
    }

    case 'marketing-packages': {
      const proposedBudgetGbp = Number(payload.proposedBudgetGbp ?? 2500);
      return json({
        ok: true,
        simulated: true,
        pkg: {
          id: `vssm-sim-${Date.now()}`,
          brandId: String(payload.brandId ?? 'simulated-brand'),
          brandName: 'Simulated Brand',
          vertical: 'core',
          packageType: String(payload.packageType ?? 'storefront_spotlight'),
          title: String(payload.title ?? 'Simulated Marketing Package'),
          fundingModel: String(payload.fundingModel ?? 'Vendor-Funded (VSS-M)'),
          coOpCapGbp: Number(payload.coOpCapGbp ?? Math.max(2500, proposedBudgetGbp)),
          proposedBudgetGbp,
          status: 'proposed',
          vssMTermsAccepted: payload.vssMTermsAccepted === true,
          impressions: 0,
          clicks: 0,
          attributedSalesGbp: 0,
          updatedAt: now(),
        },
        label: AMAZON_SIMULATION_LABEL,
      }, 200);
    }

    default:
      return json({ ok: false, error: 'AMAZON_PROVIDER_UNREACHABLE' }, 500);
  }
});
