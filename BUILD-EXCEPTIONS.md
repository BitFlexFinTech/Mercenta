# BUILD-EXCEPTIONS.md — OWNER-APPROVED CUSTOM CODE (the only permitted hand-written capability code)

> **Rule:** .clinerules/11-open-source-first.md section 2. A new or changed file under a governed area that
> does NOT import an approved library must be listed here, with the approval from the owner. "It was
> faster", "the seam was already there" and "it is only small" are not reasons and are not accepted here.

## The machine-readable owner block (the gate reads ONLY this block)

```json build-exceptions
{
  "exceptions": [
    { "path": "supabase/functions/_shared/live/spapiLive.ts", "status": "ADOPTED", "reason": "The hand-written plain-HTTP SP-API transport is GONE; the file now imports the MIT SDK (@sp-api-sdk/auth + @sp-api-sdk/vendor-orders-api-v1). Kept only because the two pure wire->Mercenta mappers live here and import no library.", "approval": "owner directive 2026-12-14 (R54) - swap executed 2026-12-14" },
    { "path": "src/lib/spapi/client.ts", "status": "PENDING-SWAP", "reason": "Hand-written SP-API seam (transport only).", "approval": "owner directive 2026-12-14 (R54) - back with the bizon SDK" },
    { "path": "src/lib/vendor/vendorSync.ts", "status": "PLUMBING", "reason": "The sync owner: reads the seam, routes via the canonical router, writes the four tables, logs a run.", "approval": "owner directive 2026-12-14 (keep the plumbing)" },
    { "path": "supabase/functions/spapi/index.ts", "status": "PLUMBING", "reason": "The SP-API proxy function: session verification, ASIN tenant scope, credential resolution and routing through the ONE manifest. It holds no Amazon capability of its own - it delegates the live call to createSpapiLiveCall, which is SDK-backed.", "approval": "owner directive 2026-12-14 (R54) - keep the plumbing" },
    { "path": "supabase/functions/vendor-sync/index.ts", "status": "PLUMBING", "reason": "The SCHEDULED vendor-sync runner: it authorises, reads through the SDK-backed caller (createSpapiLiveCall), attributes each purchase order from the durable catalogue, upserts the vendor tables and logs a run. It holds no Amazon transport of its own.", "approval": "owner directive 2026-12-14 (step 1, second half: run the sync on a schedule)" }
  ]
}
```