/**
 * §P4 (2026-12-10) — `platform-shipping-ledger` EDGE FUNCTION.
 *
 * WHY. `/api/admin/shipping-ledger` is served only by the local Node server
 * (in-memory), so on the static demo host that path returned the site HTML — the
 * "Unexpected token <" banner. This twin serves the SAME JSON on Supabase, so the
 * Super Admin Shipping Ledger works on the live demo.
 *
 * SUPER-ADMIN GATED, matching the server: it VERIFIES the caller session token
 * (HMAC with the SAME MERCENTA_SESSION_SECRET, via the SHARED sessionAuth helper —
 * not a second copy) and refuses a token-less call (401) or a non super_admin tier
 * (403).
 *
 * HONESTY. It returns the platform OWN state and invents nothing: if the
 * collection holds no rows it answers an EMPTY ledger rather than a fabricated one.
 */
import { rateLimitGuard } from "../_shared/rateLimit.ts";
import { verifyToken, bearerOf } from "../_shared/sessionAuth.ts";

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), "Content-Type": "application/json" },
  });
}

const denoEnv = (key: string): string | undefined =>
  typeof Deno !== "undefined" ? Deno.env.get(key) : undefined;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, "platform-shipping-ledger", corsHeaders());
  if (limited) return limited;

  const url = denoEnv("SUPABASE_URL");
  const serviceKey = denoEnv("SUPABASE_SERVICE_ROLE_KEY");
  const secret = denoEnv("MERCENTA_SESSION_SECRET");
  if (!url || !serviceKey) return json({ error: "SHIPPING_LEDGER_SERVICE_UNAVAILABLE" }, 503);
  if (!secret) return json({ error: "SHIPPING_LEDGER_SESSION_SECRET_UNCONFIGURED" }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get("authorization")));
  if (!session) return json({ error: "SHIPPING_LEDGER_UNAUTHORIZED" }, 401);
  if (session.tier !== "super_admin") {
    return json({ error: "SUPER_ADMIN_REQUIRED — the shipping ledger is restricted to Super Admin." }, 403);
  }

  try {
    const readRes = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.dhlShipments&select=payload&limit=500`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!readRes.ok) return json({ ok: false, error: "SHIPPING_LEDGER_READ_FAILED", status: readRes.status }, 502);
    const rows = (await readRes.json()) as Array<{ payload?: Record<string, any> }>;
    const ledger = rows.map((r) => {
      const s = (r.payload ?? {}) as Record<string, any>;
      return {
        poNumber: s.poNumber ?? null,
        brandId: s.brandId ?? null,
        brandName: s.brandName ?? null,
        carrierCostGbp: s.carrierBaseFreightGbp ?? null,
        mercentaMarginGbp: s.mercentaCommissionGbp ?? null,
        brandBilledGbp: s.totalCustomerShippingGbp ?? null,
        brandSettlementStatus: s.brandSettlementStatus ?? "Pending Payment to Mercenta",
        carrierPaymentStatus: s.carrierPaymentStatus ?? "Unpaid Carrier Bill",
        accountingJournalRef: s.accountingJournalRef ?? "PENDING_ACCOUNTING_BRIDGE",
        waybillNumber: s.waybillNumber ?? null,
      };
    });
    return json({ ok: true, ledger }, 200);
  } catch (err) {
    return json({ ok: false, error: "SHIPPING_LEDGER_READ_THREW", detail: err instanceof Error ? err.message : String(err) }, 500);
  }
});
