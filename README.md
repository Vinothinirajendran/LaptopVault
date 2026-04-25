# LaptopVault v2 — Smart Laptop Showroom Inventory System

Full-stack MERN app with dark glassmorphism UI and complete showroom management features.

## Features
- **Inventory** — Add/edit/delete laptops, stock alerts, search & filters
- **Sales** — Multi-item sales, coupon codes, GST auto-calc, auto invoice
- **Customer CRM** — Profiles, purchase history, loyalty points, tier system
- **Suppliers** — Supplier database with brand mapping and ratings
- **Purchase Orders** — Create POs, receive stock (auto-updates inventory)
- **Discounts** — Coupon engine with percentage/flat, usage limits, expiry
- **Notifications** — Real-time stock alerts, sale alerts, PO confirmations
- **Reports** — Sales, inventory, customer reports with CSV export
- **Auth** — JWT login/register, role-based access (admin/manager/staff)

## Quick Start

### 1. Server
```bash
cd server
cp .env.example .env      # Edit MONGO_URI and JWT_SECRET
npm install
npm run dev               # Runs on http://localhost:5000
```

### 2. Client
```bash
cd client
npm install
npm start                 # Runs on http://localhost:3000
```

### 3. First Login
Go to http://localhost:3000 → Register → Choose role: **admin**

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register |
| POST | /api/auth/login | Login |
| GET/POST/PUT/DELETE | /api/laptops | Laptop CRUD |
| GET/POST | /api/sales | Sales |
| GET/POST/PUT/DELETE | /api/customers | Customer CRUD |
| GET/POST/PUT/DELETE | /api/suppliers | Supplier CRUD |
| GET/POST | /api/purchase-orders | Purchase Orders |
| PATCH | /api/purchase-orders/:id/receive | Receive & update stock |
| GET/POST/PUT/DELETE | /api/discounts | Coupon management |
| POST | /api/discounts/validate | Validate coupon at checkout |
| GET | /api/notifications | Get alerts |
| POST | /api/notifications/check-stock | Trigger stock scan |
| GET | /api/reports/sales?format=csv | Export sales CSV |
| GET | /api/reports/inventory?format=csv | Export inventory CSV |
| GET | /api/reports/customers?format=csv | Export customer CSV |
| GET | /api/analytics/dashboard | Dashboard data |

## Tech Stack
- **Backend**: Node.js, Express, MongoDB, Mongoose, JWT, bcrypt
- **Frontend**: React 18, React Query, React Router v6, Recharts
- **Design**: Dark glassmorphism, DM Sans + Instrument Serif + JetBrains Mono
