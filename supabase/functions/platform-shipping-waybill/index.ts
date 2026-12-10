/**
 * §P4 (2026-12-10) — `platform-shipping-waybill` EDGE FUNCTION.
 *
 * WHY. `/api/shipping/waybill/:shipmentId` is served only by the local Node server, so
 * on the static demo host that path returned the site HTML. This twin serves the SAME
 * JSON on Supabase, so a brand downloads from OUR domain and never from a carrier
 * storage URL.
 *
 * SIGNATURE-VERIFIED via the SHARED sessionAuth helper (safe with --no-verify-jwt),
 * rate-limited. 400 without a reference, 404 for an unknown shipment, 403 cross-tenant,
 * 401 without a session.
 *
 * HONESTY. It returns the platform OWN shipment record and invents no waybill and no
 * carrier document URL.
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
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(), "Content-Type": "application/json" } });
}

const denoEnv = (key: string): string | undefined => (typeof Deno !== "undefined" ? Deno.env.get(key) : undefined);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, "platform-shipping-waybill", corsHeaders());
  if (limited) return limited;

  const url = denoEnv("SUPABASE_URL");
  const serviceKey = denoEnv("SUPABASE_SERVICE_ROLE_KEY");
  const secret = denoEnv("MERCENTA_SESSION_SECRET");
  if (!url || !serviceKey) return json({ error: "SHIPPING_WAYBILL_SERVICE_UNAVAILABLE" }, 503);
  if (!secret) return json({ error: "SHIPPING_WAYBILL_SESSION_SECRET_UNCONFIGURED" }, 503);

  const session = await verifyToken(secret, bearerOf(req.headers.get("authorization")));
  if (!session) return json({ error: "SHIPPING_WAYBILL_UNAUTHORIZED" }, 401);

  const shipmentId = (new URL(req.url).searchParams.get("shipmentId") ?? "").trim();
  if (!shipmentId) return json({ error: "SHIPMENT_ID_REQUIRED" }, 400);

  try {
    const readRes = await fetch(
      `${url}/rest/v1/platform_admin_state?collection=eq.dhlShipments&select=payload&limit=500`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    if (!readRes.ok) return json({ ok: false, error: "SHIPPING_WAYBILL_READ_FAILED", status: readRes.status }, 502);
    const rows = (await readRes.json()) as Array<{ payload?: Record<string, any> }>;
    const found = rows.map((r) => r.payload ?? {}).find((s) => s.waybillNumber === shipmentId);
    if (!found) return json({ error: "SHIPMENT_NOT_FOUND — no booked shipment matches that reference." }, 404);
    if (session.tier === "brand" && found.brandId !== session.tenantId) return json({ error: "CROSS_TENANT_WAYBILL_BLOCKED" }, 403);
    return json({ ok: true, shipmentRef: found.waybillNumber, servedFrom: "mercenta-domain", carrierStorageUrl: null }, 200);
  } catch (err) {
    return json({ ok: false, error: "SHIPPING_WAYBILL_THREW", detail: err instanceof Error ? err.message : String(err) }, 500);
  }
});
