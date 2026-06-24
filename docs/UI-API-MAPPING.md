# RxFlow UI → API → Database Mapping

Maps every screen in `rxflow-prototype.html` to backend endpoints and PostgreSQL tables.

## Admin Features

| UI Screen | UI Elements / Actions | API Endpoint(s) | Database Tables |
|-----------|----------------------|-----------------|-----------------|
| **Overview Dashboard** | Stats tickets, alert banner, revenue chart, category chart | `GET /api/dashboard/admin` | `medicines`, `suppliers`, `orders`, `inventory_alerts` |
| **Medicine Management** | List, search, add, delete | `GET /api/medicines?search=`, `POST /api/medicines`, `DELETE /api/medicines/:id` | `medicines`, `suppliers` |
| **Inventory Management** | Stock table, reorder suggestions, alert banner | `GET /api/medicines`, `GET /api/medicines/inventory/alerts`, `GET /api/inventory/alerts` | `medicines`, `inventory_alerts` |
| **Supplier Management** | List, add, delete | `GET /api/suppliers`, `POST /api/suppliers`, `DELETE /api/suppliers/:id` | `suppliers`, `medicines` |
| **Sales Dashboard** | Revenue chart, top sellers, transactions table | `GET /api/dashboard/sales`, `GET /api/orders` | `orders`, `order_items`, `medicines` |
| **User Management** | List, add, delete | `GET /api/users`, `POST /api/users`, `DELETE /api/users/:id` | `users` |

## Pharmacist Features

| UI Screen | UI Elements / Actions | API Endpoint(s) | Database Tables |
|-----------|----------------------|-----------------|-----------------|
| **Overview** | Stats, pending prescriptions queue | `GET /api/dashboard/pharmacist`, `GET /api/prescriptions` | `prescriptions`, `orders`, `medicines` |
| **Prescription Processing** | List, advance status (Pending→Verified→Dispensed) | `GET /api/prescriptions`, `PATCH /api/prescriptions/:id/status` | `prescriptions`, `users` |
| **Billing** | Search medicines, cart, generate invoice | `GET /api/medicines?search=`, `POST /api/orders` (billing) | `orders`, `order_items`, `medicines` |
| **Medicine Search** | Search table | `GET /api/medicines?search=` | `medicines` |
| **Stock Updates** | Adjust stock (+/-) | `PATCH /api/medicines/:id/stock` | `medicines`, `inventory_alerts` |

## Customer Features

| UI Screen | UI Elements / Actions | API Endpoint(s) | Database Tables |
|-----------|----------------------|-----------------|-----------------|
| **Dashboard** | Stats, recent orders | `GET /api/dashboard/customer`, `GET /api/orders` | `orders`, `prescriptions`, `users` |
| **Medicine Availability** | Search grid cards | `GET /api/medicines?search=` | `medicines` |
| **Order History** | Orders table | `GET /api/orders` | `orders`, `order_items` |
| **Prescription Upload** | File upload, note, uploads list | `POST /api/prescriptions`, `GET /api/prescriptions` | `prescriptions`, `users` |

## Authentication (all roles)

| UI Element | API Endpoint | Database Tables |
|------------|--------------|-----------------|
| Login screen | `POST /api/auth/login` | `users` |

## Database Schema Summary

| Table | Key Columns | Used By |
|-------|-------------|---------|
| `users` | id, name, email, passwordHash, role, status | Auth, User Management, Orders, Prescriptions |
| `medicines` | id, name, category, batch, expiryDate, price, stock, reorderLevel, supplierId | All medicine/inventory screens |
| `suppliers` | id, name, contact, email, status | Supplier Management, Medicine catalog |
| `prescriptions` | id, customerId, doctorName, items, fileUrl, status | Prescription Processing, Upload |
| `orders` | id, customerId, subtotal, tax, total, status, paymentMode | Billing, Sales, Order History |
| `order_items` | id, orderId, medicineId, quantity, unitPrice | Billing line items |
| `inventory_alerts` | id, medicineId, status, suggestedReorder, acknowledged | Inventory Monitoring |

## Mock Data → API Replacement

| Prototype Variable | Replaced By |
|--------------------|-------------|
| `medicines[]` | `GET /api/medicines` |
| `suppliers[]` | `GET /api/suppliers` |
| `users[]` | `GET /api/users` |
| `prescriptions[]` | `GET /api/prescriptions` |
| `orders[]` | `GET /api/orders` |
| `uploads[]` | `GET /api/prescriptions` (customer's own) |
| `transactions[]` | `GET /api/orders` (admin/pharmacist view) |
