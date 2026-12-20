#!/usr/bin/env bash
# Instant traffic rollback to the other colour (D16).
#
#   sudo /srv/flaia/shared/rollback.sh
#
# The previous release is still on disk and its systemd instance is usually
# still running, so this only flips the Nginx upstream and reloads. No rebuild.
set -Eeuo pipefail
IFS=$'\n\t'

APP_ROOT=/srv/flaia
SHARED="$APP_ROOT/shared"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-30}"

if [[ "${EUID}" -ne 0 ]]; then
  echo "rollback.sh must run as root" >&2
  exit 1
fi

exec 9>"$SHARED/deploy.lock"
if ! flock -n 9; then
  echo "A deploy or rollback is already running." >&2
  exit 1
fi

ACTIVE="$(cat "$SHARED/active" 2>/dev/null || echo blue)"
case "$ACTIVE" in
  blue) TARGET=green; ACTIVE_PORT=3000; TARGET_PORT=3001 ;;
  green) TARGET=blue; ACTIVE_PORT=3001; TARGET_PORT=3000 ;;
  *) echo "Invalid $SHARED/active: $ACTIVE" >&2; exit 1 ;;
esac

if [[ ! -e "$APP_ROOT/$TARGET/server.js" ]]; then
  echo "$APP_ROOT/$TARGET does not point to a release; nothing to roll back to." >&2
  echo "Run a deploy first, or rebuild the previous release." >&2
  exit 1
fi

echo "==> Rolling back from ${ACTIVE} (port ${ACTIVE_PORT}) to ${TARGET} (port ${TARGET_PORT})"
echo "    target release: $(cat "$APP_ROOT/$TARGET/RELEASE" 2>/dev/null || echo unknown)"

if ! systemctl is-active --quiet "flaia@${TARGET}"; then
  echo "==> Starting flaia@${TARGET}"
  systemctl reset-failed "flaia@${TARGET}" >/dev/null 2>&1 || true
  systemctl start "flaia@${TARGET}"
fi

deadline=$((SECONDS + HEALTH_TIMEOUT))
until curl -fsS --max-time 5 "http://127.0.0.1:${TARGET_PORT}/api/health" >/dev/null; do
  if (( SECONDS >= deadline )); then
    echo "Target ${TARGET} is unhealthy; keeping traffic on ${ACTIVE}." >&2
    journalctl -u "flaia@${TARGET}" -n 50 --no-pager || true
    exit 1
  fi
  sleep 2
done

OLD_UPSTREAM="$(readlink -f /etc/nginx/flaia/upstream.conf)"
ln -sfn "/etc/nginx/flaia/upstream-${TARGET}.conf" /etc/nginx/flaia/upstream.conf.new
mv -Tf /etc/nginx/flaia/upstream.conf.new /etc/nginx/flaia/upstream.conf
if ! nginx -t; then
  echo "nginx -t failed; restoring ${OLD_UPSTREAM} and keeping ${ACTIVE} live." >&2
  ln -sfn "$OLD_UPSTREAM" /etc/nginx/flaia/upstream.conf
  nginx -t || true
  exit 1
fi
systemctl reload nginx

printf '%s\n' "$TARGET" > "$SHARED/active.tmp"
mv -Tf "$SHARED/active.tmp" "$SHARED/active"
systemctl enable "flaia@${TARGET}" >/dev/null 2>&1 || true
systemctl disable "flaia@${ACTIVE}" >/dev/null 2>&1 || true

echo "==> Rolled back. Active colour is now ${TARGET}; ${ACTIVE} is still running."
