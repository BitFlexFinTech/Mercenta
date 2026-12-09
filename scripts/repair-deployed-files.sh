#!/usr/bin/env bash
#
# §STAGE 8 (2026-12-08) — DEPLOYED-FILE REPAIR, **DEMO HOST ONLY**.
#
# THE OTHER TWO HOSTS ARE NOT TOUCHED, BY CONSTRUCTION: this script reads only `DEMO_FTP_*` and only
# ever writes to demo.mercenta.co.uk. The owner's instruction is explicit — do not touch
# app.mercenta.co.uk or mercenta.co.uk until the GO_LIVE playbook is executed. (The older
# /tmp/mrc-repair.sh looped `for LABEL in demo app`, so running it would have written to the app host
# as well; that is why this script exists rather than reusing it.)
#
# THE HOST'S MEASURED BEHAVIOUR (2026-12-08, measured on demo.mercenta.co.uk, not assumed):
#
#   · a single transfer of 16KB–96KB lands as 0 BYTES, and 192KB–1MB lands EXACTLY;
#   · transfers of 12KB and below land exactly;
#   · a 60KB piece is LOST EVEN ON A REUSED CONNECTION (measured) — so the band is genuinely unusable;
#   · reusing one FTP connection for several appends is ~2.5x faster than one connection per append
#     (measured: ~2.8s per append reused vs ~7s separate), which is why every file's pieces go out in
#     ONE curl invocation.
#
# THEREFORE every piece this script sends is EITHER ≤12KB OR ≥192KB — never in the band — and each
# file is deleted first and then rebuilt by APPENDING its pieces in order.
#
# IT IS NOT A DEPLOY SCRIPT. `scripts/deploy-demo.sh` is the only deploy path.
#
# USAGE
#   bash scripts/audit-deployed-files.sh demo /path/to/build          # first: see what is wrong
#   bash scripts/repair-deployed-files.sh /path/to/build LISTFILE     # then: repair, largest first
# `LISTFILE` is the first field of the audit's `-missing.txt` and `-mismatch.txt`, largest first:
#   cat /tmp/mrc-audit-demo-missing.txt /tmp/mrc-audit-demo-mismatch.txt | awk '{print $1}' | sort -u \
#     | while read -r r; do printf '%s %s\n' "$(wc -c < "$SRCDIR/$r")" "$r"; done | sort -rn | awk '{print $2}' \
#     > /tmp/repair-list.txt
set -uo pipefail
CREDS="$HOME/.config/mercenta/hosting-credentials.env"
SRCDIR="${1:?usage: repair-deployed-files.sh SRCDIR LISTFILE}"; LIST="${2:?missing list file}"
H=$(grep '^DEMO_FTP_HOST=' "$CREDS" | cut -d= -f2- | tr -d '\r')
U=$(grep '^DEMO_FTP_USER=' "$CREDS" | cut -d= -f2- | tr -d '\r')
P=$(grep '^DEMO_FTP_PASS=' "$CREDS" | cut -d= -f2- | tr -d '\r')
N=$(mktemp); chmod 600 "$N"
printf 'machine %s login %s password %s\n' "$H" "$U" "$P" > "$N"
trap 'rm -f "$N"' EXIT
LOG="${LOG:-/tmp/mrc-demo-repair.log}"; : > "$LOG"

remote_len() { curl -sI "https://demo.mercenta.co.uk/$1" | awk '/content-length/ {print $2}' | tr -d '\r'; }

send_pieces() {  # every piece is ≤12KB or ≥192KB
  local rel="$1" lf="$SRCDIR/$1" size lsz last
  size=$(wc -c < "$lf" | tr -d ' ')
  rm -rf /tmp/dparts; mkdir -p /tmp/dparts
  if [ "$size" -le 12288 ]; then
    cp "$lf" /tmp/dparts/p-0000
  elif [ "$size" -lt 196608 ]; then
    split -b 12288 -d -a 4 "$lf" /tmp/dparts/p-
  else
    split -b 1048576 -d -a 4 "$lf" /tmp/dparts/p-
    last=$(ls /tmp/dparts/p-* | sort | tail -1)
    lsz=$(wc -c < "$last" 2>/dev/null | tr -d ' '); lsz=${lsz:-0}
    if [ "$lsz" -gt 12288 ] && [ "$lsz" -lt 196608 ]; then   # the tail sits in the throttle band
      rm -f "$last"
      tail -c "$lsz" "$lf" > /tmp/dparts/tail.bin
      split -b 12288 -d -a 4 /tmp/dparts/tail.bin /tmp/dparts/q-
      rm -f /tmp/dparts/tail.bin
    fi
  fi
  curl -s --ssl-reqd --insecure --max-time 60 --netrc-file "$N" -Q "DELE /$rel" "ftp://$H/" >/dev/null 2>&1
  local cfg=/tmp/dparts/cfg; : > "$cfg"
  for part in $(ls /tmp/dparts/p-* /tmp/dparts/q-* 2>/dev/null | sort); do
    printf 'url = "ftp://%s/%s"\n' "$H" "$rel" >> "$cfg"
    printf 'upload-file = "%s"\n' "$part" >> "$cfg"
    printf 'append\n' >> "$cfg"
  done
  curl -sS --ssl-reqd --insecure --max-time 1200 --netrc-file "$N" --config "$cfg" >/dev/null 2>&1
}

TOTAL=0; OK=0; FAILED=0
while IFS= read -r rel; do
  [ -z "$rel" ] && continue
  lf="$SRCDIR/$rel"
  [ -f "$lf" ] || { echo "MISSING LOCALLY $rel" >> "$LOG"; continue; }
  lsz=$(wc -c < "$lf" | tr -d ' '); TOTAL=$((TOTAL+1))
  attempt=0; done_ok=0
  while [ "$attempt" -lt 3 ] && [ "$done_ok" -eq 0 ]; do
    attempt=$((attempt+1)); send_pieces "$rel"
    [ "$(remote_len "$rel")" = "$lsz" ] && done_ok=1
  done
  if [ "$done_ok" -eq 1 ]; then OK=$((OK+1)); echo "OK   $rel ($lsz)" >> "$LOG"
  else FAILED=$((FAILED+1)); echo "FAIL $rel local=$lsz remote=$(remote_len "$rel")" >> "$LOG"; fi
  echo "PROGRESS $OK ok / $FAILED failed of $TOTAL" >> "$LOG"
done < "$LIST"
echo "REPAIR DONE: $OK repaired, $FAILED failed, of $TOTAL" | tee -a "$LOG"
