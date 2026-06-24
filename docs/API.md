# RxFlow API Documentation

Base URL: `http://localhost:8080/api` (Docker) or `http://localhost:3000/api` (backend only)

All endpoints except login require `Authorization: Bearer <token>`.

## Authentication

### POST /auth/login
**Public** — Returns JWT and user profile.

```json
// Request
{ "email": "admin@rxflow.in", "password": "password123" }

// Response
{
  "accessToken": "eyJ...",
  "user": { "id": "uuid", "name": "S. Reddy", "email": "admin@rxflow.in", "role": "admin" }
}
```

## Medicines

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| GET | /medicines?search= | All | List medicines |
| GET | /medicines/inventory/alerts | Admin, Pharmacist | Low/critical stock alerts |
| GET | /medicines/:id | All | Single medicine |
| POST | /medicines | Admin | Create medicine |
| PATCH | /medicines/:id | Admin | Update medicine |
| PATCH | /medicines/:id/stock | Admin, Pharmacist | Adjust stock `{ "delta": 50 }` |
| DELETE | /medicines/:id | Admin | Delete medicine |

## Suppliers

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| GET | /suppliers | All | List suppliers |
| POST | /suppliers | Admin | Create supplier |
| PATCH | /suppliers/:id | Admin | Update supplier |
| DELETE | /suppliers/:id | Admin | Delete supplier |

## Users

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| GET | /users | Admin | List users |
| POST | /users | Admin | Create user |
| PATCH | /users/:id | Admin | Update user |
| DELETE | /users/:id | Admin | Delete user |

## Prescriptions

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| GET | /prescriptions | All | List (customers see own only) |
| POST | /prescriptions | Customer | Upload prescription |
| PATCH | /prescriptions/:id/status | Pharmacist, Admin | Update status |

Status flow: `Pending` → `Verified` → `Dispensed`

## Orders & Billing

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| GET | /orders | All | List orders |
| POST | /orders | Pharmacist, Customer, Admin | Create order |
| POST | /billing | Pharmacist, Admin | Generate invoice (same as POST /orders) |

```json
// POST /billing
{
  "items": [{ "medicineId": "uuid", "quantity": 2 }],
  "paymentMode": "Cash",
  "customerId": "uuid"  // optional for walk-in
}
```

## Dashboard Analytics

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| GET | /dashboard/admin | Admin | Overview stats, charts data |
| GET | /dashboard/pharmacist | Pharmacist | Queue stats |
| GET | /dashboard/customer | Customer | Account summary |
| GET | /dashboard/sales | Admin | Sales dashboard data |

## Inventory Alerts

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| GET | /inventory/alerts | Admin, Pharmacist | Persisted alert records |
| PATCH | /inventory/alerts/:id/acknowledge | Admin | Mark alert acknowledged |

## Database Tables

- `users` — authentication and RBAC
- `medicines` — catalog with stock levels
- `suppliers` — vendor directory
- `prescriptions` — customer uploads and workflow
- `orders` — billing transactions
- `order_items` — line items with price snapshots
- `inventory_alerts` — persisted low-stock alerts
