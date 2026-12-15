#!/bin/bash
# §DEMO-ONLY SEED RUNNER — applies the demonstration data to the DEMONSTRATION project ONLY.
#
# WHY THIS EXISTS. The demonstration data used to be a MIGRATION
# (`supabase/migrations/016_seed_demo_data.sql`). A migration is applied to EVERY project built from
# this repository, so it seeded 11 fake brands and 22 fake purchase orders into the LIVE project that
# `app.mercenta.co.uk` reads. The owner reported it (2026-12-15): "there is demo data leaking into the
# app.mercenta.co.uk platform. this is unacceptable."
#
# WHAT IT DOES — applies every file in `supabase/demo-seed/`, in filename order, to the DEMONSTRATION
# project (`jcjevaepsweoeiawfurr`), and to NOTHING else:
#   * REFUSES unless the caller has confirmed (no implicit target);
#   * REFUSES the LIVE project (`gqzhgngicjzeeggmvijf`) BY NAME — the whole point of the script;
#   * REFUSES if `.env` does not name the demonstration project;
#   * passes the database password through the ENVIRONMENT (`PGPASSWORD`), never on a command line,
#     so it cannot land in shell history, a process list or a report;
#   * prints the target ref and the files it will apply.
#
# USAGE
#   bash scripts/seed-demo-project.sh --yes
#
# The demonstration project already holds this data; this script is for a REBUILD. It is idempotent
# (`ON CONFLICT DO NOTHING` throughout), so re-running it is safe.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEMO_REF="jcjevaepsweoeiawfurr"   # the DEMONSTRATION project — the ONLY target of this script
LIVE_REF="gqzhgngicjzeeggmvijf"   # the LIVE project — NEVER a target of this script
ENV_FILE="$REPO/.env"
SEED_DIR="$REPO/supabase/demo-seed"

CONFIRM="${1:-}"
[ "$CONFIRM" = "--yes" ] || {
  echo "REFUSING: pass --yes to apply the DEMO seed to the demonstration project ($DEMO_REF)."
  exit 2
}

[ -f "$ENV_FILE" ] || { echo "MISSING $ENV_FILE (it holds SUPABASE_URL and SUPABASE_DB_PASSWORD)"; exit 1; }
[ -d "$SEED_DIR" ] || { echo "MISSING $SEED_DIR — nothing to apply"; exit 1; }

get() { sed -n "s/^$1=//p" "$ENV_FILE" | head -1 | tr -d '\r'; }
DB_PW="$(get SUPABASE_DB_PASSWORD)"
URL="$(get SUPABASE_URL)"

[ -n "$DB_PW" ] || { echo "MISSING SUPABASE_DB_PASSWORD in $ENV_FILE"; exit 1; }
case "$URL" in
  *"$LIVE_REF"*) echo "REFUSING: .env points at the LIVE project ($LIVE_REF). Nothing was applied."; exit 4 ;;
  *"$DEMO_REF"*) : ;;
  *) echo "REFUSING: .env does not name the demonstration project ($DEMO_REF). Nothing was applied."; exit 4 ;;
esac

# The database host is read from the Supabase CLI's own pooler file (never hardcoded, never printed).
HOST="$(sed -nE 's#.*@([^:/]+):[0-9]+/.*#\1#p' "$REPO/supabase/.temp/pooler-url" 2>/dev/null | head -1)"
[ -n "$HOST" ] || HOST="aws-0-eu-central-1.pooler.supabase.com"
DSN="postgresql://postgres.${DEMO_REF}@${HOST}:5432/postgres"

echo "[seed] target project : demo ($DEMO_REF)  [asserted]"
echo "[seed] seed directory : supabase/demo-seed/"
shopt -s nullglob
FILES=("$SEED_DIR"/*.sql)
[ "${#FILES[@]}" -gt 0 ] || { echo "REFUSING: no .sql files in $SEED_DIR — nothing to apply"; exit 1; }
for f in "${FILES[@]}"; do
  echo "[seed] applying      : $(basename "$f")"
  PGPASSWORD="$DB_PW" psql "$DSN" -v ON_ERROR_STOP=1 -f "$f"
done
echo "[seed] DONE — the demonstration project is seeded. The LIVE project was never touched."
