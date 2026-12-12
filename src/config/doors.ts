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
 * §DOORS OPEN (OWNER DECISION, 2026-12-12) — THIS IS NOW **TRUE**.
 *
 * The owner's instruction, in their own words: the public site's **Partner Login button must WORK**
 * and take the visitor to the **sign-in screen**, because a stranger who reaches that screen still
 * cannot get in — they have no account details. This is the single documented place the doors are
 * opened; flipping it IS the "doors open" act.
 *
 * WHY IT IS SAFE, and what still keeps people out:
 *   · the platform's root path already resolves to the LOGIN view when no session exists
 *     (`src/context/GlobalStateContext.tsx` → `environment: 'login'`), so `PLATFORM_ORIGIN`
 *     (the root) lands on the sign-in screen — no `/login` path is needed;
 *   · there is **no self-sign-up anywhere in the app**, so an account exists only if Mercenta
 *     created it;
 *   · a BRAND sign-in is REFUSED unless the account carries an `app_metadata.tenant_id`
 *     (`signInWithCredentials` → `mapClaimsToSession`), and the API is tenant-scoped server-side.
 *
 * SUPERSEDES the 2026-12-03 §DOORS reading that kept it false. `DG4` in
 * `scripts/validate-doors-gate.mjs` was REPOINTED in the SAME change (it asserted FALSE; it now
 * asserts TRUE), so this is a recorded decision, not a silent weakening — a later flip back to
 * `false` still FAILS that gate.
 */
export const PLATFORM_READY = true;

/**
 * §STAGE 1 (2026-12-07, OWNER INSTRUCTION) — THE TWO ON-SITE PUBLIC FEATURES ARE OPEN.
 *
 * "Explore UK Market Fit" and "Request Partner Access" never leave this shop-front:
 *   · Explore UK Market Fit  → the public pre-audit page, rendered here;
 *   · Request Partner Access → the on-site enquiry form, rendered here.
 * Neither needs the platform at app.mercenta.co.uk, so neither should wait for it. The
 * owner's Stage 1 un-gates BOTH on mercenta.co.uk.
 *
 * §REPOINTED 2026-12-12 (rule 08) — LOGIN IS NO LONGER GATED. This block used to read "LOGIN IS
 * DELIBERATELY STILL GATED … it keeps the original §DOORS rule until the platform is live." That
 * became a FALSE statement the moment §DOORS OPEN was applied above (`PLATFORM_READY = true`): the
 * owner directed that the Partner Login button must WORK, so it now leaves this store for the
 * platform's sign-in screen. The two on-site features below are still the ones that never leave.
 *
 * Pinned by scripts/validate-doors-gate.mjs (DG12/DG13).
 */
export const PUBLIC_FEATURES_OPEN = true;

/**
 * True when the two on-site public features are held shut. FALSE by the owner's Stage 1
 * decision — kept as a function so every call site reads the SAME value and the switch has
 * one home.
 */
export function platformFeaturesGated(): boolean {
  return !PUBLIC_FEATURES_OPEN;
}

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
