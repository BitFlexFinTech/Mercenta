/**
 * §SEO FOUNDATION — VALIDATOR (2026-09-20).
 *
 * Pins the technical discoverability foundation so it cannot silently drift back
 * into "every route is the homepage":
 *
 *   A. ROUTE SSOT — every declared public route carries a title, a description,
 *      an indexable directive, a sitemap changefreq/priority and a UNIQUE path;
 *      the home route is exactly one `/`.
 *   B. PATH → VIEW — `Home.tsx` resolves a direct URL through the SSOT (no
 *      hand-maintained inline path chain) and pushes the URL on navigation.
 *   C. robots.txt — every public route is allowed and every private prefix is
 *      disallowed.
 *   D. sitemap.xml — every public route is listed exactly once and NO private
 *      path is listed.
 *   E. METADATA DECISIONS (pure function, fail-closed) — public routes are
 *      indexable with their OWN canonical; an unknown path, a private path and
 *      an authenticated app environment are all `noindex, nofollow` with NO
 *      canonical.
 *   F. index.html — one canonical element only (the runtime rewrites it), and
 *      the bootstrap description still matches the SSOT.
 *   G. MOUNTED — the single metadata writer is mounted by `App.tsx`.
 *   H. NO CONTENT GENERATION — the route table is a bounded, hand-declared list.
 *
 * ZERO NETWORK: `fetch` is stubbed to throw for the whole run.
 *
 * Run: node scripts/validate-seo-foundation.mjs
 */
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error' });
let failures = 0;
const test = (name, ok, detail = '') => {
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

const read = (p) => readFileSync(resolve(process.cwd(), p), 'utf8');

try {
  const routes = await server.ssrLoadModule('/src/lib/seo/publicRoutes.ts');
  const meta = await server.ssrLoadModule('/src/lib/seo/routeMetadata.ts');
  /* §PHASE 11 (2026-11-28) — the approved-category OWNER, loaded (never retyped), so the route bound below
     can be tied to the real approved set rather than to a number typed into this file. */
  const typesOwner = await server.ssrLoadModule('/src/types.ts');
  /**
   * §B7 (2026-09-29) — the public-copy owner, so the STATIC public surface can be
   * checked against the same declarations the rendered pages read.
   */
  const positioningOwner = await server.ssrLoadModule('/src/config/positioning.ts');

  const originalFetch = globalThis.fetch;
  let networkCalls = 0;
  globalThis.fetch = async (...args) => {
    networkCalls++;
    throw new Error(`NO LIVE NETWORK ALLOWED IN VALIDATION: ${String(args[0])}`);
  };

  /* ── A. The route SSOT ──────────────────────────────────────────────────── */
  const declared = routes.PUBLIC_ROUTES;
  test('public routes are declared', declared.length >= 8, String(declared.length));
  test(
    'every public route declares a title, a description, a sitemap entry and index,follow',
    declared.every(
      (r) =>
        r.title.trim().length > 0 &&
        r.description.trim().length > 20 &&
        r.robots === 'index, follow' &&
        Boolean(r.changefreq) &&
        /^\d\.\d$/.test(r.priority)
    )
  );
  const paths = declared.map((r) => r.path);
  test('every public path is unique', new Set(paths).size === paths.length);
  test('exactly one home route ("/") is declared', paths.filter((p) => p === '/').length === 1);
  const ukFit = await server.ssrLoadModule('/src/config/ukMarketFit.ts');
  test(
    'the assessment route comes from the canonical pre-audit config (no second path literal)',
    routes.PUBLIC_ROUTE_BY_PAGE['explore-uk-market-fit'].path === ukFit.EXPLORE_UK_MARKET_FIT_PATH
  );
  const brand = await server.ssrLoadModule('/src/config/brand.ts');
  test(
    'the site origin is derived from the ONE brand config',
    routes.SITE_ORIGIN === `https://${brand.BRAND_DOMAIN}`,
    routes.SITE_ORIGIN
  );
  test('the private prefix list is declared and non-empty', routes.PRIVATE_ROUTE_PREFIXES.length >= 6);

  /* ── B. Path → view resolution is SSOT-driven ───────────────────────────── */
  const homeSource = read('src/components/marketing/Home.tsx');
  test('Home.tsx resolves a direct URL through the route SSOT', homeSource.includes("from '@/lib/seo/publicRoutes'"));
  test(
    'the hand-maintained inline path chain is gone',
    !/path === '\/faq'/.test(homeSource) && !/path === '\/privacy'/.test(homeSource)
  );
  test(
    'in-app navigation pushes the URL and applies the target metadata',
    homeSource.includes('history.pushState') && homeSource.includes('applyRouteMetadata')
  );
  test(
    'normalizePath strips a trailing slash and collapses duplicates',
    routes.normalizePath('/faq//') === '/faq' && routes.normalizePath('') === '/'
  );

  /* ── C. robots.txt ──────────────────────────────────────────────────────── */
  const robots = read('public/robots.txt');
  const missingAllow = declared
    .map((r) => r.path)
    .filter((p) => !robots.includes(`Allow: ${p}`) && !(p === '/' && robots.includes('Allow: /$')));
  test('robots.txt allows every declared public route', missingAllow.length === 0, missingAllow.join(', '));
  const missingDisallow = routes.PRIVATE_ROUTE_PREFIXES.filter((p) => !robots.includes(`Disallow: ${p}`));
  test('robots.txt disallows every declared private prefix', missingDisallow.length === 0, missingDisallow.join(', '));
  test('robots.txt points at the sitemap', /Sitemap: https:\/\/mercenta\.co\.uk\/sitemap\.xml/.test(robots));
  /**
   * §B7 (2026-09-29) — robots.txt CANNOT ANNOUNCE A ROUTE THAT IS NOT DECLARED.
   *
   * It carried `Disallow: /carrier` for the 3PL carrier surface Phase P9 removed,
   * so the file told every crawler about a route Mercenta no longer serves. The
   * "every private prefix is disallowed" check above cannot see that: an extra
   * disallow passes a subset test. This asserts the OTHER direction, derived from
   * the owner, so a removed surface cannot leave a stale line behind.
   */
  const disallowedPaths = [...robots.matchAll(/^Disallow:\s*(\S+)/gm)].map((m) => m[1]);
  const undeclaredDisallow = disallowedPaths.filter(
    (p) => !routes.PRIVATE_ROUTE_PREFIXES.some((prefix) => p === prefix || p.startsWith(prefix))
  );
  test(
    'every Disallow path in robots.txt is a DECLARED private prefix (no stale route announced)',
    disallowedPaths.length > 0 && undeclaredDisallow.length === 0,
    undeclaredDisallow.join(', ')
  );

  /* ── D. sitemap.xml ─────────────────────────────────────────────────────── */
  const sitemap = read('public/sitemap.xml');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const missingLoc = declared
    .map((r) => (r.path === '/' ? `${routes.SITE_ORIGIN}/` : `${routes.SITE_ORIGIN}${r.path}`))
    .filter((u) => !locs.includes(u));
  test('sitemap.xml lists every declared public route', missingLoc.length === 0, missingLoc.join(', '));
  test('sitemap.xml lists no duplicate URL', new Set(locs).size === locs.length);
  /**
   * §NAVIGATION REPAIR (2026-11-20) — REPOINTED FROM SUBSTRING TO PATH SEGMENT.
   *
   * The check was `u.includes(prefix)`, a SUBSTRING test. That reported
   * `/infrastructure/brand-registry` as a private path because the string
   * contains `/brand` — the brand-portal prefix — when the path is plainly not
   * under `/brand` at all. A gate that fails on a public page for looking like a
   * private one is a defect, not a safeguard.
   *
   * This now mirrors `resolveRoute`'s OWN comparison exactly: a path is private
   * only when it IS the prefix or sits BELOW it as a segment. A genuine private
   * path (`/brand/anything`) is still caught — proved by mutation.
   */
  const isUnderPrivatePrefix = (url) => {
    const path = url.replace(/^https?:\/\/[^/]+/, '');
    return routes.PRIVATE_ROUTE_PREFIXES.some((p) => {
      const prefix = p.endsWith('/') ? p.slice(0, -1) : p;
      return path === prefix || path.startsWith(`${prefix}/`);
    });
  };
  test(
    'sitemap.xml lists NO private path',
    !locs.some(isUnderPrivatePrefix)
    /**
     * §B7 (2026-09-29) — REPOINTED to the owner, not weakened.
     * OLD CONTRACT: a hand-written regex listing the private prefixes, including
     * `/carrier` — a path the model had ALREADY removed (P9). A hand-written list
     * of the owner's own prefixes is a second source of truth that goes stale in
     * exactly the way this one did. It now derives from
     * `PRIVATE_ROUTE_PREFIXES`, so the check cannot disagree with the model.
     */
  );
  test('the sitemap and robots.txt agree on the public set', locs.length === declared.length, `${locs.length} vs ${declared.length}`);

  /* ── E. Metadata decisions (fail-closed) ────────────────────────────────── */
  const faq = meta.buildRouteMetadata({ pathname: '/faq', environment: 'home' });
  test(
    'a public route is indexable with its OWN canonical',
    faq.robots === 'index, follow' && faq.canonicalUrl === 'https://mercenta.co.uk/faq',
    String(faq.canonicalUrl)
  );
  test('a public route carries its own title (not the homepage title)', faq.title.includes('FAQ') && faq.title !== declared[0].title, faq.title);
  const home = meta.buildRouteMetadata({ pathname: '/', environment: 'home' });
  test('the home route canonicalises to the site root with a trailing slash', home.canonicalUrl === 'https://mercenta.co.uk/', String(home.canonicalUrl));
  const unknown = meta.buildRouteMetadata({ pathname: '/not-a-declared-page', environment: 'home' });
  test('an UNKNOWN path is noindex,nofollow', unknown.robots === 'noindex, nofollow');
  test('an UNKNOWN path carries NO canonical (never the homepage)', unknown.canonicalUrl === null);
  const privatePath = meta.buildRouteMetadata({ pathname: '/admin/purchase-orders', environment: 'home' });
  test('a private path is noindex,nofollow with no canonical', privatePath.robots === 'noindex, nofollow' && privatePath.canonicalUrl === null);
  const authed = meta.buildRouteMetadata({ pathname: '/', environment: 'admin' });
  test('an AUTHENTICATED environment is private even at "/"', authed.robots === 'noindex, nofollow' && authed.canonicalUrl === null);
  test(
    'every non-home public route resolves to its declared page',
    declared.filter((r) => r.page !== 'home').every((r) => routes.resolveRoute(r.path).route?.page === r.page)
  );

  /* ── F. index.html ──────────────────────────────────────────────────────── */
  const indexHtml = read('index.html');
  test('index.html declares exactly ONE canonical element', (indexHtml.match(/rel="canonical"/g) ?? []).length === 1);
  test('the canonical element is the runtime-rewritable bootstrap (id="route-canonical")', indexHtml.includes('id="route-canonical"'));
  test('the bootstrap canonical is documented as bootstrap-only', /BOOTSTRAP ONLY/.test(indexHtml));
  test('the bootstrap description still matches the SSOT home description', indexHtml.includes(declared[0].description.slice(0, 60)));

  /**
   * §B7 (2026-09-29) — ONE PAGE, ONE DESCRIPTION, EVERYWHERE IT IS PUBLISHED.
   *
   * The og: and twitter: descriptions were their own wording of the same page and
   * the JSON-LD carried a third. Each is now asserted EQUAL to the SSOT home
   * description, so a reworded page cannot leave a share card — or a crawler's
   * structured data — advertising different copy from the page itself.
   */
  const metaContent = (name) => {
    const m = indexHtml.match(new RegExp(`(?:name|property)="${name}"[\\s\\S]*?content="([^"]*)"`));
    return m ? m[1] : '';
  };
  test('the bootstrap meta description is the SSOT home description', metaContent('description') === declared[0].description);
  test('og:description is the SSOT home description', metaContent('og:description') === declared[0].description);
  test('twitter:description is the SSOT home description', metaContent('twitter:description') === declared[0].description);
  test(
    'og:title and twitter:title are the SSOT home title',
    metaContent('og:title') === declared[0].title && metaContent('twitter:title') === declared[0].title,
    `${metaContent('og:title')} / ${metaContent('twitter:title')}`
  );

  /**
   * §B7 (2026-09-29) — THE STRUCTURED DATA STATES ONLY WHAT CAN BE EVIDENCED.
   *
   * These blocks are read by every search engine and AI crawler that consumes
   * structured data, and they used to publish the regulated position, an internal
   * feature inventory and the supplier names. Every block must now PARSE, and every
   * description inside one must be the SSOT home description.
   */
  const ldBlocks = [...indexHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  test('at least three JSON-LD blocks are declared', ldBlocks.length >= 3, String(ldBlocks.length));
  test(
    'every JSON-LD block parses as JSON',
    ldBlocks.every((b) => {
      try {
        JSON.parse(b);
        return true;
      } catch {
        return false;
      }
    })
  );
  const ldDescriptions = [...indexHtml.matchAll(/"description": "([^"]*)"/g)].map((m) => m[1]);
  test(
    'every JSON-LD description is the SSOT home description',
    ldDescriptions.length >= 3 && ldDescriptions.every((d) => d === declared[0].description),
    `${ldDescriptions.length} description(s)`
  );

  /**
   * §B7 (2026-09-29) — THE NOSCRIPT IS A NOTICE, NOT A SECOND SITE.
   *
   * The body's `<noscript>` used to hold the ENTIRE pre-B3 public site — the
   * positioning, the regulated position, the commercial model, another company's
   * vocabulary, the suppliers, the portal inventory and a stale duplicate of both
   * legal documents. No browser check could see it (they run with JavaScript on),
   * so its SHAPE is pinned here: a heading, the JavaScript notice and the public
   * contact address, with NO content sections at all. The CLAIM scan over this file
   * is `scripts/validate-public-claims.mjs` (B8).
   */
  const bodyNoscript = (indexHtml.match(/<body>[\s\S]*?<noscript>([\s\S]*?)<\/noscript>/) || [])[1] || '';
  test(
    'the body noscript is a notice, not a content fork (no <h2>/<h3>/<ul> sections)',
    bodyNoscript.trim().length > 0 && !/<h2|<h3|<ul/i.test(bodyNoscript)
  );
  test('the body noscript stays short', bodyNoscript.length > 0 && bodyNoscript.length < 900, `${bodyNoscript.length} chars`);
  test(
    'the body noscript names the public contact address and no other address',
    bodyNoscript.includes(positioningOwner.PUBLIC_CONTACT_EMAIL) &&
      !/@mercenta\.co\.uk/.test(bodyNoscript.split(positioningOwner.PUBLIC_CONTACT_EMAIL).join(''))
  );

  /* ── G. The writer is mounted ───────────────────────────────────────────── */
  const appSource = read('src/App.tsx');
  test('App.tsx mounts the single metadata writer', appSource.includes('RouteMetadata'));
  test('the writer is the ONLY place that sets document.title at runtime', !read('src/main.tsx').includes('document.title'));

  /* ── H. No content generation ───────────────────────────────────────────── */
  /* §SEO FOUNDATION (2026-11-19) — REPOINTED: the bound was 12 for the original
   nine-route site. The approved scope is now 25 (the original nine plus the
   sixteen content pages). The assertion is KEPT, and is still meaningful: it
   fails the moment a route is generated rather than declared, because the
   table's length would then be unbounded. The bound is a ceiling on the
   APPROVED scope, not a weakening — a 26th route still fails. */
  /**
   * §NAVIGATION REPAIR (2026-11-20) — the ceiling is raised from 25 to 34.
   *
   * Nine genuinely missing pages were authored, because the navigation linked to
   * them and every one rendered a blank screen:
   *   /infrastructure/{vendor-of-record, import-compliance, brand-registry,
   *                    pricing-governance, advertising-search, creative-assets,
   *                    product-launch}
   *   /solutions/institutional-partners
   *   /resources/uk-retail-guide
   *
   * The assertion keeps its meaning — the table is still hand-declared and still
   * bounded, so a generated page (which would make the length unbounded) still
   * fails, and a 35th route still fails. The bound is a ceiling on APPROVED
   * scope, and the Founder approved these nine.
   */
  /**
   * §PHASE 11 (2026-11-28) — REPOINTED, NOT WEAKENED. The old contract was `<= 34` routes.
   *
   * Ten DEDICATED category pages were added — one per APPROVED category, at the owner's request — so the
   * ceiling becomes 34 + the approved-category count. That number is not arbitrary and the guard is
   * STRONGER than before, not looser: it now also proves the category family is EXACTLY the approved set
   * (one route per approved category, no more, no fewer). A page generated outside that set still fails,
   * and the family cannot grow by generating pages — only by a Founder-approved category being added to
   * `APPROVED_CATEGORIES`, which raises the ceiling in the same reviewed change.
   *
   * §SHOP-FRONT CLOSURE (2026-12-02) — REPOINTED to 35 + the category count. The shop-front now renders
   * the Request Partner Access enquiry on-site (decision D3; the form used to live inside the removed
   * internal Login page), so ONE route was added: `/request-partner-access`. The bound is unchanged in
   * kind — the table stays hand-declared and still fails on a generated page or a 36th route.
   */
  /**
   * §CORPORATE SITE (2026-12-03) — REPOINTED to 38 + the category count.
   * The owner-approved corporate upgrade added THREE routes: /amazon-ads,
   * /compliance/excise-due-diligence and /compliance/supply-chain-standards.
   * The bound keeps its meaning — the table stays hand-declared and still
   * fails on a generated page or a 39th route.
   */
  const approvedCategoryCount = typesOwner.APPROVED_CATEGORIES.length;
  const declaredCategoryRoutes = declared.filter((route) => route.path.startsWith('/categories/'));
  test(
    'the route table is bounded and hand-declared (no generated pages)',
    declared.length <= 38 + approvedCategoryCount &&
      declaredCategoryRoutes.length === approvedCategoryCount,
    `${declared.length} routes (ceiling ${38 + approvedCategoryCount}); category routes ${declaredCategoryRoutes.length} of ${approvedCategoryCount}`
  );

  globalThis.fetch = originalFetch;
  console.log(`\n-- network calls during validation: ${networkCalls} --`);
  console.log(
    failures === 0 ? 'SEO_FOUNDATION_VALIDATION_PASS' : `SEO_FOUNDATION_VALIDATION_FAIL (${failures})`
  );
} finally {
  await server.close();
}
if (failures > 0) process.exit(1);
