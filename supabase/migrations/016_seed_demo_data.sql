-- §INERT TOMBSTONE — THIS MIGRATION SEEDS NOTHING, ON PURPOSE.
--
-- WHAT IT USED TO DO. Until 2026-12-15 this file seeded the demonstration dataset: 11 fake brands,
-- 22 fake purchase orders, their lines, shipments, contracts, compliance docs, messages, deductions
-- and billing invoices. Because a MIGRATION IS APPLIED TO EVERY PROJECT built from this repository,
-- it also seeded that fake data into the LIVE project that `app.mercenta.co.uk` reads.
--
-- THE OWNER REPORTED IT (2026-12-15): "there is demo data leaking into the app.mercenta.co.uk
-- platform. this is unacceptable." It was correct: the live project held 11 make-believe brands and
-- 22 make-believe purchase orders, and a real user saw them as if they were real.
--
-- WHY IT IS NOW EMPTY RATHER THAN DELETED. A migration file is a HISTORICAL record: the filename is
-- what an already-migrated database has recorded, so it is kept and made inert instead of removed.
-- The demonstration data now lives at `supabase/demo-seed/016_seed_demo_data.sql` and is applied
-- ONLY to the demonstration project by `scripts/seed-demo-project.sh`, which REFUSES every other
-- project (including the live one).
--
-- THE RULE THIS FILE EXISTS TO KEEP. Demo data is never seeded by a migration: a migration reaches
-- every project, so a demo row in a migration is a demo row in production. Schema belongs in
-- `supabase/migrations/`; demonstration data belongs in `supabase/demo-seed/`.
--
-- GUARDED BY `scripts/validate-demo-seed-scope.mjs` (part of `npm run validate:all`), which FAILS
-- the build if any file under `supabase/migrations/` ever inserts demo business rows again.
--
-- NO STATEMENTS FOLLOW. This migration is intentionally a no-op.

DO $$
BEGIN
  RAISE NOTICE '016_seed_demo_data.sql is an inert tombstone: the demo seed now lives in supabase/demo-seed/ and is applied only to the demonstration project.';
END $$;
