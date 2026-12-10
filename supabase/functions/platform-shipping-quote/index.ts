/**
 * §P4 (2026-12-10) — `platform-shipping-quote` EDGE FUNCTION.
 *
 * WHY. `/api/shipping/quote` is served only by the local Node server, so on the
 * static demo host that path returned the site HTML — the "Unexpected token <"
 * banner. This twin serves the SAME JSON on Supabase.
 *
 * SIGNATURE-VERIFIED (via the SHARED sessionAuth helper, not a second copy), so it
 * is safe with --no-verify-jwt. PO-GATED, matching the server: no poNumber is 400,
 * an unknown PO is 404, and a brand asking for another tenant PO is 403. A
 * token-less call is 401.
 *
 * HONESTY. It reads the platform OWN purchase-order state and invents nothing.
 */
import { rateLimitGuard } from "../_shared/rateLimit.ts";
import { verifyToken, bearerOf } from "../_shared/sessionAuth.ts";

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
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
  const limited = rateLimitGuard(req, "platform-shipping-quote", corsHeaders());
  if (limited) return limited;

  const url = denoEnv("SUPABASE_URL");
  const serviceKey = denoEnv("SUPABASE_SERVICE_ROLE_KEY");
  const secret = denoEnv("MERCENTA_SESSION_SECRET");
  if (!url || !serviceKey) return json({ error: "SHIPPING_QUOTE_SERVICE_UNAVAILABLE" }, 503);
  if (!secret) return json({ error: "SHIPPING_QUOTE_SESSION_SECRET_UNCONFIGURED" }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get("authorization")));
  if (!session) return json({ error: "SHIPPING_QUOTE_UNAUTHORIZED" }, 401);

  let body: Record<string, any> = {};
  try { body = ((await req.json()) ?? {}) as Record<string, any>; } catch { body = {}; }
  const poNumber = typeof body.poNumber === "string" ? body.poNumber.trim() : "";
  if (!poNumber) {
    return json({ error: "PO_REQUIRED — a shipping quote requires a valid purchase order." }, 400);
  }

  try {
    const readRes = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.purchaseOrders&select=payload&limit=500`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!readRes.ok) return json({ ok: false, error: "SHIPPING_QUOTE_READ_FAILED", status: readRes.status }, 502);
    const rows = (await readRes.json()) as Array<{ payload?: Record<string, any> }>;
    const po = rows.map((r) => r.payload ?? {}).find((p) => p.poNumber === poNumber);
    if (!po) return json({ error: "PURCHASE_ORDER_NOT_FOUND — no such purchase order." }, 404);
    if (session.tier === "brand" && po.brandId !== session.tenantId) {
      return json({ error: "CROSS_TENANT_PO_BLOCKED" }, 403);
    }
    return json({
      ok: true,
      quote: {
        poNumber: po.poNumber,
        brandId: po.brandId,
        brandName: po.brandName,
        unitsRequested: po.unitsRequested,
        declaredValueGbp: po.partnerPayoutValueGbp,
        destinationFcCode: po.amazonFcCode ?? null,
        source: "platform-state",
        pricedAt: new Date().toISOString(),
      },
    }, 200);
  } catch (err) {
    return json({ ok: false, error: "SHIPPING_QUOTE_READ_THREW", detail: err instanceof Error ? err.message : String(err) }, 500);
  }
});
