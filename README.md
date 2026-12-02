# STAYFLOW — Hotel Booking Management System

Phase 1, Phase 2 and Phase 3 frontend source. This project is a frontend-only React application using realistic demo data. Operational demo changes persist in the current browser's local storage; no backend, external payment processor, email provider, or shared database is connected.

## Stack

- React 18 + TypeScript 5 + Vite 5
- Tailwind CSS 3
- React Router 6
- Zustand 5 for shared state
- Framer Motion
- lucide-react
- date-fns
- Recharts

## Run

```bash
npm install
npm run dev
```

Type checking and production build:

```bash
npm run typecheck
npm run build
```

Demo admin login:

- Email: `admin@stayflow.test`
- Password: `stayflow123`

## Main routes

| Route | Purpose |
|---|---|
| `/` | Guest landing page, date/guest search and room discovery |
| `/rooms` | Live date-aware room availability and category filters |
| `/rooms/:categoryId` | Room category details and gallery |
| `/reserve/:roomId` | Guest reservation stepper, pricing, promo and simulated payment |
| `/guest/account` | Mock guest sign-in / demo profile creation |\n| `/guest/stays` | Guest stay lookup, details, cancellation, date changes and balance payment |
| `/guest/find` | Booking reference + email/phone lookup |
| `/admin/login` | Mock staff login |
| `/admin` | Hotel Operations Canvas |
| `/admin/availability` | Day / week / month room calendar |
| `/admin/reservations` | Reservation list and five-step booking wizard |
| `/admin/checkin` | Arrivals, ID verification, walk-in, upgrade, charges and checkout folio |
| `/admin/rooms` | Room inventory and housekeeping status |
| `/admin/guests` | Guest directory and profile drawer |
| `/admin/payments` | Collections, balances, payment ledger and receipt print |
| `/admin/reports` | Recharts summaries, source mix, CSV and print |
| `/admin/workflows` | Group bookings, cancellations, refunds, category/room pricing and guest records |
| `/admin/settings` | Hotel configuration, minimum stay, roles and notifications |

## Frontend entities

### RoomCategory

`id`, `name`, `description`, `baseRate`, `capacity`, `amenities`, `image`

### Room

`id`, `number`, `floor`, `categoryId`, `status`, `rate`, `capacity`, `notes`, `blockedUntil`, `weekendRate`, `seasonalRate`, `seasonStart`, `seasonEnd`

### Guest

`id`, `name`, `email`, `phone`, `country`, `vip`, `blacklisted`, `notes`, `avatar`, `idDocumentName`

### Booking

`id`, `reference`, `guestId`, `roomId`, `checkIn`, `checkOut`, `adults`, `children`, `status`, `total`, `paid`, `source`, `createdAt`, `specialRequests`, `groupId`, `cancellationReason`, `cancellationCharge`, `statusHistory`

### Payment

`id`, `bookingId`, `amount`, `method`, `status`, `date`, `reference`, `relatedPaymentId`

Refund ledger rows use a negative amount and `status: refunded`, so net collections are calculated correctly.

### RoomBlock

`id`, `roomId`, `startDate`, `endDate` (exclusive), `reason`

### HotelSettings

`hotelName`, `taxRate`, `checkInTime`, `checkOutTime`, `cancellationPolicy`, `notificationsEnabled`

## Data relationships

- A room belongs to one room category.
- A booking belongs to one guest and optionally one room.
- A group booking shares one `groupId` across multiple booking rows.
- Payments and refunds belong to a booking.
- A room block belongs to one room and reserves an exclusive date range.
- Booking status history is embedded in each booking record.

## Service and state architecture

- `src/data/mockData.ts`: seed categories, rooms, guests, bookings and payments.
- `src/services/hotelService.ts`: booking rules, overlap checks, status transitions and date-aware nightly rates.
- `src/store/useHotelStore.ts`: shared Zustand state and business actions.
- `src/pages/`: route-level screens.
- `src/components/`: shared UI, admin shell, room canvas and room drawer.

The Zustand store hydrates from browser local storage and saves operational changes on this device. It does not synchronize between devices or replace a server database. The ID document picker creates a local preview only; it does not upload a file.

## Important business rules implemented

- Check-out must be later than check-in.
- Configured minimum stay is enforced when creating or moving reservations.
- A room cannot have overlapping active reservations.
- Room blocks cannot overlap active reservations or other room blocks.
- Room capacity is checked before assignment.
- Only valid booking status transitions are accepted.
- Check-in requires a room assignment and a ready room.
- Check-out moves the room to Cleaning.
- Payment collection cannot exceed the current balance.
- Refunds cannot exceed the booking's paid balance or the original transaction's remaining refundable amount.
- Balance is always `total - paid`.
- The `WELCOME10` promo code applies a 10% discount in the reservation wizard; configured tax is applied after discount.
- Seasonal rates take precedence over weekend rates; weekend rates take precedence over the standard rate.

## Mock-only limitations

- Authentication is a demo credential check, not secure production authentication.
- Role permissions hide navigation and guard frontend routes only. They are not a security boundary.
- Payments, refunds, and invoice/receipt printing are simulations; no funds are moved.
- Auto-cancellation runs only when an administrator presses the simulation button; it is not a background scheduler.
- Guest ID documents are previewed locally and are not persisted or uploaded.
- Operational demo state persists in this browser's local storage only; clearing browser storage removes it, and it is not shared across devices.
- Email, SMS, WhatsApp, and OTA integrations are not connected.

## Backend API (Prompt 1)

A standalone Express + TypeScript backend now lives in [`/backend`](./backend/README.md). It includes JWT authentication, role/permission middleware, Zod request validation, Swagger UI, a repository-backed in-memory adapter, hotel booking workflows, seed data, tests and the full [API reference](./backend/API.md). Start it with `cd backend && npm install`, copy `.env.example` to `.env`, then run `npm run dev`. The API docs are served at `http://localhost:4000/api/docs`.

The current adapter is process-local memory and resets on server restart. It is not yet a persistent production database; Prompt 3 is reserved for the database adapter. Payment and notification providers are not connected.

## Phase 3 — Guest experience

- Guest landing page with hotel photography, date search, guest count and room discovery.
- Room category details with image gallery, amenities and room inventory.
- Date-aware availability checks against active reservations and room blocks.
- Reservation steps: stay dates/guest count, guest contact details, payment choice and confirmation voucher.
- Promo code `WELCOME10` applies a 10% discount before configured tax.
- Payment options: Pay at hotel, Card, JazzCash, Easypaisa and Bank transfer. Online payment is a local simulation; the test toggle can simulate a failed payment without charging money.
- Guest area finds stays using the exact email + phone used for booking; individual booking lookup uses reference + email or phone.
- Guest self-service includes mock sign-in/profile creation, booking detail, date change request (validated against availability), cancellation/refund estimate, online pre-check-in marker and simulated balance payment.
- Confirmation displays a printable voucher and an email/SMS/WhatsApp message preview.
- Guest bookings use the same Zustand store as the admin Operations Canvas and therefore appear immediately in admin screens during the current browser session.

### Phase 3 mock-only limitations

- No real identity verification, user password authentication, email/SMS/WhatsApp delivery, payment gateway or document upload is connected.
- Guest lookup is a demonstration identity check using booking contact details, not secure account authentication.
- Guest operational data persists in this browser's local storage across reloads, but is not shared across devices or stored in a server database.
- Room photography uses remote Unsplash image URLs and requires an internet connection; local fallback photography is included as alternate remote URLs.


## Data persistence and production-readiness notice

Operational changes are saved in this browser's local storage so they survive a refresh on the same browser/device. This is not a shared database and provides no multi-device synchronization or backup. The demo admin login remains a hard-coded frontend credential and guest access still matches contact details; neither is secure authentication. Role checks remain client-side only. Payment, refund, and notification actions remain simulations and do not move money or deliver messages. Do not use this frontend demo to store real guest identity documents or operate a live hotel without a backend, server-side authorization, secure authentication, and payment/email integrations.
