#!/usr/bin/env bash
#
# §STAGE 8 (2026-12-08) — COMPLETE DEPLOYED-FILE AUDIT FOR ONE HOST.
#
# WHY THIS EXISTS. The older /tmp/mrc-size-audit.sh iterated the REMOTE FTP listing and only compared
# names it found there, so a file MISSING from the host was never reported: on 2026-12-08 it printed
# "mismatches: 0" for the demo host while a complete audit found 522 files missing and 42 the wrong
# size. A check that cannot see an absent file certifies the wrong state.
#
# WHY IT ASKS OVER HTTP, NOT FTP. The first version of THIS script read the folders over FTP — and FTP
# folder listings are TRUNCATED for large folders (measured: images/talent holds 400+ files and the
# listing came back short), so files that were PRESENT were reported missing. That is the same class of
# silently-wrong answer this tool exists to end. It now asks the host what it SERVES — which is exactly
# what a visitor receives — comparing `Content-Length` with the local build for every file. A path the
# host does not have answers with the site's index page (measured: 1214 bytes), so a missing file is
# reported rather than invisible.
#
# IT IS NOT A DEPLOY SCRIPT. `scripts/deploy-demo.sh` is the only deploy path. This only reads.
#
# USAGE
#   bash scripts/audit-deployed-files.sh demo     /path/to/build
#   bash scripts/audit-deployed-files.sh app      /path/to/build
#   bash scripts/audit-deployed-files.sh mercenta /path/to/build   (§GO-LIVE: the marketing site)
#
# OUTPUT: counts + the first 20 offenders, in /tmp/mrc-audit-<label>-wrong.txt
set -uo pipefail
LABEL="${1:-demo}"; SRCDIR="${2:?usage: audit-deployed-files.sh demo|app|mercenta SRCDIR}"
export LABEL
case "$LABEL" in
  demo)     BASE=https://demo.mercenta.co.uk ;;
  app)      BASE=https://app.mercenta.co.uk ;;
  # §GO-LIVE (2026-12-10) — the marketing site. Added because the owner approved the
  # mercenta.co.uk go-live and its deploy must be audited with the SAME tool that audits the
  # demo, rather than a one-off script in /tmp (which is the weakness STAGE 8 recorded).
  mercenta) BASE=https://mercenta.co.uk ;;
  *) echo "bad label (demo|app|mercenta)"; exit 2 ;;
esac
LOCAL_LIST="/tmp/mrc-audit-$LABEL-local.txt"
WRONG="/tmp/mrc-audit-$LABEL-wrong.txt"
NOTSERVED="/tmp/mrc-audit-$LABEL-notserved.txt"
: > "$WRONG"
: > "$NOTSERVED"
( cd "$SRCDIR" && find . -type f | sed 's|^\./||' | sort ) > "$LOCAL_LIST"

CHECKED=0; WRONGN=0; NOTSERVEDN=0; BYTES=0
while IFS= read -r rel; do
  [ -z "$rel" ] && continue
  lsz=$(wc -c < "$SRCDIR/$rel" | tr -d ' ')
  RESP=$(curl -sI "$BASE/$rel")
  rsz=$(printf '%s\n' "$RESP" | awk 'tolower($1)=="content-length:" {print $2}' | tr -d '\r')
  code=$(printf '%s\n' "$RESP" | head -1 | awk '{print $2}')
  CHECKED=$((CHECKED+1))
  if [ "$rsz" = "$lsz" ]; then BYTES=$((BYTES+lsz))
  elif [ "$code" = "403" ] && printf '%s' "$rel" | grep -qE '(^|/)\.htaccess$|\.md$'; then
    # ── §STEP A (2026-12-12) — PRESENT, BUT THE HOST DELIBERATELY REFUSES TO SERVE IT ──────────
    # MEASURED DEFECT THIS CLOSES. The audit asks the host what it SERVES, and compares
    # `Content-Length`. But a web server REFUSES to serve some files by design: `.htaccess`
    # (always 403 — it is a server directive file, never content) and, on this account, `.md`
    # (403 too). Those files ARE present and correctly permissioned — the deploy put them and
    # chmod'd them — but HTTP cannot read them, so their length comes back empty and the OLD
    # code counted them as "WRONG or MISSING". On 2026-12-12 the marketing deploy reported 4
    # such files (`.htaccess` + three `imagery/CREDITS*.md`) while all four were on the host at
    # 644. A present file reported as missing is a false alarm, and a false alarm is how a real
    # one gets ignored — so they are now classified separately, never silently dropped.
    #
    # WHY THE PATTERN IS NARROW. Only `.htaccess` and `.md` may take this route, and only when
    # the host really answers 403. Any OTHER file that 403s, or a 404/fallback, or a length that
    # differs, is still a MISMATCH — so this cannot be used to hide a genuinely missing or stale
    # file. (Proved able to fail: appending one byte to a build file still reports it.)
    NOTSERVEDN=$((NOTSERVEDN+1)); printf '%s\n' "$rel" >> "$NOTSERVED"
  else
    WRONGN=$((WRONGN+1)); echo "$rel served=${rsz:-none} status=${code:-none} build=$lsz" >> "$WRONG"
  fi
done < "$LOCAL_LIST"

echo "[$LABEL] files in the build         : $CHECKED"
echo "[$LABEL] SERVED CORRECTLY           : $((CHECKED-WRONGN-NOTSERVEDN))"
echo "[$LABEL] PRESENT but not served (403 by design: .htaccess / .md): $NOTSERVEDN"
echo "[$LABEL] WRONG or MISSING on the host: $WRONGN"
awk -v b="$BYTES" 'BEGIN { printf "bytes served correctly            : %.1f MB\n", b/1048576 }'
echo "--- offenders (first 20) ---"
head -20 "$WRONG"
if [ "$NOTSERVEDN" -gt 0 ]; then
  echo "--- present but deliberately not served by the host ---"
  cat "$NOTSERVED"
fi

# §STEP B4c (2026-12-12) — THE EXIT CODE MUST MATCH THE RESULT (rule 07, found by running it).
# The last line used to be a bare `[ "$NOTSERVEDN" -gt 0 ] && { ... }`, which is FALSE on a PERFECT
# audit — so a CLEAN run exited 1 and a future session would read a green audit as a failure. The
# audit now STATES its verdict and exits accordingly, so the code cannot contradict the counts.
if [ "$WRONGN" -gt 0 ]; then
  echo "AUDIT: FAIL — $WRONGN file(s) wrong or missing on the host (see $WRONG)"
  exit 1
fi
echo "AUDIT: PASS — every file in the build is served correctly"

