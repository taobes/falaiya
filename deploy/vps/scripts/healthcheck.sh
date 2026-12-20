#!/usr/bin/env bash
# Liveness/readiness probe used by flaia-health.timer and by operators.
# Exits non-zero and prints diagnostics on failure. On success it is silent
# unless --verbose is passed, so journald stays clean.
set -euo pipefail

verbose=0
[[ "${1:-}" == "--verbose" ]] && verbose=1

root=/srv/flaia
active_file="$root/shared/active"
active="blue"
if [[ -r "$active_file" ]]; then
  active="$(<"$active_file")"
fi

if [[ ! -e "$root/blue/server.js" && ! -e "$root/green/server.js" ]]; then
  (( verbose )) && echo "no release deployed yet"
  exit 0
fi

case "$active" in
  blue) port=3000 ;;
  green) port=3001 ;;
  *) echo "invalid active colour: $active" >&2; exit 1 ;;
esac

failures=()
note() { failures+=("$1"); }
log() { logger -t flaia-health -- "$*" || true; }

if ! systemctl is-active --quiet "flaia@${active}"; then
  note "flaia@${active} is not active"
fi

if ! body="$(curl -fsS --max-time 5 "http://127.0.0.1:${port}/api/health")"; then
  note "health endpoint http://127.0.0.1:${port}/api/health did not return 2xx"
  body=""
fi

if [[ -n "$body" && "$body" != *'"ok":true'* ]]; then
  note "health payload is not ok: $body"
fi

if [[ -n "$body" && "$body" != *'"writable":true'* ]]; then
  note "ISR cache is not writable: $body"
fi

usage="$(df -P / | awk 'NR==2 {gsub("%", "", $5); print $5}')"
if [[ -n "$usage" && "$usage" -ge 85 ]]; then
  note "root filesystem usage is ${usage}% (threshold 85%)"
fi

if (( ${#failures[@]} > 0 )); then
  for failure in "${failures[@]}"; do
    echo "FAIL: $failure" >&2
    log "FAIL: $failure"
  done
  exit 1
fi

if (( verbose )); then
  echo "OK: flaia@${active} on port ${port}; disk ${usage}%; ${body}"
fi
