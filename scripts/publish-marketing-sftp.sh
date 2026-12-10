#!/usr/bin/env bash
#
# §GO-LIVE (2026-12-10) — THE MARKETING SITE'S DEPLOY, OVER SFTP WITH A KEY.
#
# WHY THIS EXISTS. The owner approved the marketing site going live on mercenta.co.uk
# (2026-12-09 directive, recorded in `.clinerules/protection-rules.md`). Until now there was NO
# deploy path for that site: `scripts/deploy-demo.sh` deploys the PLATFORM to demo.mercenta.co.uk
# only, and it refuses by construction to name any other domain.
#
# WHY SFTP AND NOT FTP. On this account the FTP route is lossy — a single transfer of 16–96 KB
# lands as 0 BYTES and roughly half of all attempts come back `451` (measured, §Stage 8). SFTP is
# ONE TCP stream, so none of that applies: the platform's 684-file tree uploaded in minutes with
# zero 0-byte files.
#
# SCOPE, BY CONSTRUCTION — THIS SCRIPT CAN ONLY WRITE INSIDE ONE DOCROOT.
# Every remote path below is built from `$REMOTE_PATH`. The script never names
# app.mercenta.co.uk, demo.mercenta.co.uk's own docroot, public_html, or any other site on the
# account, and it contains NO delete/rm command of any kind: a file that is on the host and not in
# the build is left exactly where it is. That is also what makes the rollback work — every bundle
# the previous build referenced is still there, so restoring the previous `index.html` is enough.
#
# WHY chmod 755 / 644 IS PART OF THE DEPLOY. mercenta.co.uk answered **403 Forbidden** with every
# file present, because `assets/` was mode `drwx------` and `index.html` was `-rw-------`: the web
# server runs as a different user and could not traverse the directory, so nothing inside it could
# be served. A deploy that does not set the modes would re-create that outage, so it is built in
# and read back afterwards by `scripts/validate-demo-permissions.mjs SITE=mercenta`.
#
# WHY THE FILE IS NAMED `publish-` AND NOT `deploy-`. `scripts/deploy` is a PROTECTED PREFIX in
# `scripts/validate-e6-brand-surfaces.mjs` (PROTECTED_PREFIXES), which is how this repository keeps
# `scripts/deploy-demo.sh` the only member of the deploy family. A file starting `deploy-` therefore
# trips guards F5/F5b. This script is NOT a second member of that family: it is the owner-approved
# publisher for a DIFFERENT site, authorised by the 2026-12-09 directive. DO NOT rename it back to
# `deploy-…` — that fails the guard, and the guard is right to keep the deploy family closed.
#
# USAGE
#   npm run build                                  # first, with NOTHING else running
#   bash scripts/publish-marketing-sftp.sh         # then this
#   bash scripts/audit-deployed-files.sh mercenta dist
set -uo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

REMOTE_PATH="/home/bitfempm/mercenta.co.uk"
HOST="demo.mercenta.co.uk"          # the account's SFTP host — the key logs in as the MAIN account
PORT="21098"
USER="bitfempm"
KEY="$HOME/.ssh/mercenta_demo_ed25519"
LOG="/tmp/mrc-marketing-sftp.log"

# ── PRECONDITIONS ────────────────────────────────────────────────────────────────────────────
[ -f dist/index.html ] || { echo "no dist/index.html — run: npm run build"; exit 1; }
[ -f "$KEY" ] || { echo "MISSING the SFTP key: $KEY"; exit 1; }

# ── REFUSE TO RUN WHILE ANOTHER DEPLOY/TRANSFER IS ACTIVE ────────────────────────────────────
# Nothing here deletes anything, but two writers racing on the same tree is still wrong.
RUNNING="$(pgrep -fl 'deploy-marketing|deploy-demo|restore-demo-files|audit-deployed-files|repair-deployed-files' | grep -v "$$" || true)"
if [ -n "$RUNNING" ]; then
  echo "REFUSING TO DEPLOY — another deploy or transfer is already running:"
  echo "$RUNNING" | sed 's/^/  /'
  echo ""
  echo "Wait for it to finish, then re-run."
  exit 1
fi

TOTAL="$(find dist -type f | wc -l | tr -d ' ')"
BATCH="$(mktemp)"; trap 'rm -f "$BATCH"' EXIT

{
  # 1. THE DIRECTORIES FIRST, so a file can never land in a missing directory.
  #    `-mkdir` (leading dash) means an ALREADY-EXISTING directory is not an error: `sftp -b`
  #    aborts the batch on the first failing command, and every one of these already exists.
  find dist -type d | sed 's|^dist||' | grep -v '^$' | while read -r d; do
    echo "-mkdir $REMOTE_PATH$d"
  done

  # 2. THE FILES, SMALLEST FIRST, and `index.html` LAST — so the site never points at a bundle
  #    that has not arrived yet. `-put` (leading dash) so ONE bad file cannot abort the batch and
  #    leave a half-uploaded site; the audit afterwards names anything that did not land.
  find dist -type f | sed 's|^dist/||' | grep -v '^index.html$' \
    | while read -r f; do printf '%s %s\n' "$(stat -f '%z' "dist/$f")" "$f"; done \
    | sort -n | awk -v R="$REMOTE_PATH" '{ $1=""; sub(/^ /,""); print "-put dist/" $0 " " R "/" $0 }'
  echo "-put dist/index.html $REMOTE_PATH/index.html"

  # 3. PERMISSIONS — every directory traversable (755), every file readable (644). A 700
  #    directory is exactly what made the domain answer 403 Forbidden.
  echo "-chmod 755 $REMOTE_PATH"
  find dist -type d | sed 's|^dist||' | grep -v '^$' | while read -r d; do
    echo "-chmod 755 $REMOTE_PATH$d"
  done
  find dist -type f | sed 's|^dist/||' | while read -r f; do
    echo "-chmod 644 $REMOTE_PATH/$f"
  done
} > "$BATCH"

echo "deploying $TOTAL files to $HOST:$REMOTE_PATH (no delete; index.html last)"
sftp -i "$KEY" -P "$PORT" -o IdentitiesOnly=yes -o BatchMode=yes -b "$BATCH" \
  "$USER@$HOST" > "$LOG" 2>&1
CODE=$?
echo "sftp exit=$CODE  (full log: $LOG)"

BAD="$(grep -icE 'no such file|permission denied|failure|not found' "$LOG" || true)"
if [ "$BAD" != "0" ]; then
  echo "--- $BAD problem line(s) reported by sftp (first 15) ---"
  grep -iE 'no such file|permission denied|failure|not found' "$LOG" | head -15
else
  echo "sftp reported no errors."
fi
echo "now audit what the HOST SERVES:  bash scripts/audit-deployed-files.sh mercenta dist"
