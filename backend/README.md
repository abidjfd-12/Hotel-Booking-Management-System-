# STAYFLOW Backend

This is a standalone Node.js + TypeScript + Express API for the existing React frontend.

## Setup
1. `cd backend`
2. `npm install`
3. Copy `.env.example` to `.env` and set unique JWT secrets.
4. Set `DATABASE_URL` to a PostgreSQL connection string for persistent storage (required in production). Local development may omit it and use the in-memory adapter.\n5. `npm run dev` (API on port 4000)
5. Open `http://localhost:4000/api/docs` for Swagger UI and `http://localhost:4000/health` for health status.

## Commands
- `npm run build` — TypeScript compile.
- `npm test` — Vitest business-rule tests.
- `npm run seed` — validate the bundled seed and demo admin hash.
- `npm start` — run compiled server.

Demo Super Admin login: `admin@stayflow.test` / `ChangeMe123!`. The server hashes this password with bcrypt during startup. Change it before any shared deployment. Guest signup is available at `POST /api/auth/signup`.

## Architecture
`routes → controllers → services → HotelRepository`. Services depend only on the repository interface. `PostgresHotelRepository` stores the complete hotel state in a PostgreSQL JSONB row and serializes cross-process transactions with `SELECT ... FOR UPDATE`. The table is initialized automatically. `InMemoryHotelRepository` remains available only for local development when `DATABASE_URL` is omitted.

## Seed content
4 categories, 7 amenities, 40 rooms, 12 guest profiles, 8 confirmed bookings, 8 advance payments, pricing rules, extra services and a promo code. Currency is PKR.

## Security / deployment
Configure `FRONTEND_ORIGIN`, strong separate JWT secrets, TLS termination and production logging. In production set `SEED_DEMO=false` and provide `ADMIN_EMAIL` plus a unique `ADMIN_PASSWORD` (at least 12 characters); demo accounts and sample guest records are not loaded in that mode. Production requires `DATABASE_URL`; the PostgreSQL adapter persists committed changes across restarts and serializes writes across API instances. Configure automated PostgreSQL backups and TLS. The local in-memory adapter is not suitable for real guest data. Notifications are queued in the in-memory outbox only; no email/SMS provider is connected. Payment records are accounting simulations, not a payment gateway. File document fields store metadata only, not file bytes.
