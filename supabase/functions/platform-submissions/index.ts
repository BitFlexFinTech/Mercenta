/**
 * §STAGE 2 (2026-12-07, OWNER INSTRUCTION) — `platform-submissions` EDGE FUNCTION.
 *
 * WHY. The public shop-front collects TWO kinds of submission:
 *   · a brand's "Request Partner Access" application → the `applications` table (migration 018,
 *     + the `phone` column from migration 040);
 *   · an "Explore UK Market Fit" pre-audit assessment → the `preaudit_assessments` table
 *     (migration 031).
 * The platform's Admin and Super Admin screens read an IN-MEMORY array (`demoApplications`), so a
 * REAL submission made on the public site was invisible to staff. This function serves both from
 * the database, which is what Stage 2 requires.
 *
 * AUTHORISED. Session REQUIRED (401 without); the caller must be Mercenta STAFF — `super_admin` or
 * `admin_staff` (403 otherwise). Both tables are RLS-protected with no anonymous SELECT, so the read
 * uses the SERVICE key HERE and only staff ever see a row.
 *
 * NO WRITE. This function only READS. A submission is created by the public form under the
 * public-insert RLS policy (pending only), never through here.
 */
import { rateLimitGuard } from '../_shared/rateLimit.ts';
import { verifyToken, bearerOf } from '../_shared/sessionAuth.ts';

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
  const limited = rateLimitGuard(req, 'platform-submissions', corsHeaders());
  if (limited) return limited;

  const url = denoEnv('SUPABASE_URL');
  const service = denoEnv('SUPABASE_SERVICE_ROLE_KEY');
  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!url || !service) return json({ ok: false, error: 'SUBMISSIONS_SERVICE_UNAVAILABLE' }, 503);
  if (!secret) return json({ ok: false, error: 'SUBMISSIONS_SESSION_SECRET_UNCONFIGURED' }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ ok: false, error: 'SUBMISSIONS_UNAUTHORIZED' }, 401);
  const tier = String(session.tier ?? '');
  if (tier !== 'super_admin' && tier !== 'admin_staff') {
    return json(
      { ok: false, error: 'STAFF_REQUIRED — Submissions are restricted to Mercenta staff.' },
      403
    );
  }

  /** Read one table newest-first. A failure returns an EMPTY list for that table only, so one
   *  missing table can never hide the other. */
  const readTable = async (table: string): Promise<unknown[]> => {
    try {
      const res = await fetch(
        `${url}/rest/v1/${table}?select=*&order=created_at.desc&limit=500`,
        { headers: { apikey: service, Authorization: `Bearer ${service}` } }
      );
      if (!res.ok) return [];
      const rows = await res.json();
      return Array.isArray(rows) ? rows : [];
    } catch {
      return [];
    }
  };

  try {
    const [applications, preauditAssessments] = await Promise.all([
      readTable('applications'),
      readTable('preaudit_assessments'),
    ]);
    return json(
      {
        ok: true,
        applications,
        preauditAssessments,
        counts: { applications: applications.length, preauditAssessments: preauditAssessments.length },
      },
      200
    );
  } catch (err) {
    return json(
      { ok: false, error: 'SUBMISSIONS_READ_THREW', detail: err instanceof Error ? err.message : String(err) },
      500
    );
  }
});
