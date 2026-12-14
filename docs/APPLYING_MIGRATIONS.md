# APPLYING MIGRATIONS — THE APPLY-INSTRUCTIONS RECORD

> **§Owner decision 4 (2026-12-14).** This file is the ONE place that records HOW a migration in this
> repo reaches a database. It exists because getting it wrong writes to the wrong place and cannot be
> undone. Read it before applying anything.

## The hazard this exists for (measured)

- `supabase/.temp/project-ref` = **`jcjevaepsweoeiawfurr`** — the **CURRENT / DEMO** project.
- Therefore **`supabase db push` writes to the demo project**, not to `app`.
- The same command would also sweep up **`048_add_row_mode.sql`**, which is **SHELVED** by the owner
  and must NOT be applied.
- Migrations `049` and `050` were therefore applied to the **`app`** project (`gqzhngicjzeeggmvijf` —
  see `src/config/supabaseProjects.ts`) **individually with `psql`**: the app ref is
  **`gqzhgngicjzeeggmvijf`**, and it is never reached through `db push`.

## The rule

1. **NEVER run `supabase db push` in this repository.** The link points at the demo project.
2. Apply **ONE file at a time**, to the **app** project, with
   `bash scripts/apply-app-migration.sh <file.sql> --yes` — the **wrong-database guard**. It asserts
   the app project, refuses the shelved `048` by name, and passes the password through the
   environment (never a command line).
3. A migration carrying **deploy-time placeholders** (`<PROJECT_REF>`, `<SERVICE_ROLE_KEY>` — `050`
   and `025` carry them) is applied from a **temporary copy with the placeholders filled**, and the
   temporary copy is deleted. The committed file keeps its placeholders:
   `bash scripts/apply-app-migration.sh supabase/migrations/050_vendor_sync_schedule.sql --yes --substitute`.
4. **Verify by reading the database back**, never by trusting the command's exit code — for `049`
   that meant: the four `vendor_*` tables exist with row-level security **ON**; for `050`, the job
   `vendor-sync-0600-uk` is **scheduled and active**.

## What was applied, to which project (as recorded)

| Migration | Project | How | Verified by |
|---|---|---|---|
| `049_create_vendor_api_persistence.sql` | `app` | `psql`, one file | four `vendor_*` tables present, RLS ON |
| `050_vendor_sync_schedule.sql` | `app` | `psql`, temporary copy | job `vendor-sync-0600-uk` active at `0 6 * * *` |

`048_add_row_mode.sql` remains **NOT APPLIED**, by owner decision.
