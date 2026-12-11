/**
 * §P5 (2026-12-11) — THE WHITE-LABEL RATE IDENTITY (Supabase / Deno side).
 *
 * MIRROR OF THE PLATFORM'S OWNER. The platform repo owns this fact in TWO files:
 * the PUBLIC list `src/config/shippingChannels.ts` and the SERVER-ONLY map
 * `server/shippingRateMap.ts`. A Deno Edge Function cannot import from that repo,
 * so this module carries the SAME values for the Supabase twins
 * (`platform-dhl-calculate-po`, `platform-dhl-book`).
 *
 * DRIFT IS A DEFECT. The platform's `scripts/validate-white-label-rates.mjs`
 * reads THIS file and FAILS if the channel list or the rateId→service map here
 * disagrees with the platform's owner — so the two copies cannot silently diverge.
 *
 * The carrier service code ('P' / 'Y' / 'K') is INTERNAL: a brand selects an
 * opaque `rateId`, and the function resolves it here. It never travels to a brand.
 */

export interface MercentaChannel {
  /** Opaque, stable rate identity the brand selects. Reveals no carrier detail. */
  rateId: string;
  /** The Mercenta channel this rate belongs to. */
  channelCode: string;
  /** Brand-facing display name. */
  channelName: string;
}

export const MERCENTA_EXPRESS_CHANNEL = 'MER-EXPRESS-NETWORK';

export const MERCENTA_CHANNELS: MercentaChannel[] = [
  {
    rateId: 'MR-EXP-4F2A91',
    channelCode: MERCENTA_EXPRESS_CHANNEL,
    channelName: 'Mercenta Express Network — Priority',
  },
  {
    rateId: 'MR-EXP-9C1B47',
    channelCode: `${MERCENTA_EXPRESS_CHANNEL}-NOON`,
    channelName: 'Mercenta Express Network — Timed Noon',
  },
  {
    rateId: 'MR-EXP-7D3E28',
    channelCode: `${MERCENTA_EXPRESS_CHANNEL}-EARLY`,
    channelName: 'Mercenta Express Network — Early Morning',
  },
];

const RATE_TO_SERVICE: Record<string, 'P' | 'Y' | 'K'> = {
  'MR-EXP-4F2A91': 'P',
  'MR-EXP-9C1B47': 'Y',
  'MR-EXP-7D3E28': 'K',
};

/**
 * §CORRECTION (2026-12-12) — THE CARRIER NAME A BRAND NOW SEES ON A RATE.
 *
 * The owner corrected the concealment rule: a brand SHOULD see which carrier is
 * shipping its goods (carrier name, service name, tracking number, waybill). Only the
 * commercial back end stays hidden.
 *
 * DRIFT IS A DEFECT. The platform owns this label in `src/config/carrierPolicy.ts`
 * (the `dhl` entry's `label`). A Deno function cannot import that repo, so the SAME
 * string is mirrored here, and the platform's `scripts/validate-white-label-rates.mjs`
 * FAILS if the two disagree — the mirror cannot silently diverge.
 */
export const RATE_CARRIER_NAME = 'DHL Express';

/** Resolve the OPAQUE `rateId` a brand selected back to the INTERNAL service code. */
export function serviceCodeForRateId(rateId: string | undefined): 'P' | 'Y' | 'K' {
  return RATE_TO_SERVICE[rateId ?? ''] ?? 'P';
}

/** The public channel list, each paired with its INTERNAL service code (server use only). */
export function channelsWithService(): Array<MercentaChannel & { serviceCode: 'P' | 'Y' | 'K' }> {
  return MERCENTA_CHANNELS.map((c) => ({ ...c, serviceCode: RATE_TO_SERVICE[c.rateId] ?? 'P' }));
}
