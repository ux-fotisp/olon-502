#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Olon 502 — Mode B Always-Free Ubuntu VPS Provisioner & Deployer ($0/mo)
# Tested target: Ubuntu 22.04 / 24.04 LTS (Oracle Always Free ARM/AMD, Fly/VPS)
# Usage:
#   cd wordpress && cp .env.prod.example .env.prod && nano .env.prod
#   sudo bash ./scripts/vps-provision.sh
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORDPRESS_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="$WORDPRESS_DIR/.env.prod"

if [ ! -f "$ENV_FILE" ]; then
  echo "ERROR: Missing $ENV_FILE"
  echo "Run: cp $WORDPRESS_DIR/.env.prod.example $ENV_FILE && edit domain + secrets first."
  exit 1
fi

if grep -q "REPLACE_WITH_" "$ENV_FILE"; then
  echo "ERROR: $ENV_FILE still contains REPLACE_WITH_ placeholder secrets."
  exit 1
fi

echo "==> [Mode B VPS] Checking Docker & Compose installation..."
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi

if ! docker compose version >/dev/null 2>&1; then
  apt-get update -y
  apt-get install -y docker-compose-plugin
fi

echo "==> [Mode B VPS] Ensuring swapfile on low-memory Always-Free instances..."
TOTAL_MEM_MB="$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)"
if [ "$TOTAL_MEM_MB" -le 2048 ] && [ ! -f /swapfile ] && [ "$(swapon --show | wc -l)" -eq 0 ]; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "    Created 2 GB swapfile."
fi

if command -v ufw >/dev/null 2>&1; then
  echo "==> [Mode B VPS] Configuring UFW firewall (SSH 22, HTTP 80, HTTPS 443)..."
  ufw allow 22/tcp >/dev/null || true
  ufw allow 80/tcp >/dev/null || true
  ufw allow 443/tcp >/dev/null || true
  ufw --force enable >/dev/null || true
fi

echo "==> [Mode B VPS] Booting WordPress + MariaDB + Caddy TLS stack..."
cd "$WORDPRESS_DIR"
docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file "$ENV_FILE" up -d

echo "==> [Mode B VPS] Waiting for wp-setup bootstrap..."
for _ in $(seq 1 40); do
  STATUS="$(docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file "$ENV_FILE" ps -a --format '{{.Service}}:{{.State}}' | grep '^wp-setup:' || true)"
  if echo "$STATUS" | grep -q 'exited'; then
    break
  fi
  sleep 3
done

DOMAIN="$(grep -E '^CMS_DOMAIN=' "$ENV_FILE" | cut -d= -f2- | tr -d '"' | tr -d "'")"
echo ""
echo "==> [Mode B VPS] Deployment complete!"
echo "    WP Admin: https://${DOMAIN}/wp-admin"
echo "    GraphQL:  https://${DOMAIN}/graphql"
