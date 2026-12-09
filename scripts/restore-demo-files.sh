#!/bin/bash
# §Stage 9 (2026-12-08) — DEMO RESTORE, ONE FILE AT A TIME.
#
# WHY THIS EXISTS. After two concurrent `mirror -R --delete` deploys wiped demo.mercenta.co.uk
# (3 of 684 files left served), the two bulk tools both failed to restore it: `lftp mirror` stalled
# with zero files landed, and `repair-deployed-files.sh` (built in Stage 8 for this host's chunked
# behaviour) reported FAIL on every file. What was VERIFIED to work, by direct measurement, is a
# PLAIN SINGLE-FILE upload: `curl -T <file> ftp://host/<path>` → HTTP 226, and the file is then
# served with HTTP 200. So this does exactly that, one file at a time, and verifies each one.
#
# DEMO HOST ONLY: it reads only `DEMO_FTP_*`, so app.mercenta.co.uk and mercenta.co.uk are
# unreachable from it by construction.
set -uo pipefail

SRCDIR="${1:?usage: restore-demo-files.sh SRCDIR [LISTFILE]}"
LIST="${2:-}"
CREDS="$HOME/.config/mercenta/hosting-credentials.env"
LOG=/tmp/mrc-demo-restore.log
: > "$LOG"

[ -f "$CREDS" ] || { echo "MISSING $CREDS"; exit 1; }
read_env() { grep -m1 "^$1=" "$CREDS" | cut -d= -f2-; }
H="$(read_env DEMO_FTP_HOST)"; U="$(read_env DEMO_FTP_USER)"
P="$(read_env DEMO_FTP_PASS)"; PORT="$(read_env DEMO_FTP_PORT)"

if [ -n "$LIST" ] && [ -f "$LIST" ]; then
  FILES=()
  while IFS= read -r line; do FILES+=("$line"); done < "$LIST"
else
  FILES=()
  while IFS= read -r line; do FILES+=("$line"); done < <(cd "$SRCDIR" && find . -type f | sed 's|^\./||' | sort)
fi
# NOTE: `mapfile` was used here first and the script exited instantly with an EMPTY log, because
# macOS ships bash 3.2 which has no `mapfile`. The portable read loop above replaces it. This is
# why the first run of this script did nothing at all.
TOTAL="${#FILES[@]}"
echo "restoring $TOTAL files to demo.mercenta.co.uk" | tee -a "$LOG"

OK=0; FAILED=0; N=0
for rel in "${FILES[@]}"; do
  N=$((N+1))
  src="$SRCDIR/$rel"
  if [ ! -f "$src" ]; then echo "MISSING LOCALLY $rel" >> "$LOG"; continue; fi
  # ensure the directory exists on the host
  dir="$(dirname "$rel")"
  if [ "$dir" != "." ]; then
    curl -sS --ssl-reqd --insecure --max-time 60 --user "$U:$P" \
      "ftp://$H:$PORT/$dir/" -Q "-MKD $dir" -o /dev/null 2>/dev/null || true
  fi
  code=$(curl -sS --ssl-reqd --insecure --max-time 300 --user "$U:$P" -T "$src" \
    "ftp://$H:$PORT/$rel" -w '%{http_code}' -o /dev/null 2>/dev/null)
  # §Stage 9 — RETRY the transient failures. The host answers `451` under rapid successive
  # connections (measured: ~9 of the first 21 files), so one attempt per file loses roughly half the
  # build. A short pause and up to two more attempts recovers them.
  tries=1
  while [ "$code" != "226" ] && [ "$tries" -lt 3 ]; do
    sleep 2
    tries=$((tries+1))
    code=$(curl -sS --ssl-reqd --insecure --max-time 300 --user "$U:$P" -T "$src" \
      "ftp://$H:$PORT/$rel" -w '%{http_code}' -o /dev/null 2>/dev/null)
  done
  if [ "$code" = "226" ]; then
    OK=$((OK+1)); echo "OK   $rel" >> "$LOG"
  else
    FAILED=$((FAILED+1)); echo "FAIL $rel (ftp=$code after $tries tries)" >> "$LOG"
  fi
  if [ $((N % 25)) -eq 0 ]; then echo "PROGRESS $N/$TOTAL ($OK ok, $FAILED failed)" | tee -a "$LOG"; fi
done
echo "RESTORE DONE: $OK restored, $FAILED failed, of $TOTAL" | tee -a "$LOG"
