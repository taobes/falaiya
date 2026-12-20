#!/usr/bin/env bash
# Build and publish one release, then switch Nginx traffic to it.
#
#   sudo /srv/flaia/shared/deploy.sh
#   sudo DEPLOY_REF=feat/language-switcher-pill /srv/flaia/shared/deploy.sh
#
# Design (D16):
#   * Every build becomes an immutable directory under /srv/flaia/releases.
#   * blue and green are symlinks to a release's standalone server directory.
#   * The inactive colour is started and health-checked first.
#   * Only then is /etc/nginx/flaia/upstream.conf switched and Nginx reloaded.
#   * The previous colour keeps running, so rollback.sh is an instant Nginx
#     switch instead of a rebuild or restart.
set -Eeuo pipefail
IFS=$'\n\t'

APP_ROOT=/srv/flaia
SHARED="$APP_ROOT/shared"
RELEASES="$APP_ROOT/releases"
BUILD_ROOT="$APP_ROOT/build"
REPO_DIR="${REPO_DIR:-$SHARED/repo.git}"
REPO_URL="${REPO_URL:-git@github.com:taobes/falaiya.git}"
DEPLOY_REF="${DEPLOY_REF:-main}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-60}"
BUILD_NODE_HEAP_MB="${BUILD_NODE_HEAP_MB:-3072}"
EXTERNAL_HEALTH_URL="${EXTERNAL_HEALTH_URL:-https://www.flaiafood.com/api/health}"

if [[ "${EUID}" -ne 0 ]]; then
  echo "deploy.sh must run as root" >&2
  exit 1
fi

install -d -m 0755 /var/log/flaia
LOG_FILE="/var/log/flaia/deploy-$(date -u +%Y%m%d).log"
exec > >(tee -a "$LOG_FILE") 2>&1

trap 'echo "DEPLOY FAILED at line ${LINENO}. The active colour was not switched unless the log says otherwise." >&2' ERR

exec 9>"$SHARED/deploy.lock"
if ! flock -n 9; then
  echo "Another deploy is already running." >&2
  exit 1
fi

for required in "$SHARED/app.env" "$SHARED/repo.git"; do
  if [[ "$required" == "$SHARED/repo.git" && ! -d "$required" ]]; then
    echo "Missing bare repository $required."
    echo "Create it once as the flaia user:"
    echo "  sudo -u flaia git clone --bare $REPO_URL $REPO_DIR"
    exit 1
  fi
  if [[ ! -e "$required" ]]; then
    echo "Missing required file: $required" >&2
    exit 1
  fi
done

# shellcheck disable=SC1090
set -a
source "$SHARED/app.env"
set +a

export HOME=/var/lib/flaia
export NODE_OPTIONS="--max-old-space-size=${BUILD_NODE_HEAP_MB}"
export NEXT_TELEMETRY_DISABLED=1
export PATH="/usr/local/bin:/usr/bin:/bin"

echo "==> [$(date -u +%FT%TZ)] Deploy ${DEPLOY_REF}"

echo "==> Fetching ${DEPLOY_REF}"
chown -R flaia:flaia "$SHARED/repo.git"
runuser -u flaia -- git --git-dir="$SHARED/repo.git" fetch --prune origin \
  '+refs/heads/*:refs/heads/*'
SHA="$(runuser -u flaia -- git --git-dir="$SHARED/repo.git" rev-parse "${DEPLOY_REF}^{commit}")"
SHORT_SHA="${SHA:0:8}"

ACTIVE="$(cat "$SHARED/active" 2>/dev/null || echo blue)"
case "$ACTIVE" in
  blue) INACTIVE=green ;;
  green) INACTIVE=blue ;;
  *) echo "Invalid $SHARED/active: $ACTIVE" >&2; exit 1 ;;
esac
echo "    commit ${SHA} (active=${ACTIVE}, target=${INACTIVE})"

echo "==> Extracting source"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BUILD_DIR="$BUILD_ROOT/${STAMP}-${SHORT_SHA}"
install -d -o flaia -g flaia -m 0755 "$BUILD_DIR"
git --git-dir="$SHARED/repo.git" archive "$SHA" | tar -x -C "$BUILD_DIR"
chown -R flaia:flaia "$BUILD_DIR"

echo "==> Installing dependencies"
cd "$BUILD_DIR/web"
runuser -u flaia -- env \
  HOME="$HOME" \
  npm_config_cache="$HOME/.npm" \
  npm ci --no-audit --no-fund --prefer-offline

echo "==> Building standalone output"
runuser -u flaia -- env \
  HOME="$HOME" \
  npm run build

STANDALONE="$BUILD_DIR/web/.next/standalone"
if [[ ! -d "$STANDALONE" ]]; then
  echo "Missing $STANDALONE; is output:'standalone' still in next.config.ts?" >&2
  exit 1
fi

mapfile -t SERVER_JS < <(find "$STANDALONE" -maxdepth 3 -type f -name server.js -print)
if (( ${#SERVER_JS[@]} != 1 )); then
  echo "Expected exactly one server.js under $STANDALONE, found ${#SERVER_JS[@]}." >&2
  printf '  %s\n' "${SERVER_JS[@]}" >&2
  exit 1
fi
SERVER_DIR="$(dirname "${SERVER_JS[0]}")"
SERVER_REL="${SERVER_DIR#"$STANDALONE"/}"

echo "==> Assembling release"
RELEASE_ID="${STAMP}-${SHORT_SHA}"
RELEASE_DIR="$RELEASES/$RELEASE_ID"
install -d -o flaia -g flaia -m 0755 "$RELEASE_DIR" "$RELEASE_DIR/app"
cp -a "$STANDALONE/." "$RELEASE_DIR/app/"

RELEASE_SERVER="$RELEASE_DIR/app/$SERVER_REL"
install -d -o flaia -g flaia -m 0755 "$RELEASE_SERVER/public" "$RELEASE_SERVER/.next/static"
cp -a "$BUILD_DIR/web/public/." "$RELEASE_SERVER/public/"
cp -a "$BUILD_DIR/web/.next/static/." "$RELEASE_SERVER/.next/static/"

# Never ship build-time .env copies; runtime values come from app.env.
find "$RELEASE_DIR/app" -maxdepth 3 -type f -name '.env*' -delete

# A fresh ISR cache for this colour. Build output already contains the initial
# prerendered pages; entries from an older build are deliberately not reused.
# Next 16 stores route/page data in .next/server/route-cache; .next/cache is
# kept for the remaining data/image cache. Both must survive restarts.
CACHE_ROOT="/var/lib/flaia/isr-cache/$INACTIVE"
rm -rf "$CACHE_ROOT"
install -d -o flaia -g flaia -m 0755 "$CACHE_ROOT/route-cache" "$CACHE_ROOT/cache"
if [[ -d "$RELEASE_SERVER/.next/server/route-cache" ]]; then
  cp -a "$RELEASE_SERVER/.next/server/route-cache/." "$CACHE_ROOT/route-cache/"
fi
rm -rf "$RELEASE_SERVER/.next/server/route-cache" "$RELEASE_SERVER/.next/cache"
ln -s "$CACHE_ROOT/route-cache" "$RELEASE_SERVER/.next/server/route-cache"
ln -s "$CACHE_ROOT/cache" "$RELEASE_SERVER/.next/cache"

printf '%s\n' "$RELEASE_ID" > "$RELEASE_SERVER/RELEASE"
printf 'release=%s\ncommit=%s\nref=%s\nbuilt=%s\n' \
  "$RELEASE_ID" "$SHA" "$DEPLOY_REF" "$(date -u +%FT%TZ)" > "$RELEASE_DIR/RELEASE"
chown -R flaia:flaia "$RELEASE_DIR"

echo "==> Starting flaia@${INACTIVE} from ${RELEASE_ID}"
ln -sfn "$RELEASE_SERVER" "$APP_ROOT/${INACTIVE}.new"
mv -Tf "$APP_ROOT/${INACTIVE}.new" "$APP_ROOT/$INACTIVE"
systemctl reset-failed "flaia@${INACTIVE}" >/dev/null 2>&1 || true
systemctl restart "flaia@${INACTIVE}"

case "$INACTIVE" in
  blue) PORT=3000 ;;
  green) PORT=3001 ;;
esac

echo "==> Waiting for http://127.0.0.1:${PORT}/api/health"
deadline=$((SECONDS + HEALTH_TIMEOUT))
until curl -fsS --max-time 5 "http://127.0.0.1:${PORT}/api/health" >/tmp/flaia-health.json; do
  if (( SECONDS >= deadline )); then
    echo "Health check failed after ${HEALTH_TIMEOUT}s; traffic stays on ${ACTIVE}." >&2
    journalctl -u "flaia@${INACTIVE}" -n 50 --no-pager || true
    exit 1
  fi
  sleep 2
done
cat /tmp/flaia-health.json
echo

echo "==> Switching Nginx upstream to ${INACTIVE}"
OLD_UPSTREAM="$(readlink -f /etc/nginx/flaia/upstream.conf)"
ln -sfn "/etc/nginx/flaia/upstream-${INACTIVE}.conf" /etc/nginx/flaia/upstream.conf.new
mv -Tf /etc/nginx/flaia/upstream.conf.new /etc/nginx/flaia/upstream.conf
if ! nginx -t; then
  echo "nginx -t failed; restoring ${OLD_UPSTREAM} and keeping ${ACTIVE} live." >&2
  ln -sfn "$OLD_UPSTREAM" /etc/nginx/flaia/upstream.conf
  nginx -t || true
  exit 1
fi
systemctl reload nginx

printf '%s\n' "$INACTIVE" > "$SHARED/active.tmp"
mv -Tf "$SHARED/active.tmp" "$SHARED/active"
systemctl enable "flaia@${INACTIVE}" >/dev/null 2>&1 || true
systemctl disable "flaia@${ACTIVE}" >/dev/null 2>&1 || true
echo "    active colour is now ${INACTIVE}; ${ACTIVE} is still running for rollback"

if [[ "${SKIP_EXTERNAL_CHECK:-0}" != "1" ]]; then
  echo "==> External check ${EXTERNAL_HEALTH_URL}"
  if curl -fsS --max-time 15 --noproxy '*' "$EXTERNAL_HEALTH_URL" >/dev/null; then
    echo "    external health OK"
  else
    echo "    WARNING: external health failed (DNS/Cloudflare not ready?). Origin is healthy." >&2
  fi
fi

echo "==> Pruning old releases (keeping ${KEEP_RELEASES} plus blue/green targets)"
mapfile -t OLD_RELEASES < <(
  find "$RELEASES" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' \
    | sort -nr \
    | tail -n "+$((KEEP_RELEASES + 1))" \
    | cut -d' ' -f2-
)
for old in "${OLD_RELEASES[@]:-}"; do
  [[ -z "$old" ]] && continue
  skip=0
  for colour in blue green; do
    target="$(readlink -f "$APP_ROOT/$colour" 2>/dev/null || true)"
    if [[ -n "$target" && "$target" == "$old"/* ]]; then
      skip=1
      break
    fi
  done
  if (( skip )); then
    echo "    keeping referenced release $old"
  else
    echo "    removing $old"
    rm -rf "$old"
  fi
done

rm -rf "$BUILD_DIR"
echo "==> [$(date -u +%FT%TZ)] Deployed ${RELEASE_ID} to ${INACTIVE}."
echo "    Rollback: sudo /srv/flaia/shared/rollback.sh"
