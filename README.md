# RxFlow — Cloud-Native Pharmacy Management System

Full-stack conversion of the **RxFlow HTML prototype** into a production-ready application with NestJS, PostgreSQL, Docker, Jenkins CI/CD, and AWS EC2 deployment.

The original UI (styling, layout, dashboards, charts, forms, tables, role-based screens) is **preserved unchanged** — mock data has been replaced with live API integration.

## Quick Start

```bash
docker compose up --build
docker compose exec backend npm run seed
```

Open **http://localhost:8080** and sign in:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@rxflow.in | password123 |
| Pharmacist | pharmacist@rxflow.in | password123 |
| Customer | customer@rxflow.in | password123 |

## Project Structure

```
rxflow-backend/
├── frontend/                 # Original prototype + API integration
│   ├── index.html            # Preserved UI (login added)
│   ├── js/
│   │   ├── config.js         # Runtime config
│   │   ├── api.js            # API service layer
│   │   └── app.js            # UI controllers (was inline script)
│   ├── Dockerfile
│   └── nginx.conf
├── src/                      # NestJS backend
│   ├── auth/                 # JWT authentication
│   ├── users/                # User management
│   ├── medicines/            # Medicine catalog + stock
│   ├── suppliers/            # Supplier management
│   ├── inventory/            # inventory_alerts table
│   ├── prescriptions/        # Prescription workflow
│   ├── orders/               # Orders + transactions
│   ├── billing/              # Invoice generation
│   ├── dashboard/            # Analytics endpoints
│   └── seed/                 # Demo data seeder
├── deploy/                   # AWS production configs
│   ├── docker-compose.prod.yml
│   ├── nginx/rxflow.conf
│   └── scripts/
├── docs/
│   ├── UI-API-MAPPING.md     # Screen → API → DB mapping
│   ├── API.md                # API reference
│   ├── ARCHITECTURE.md       # Mermaid diagrams
│   ├── DEPLOYMENT.md         # AWS deployment guide
│   └── INTERVIEW-GUIDE.md    # Interview talking points
├── docker-compose.yml        # Local dev (frontend + backend + postgres)
├── Jenkinsfile               # CI/CD pipeline
└── Dockerfile                # Backend image
```

## Features by Role

### Admin
- Overview Dashboard (stats, revenue chart, category chart)
- Medicine Management (CRUD)
- Inventory Management (reorder alerts)
- Supplier Management
- Sales Dashboard (transactions, top sellers)
- User Management

### Pharmacist
- Overview (pending queue)
- Prescription Processing (Pending → Verified → Dispensed)
- Billing (cart, invoice, stock decrement)
- Medicine Search
- Stock Updates

### Customer
- Dashboard (orders, prescriptions)
- Medicine Availability
- Order History
- Prescription Upload

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Original HTML/CSS/JS + Fetch API |
| Backend | NestJS, TypeScript, TypeORM |
| Database | PostgreSQL |
| Auth | JWT + bcrypt + RBAC |
| Containers | Docker, Docker Compose |
| CI/CD | Jenkins → Docker Hub |
| Cloud | AWS EC2 t3.micro + Nginx |

## Documentation

- [UI → API → DB Mapping](docs/UI-API-MAPPING.md)
- [API Reference](docs/API.md)
- [Architecture Diagrams](docs/ARCHITECTURE.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Interview Guide](docs/INTERVIEW-GUIDE.md)

## Development

```bash
npm install
cp .env.example .env
npm run start:dev          # Backend on :3000
npm run seed               # Seed PostgreSQL
npm test                   # Unit tests
```

## Deployment Pipeline

```
GitHub → Jenkins → Docker Build → Docker Hub → AWS EC2 → Nginx → RxFlow
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full AWS setup instructions.
