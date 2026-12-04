# STAYFLOW Backend

Standalone Node.js, Express and TypeScript API for the STAYFLOW hotel booking application.

## Requirements

- Node.js 20 or newer.
- npm.
- PostgreSQL for persistent storage. The in-memory repository is available for local development only.

## Local setup

```bash
cd backend
npm install
cp .env.example .env
```

Set unique JWT secrets in `.env`. Configure `DATABASE_URL` to use PostgreSQL. Without it, the API uses the in-memory adapter and data is reset when the process restarts.

Start the development server:

```bash
npm run dev
```

The API normally runs at `http://localhost:4000`.

- Swagger documentation: `http://localhost:4000/api/docs`
- Health check: `http://localhost:4000/health`

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the API with automatic reload |
| `npm run build` | Compile TypeScript |
| `npm start` | Start the compiled API |
| `npm test` | Run Vitest tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run seed` | Validate the bundled seed data |

## Architecture

The API follows this flow:

`routes → controllers → services → HotelRepository`

Services depend on the repository interface. `PostgresHotelRepository` stores hotel state in PostgreSQL JSONB and serializes transactions with row-level locking. The table is initialized automatically. `InMemoryHotelRepository` is intended for local development and automated tests.

## Seed data

The development seed contains room categories, amenities, rooms, guest profiles, bookings, payments, pricing rules, extra services and a promo code. The default development administrator is:

- Email: `admin@stayflow.test`
- Password: `ChangeMe123!`

These credentials are for local development and CI only. Never use them in a shared or production environment.

## Production configuration

Before deployment:

1. Configure a persistent PostgreSQL database and automated backups.
2. Set `SEED_DEMO=false`.
3. Provide a unique `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` of at least 12 characters.
4. Generate separate, strong `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values.
5. Set the correct `FRONTEND_ORIGIN`.
6. Use HTTPS, production logging and monitored database connectivity.

With `SEED_DEMO=false`, sample users, guests, rooms and bookings are not loaded. The in-memory adapter is not suitable for real hotel data. Notification messages are stored in an in-memory outbox and are not delivered by an email or SMS provider. Payment records are accounting records, not a payment gateway. Guest document fields store metadata only, not uploaded file contents.
