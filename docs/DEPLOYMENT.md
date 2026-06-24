# RxFlow Deployment Guide

Target: **AWS EC2 t3.micro** with Docker, Nginx, and PostgreSQL.

## Architecture

```
GitHub → Jenkins → Docker Hub → EC2 → Nginx → Frontend → Backend → PostgreSQL
```

## Local Development (Docker)

```bash
# Start all services
docker compose up --build

# Seed demo data (first time)
docker compose exec backend npm run seed

# Open app
open http://localhost:8080
```

Default accounts (password: `password123`):
- `admin@rxflow.in`
- `pharmacist@rxflow.in`
- `customer@rxflow.in`

## Manual Backend Development

```bash
npm install
cp .env.example .env
# Start PostgreSQL locally or via docker compose up postgres -d
npm run start:dev
npm run seed
```

Frontend (separate terminal):
```bash
# Serve frontend with any static server; API at localhost:3000
npx serve frontend -p 5500
# Update frontend/js/config.js API_BASE_URL to http://localhost:3000/api
```

## AWS EC2 Setup

### 1. Launch EC2 Instance

- AMI: Ubuntu 22.04 LTS
- Instance type: **t3.micro**
- Security group inbound:
  - SSH (22) — your IP
  - HTTP (80) — 0.0.0.0/0
  - HTTPS (443) — optional

### 2. Bootstrap the Server

```bash
ssh ubuntu@<EC2_PUBLIC_IP>
git clone https://github.com/YOUR_ORG/rxflow-backend.git /opt/rxflow
cd /opt/rxflow
chmod +x deploy/scripts/*.sh
./deploy/scripts/setup-ec2.sh
```

### 3. Configure Environment

```bash
cp deploy/.env.production.example .env
nano .env   # set DB_PASSWORD, JWT_SECRET, DOCKERHUB_USERNAME
```

### 4. Start Production Stack

```bash
docker login
docker compose -f deploy/docker-compose.prod.yml --env-file .env up -d
docker compose -f deploy/docker-compose.prod.yml exec backend npm run seed
```

### 5. Configure Nginx

```bash
sudo cp deploy/nginx/rxflow.conf /etc/nginx/sites-available/rxflow
sudo ln -sf /etc/nginx/sites-available/rxflow /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 6. TLS (Optional)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d rxflow.yourdomain.com
```

## Jenkins CI/CD

### Required Jenkins Credentials

| ID | Type | Purpose |
|----|------|---------|
| `dockerhub-credentials` | Username/Password | Push images |
| `ec2-ssh-key` | SSH Private Key | Deploy to EC2 |

### Environment Variables (Jenkins job)

- `DOCKERHUB_USERNAME`
- `EC2_USER` (e.g. `ubuntu`)
- `EC2_HOST` (EC2 public IP or DNS)

### Pipeline Stages

1. **Checkout** — clone repository
2. **Install** — `npm ci`
3. **Test** — unit tests
4. **Build** — `npm run build`
5. **Docker Build** — backend + frontend images
6. **Docker Push** — to Docker Hub (main branch only)
7. **Deploy** — SSH to EC2, run `deploy/scripts/deploy.sh`

## Updating Production

Push to `main` → Jenkins builds and deploys automatically.

Manual update:
```bash
ssh ubuntu@<EC2_IP>
cd /opt/rxflow && ./deploy/scripts/deploy.sh
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| 502 Bad Gateway | Check `docker compose ps`, ensure backend is healthy |
| Login fails | Re-run seed: `docker compose exec backend npm run seed` |
| CORS errors | Frontend should use `/api` proxy, not direct backend URL |
| DB connection refused | Wait for postgres healthcheck; verify `.env` credentials |
