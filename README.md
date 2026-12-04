# STAYFLOW

Hotel booking and operations management application.

## Project structure

- `src/` React + TypeScript frontend.
- `src/components/layout/AdminShell.tsx` Admin navigation shell. Desktop uses the animated horizontal navigation header. Mobile uses the animated sidebar drawer.
- `src/pages/GuestPages.tsx` Public guest website and its responsive navigation. Desktop uses the horizontal header. Android and other mobile widths use the animated navigation drawer.
- `src/services/` API client, authentication and query hooks.
- `src/store/` Shared client-side UI state.
- `backend/` Express + TypeScript API, booking services, authentication, repository adapters and tests.
- `e2e/` Playwright browser workflow tests.
- `.github/workflows/` CI and deployment build workflows.

## Technology

Frontend: React 18, TypeScript, Vite, Tailwind CSS, React Router, Zustand, TanStack Query and Framer Motion.

Backend: Node.js, Express, TypeScript, PostgreSQL, JWT, Zod and Vitest.

## Requirements

- Node.js 20 or newer.
- npm.
- PostgreSQL for persistent backend use. The backend can use its in-memory repository for local development when `DATABASE_URL` is not configured.

## Run the frontend

```bash
npm install
cp .env.example .env
npm run dev
```

Frontend environment:

```env
VITE_API_BASE_URL=http://localhost:4000/api
```

The frontend runs on the Vite development server, normally at `http://localhost:5173`.

## Run the backend

In a second terminal:

```bash
cd backend
npm install
cp .env.example .env
```

Set the required backend values in `backend/.env`. Use unique JWT secrets and configure `DATABASE_URL` when persistent storage is required.

Then run:

```bash
npm run dev
```

The API normally runs at `http://localhost:4000`. API documentation is available at `http://localhost:4000/api/docs`, and the health endpoint is `http://localhost:4000/health`.

## Quality checks

Frontend:

```bash
npm run typecheck
npm run build
```

Backend:

```bash
cd backend
npm test
npm run build
```

End-to-end browser tests:

```bash
npx playwright install chromium
npm run test:e2e
```

## Main application routes

| Route | Description |
| --- | --- |
| `/` | Public hotel home page |
| `/rooms` | Room discovery and availability |
| `/rooms/:categoryId` | Room category details |
| `/reserve/:roomId` | Reservation flow |
| `/guest/account` | Guest account and sign-in |
| `/guest/stays` | Guest stay management |
| `/guest/find` | Booking lookup |
| `/admin/login` | Staff sign-in |
| `/admin` | Hotel operations dashboard |
| `/admin/reservations` | Reservation management |
| `/admin/availability` | Availability calendar |
| `/admin/checkin` | Check-in and check-out |
| `/admin/rooms` | Room inventory |
| `/admin/guests` | Guest management |
| `/admin/payments` | Payment records |
| `/admin/reports` | Reports |
| `/admin/workflows` | Advanced hotel workflows |
| `/admin/settings` | Hotel settings |

## Navigation behavior

- Desktop Admin and Guest navigation use animated horizontal headers with an animated active-tab indicator.
- Mobile navigation uses the slide-in sidebar drawer with backdrop, close button, Escape handling and focus management.
- Navigation is responsive and does not expose a demo-only shortcut for bypassing staff authentication.

## Backend and production notes

The backend includes JWT authentication, role and permission middleware, request validation, hotel booking workflows, Swagger documentation, in-memory and PostgreSQL repository adapters, and automated tests.

Before production use, configure PostgreSQL, strong unique JWT secrets, the correct frontend origin, TLS, logging, backups and production seed settings. Review the backend security and deployment guidance in [backend/README.md](backend/README.md).

Payment and notification provider integrations must be configured separately. Do not treat simulated or locally stored frontend state as a production payment, identity-verification or shared-data system.
