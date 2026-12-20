#!/usr/bin/env bash
# One-time bootstrap for an Ubuntu 24.04 VPS (Alibaba Cloud / Tencent Cloud,
# Hong Kong or Singapore). Run as root from a checkout of this repository:
#
#   sudo deploy/vps/scripts/install-server.sh
#
# It installs packages, creates the flaia service user, directories, systemd
# units, Nginx site/snippets and file-rotation config. It does not deploy an
# application build; run /srv/flaia/shared/deploy.sh afterwards.
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "install-server.sh must run as root" >&2
  exit 1
fi

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
deploy_dir="$(cd "${script_dir}/.." && pwd)"

echo "==> Installing packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y --no-install-recommends \
  ca-certificates curl git gnupg jq logrotate nginx openssl rsync ufw

# Next.js 16 requires Node.js >= 20.9; the site is validated on Node 22.
node_major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if (( node_major < 22 )); then
  echo "==> Installing Node.js 22 from NodeSource"
  curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/nodesource_setup.sh
  bash /tmp/nodesource_setup.sh
  apt-get install -y --no-install-recommends nodejs
fi
node -v
npm -v

# Optional brotli module. If the distribution does not package it, the site
# still works with gzip; README documents how to add the nginx.org module.
brotli_available=0
if apt-cache show libnginx-mod-brotli >/dev/null 2>&1; then
  apt-get install -y --no-install-recommends libnginx-mod-brotli && brotli_available=1
elif nginx -V 2>&1 | grep -qi brotli || compgen -G "/etc/nginx/modules-enabled/*brotli*" >/dev/null; then
  brotli_available=1
fi

echo "==> Creating service user and directories"
if ! id -u flaia >/dev/null 2>&1; then
  useradd --system --create-home --home-dir /var/lib/flaia --shell /bin/bash flaia
fi

install -d -o flaia -g flaia -m 0755 /srv/flaia/releases /srv/flaia/shared /srv/flaia/build
install -d -o flaia -g flaia -m 0755 /var/lib/flaia/isr-cache/blue /var/lib/flaia/isr-cache/green
install -d -o flaia -g flaia -m 0755 /var/lib/flaia/.npm /var/lib/flaia/.ssh
install -d -m 0755 /var/log/flaia /etc/nginx/flaia /etc/ssl/flaia /usr/local/lib/flaia
if [[ ! -f /srv/flaia/shared/active ]]; then
  printf 'blue\n' > /srv/flaia/shared/active
  chown flaia:flaia /srv/flaia/shared/active
fi

echo "==> Installing runtime wrapper and health probe"
install -m 0755 "${script_dir}/run-instance.sh" /usr/local/lib/flaia/run-instance.sh
install -m 0755 "${script_dir}/healthcheck.sh" /usr/local/bin/flaia-health

echo "==> Installing systemd units"
install -m 0644 "${deploy_dir}/systemd/flaia@.service" /etc/systemd/system/flaia@.service
install -m 0644 "${deploy_dir}/systemd/flaia-health.service" /etc/systemd/system/flaia-health.service
install -m 0644 "${deploy_dir}/systemd/flaia-health.timer" /etc/systemd/system/flaia-health.timer
install -d -m 0755 /etc/systemd/journald.conf.d
install -m 0644 "${deploy_dir}/systemd/journald-flaia.conf" /etc/systemd/journald.conf.d/flaia.conf
install -m 0644 "${deploy_dir}/systemd/logrotate-flaia-deploy.conf" /etc/logrotate.d/flaia-deploy
systemctl daemon-reload
systemctl enable --now flaia-health.timer

echo "==> Installing environment file"
if [[ ! -f /srv/flaia/shared/app.env ]]; then
  install -m 0640 -o root -g flaia "${deploy_dir}/env/app.env.example" /srv/flaia/shared/app.env
  echo "    Created /srv/flaia/shared/app.env — fill in RESEND_API_KEY and secrets."
else
  echo "    Keeping existing /srv/flaia/shared/app.env"
fi

echo "==> Installing Nginx configuration"
install -m 0644 "${deploy_dir}/nginx/flaiafood.conf" /etc/nginx/conf.d/flaiafood.conf
install -m 0644 "${deploy_dir}/nginx/real-ip.conf" /etc/nginx/flaia/real-ip.conf
install -m 0644 "${deploy_dir}/nginx/security-headers.conf" /etc/nginx/flaia/security-headers.conf
install -m 0644 "${deploy_dir}/nginx/tls.conf" /etc/nginx/flaia/tls.conf
install -m 0644 "${deploy_dir}/nginx/upstream-blue.conf" /etc/nginx/flaia/upstream-blue.conf
install -m 0644 "${deploy_dir}/nginx/upstream-green.conf" /etc/nginx/flaia/upstream-green.conf
install -m 0644 "${deploy_dir}/nginx/logrotate-flaia.conf" /etc/logrotate.d/flaia-nginx

if (( brotli_available )); then
  install -m 0644 "${deploy_dir}/nginx/brotli.conf" /etc/nginx/flaia/brotli.conf
else
  cat > /etc/nginx/flaia/brotli.conf <<'EOF'
# Brotli module is not installed; gzip is active in flaiafood.conf.
# Install libnginx-mod-brotli (or the nginx.org brotli module), restore the
# real brotli.conf, then: nginx -t && systemctl reload nginx
EOF
fi

ln -sfn /etc/nginx/flaia/upstream-blue.conf /etc/nginx/flaia/upstream.conf
if [[ -L /etc/nginx/sites-enabled/default || -f /etc/nginx/sites-enabled/default ]]; then
  rm -f /etc/nginx/sites-enabled/default
fi

echo "==> TLS certificate"
if [[ ! -f /etc/ssl/flaia/origin.pem || ! -f /etc/ssl/flaia/origin.key ]]; then
  echo "    No Cloudflare Origin Certificate found; generating a 30-day"
  echo "    self-signed placeholder so nginx -t can run."
  openssl req -x509 -nodes -newkey rsa:2048 -days 30 \
    -subj "/CN=origin.flaiafood.local" \
    -keyout /etc/ssl/flaia/origin.key \
    -out /etc/ssl/flaia/origin.pem >/dev/null 2>&1
  chmod 0600 /etc/ssl/flaia/origin.key
  chmod 0644 /etc/ssl/flaia/origin.pem
  echo "    REPLACE with the Cloudflare Origin Certificate before going live:"
  echo "      /etc/ssl/flaia/origin.pem and /etc/ssl/flaia/origin.key"
fi

echo "==> Validating configuration"
nginx -t
systemctl enable nginx >/dev/null 2>&1 || true

cat <<'EOF'

Bootstrap complete. Remaining steps:
  1. Put the Cloudflare Origin Certificate in /etc/ssl/flaia/ and run nginx -t.
  2. Edit /srv/flaia/shared/app.env (Resend key, Sanity tokens, secrets).
  3. Add a read-only GitHub deploy key for the flaia user, then:
       sudo -u flaia git clone --bare git@github.com:taobes/falaiya.git /srv/flaia/shared/repo.git
  4. Install the deploy/rollback scripts:
       sudo install -m 0755 deploy/vps/scripts/deploy.sh /srv/flaia/shared/deploy.sh
       sudo install -m 0755 deploy/vps/scripts/rollback.sh /srv/flaia/shared/rollback.sh
  5. Run the first deploy:
       sudo /srv/flaia/shared/deploy.sh
  6. Restrict the cloud security group / ufw to Cloudflare ranges (see README).
EOF
