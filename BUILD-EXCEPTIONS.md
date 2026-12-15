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
    { "path": "supabase/functions/vendor-sync/index.ts", "status": "PLUMBING", "reason": "The SCHEDULED vendor-sync runner: it authorises, reads through the SDK-backed caller (createSpapiLiveCall), attributes each purchase order from the durable catalogue, upserts the vendor tables and logs a run. It holds no Amazon transport of its own.", "approval": "owner directive 2026-12-14 (step 1, second half: run the sync on a schedule)" },
    { "path": "scripts/seed-vendor-demo.mjs", "status": "DATA-SCRIPT", "reason": "The DEMO data seed: writes unmistakable demo rows (simulated=true; catalogue status='demo') into the app project's four vendor_* tables + the durable catalogue, so the brand portal has something honest to show. It holds no Amazon capability and needs no library - it is a data script, not a capability. (The open-source-first gate already treats scripts/ as plumbing; this entry records the intent explicitly, per owner decision 2, 2026-12-14.)", "approval": "owner decision 2 (2026-12-14) - record the demo seed as a known, owned script" },
    { "path": "scripts/report-vendor-job.mjs", "status": "DATA-SCRIPT", "reason": "The READ-ONLY vendor-job report: reads vendor_sync_runs from the app project and prints every run's state (owner decision 3). No library applies to a read-only report.", "approval": "owner decision 3 (2026-12-14) - the job report" },
    { "path": "supabase/functions/_shared/live/dhlLive.ts", "status": "PRE-RULE-REPOINT - APPROVAL OWED", "reason": "The DHL Express transport, written in Batch 1a (2026-09/10) BEFORE rule 11 existed and REPOINTED under R65 (2026-12-15) from the wrong DHL product to the measured MyDHL contract (`GET /mydhlapi[/test]/tracking?shipmentTrackingNumber=...` with `Authorization: Basic key:secret`). It holds ONE read-only GET plus the status->milestone mapping: no capability of its own beyond the wire, and the whole platform's simulated DHL path is unaffected. Recorded here because the gate treats `supabase/functions/_shared/live/` as a governed area. OPEN QUESTION FOR THE OWNER: whether to replace this ~40-line transport with a MyDHL client library (none has been vetted for licence/maintenance yet) or to keep it as approved plumbing.", "approval": "OWED - owner decision required (rule 11 section 2); the file pre-dates the rule, so nothing was hand-rolled after it" }
  ]
}
```