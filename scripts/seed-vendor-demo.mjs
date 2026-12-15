#!/usr/bin/env node
/**
 * §RETIRED (2026-12-15) — THIS SCRIPT NO LONGER WRITES ANYTHING. IT REFUSES, ON PURPOSE.
 *
 * WHAT IT USED TO DO. It wrote an "unmistakable demo set" of Amazon vendor (1P) purchase orders,
 * their lines, two sync-run rows and four catalogue rows — and its own header said, in plain words,
 * that it "writes ONLY to the `app` project". That is the LIVE project `app.mercenta.co.uk` reads.
 * Its own docstring even advertised the fact as a feature.
 *
 * WHY IT IS RETIRED. The owner reported the consequence (2026-12-15):
 *
 *   "there is demo data leaking into the app.mercenta.co.uk platform. this is unacceptable."
 *
 * A demo row written into the live project is a demo row a real brand sees as its own purchase
 * orders. The demonstration address exists for sample data; the live address must show real data only
 * (and be empty until real Amazon orders exist). So the live project is never seeded with demo rows
 * again, by this script or any other.
 *
 * WHAT REPLACED IT, AND WHERE THE DEMONSTRATION DATA BELONGS.
 *   · Demonstration data now lives in `supabase/demo-seed/` and is applied ONLY to the demonstration
 *     project by `scripts/seed-demo-project.sh` (which refuses the live project by name).
 *   · `scripts/validate-demo-seed-scope.mjs` (part of `npm run validate:all`) fails the build if any
 *     migration — or this script — ever ships demo business rows again.
 *   · The live project's vendor tables stay EMPTY until real Amazon orders arrive, and the brand
 *     orders screen shows its honest empty state ("No purchase orders yet").
 *
 * The four `vendor_*` tables exist only on the live project today (migration 049 has not been applied
 * to the demonstration project), so a demo-scoped vendor seed is a separate piece of work; it is
 * recorded as an open task in `MASTER_TRACKER.md` rather than smuggled in here.
 *
 * The filename is kept so the records that name it stay valid, and so that anyone who runs it gets a
 * loud refusal instead of silent demo data in production.
 */
console.error(
  [
    '',
    'REFUSED: scripts/seed-vendor-demo.mjs is RETIRED (2026-12-15) and writes NOTHING.',
    '',
    'It used to write demo vendor orders INTO THE LIVE PROJECT (app.mercenta.co.uk). The owner',
    'reported the leak: "there is demo data leaking into the app.mercenta.co.uk platform. this is',
    'unacceptable." Demo rows must never be seeded into the live project.',
    '',
    'Where demonstration data belongs now:  supabase/demo-seed/',
    'How it is applied:                      bash scripts/seed-demo-project.sh --yes',
    '                                         (refuses the live project by name)',
    'Guarded by:                             node scripts/validate-demo-seed-scope.mjs',
    '',
    'The live project stays empty until real Amazon orders arrive.',
    '',
  ].join('\n')
);
process.exit(1);
