#!/usr/bin/env bash
# Pull latest images and restart RxFlow on EC2
set -euo pipefail

cd /opt/rxflow
source .env

echo "==> Pulling images..."
docker pull "${DOCKERHUB_USERNAME}/rxflow-backend:${BACKEND_TAG:-latest}"
docker pull "${DOCKERHUB_USERNAME}/rxflow-frontend:${FRONTEND_TAG:-latest}"

echo "==> Restarting services..."
docker compose -f deploy/docker-compose.prod.yml --env-file .env up -d --remove-orphans

echo "==> Pruning old images..."
docker image prune -f

echo "==> Deploy complete."
docker compose -f deploy/docker-compose.prod.yml ps
