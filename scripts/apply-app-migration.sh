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

# ── §DEMO-DATA GUARD (owner report, 2026-12-15) ────────────────────────────────
# "there is demo data leaking into the app.mercenta.co.uk platform. this is unacceptable."
#
# The cause was a DEMO SEED shipped as a migration: it reached the live project and put 11 fake
# brands and 22 fake purchase orders in front of a real user. The seed has been moved to
# `supabase/demo-seed/` (applied only to the demonstration project by `seed-demo-project.sh`), and
# this guard makes the live path refuse such a file even if one is written again.
#
# The check is by CONTENT, not by name, so renaming a file cannot slip past it. Demo business rows
# are the ones a real user would see as their own data; a CONFIG seed (platform appearance, DHL
# commission, footer badges) is not demo business data and is still allowed.
if grep -qiE '^[[:space:]]*INSERT[[:space:]]+INTO[[:space:]]+(public\.)?(brands|products|purchase_orders|purchase_order_lines|shipments|shipment_cartons|contracts|compliance_docs|messages|deductions|billing_invoices|catalog_submissions)[[:space:](]' "$REPO/$FILE"; then
  echo "REFUSING: $base INSERTS demo business rows, which would leak sample brands/orders into the LIVE project."
  echo "          Demonstration data belongs in supabase/demo-seed/ and is applied by scripts/seed-demo-project.sh."
  echo "          Nothing was applied."
  exit 3
fi

# ── §DEMO-FIXTURE GUARD (same owner report) ────────────────────────────────────
# The SAME defect class, in the platform's own admin state: migrations 032/033/034/037 seed the
# platform's DEMO FIXTURES (sample brands/prospects/cases/payouts/messages/agencies) into
# `platform_admin_state`. A pure fixture seed is refused outright. `032` is the exception that also
# CREATES the table the platform needs, so it is allowed — but it warns, because its fixtures must be
# purged straight afterwards, exactly as was done for the live project on 2026-12-15.
DEMO_FIXTURE_COLLECTIONS="agencies|tenants|onboarding|cases|liveMessages|purchaseOrders|campaigns|payouts|crmNotes|commercialSettings|dhlShipments|dhlPickups|emailCampaigns|socialPosts|spapi[A-Za-z]+"
if grep -qiE "INSERT[[:space:]]+INTO[[:space:]]+(public\.)?platform_admin_state" "$REPO/$FILE" &&
   grep -qE "'($DEMO_FIXTURE_COLLECTIONS)'" "$REPO/$FILE"; then
  if grep -qiE "CREATE[[:space:]]+TABLE" "$REPO/$FILE"; then
    echo "WARNING: $base CREATES platform_admin_state AND seeds its DEMO FIXTURES."
    echo "         Apply it, then IMMEDIATELY purge the fixtures from the live project:"
    echo "           node scripts/purge-app-demo-data.mjs --yes"
    echo "           node scripts/verify-live-project-clean.mjs   # must print PASS"
  else
    echo "REFUSING: $base seeds the platform's DEMO FIXTURES into platform_admin_state — sample data"
    echo "          that would show on the LIVE project. Demonstration fixtures belong in"
    echo "          supabase/demo-seed/ (applied by scripts/seed-demo-project.sh). Nothing was applied."
    exit 3
  fi
fi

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
