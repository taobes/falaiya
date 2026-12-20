#!/usr/bin/env bash
# Started by systemd as flaia@blue / flaia@green. The only per-colour
# differences are the port, the release symlink and the ISR cache directory.
set -euo pipefail

color="${1:?usage: run-instance.sh blue|green}"
case "$color" in
  blue) port=3000 ;;
  green) port=3001 ;;
  *) echo "unknown colour: $color" >&2; exit 64 ;;
esac

release_file="/srv/flaia/${color}/RELEASE"
release="unknown"
if [[ -r "$release_file" ]]; then
  release="$(<"$release_file")"
fi

cache_dir="/var/lib/flaia/isr-cache/${color}"
mkdir -p "$cache_dir"

export PORT="$port"
# Bind to localhost, not 127.0.0.1. Next's standalone server builds internal
# rewrite URLs with the hostname "localhost"; binding to 127.0.0.1 makes those
# rewrites cross-host and causes middleware to re-enter on /en/* (301 loop).
# --dns-result-order=ipv4first keeps the listener on 127.0.0.1 for Nginx.
export HOSTNAME="localhost"
export FLAIA_COLOR="$color"
export FLAIA_RELEASE="$release"
export FLAIA_CACHE_DIR="$cache_dir"

# Next.js requires the ISR cache to live inside the standalone server's
# .next/cache path. The deploy script creates this symlink.
exec /usr/bin/node --dns-result-order=ipv4first server.js
