# BUILD-EXCEPTIONS.md — OWNER-APPROVED CUSTOM CODE (the only permitted hand-written capability code)

> **Rule:** .clinerules/11-open-source-first.md section 2. A new or changed file under a governed area that
> does NOT import an approved library must be listed here, with the approval from the owner. "It was
> faster", "the seam was already there" and "it is only small" are not reasons and are not accepted here.

## The machine-readable owner block (the gate reads ONLY this block)

```json build-exceptions
{
  "exceptions": [
    { "path": "supabase/functions/_shared/live/spapiLive.ts", "status": "PENDING-SWAP", "reason": "Hand-written plain-HTTP SP-API caller.", "approval": "owner directive 2026-12-14 (R54) - replace with the bizon SDK" },
    { "path": "src/lib/spapi/client.ts", "status": "PENDING-SWAP", "reason": "Hand-written SP-API seam (transport only).", "approval": "owner directive 2026-12-14 (R54) - back with the bizon SDK" },
    { "path": "src/lib/vendor/vendorSync.ts", "status": "PLUMBING", "reason": "The sync owner: reads the seam, routes via the canonical router, writes the four tables, logs a run.", "approval": "owner directive 2026-12-14 (keep the plumbing)" }
  ]
}
```