#!/usr/bin/env bash
# One-time EC2 bootstrap for RxFlow (Ubuntu 22.04 / Amazon Linux 2023)
set -euo pipefail

echo "==> Installing Docker..."
if command -v apt-get &>/dev/null; then
  sudo apt-get update -y
  sudo apt-get install -y docker.io docker-compose-plugin nginx
  sudo systemctl enable docker nginx
  sudo usermod -aG docker "$USER" || true
elif command -v yum &>/dev/null; then
  sudo yum update -y
  sudo yum install -y docker nginx
  sudo systemctl enable docker nginx
  sudo usermod -aG docker "$USER" || true
fi

echo "==> Creating app directory..."
sudo mkdir -p /opt/rxflow/deploy/scripts
sudo chown -R "$USER":"$USER" /opt/rxflow

echo "==> Installing Nginx site config..."
sudo cp /opt/rxflow/deploy/nginx/rxflow.conf /etc/nginx/sites-available/rxflow.conf 2>/dev/null \
  || sudo cp /opt/rxflow/deploy/nginx/rxflow.conf /etc/nginx/conf.d/rxflow.conf
sudo nginx -t && sudo systemctl reload nginx

echo "==> Setup complete."
echo "    1. Copy deploy/.env.production.example to /opt/rxflow/.env and edit secrets"
echo "    2. Run: docker compose -f deploy/docker-compose.prod.yml --env-file .env up -d"
echo "    3. Seed: docker compose exec backend node dist/seed/seed.js (or npm run seed)"
