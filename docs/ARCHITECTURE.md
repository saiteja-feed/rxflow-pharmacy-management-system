# RxFlow Architecture

## System Overview

```mermaid
flowchart TB
    subgraph Client
        Browser[Browser - RxFlow UI]
    end

    subgraph AWS["AWS EC2 t3.micro"]
        Nginx[Nginx Reverse Proxy :80]
        FE[Frontend Container<br/>Nginx + Static HTML]
        BE[Backend Container<br/>NestJS :3000]
        PG[(PostgreSQL :5432)]
    end

    subgraph CICD["CI/CD Pipeline"]
        GH[GitHub Repository]
        Jenkins[Jenkins]
        DH[Docker Hub]
    end

    Browser --> Nginx
    Nginx -->|"/"| FE
    Nginx -->|"/api"| BE
    FE -->|"/api proxy"| BE
    BE --> PG

    GH --> Jenkins
    Jenkins -->|Build & Push| DH
    Jenkins -->|Deploy SSH| AWS
    DH -->|Pull Images| AWS
```

## Component Diagram

```mermaid
flowchart LR
    subgraph Frontend
        HTML[index.html<br/>Original Prototype UI]
        API[api.js Service Layer]
        APP[app.js Controllers]
        HTML --> APP --> API
    end

    subgraph Backend["NestJS Modules"]
        Auth[Auth - JWT]
        Users[Users]
        Meds[Medicines]
        Supp[Suppliers]
        Inv[Inventory Alerts]
        Rx[Prescriptions]
        Ord[Orders]
        Bill[Billing]
        Dash[Dashboard]
    end

    API -->|REST + JWT| Auth
    API --> Users & Meds & Supp & Inv & Rx & Ord & Bill & Dash
    Backend --> DB[(PostgreSQL)]
```

## Data Flow — Billing Example

```mermaid
sequenceDiagram
    participant P as Pharmacist UI
    participant B as Billing API
    participant O as Orders Service
    participant M as Medicines DB
    participant I as Inventory Alerts

    P->>B: POST /billing {items, paymentMode}
    B->>O: create order (transaction)
    O->>M: decrement stock per line item
    O->>I: sync alerts for each medicine
    O-->>P: order with subtotal, tax, total
```

## Security Model

- **Authentication**: JWT (bcrypt-hashed passwords)
- **Authorization**: Role-based guards on every route
  - `admin` — full access
  - `pharmacist` — prescriptions, billing, stock
  - `customer` — own orders/prescriptions, medicine browse

## Deployment Topology

```
GitHub → Jenkins → Docker Build → Docker Hub → EC2 Pull → docker compose up
                                                      ↓
                                              Nginx → Frontend → Backend → PostgreSQL
```
