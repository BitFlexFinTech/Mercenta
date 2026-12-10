/**
 * §P4 (2026-12-10) — `platform-dhl-config` EDGE FUNCTION.
 *
 * WHY. `/api/dhl/config` is served only by the local Node server, so on the static
 * demo host the Super Admin DHL accounts panel could not read or save its config.
 * This twin closes the last unported client /api path.
 *
 * SUPER-ADMIN GATED, matching the server, and SIGNATURE-VERIFIED via the SHARED
 * sessionAuth helper (safe with --no-verify-jwt). Rate-limited, JSON on every path.
 *
 * THE RULE IS ENFORCED HERE, NOT IN THE UI. The import account must never be the
 * outbound account, and a non-numeric value is refused - so the panel cannot bypass
 * it even if it tried.
 */
import { rateLimitGuard } from "../_shared/rateLimit.ts";
import { verifyToken, bearerOf } from "../_shared/sessionAuth.ts";

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(), "Content-Type": "application/json" } });
}

const denoEnv = (key: string): string | undefined => (typeof Deno !== "undefined" ? Deno.env.get(key) : undefined);

/** The ONE validator for the import account - the rule cannot drift from the writer. */
function validateImportAccountNumber(candidate: string, outbound: string): { ok: boolean; value: string; error?: string } {
  const value = String(candidate || "").trim();
  if (!value) return { ok: true, value: "" };
  if (!/^[0-9]{4,12}$/.test(value)) return { ok: false, value: "", error: "IMPORT_ACCOUNT_INVALID - a DHL account number is digits only." };
  if (value === outbound) return { ok: false, value: "", error: "IMPORT_ACCOUNT_MUST_DIFFER - the import account must never be the outbound account." };
  return { ok: true, value };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, "platform-dhl-config", corsHeaders());
  if (limited) return limited;

  const url = denoEnv("SUPABASE_URL");
  const serviceKey = denoEnv("SUPABASE_SERVICE_ROLE_KEY");
  const secret = denoEnv("MERCENTA_SESSION_SECRET");
  if (!url || !serviceKey) return json({ error: "DHL_CONFIG_SERVICE_UNAVAILABLE" }, 503);
  if (!secret) return json({ error: "DHL_CONFIG_SESSION_SECRET_UNCONFIGURED" }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get("authorization")));
  if (!session) return json({ error: "DHL_CONFIG_UNAUTHORIZED" }, 401);
  if (session.tier !== "super_admin") {
    return json({ error: "SUPER_ADMIN_REQUIRED — DHL account configuration is restricted to Super Admin." }, 403);
  }

  const OUTBOUND = "238152931";
  try {
    const readRes = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.dhlAccounts&select=id,payload&limit=1`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!readRes.ok) return json({ ok: false, error: "DHL_CONFIG_READ_FAILED", status: readRes.status }, 502);
    const rows = (await readRes.json()) as Array<{ id?: string; payload?: Record<string, any> }>;
    const current = (rows[0]?.payload ?? {}) as Record<string, any>;
    const accountNumber = typeof current.accountNumber === "string" && current.accountNumber ? current.accountNumber : OUTBOUND;
    const importAccountNumber = typeof current.importAccountNumber === "string" ? current.importAccountNumber : "";

    if (req.method === "POST") {
      const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
      const check = validateImportAccountNumber(String(body.importAccountNumber ?? ""), accountNumber);
      if (!check.ok) return json({ error: check.error }, 400);
      const updated = { accountNumber, importAccountNumber: check.value, updatedAt: new Date().toISOString(), updatedBy: String(session.sub ?? "") };
      const writeRes = await fetch(`${url}/rest/v1/platform_admin_state`, {
        method: "POST",
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ collection: "dhlAccounts", id: rows[0]?.id ?? "dhl-accounts", brand_id: null, vertical: "core", payload: updated }),
      });
      if (!writeRes.ok) return json({ ok: false, error: "DHL_CONFIG_WRITE_FAILED", status: writeRes.status }, 500);
      return json({ ok: true, config: updated }, 200);
    }

    return json({ ok: true, accountNumber, importAccountNumber }, 200);
  } catch (err) {
    return json({ ok: false, error: "DHL_CONFIG_THREW", detail: err instanceof Error ? err.message : String(err) }, 500);
  }
});
