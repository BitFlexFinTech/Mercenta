-- §R59 — THE SCHEDULED VENDOR (1P) FEED SYNC.
--
-- WHY THIS EXISTS
-- ---------------
-- The brand portal must show a brand its own retail-channel purchase orders WITHOUT a
-- human remembering to press a button. The repository ALREADY has the mechanism for a
-- scheduled server-side job — `pg_cron` schedules the job inside Postgres and `pg_net`
-- performs the HTTPS POST to an Edge Function (migration `025_cron_daily_digest.sql`).
-- This migration uses THAT mechanism and NOTHING ELSE: no worker, no GitHub Actions, no
-- new service.
--
-- WHAT IT DOES. Two things, both additive:
--   1. defines ONE wrapper function, `public.trigger_vendor_sync()`, which posts to the
--      `vendor-sync` Edge Function;
--   2. schedules it once a day at 06:00 UK, under a named job so it can be replaced.
--
-- WHAT THE FUNCTION IT CALLS DOES (see `supabase/functions/vendor-sync/index.ts`):
--   reads the vendor feed through the SAME SDK-backed live caller the `spapi` proxy uses
--   (`_shared/live/spapiLive.ts` → `createSpapiLiveCall`), attributes each purchase order
--   to its brand from the DURABLE catalogue (`catalog_submissions`, migration 022 —
--   `brand_id` + `sku`), writes the four `vendor_*` tables (migration 049) IDEMPOTENTLY on
--   the canonical text id, and records ONE `vendor_sync_runs` row. It FAILS CLOSED: a pull
--   that refused any order is recorded `partial`, never "complete", and a purchase order
--   whose lines match no catalogue product is REFUSED rather than filed against a guess.
--
-- ⚠️ DEPLOY-TIME PLACEHOLDERS: `<PROJECT_REF>` and `<SERVICE_ROLE_KEY>` must be substituted
-- before this migration is applied — exactly as migration 025 does — so an un-substituted
-- file cannot silently schedule a job that posts to a URL that does not exist.
--
-- ADDITIVE ONLY: it enables two extensions, defines one function and schedules one named
-- job. It creates no table, alters no column, and touches neither 047 nor 048.
--
-- NOT YET APPLIED. Like every migration here, it reaches a Supabase project only through
-- that project's own migration path, and it is not applied by the commit that adds it.

create extension if not exists pg_cron;
create extension if not exists pg_net;

/**
 * Posts ONE vendor-feed pull to the deployed `vendor-sync` Edge Function.
 *
 * Kept as a named function so the schedule references a stable identity and the request
 * shape lives in exactly one place.
 */
create or replace function public.trigger_vendor_sync()
returns bigint
language plpgsql
security definer
set search_path = public, net
as $$
declare
  v_request_id bigint;
begin
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/vendor-sync',
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'Authorization', 'Bearer <SERVICE_ROLE_KEY>'
    ),
    body    := jsonb_build_object('source', 'pg_cron', 'schedule', 'daily')
  )
  into v_request_id;

  return v_request_id;
end;
$$;

comment on function public.trigger_vendor_sync() is
  '§R59 — posts one vendor-feed pull to the vendor-sync Edge Function. Called by the vendor-sync-0600-uk cron job.';

-- Replace-then-schedule so re-running the migration is safe.
select cron.unschedule('vendor-sync-0600-uk')
where exists (select 1 from cron.job where jobname = 'vendor-sync-0600-uk');

select cron.schedule(
  'vendor-sync-0600-uk',
  '0 6 * * *',
  $$select public.trigger_vendor_sync();$$
);
