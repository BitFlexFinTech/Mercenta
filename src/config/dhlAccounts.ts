/**
 * §P2 (2026-12-10) — THE ONE OWNER OF MERCENTA DHL ACCOUNT STRUCTURE.
 *
 * ACCOUNT NUMBERS ARE IDENTIFIERS, NOT SECRETS: they live here and in Super
 * Admin. The API key and the API secret stay in the Vault and never appear in
 * a file, a command line, a report or the review ZIP.
 *
 * ── EVIDENCE BASE (live DHL sandbox, measured 2026-12-10) ──────────────────
 * Every line below came from a REAL call to the DHL test environment. None of
 * it is assumed, and each is the basis for a state declared further down:
 *   · GET /address-validate -> 200. The test credentials are valid.
 *   · GET /rates?accountNumber=238152931 -> 200, GBP 59.02, product C
 *     (MEDICAL EXPRESS), isCustomerAgreement true. So the outbound account IS
 *     valid for RATING.
 *   · POST /shipments with 238152931 -> 400 / 8008: Source of the request is
 *     not authorized to request Shipper Account of type C (Cash) or Q (Free of
 *     Charge). NOT yet enabled for BOOKING. This is DHL-side: it was a DOMESTIC
 *     GB->GB consignment on the domestic account, which is the correct pairing.
 *   · RE-MEASURED 2026-12-15 (a matrix run against DHL with the real test keys; values
 *     never printed). It PROVES the block is DHL's ACCOUNT CLASSIFICATION and NOT our
 *     payload, three independent ways:
 *       1. DHL's OWN sample booking body ("Domestic excl Northern Ireland", only the date
 *          moved into the future) with account 238152931 returns the IDENTICAL 8008.
 *       2. EVERY product code returns 8008 (checked N, P and C). Product is not the cause.
 *       3. The account IS recognised: a mis-typed form (0238152931) returns 801 "not found
 *          or invalid", while the true 238152931 returns 8008. So DHL finds the account and
 *          accepts the key; it is the ACCOUNT's Cash/Free-of-Charge classification that
 *          blocks the booking.
 *     · accounts[].typeCode "payer" -> 400 / 8006 naming a missing NETWORK account number
 *       (ShprNtwAccNo): there is NO client-side field that reclassifies a Cash/FOC account.
 *     · The credentials are TEST-only: the production base
 *       `https://express.api.dhl.com/mydhlapi` answers 401 Unauthorized to them, so a
 *       production booking cannot even be attempted with the keys held here.
 *   · POST /shipments with 1005267648 -> 400 / 801: The account number is not
 *     found or invalid. So the GROUP number must NEVER be used to book.
 *   · accounts[].typeCode = billing -> 422 billing is not a valid enum value.
 *     Only shipper is used.
 *   · companyName is REQUIRED on both the shipper and the receiver contact.
 *   · A customs-declarable shipment REQUIRES content.declaredValue AND
 *     content.declaredValueCurrency.
 */

export type DhlAccountPurpose = "outbound_domestic" | "import" | "billing_group";

/** May this number be used to BOOK? Verified against DHL, never assumed. */
export type DhlBookableState = "verified" | "pending_dhl" | "never_use_to_book";

export interface DhlAccountEntry {
  number: string | null;
  purpose: DhlAccountPurpose;
  label: string;
  bookable: DhlBookableState;
  basis: string;
}

/** The Accounts Receivable GROUP (from the MyBill message). Not a shipping account. */
export const DHL_BILLING_GROUP = "1005267648";

/** The outbound / domestic account (begins 23). Verified valid for RATING. */
export const DHL_OUTBOUND_ACCOUNT = "238152931";

/**
 * The IMPORT account: NOT ISSUED by DHL. A different number in the same group.
 * Held as an explicit pending slot so that import quoting and booking are
 * DISABLED and greyed out as "awaiting DHL import account" until it arrives.
 */
export const DHL_IMPORT_ACCOUNT: string | null = null;

export const DHL_ACCOUNTS: readonly DhlAccountEntry[] = [
  {
    number: DHL_OUTBOUND_ACCOUNT,
    purpose: "outbound_domestic",
    label: "DHL outbound / domestic account",
    bookable: "pending_dhl",
    basis: "Rating verified live (GET /rates -> 200, GBP 59.02, product C). Booking refused by DHL with error 8008 - Cash or Free-of-Charge classification - for EVERY product code and even with DHL's OWN sample body (re-measured 2026-12-15), so the block is DHL's account classification, never our payload. Booking stays DISABLED until DHL enables it.",
  },
  {
    number: DHL_BILLING_GROUP,
    purpose: "billing_group",
    label: "DHL Accounts Receivable group",
    bookable: "never_use_to_book",
    basis: "Tested live: POST /shipments with this number returns 400 / 801 account not found or invalid. It is a GROUP that CONTAINS accounts, never a shipping account.",
  },
  {
    number: DHL_IMPORT_ACCOUNT,
    purpose: "import",
    label: "DHL import account (not issued)",
    bookable: "pending_dhl",
    basis: "Not issued by DHL. Import quoting and booking are DISABLED and must NEVER fall back to the outbound account: a different lane must use a different account.",
  },
] as const;

export const DHL_MYBILL = {
  url: "https://mybill.dhl.com/login/",
  support: "+44 (0)3442 480 777",
} as const;

/** THE OWNER MESSAGE, RECORDED VERBATIM (dated record for this owner). */
export const DHL_MYBILL_MESSAGE =
  "You have been granted Accounts Receivable Manager permissions for Accounts Receivable Group: 1005267648. You will now be able to manage other users' billing accounts in this group. The billing accounts in this Accounts Receivable Group are: 238152931, 1005267648. To view all transactions in this Accounts Receivable Group and download your statement of accounts, please visit https://mybill.dhl.com/login/. Contact +44 (0)3442 480 777. The DHL MyBill Team.";

/** The API request shape the DHL test environment ENFORCES (measured). */
export const DHL_API_SHAPE = {
  /* The API HOST is deliberately NOT declared here: the ADAPTER owns the
     endpoint (server/dhlApiProxy.ts getBaseUrl), and repeating the host in a
     config file is exactly what the adapter-isolation gate refuses. */
  auth: "HTTP Basic (apiKey:apiSecret)",
  shipperAccountTypeCode: "shipper",
  invalidAccountTypeCode: "billing",
  requiresCompanyName: true,
  customsDeclarableRequires: ["declaredValue", "declaredValueCurrency"],
} as const;

/**
 * MERCENTA-SIDE INTERNAL REFERENCES. These are NOT carrier numbers and must
 * NEVER appear on a brand-facing screen, document, PDF, waybill or API
 * response. Owner carrier-billing model (2026-12-10): the brand deals only
 * with Mercenta; the carrier bills Mercenta.
 */
export const DHL_INTERNAL_REFERENCES = [
  { code: "MER-DHL-UK-8841", note: "Mercenta internal reference, definition unconfirmed" },
  { code: "MER-DHL-8841-PL", note: "Mercenta internal reference, definition unconfirmed" },
] as const;

/** The ONE answer to which account a shipment direction may book on. */
export function dhlAccountForDirection(direction: "domestic" | "import"): {
  ok: boolean;
  account: string | null;
  reason: string;
} {
  if (direction === "domestic") {
    return {
      ok: false,
      account: DHL_OUTBOUND_ACCOUNT,
      reason:
        "The outbound account is verified for RATING but DHL has not enabled it for BOOKING (error 8008). Booking stays disabled until DHL confirms.",
    };
  }
  return {
    ok: false,
    account: null,
    reason:
      "awaiting DHL import account - the import account has not been issued, so import quoting and booking are disabled. The outbound account must NEVER be used for an import.",
  };
}

/**
 * §P2 (2026-12-10) — THE ONE COMPOSER of the DHL accounts summary shown to an
 * OPERATOR (Super Admin). Built from the entries ABOVE, so no card can disagree
 * with the owner. Nothing here is brand-facing: the brand deals only with
 * Mercenta.
 */
export function dhlAccountsSummary(): string {
  const part = (purpose: DhlAccountPurpose): string => {
    const a = DHL_ACCOUNTS.find((x) => x.purpose === purpose);
    if (!a) return purpose + ": unknown";
    return a.label + ": " + (a.number ?? "not issued") + " (" + a.bookable + ")";
  };
  return (
    "Accounts - " +
    part("outbound_domestic") +
    "; " +
    part("billing_group") +
    "; " +
    part("import") +
    "."
  );
}

/**
 * §P3 STEP 5 — THE REAL-BOOKING SWITCH (owner instruction, 2026-12-10: "a switch, not a
 * dependency"). ONE place decides whether a real DHL booking may be attempted.
 *
 * WHY IT READS THE ACCOUNT OWNER AND NOT AN ENV FLAG. The reason booking is off is a
 * fact about the ACCOUNT (DHL refuses POST /shipments with 8008 while it is classified
 * Cash/Free-of-Charge), so the switch reads that same fact. When DHL enables the
 * account, the owner changes this account's `bookable` to "verified" and booking turns
 * on with NO code change anywhere — which is exactly what was asked for.
 */
export function isDhlRealBookingEnabled(): boolean {
  const outbound = DHL_ACCOUNTS.find((a) => a.purpose === "outbound_domestic");
  return outbound?.bookable === "verified";
}

/** The exact wording shown wherever booking is unavailable. Never softened. */
export const DHL_BOOKING_DISABLED_LABEL = "awaiting DHL booking enablement";

export function dhlBookingStatus(): { enabled: boolean; label: string; reason: string } {
  if (isDhlRealBookingEnabled()) {
    return {
      enabled: true,
      label: "DHL booking enabled",
      reason: "The outbound account is recorded as verified/bookable, so a real booking may be attempted.",
    };
  }
  return {
    enabled: false,
    label: DHL_BOOKING_DISABLED_LABEL,
    reason:
      "DHL returns 8008 (Shipper Account of type C Cash or Q Free of Charge) on POST /shipments for the outbound account. " +
      "Quotes and pickups work on the same account; booking stays disabled until DHL enables it. See PROJECT_STATUS.md, section DHL BOOKING.",
  };
}
