/**
 * §PHASE B (2026-10-13) — WHICH PROVIDERS MAY BE ASKED ABOUT, SERVER-SIDE.
 *
 * This is a deliberate ALLOWLIST, not a convenience list. The
 * `integration-secrets-status` function accepts a caller-supplied provider list,
 * so without this allowlist any authenticated operator could ask the server to
 * probe arbitrary Vault names — turning a harmless status endpoint into a
 * name-disclosure surface. Only these providers may be probed.
 *
 * DO NOT EDIT THIS LIST BY HAND IN ISOLATION. The CLIENT registry
 * (`src/integrations/registry.ts → INTEGRATION_META[…].serverSecretName`) is the
 * owner of the same fact, and `scripts/validate-integration-proxy.mjs` FAILS if
 * the two disagree — so the two can never drift apart silently.
 *
 * The naming comes from `credentialSecretName()` in `./vault.ts`, so a secret
 * written by the Integrations connect wizard is discoverable here by
 * construction, rather than by a second hand-maintained naming rule.
 */
import { credentialSecretName, vaultSecretRef } from './vault.ts';

/** The providers whose keys may be held server-side, in Vault. */
export const INTEGRATION_SECRET_PROVIDERS: readonly string[] = [
  'email',
  'openrouter',
  // §IMAGERY (2026-11-20) — Gemini's key is written to Vault by the connect
  // wizard, so the status endpoint must be able to report its presence.
  'gemini',
  'hunter',
  'instantly',
  /*
   * §Stage Integrations-1 (2026-12-07) — the allowlist is now COMPLETE.
   *
   * It previously named only the five providers whose tests happened to be
   * declared, so the other fifteen cards could not even be ASKED whether a key
   * was held — the Integrations screen showed no hint for them at all. Every
   * provider the connect wizard can write to Vault is listed here, and the list
   * is pinned EQUAL to the client registry's `serverSecretName` entries by
   * `scripts/validate-no-browser-secrets.mjs`, so the two cannot drift.
   */
  'lead_sourcing',
  'keepa',
  'firecrawl',
  'usertour',
  'companies_house',
  'hmrc',
  'wise',
  'payoneer',
  'dhl',
  'xero',
  /*
   * §Stage Integrations-2 (2026-12-07) — the six missing cards.
   * `email` above IS the Resend card (Phase 1 made Resend its provider), so
   * Resend needs no second entry. `printful` and `sentry` have real harmless
   * endpoints; `palletline`, `delta_fulfillment` and `rakazo` do NOT — no
   * endpoint is evidenced for them anywhere, so they take the wizard's manual
   * path and are listed here only so their held credential can be reported.
   */
  'printful',
  'sentry',
  /* §Stage 9 (2026-12-08) — EasyPost. Listed here so the status endpoint may report
     whether its key is held; the card has a declared harmless test, so it also has a
     real `PROVIDER_TESTS` entry. This list is pinned EQUAL to the client registry's
     `serverSecretName` entries by `scripts/validate-no-browser-secrets.mjs`. */
  'easypost',
  'palletline',
  'delta_fulfillment',
  'rakazo',
  /* §Stage Integrations-4 (2026-12-07) — the two Amazon cards now hold a real
     credential set (LWA refresh token + client id/secret), so the server must be
     able to report whether one is stored. */
  'amazon_sp_api',
  'amazon_ads',
];

/**
 * The Vault name PREFIX under which this provider's credential is stored. The
 * connect wizard may store `integration_openrouter` or
 * `integration_openrouter_<provider>` depending on the provider sub-key, so the
 * status check matches on the prefix and reports presence if either exists.
 */
export function secretPrefixFor(integrationId: string): string {
  /* Derived from the SAME function the wizard writes with — never retyped. */
  return credentialSecretName(integrationId, '');
}

/** A full reference (for callers that have an exact name, not a prefix). */
export function secretRefFor(integrationId: string): string {
  return vaultSecretRef(credentialSecretName(integrationId, ''));
}
