# SmartAttend – QR-Based Employee Attendance Automation System

Production-oriented full-stack Employee Attendance Management System built with **Angular 14**, **NestJS 8 (Node.js 14 compatible)**, **TypeORM 0.2.45**, and **MySQL**.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete system architecture diagram, ER diagram, QR security sequence, and dependency compatibility matrix.

## Tech Stack (Strict Compatibility)

- **Frontend:** Angular 14 (`^14.2.0`), TypeScript `~4.7.2`, Angular Material `^14.2.0`, Bootstrap `^5.2.3`, RxJS `~7.5.0`, Chart.js `^3.9.1`, `html5-qrcode`, Angular Service Worker (PWA)
- **Backend:** Node.js 14.x (`@nestjs/*@^8.4.7`), TypeORM `^0.2.45`, MySQL (`mysql2`), Passport-JWT, `bcryptjs`, `class-validator`, `class-transformer`, `qrcode`, `exceljs`, `pdfkit`, `@nestjs/throttler`, Swagger

## Demo Accounts (after seeding)

All seeded accounts use password: `Password@123`

| Role | Employee ID | Email |
|------|-------------|-------|
| **ADMIN** | `ADM001` | `admin@smartattend.com` |
| **HR** | `HR001` | `hr@smartattend.com` |
| **EMPLOYEE** | `EMP1001` | `arjun@smartattend.com` |
| **EMPLOYEE** | `EMP1002` | `sneha@smartattend.com` |

## Setup Instructions

### 1. Database (MySQL)

```sql
CREATE DATABASE smart_attend CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend (NestJS 8 + Node.js 14)

```bash
cd smart-attend/backend
cp .env.example .env
# Update DB_HOST, DB_USERNAME, DB_PASSWORD, and JWT/QR secrets in .env

npm install
npm run migration:run
npm run seed
npm run start:dev
```

- API Base URL: `http://localhost:3000/api/v1`
- Swagger API Docs: `http://localhost:3000/api/docs`

### 3. Run Unit Tests

```bash
cd smart-attend/backend
npm test
```

### 4. Frontend (Angular 14 + PWA)

```bash
cd smart-attend/frontend
npm install
npm start
```

- App URL: `http://localhost:4200`
- Production PWA Build: `npm run build` (outputs to `dist/smart-attend-frontend`)

## Key Security Features

- **JWT Auth + Refresh Token Rotation** (hashed refresh tokens stored in DB)
- **Strict RBAC & Permissions Guards** (`@Roles`, `@Permissions`)
- **Signed, Time-Limited QR Tokens** (`HMAC-SHA256` + SHA-256 hash stored in DB, replay-safe, optional rotation)
- **Transactional IN/OUT Engine** (`pessimistic_write` row lock prevents concurrent double-scans)
- **Duplicate Scan Cooldown** (configurable `qr_scan_cooldown_seconds`)
- **Employee Identity Isolation** (attendance always binds to JWT `user.id`, never a frontend-sent employee ID)
- **Optional Geofencing** (Haversine distance verification against office QR coordinates)
- **Global Rate Limiting** (`@nestjs/throttler`), Helmet security headers, strict DTO validation, and Audit Logging
- **No `synchronize: true` in production** (uses TypeORM migrations)
