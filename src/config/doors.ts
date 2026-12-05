/**
 * §DOORS (2026-12-01, OWNER INSTRUCTION) — the shop-front's links INTO the
 * platform stay dead until app.mercenta.co.uk is live.
 *
 * The owner's words: "on the mercenta.co.uk the login, explore market fit and
 * request partner access buttons should not work until the app.mercenta.co.uk
 * platform is ready. those buttons should only work on demo.mercenta.co.uk."
 *
 * This module is the ONE owner of the three values below, so no surface can
 * decide the doors for itself:
 *   · PLATFORM_ORIGIN — the platform's real address. When the platform is ready,
 *     the shop-front's Login links point HERE (they never point at a portal
 *     inside this store, which is the shop-front only).
 *   · PLATFORM_READY — false until app.mercenta.co.uk genuinely serves the
 *     platform. Flipping it is the "doors open" act — a documented decision
 *     (the Part C doors switch builds on this single value).
 *   · platformLinksGated() — true ONLY on the production shop-front host
 *     (mercenta.co.uk) while the platform is not ready. On localhost (dev/test)
 *     the links keep working so the browser suite can exercise them; the demo
 *     host serves the PLATFORM store, not this shop-front, so this shop-front's
 *     buttons never appear there at all.
 *
 * Pinned by scripts/validate-doors-gate.mjs.
 */
export const PLATFORM_ORIGIN = 'https://app.mercenta.co.uk';

/** The demo's platform login — where the homepage buttons go on the demo host. */
export const DEMO_PLATFORM_ORIGIN = 'https://demo.mercenta.co.uk/login';

/** The demo (mirror) host of the homepage. */
export const DEMO_HOST = 'demo.mercenta.co.uk';

/** The production host of THIS shop-front store. */
export const SHOPFRONT_PRODUCTION_HOST = 'mercenta.co.uk';

/**
 * False until app.mercenta.co.uk genuinely serves the platform. Never defaulted
 * silently: this is the single documented place the doors are opened.
 */
export const PLATFORM_READY = false;

function isProductionShopFrontHost(host: string): boolean {
  return host.replace(/^www\./, '') === SHOPFRONT_PRODUCTION_HOST;
}

/**
 * True when the shop-front is being served from mercenta.co.uk AND the platform
 * is not ready. While true, the Login / Explore Market Fit / Request Partner
 * Access controls are INERT — they navigate nowhere.
 *
 * §REPOINTED 2026-12-05 (owner instruction) — AN INERT CONTROL IS SILENT; THE
 * PUBLIC SITE NEVER ADVERTISES THE BACKEND. This module used to export
 * `DOORS_NOTICE` ("The Mercenta platform opens soon. You can explore the live
 * demo at demo.mercenta.co.uk."), which `Home.tsx` rendered as a dismissible
 * banner — a public invitation, with a button, straight at the demonstration
 * (backend) build. The owner's instruction: that message and that button must
 * not exist. A gated click now navigates nowhere and shows nothing.
 *
 * The removal is pinned by `scripts/validate-doors-gate.mjs` DG6/DG10, which
 * were REPOINTED into ABSENCE GUARDS (rule 08): they now FAIL if the notice text
 * or the notice banner ever returns. Never delete or weaken them.
 */
export function platformLinksGated(): boolean {
  if (typeof window === 'undefined') return false;
  return isProductionShopFrontHost(window.location.hostname) && !PLATFORM_READY;
}
