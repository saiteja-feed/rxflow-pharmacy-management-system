# RxFlow Interview Explanation Guide

Use this guide to explain the project in technical interviews.

## Elevator Pitch (30 seconds)

> RxFlow is a cloud-native pharmacy management system. I took an existing HTML prototype with Admin, Pharmacist, and Customer dashboards and converted it into a production full-stack app — NestJS backend, PostgreSQL, JWT auth, Docker, Jenkins CI/CD, deployed on AWS EC2. The original UI is preserved exactly; all mock data was replaced with real API calls.

## Key Technical Decisions

### Why preserve the prototype UI?
The prototype was the approved design. Rather than rebuilding in React, I integrated an API service layer (`api.js`) that maps backend responses to the UI's existing data shapes. This minimized risk and kept the demo-ready interface intact.

### Why NestJS + TypeORM?
- **Modular architecture** maps 1:1 to business domains (Medicines, Prescriptions, Billing)
- **Guards and decorators** provide clean RBAC (`@Roles(Role.ADMIN)`)
- **TypeORM transactions** ensure billing never half-saves (stock decrement + order creation are atomic)

### Why JWT over sessions?
Stateless auth scales horizontally on EC2/containers. Each microservice-style module validates tokens via a global `JwtAuthGuard`.

### Inventory monitoring approach
Rule-based alerts (not ML yet): when `stock <= reorderLevel`, an `inventory_alerts` row is created with a suggested reorder quantity of `2 × reorderLevel − currentStock`. This mirrors the prototype's business logic and is persisted for audit.

## Architecture Talking Points

1. **Three-tier**: Nginx → NestJS API → PostgreSQL
2. **Containerized**: Separate Docker images for frontend (Nginx static) and backend (Node)
3. **CI/CD**: Jenkins pipeline builds, tests, pushes to Docker Hub, deploys via SSH
4. **RBAC**: Three roles with route-level enforcement, not just UI hiding

## Demo Flow for Interviewers

1. **Login as Admin** → show overview dashboard with live stats from PostgreSQL
2. **Medicine Management** → add a medicine, show it appears in inventory
3. **Login as Pharmacist** → process a prescription (Pending → Verified)
4. **Billing** → add items to cart, generate bill (stock decrements in DB)
5. **Login as Customer** → check medicine availability, view order history

## Common Interview Questions

**Q: How do you handle concurrent stock updates?**
A: Order creation runs inside a TypeORM transaction. Stock is read and decremented within the same transaction, preventing overselling.

**Q: How is the frontend connected without a framework?**
A: A thin API service layer (`RxFlowAPI` class) wraps fetch calls. Helper functions map API shapes to what the prototype's render functions expect. JWT is stored in localStorage.

**Q: What would you add next?**
A: S3 for prescription file uploads, Redis for session caching, TypeORM migrations for production schema management, and demand-forecasting for inventory alerts.

**Q: Why t3.micro?**
A: Cost-effective for demos and MVPs. The stack is lightweight (static frontend, single NestJS instance, PostgreSQL). Can scale vertically or add a load balancer later.

**Q: How do you secure production?**
A: Strong JWT secret, bcrypt passwords, RBAC guards, Nginx reverse proxy (backend not exposed directly), environment variables for secrets, HTTPS via Let's Encrypt.

## Metrics to Mention

- **7 database tables** with proper relations
- **8 NestJS modules** (Auth, Users, Medicines, Suppliers, Inventory, Prescriptions, Orders, Billing, Dashboard)
- **17+ API endpoints** with role-based access
- **Full Docker Compose** for local and production
- **7-stage Jenkins pipeline**

## Files to Reference in Discussion

| Topic | File |
|-------|------|
| RBAC | `src/common/guards/roles.guard.ts` |
| Billing transaction | `src/orders/orders.service.ts` |
| Inventory rules | `src/inventory/inventory.service.ts` |
| Frontend API layer | `frontend/js/api.js` |
| UI mapping doc | `docs/UI-API-MAPPING.md` |
| Deployment | `deploy/docker-compose.prod.yml` |
