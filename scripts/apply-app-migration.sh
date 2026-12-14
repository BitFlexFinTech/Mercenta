#!/bin/bash
# §OWNER DECISION 4 (2026-12-14) — THE WRONG-DATABASE GUARD, AND THE APPLY-INSTRUCTIONS RECORD.
#
# WHY IT EXISTS. The repository is linked to the CURRENT/DEMO project
# (`supabase/.temp/project-ref` = `jcjevaepsweoeiawfurr`), so `supabase db push` would write to the
# WRONG database AND sweep up the SHELVED `048_add_row_mode.sql`. That is exactly why migrations
# `049` and `050` were applied to the `app` project by hand with `psql`. This script turns that
# careful act into a repeatable, self-guarding one.
#
# WHAT IT DOES — applies EXACTLY ONE migration file to the APP project:
#   * REFUSES unless the caller has confirmed the app project (no implicit target);
#   * REFUSES the full `supabase db push` path entirely (a comment states the rule; the script
#     never calls `supabase`);
#   * REFUSES the SHELVED migration `048` by name;
#   * passes the DB password to `psql` through the ENVIRONMENT (`PGPASSWORD`), never on a command
#     line, so it cannot land in shell history, a process list or a report;
#   * prints the target ref and file and asks for `--yes` before it runs anything.
#
# USAGE
#   bash scripts/apply-app-migration.sh supabase/migrations/049_create_vendor_api_persistence.sql --yes
#
# MIGRATIONS WITH DEPLOY-TIME PLACEHOLDERS (`<PROJECT_REF>`, `<SERVICE_ROLE_KEY>`, as `050` and `025`
# carry): fill them into a TEMPORARY copy and apply that copy — the committed file keeps its
# placeholders. This script supports that with `--substitute`: it will replace the two placeholders
# from the app env into a temp file, apply the temp file and delete it.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_REF="gqzhgngicjzeeggmvijf"
SHELVED_REF="jcjevaepsweoeiawfurr"   # the CURRENT/DEMO project — NEVER a migration target here
ENV_FILE="$HOME/.config/mercenta/app-project.env"

FILE="${1:-}"; shift || true
CONFIRM="${1:-}"
[ -n "$FILE" ] && [ -f "$REPO/$FILE" ] || { echo "Usage: bash scripts/apply-app-migration.sh <migration.sql> --yes [--substitute]"; exit 2; }
[ "$CONFIRM" = "--yes" ] || { echo "REFUSING: pass --yes to apply $FILE to the app project ($APP_REF)."; exit 2; }

base="$(basename "$FILE")"
case "$base" in
  048_*.sql) echo "REFUSING: $base is SHELVED (owner decision) and must NEVER be applied."; exit 3 ;;
esac

[ -f "$ENV_FILE" ] || { echo "MISSING $ENV_FILE"; exit 1; }
get() { sed -n "s/^$1=//p" "$ENV_FILE" | head -1; }
DB_PW="$(get SUPABASE_APP_DB_PASSWORD)"
APP_URL="$(get SUPABASE_APP_URL)"
[ -n "$DB_PW" ] || { echo "MISSING SUPABASE_APP_DB_PASSWORD in $ENV_FILE"; exit 1; }
case "$APP_URL" in
  *"$APP_REF"*) : ;;
  *) echo "REFUSING: the app env is not the app project ($APP_REF). Nothing was applied."; exit 4 ;;
esac

HOST="aws-0-eu-central-1.pooler.supabase.com"
DSN="postgresql://postgres.${APP_REF}@${HOST}:5432/postgres"
TARGET="$REPO/$FILE"; TMP=""
cleanup() { [ -n "$TMP" ] && rm -f "$TMP"; }
trap cleanup EXIT

if [ "${2:-}" = "--substitute" ] || [ "${3:-}" = "--substitute" ]; then
  TMP="$(mktemp)"; cp "$REPO/$FILE" "$TMP"
  python3 - "$TMP" "$APP_REF" "$(get SUPABASE_APP_SERVICE_KEY)" <<'PY'
import sys, pathlib
p = pathlib.Path(sys.argv[1]); ref, svc = sys.argv[2], sys.argv[3]
t = p.read_text().replace('<PROJECT_REF>', ref).replace('<SERVICE_ROLE_KEY>', svc)
p.write_text(t)
PY
  TARGET="$TMP"
  echo "[apply] placeholders substituted into a TEMPORARY copy (the committed file keeps them)."
fi

echo "[apply] target project : app ($APP_REF)  [asserted]"
echo "[apply] migration      : $base"
echo "[apply] via            : psql (NEVER 'supabase db push' — the repo is linked to the demo project)"
PGPASSWORD="$DB_PW" psql "$DSN" -v ON_ERROR_STOP=1 -f "$TARGET"
echo "[apply] DONE — $base applied to the app project. Nothing else was touched."
