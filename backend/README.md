# STAYFLOW Backend

This is a standalone Node.js + TypeScript + Express API for the existing React frontend.

## Setup
1. `cd backend`
2. `npm install`
3. Copy `.env.example` to `.env` and set unique JWT secrets.
4. `npm run dev` (API on port 4000)
5. Open `http://localhost:4000/api/docs` for Swagger UI and `http://localhost:4000/health` for health status.

## Commands
- `npm run build` — TypeScript compile.
- `npm test` — Vitest business-rule tests.
- `npm run seed` — initialize and verify the in-memory seed and demo admin hash.
- `npm start` — run compiled server.

Demo Super Admin login: `admin@stayflow.test` / `ChangeMe123!`. The server hashes this password with bcrypt during startup. Change it before any shared deployment. Guest signup is available at `POST /api/auth/signup`.

## Architecture
`routes → controllers → services → HotelRepository`. Services depend only on the repository interface. `InMemoryHotelRepository` is the current adapter and serializes state transactions; Prompt 3 should add a persistent adapter implementing `HotelRepository` and keep the service layer unchanged.

## Seed content
4 categories, 7 amenities, 40 rooms, 12 guest profiles, 8 confirmed bookings, 8 advance payments, pricing rules, extra services and a promo code. Currency is PKR.

## Security / deployment
Configure `FRONTEND_ORIGIN`, strong separate JWT secrets, TLS termination and production logging. In production set `SEED_DEMO=false` and provide `ADMIN_EMAIL` plus a unique `ADMIN_PASSWORD` (at least 12 characters); demo accounts and sample guest records are not loaded in that mode. The bundled adapter is process-local and loses all writes on restart; do not run multiple instances or use real guest data until the database adapter and backup strategy are added. Notifications are queued in the in-memory outbox only; no email/SMS provider is connected. Payment records are accounting simulations, not a payment gateway. File document fields store metadata only, not file bytes.
