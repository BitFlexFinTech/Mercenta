/**
 * §Stage 0.4z Batch 2 (2026-12-10) — `platform-catalog-feed` EDGE FUNCTION.
 *
 * WHY THIS EXISTS. `/api/catalog-feed` and `/api/catalog-feed/:id` (the Printful-backed talent
 * catalogue) were served only by the local Node dev fallback. On the STATIC host that fallback does
 * not exist, so the call answered the site's own HTML page and the caller read HTML as JSON.
 *
 * THE OWNER'S RULE FOR THIS SET (2026-12-10, binding): **the Printful paths stay MOCK-FIRST.** A
 * real Printful catalogue call happens only when the Printful provider POSITIVELY resolves to
 * `live`; there is no Printful credential anywhere, so the working path is the platform's own
 * simulated catalogue. This function is the SERVER-SIDE OWNER of that catalogue and makes NO
 * Printful call at all.
 *
 * ONE OWNER. The catalogue ids are pinned to the client seam's mock by
 * `scripts/validate-catalog-feed-port.mjs`, so the two copies cannot drift apart silently.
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

/** The one label every simulated catalogue answer carries. */
export const CATALOG_SIMULATION_LABEL = 'Simulated — no live Printful catalogue call was made';

/** THE OWNER of the simulated catalogue (ids are pinned to the client mock by the gate). */
const CATALOG: { id: number; type: string; type_name: string; title: string; brand: string | null; model: string | null; image: string; variant_count: number; currency: string; description: string }[] = [
  { id: 71, type: 'T-SHIRT', type_name: 'Unisex Staple T-Shirt', title: 'Unisex Staple T-Shirt | UK Apparel Hub', brand: 'Studio', model: 'STAPLE-TEE', image: 'https://files.cdn.printful.com/mockup.svg', variant_count: 12, currency: 'USD', description: 'UK-fulfilled production blank ready for Amazon UK Vendor Central custom branding.' },
  { id: 19, type: 'MUG', type_name: 'White Glossy Mug', title: 'White Glossy Mug | UK Drinkware Hub', brand: 'Studio', model: 'GLOSSY-MUG', image: 'https://files.cdn.printful.com/mockup.svg', variant_count: 4, currency: 'USD', description: 'UK-fulfilled ceramic mug blank for custom branding.' },
  { id: 1, type: 'POSTER', type_name: 'Enhanced Matte Paper Poster', title: 'Enhanced Matte Poster | UK Art Foundry', brand: 'Studio', model: 'MATTE-POSTER', image: 'https://files.cdn.printful.com/mockup.svg', variant_count: 6, currency: 'USD', description: 'Archival UK-printed poster blank for collector editions.' },
];

function variantsFor(productId: number) {
  const isApparel = productId === 71;
  const sizes = isApparel ? ['S', 'M', 'L', 'XL', '2XL'] : ['One size'];
  const colors = [
    { name: 'Black', code: '#141416' },
    { name: 'White', code: '#F4F4F5' },
    { name: 'Crimson', code: '#FF6A00' },
  ];
  const out: Record<string, unknown>[] = [];
  let id = productId * 1000;
  for (const c of colors) {
    for (const s of sizes) {
      out.push({
        id: id++,
        product_id: productId,
        name: `${c.name} / ${s}`,
        size: s,
        color: c.name,
        color_code: c.code,
        image: 'https://files.cdn.printful.com/mockup.svg',
        price: String(isApparel ? '15.00' : '9.50'),
        in_stock: true,
        availability_regions: { UK: 'in stock', US: 'in stock' },
      });
    }
  }
  return out;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const limited = rateLimitGuard(req, 'platform-catalog-feed', corsHeaders());
  if (limited) return limited;

  const secret = denoEnv('MERCENTA_SESSION_SECRET');
  if (!secret) return json({ ok: false, error: 'CATALOG_FEED_SESSION_SECRET_UNCONFIGURED' }, 503);
  const session = await verifyToken(secret, bearerOf(req.headers.get('authorization')));
  if (!session) return json({ ok: false, error: 'CATALOG_FEED_UNAUTHORIZED' }, 401);

  const url = new URL(req.url);
  const productId = url.searchParams.get('productId');
  if (productId) {
    const pid = Number(productId) || 71;
    return json({ result: { variants: variantsFor(pid) }, simulated: true, label: CATALOG_SIMULATION_LABEL }, 200);
  }
  return json({ result: CATALOG, simulated: true, label: CATALOG_SIMULATION_LABEL }, 200);
});
