# STAYFLOW Backend API (Prompt 1)

Base URL: `http://localhost:4000/api`. JSON requests and responses unless noted. Protected routes require `Authorization: Bearer <accessToken>`. Errors use `{ "error": string, "code": string }`; validation errors additionally include Zod `issues`. List responses use `{ data, pagination: { page, limit, total, pages } }`.

## Authentication
- `POST /auth/signup` — body: `{name,email,password,phone,cnic?}`; creates Guest account and profile; returns `{accessToken,refreshToken,user}`.
- `POST /auth/login` — body: `{email,password}`; returns token pair and safe user projection.
- `POST /auth/refresh` — body: `{refreshToken}`; rotates refresh token.
- `POST /auth/logout` — bearer required; revokes stored refresh token; returns 204.

## Inventory, pricing and availability
- `GET /room-categories` — authenticated; optional `search,page,limit`; paginated category data.
- `GET /rooms` — authenticated; optional `search,status,categoryId,page,limit`; paginated rooms.
- `GET /pricing-rules` — authenticated; list weekend, seasonal, extra-person and extra-bed pricing rules.
- `GET /availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&guests=2&categoryId=...` — free rooms matching capacity and category, excluding active booking overlaps and non-bookable room statuses.
- `PATCH /rooms/:id/housekeeping` — body `{status:"Ready"|"Cleaning"|"Maintenance"}`; housekeeping status change, audit logged.

## Guests
- `GET /guests` — paginated/searchable guest profiles.
- `POST /guests` — body `{name,email,phone,cnic?,country?,vip?,blacklisted?,notes?}`; duplicate phone/CNIC check.
- Guest signup creates both account and profile atomically. Document metadata is represented in the domain model; binary upload/storage provider is not part of this in-memory phase.

## Bookings and stays
- `GET /bookings` — optional `search,status,page,limit`.
- `POST /bookings` — body `{guestId,roomId? ,roomIds?,checkIn,checkOut,adults,children,source?,promoCode?,groupId?}`; returns booking with unique reference, calculated PKR total and initial status history. Multi-room booking supported through roomIds; group bookings can share groupId.
- `POST /bookings/group` — same body contract as booking creation; use roomIds and groupId for a multi-room group reservation.
- `PATCH /bookings/:id/status` — body `{status,note?}`; allowed transitions are Pending→Confirmed/Cancelled/No-show, Confirmed→Checked-in/Cancelled/No-show, Checked-in→Checked-out. Each change is timestamped and attributed to the authenticated user.
- `POST /bookings/:id/confirm` — transition to Confirmed.
- `POST /bookings/:id/check-in` — transition to Checked-in; all assigned rooms must be Ready.
- `POST /bookings/:id/check-out` — check-out, mark assigned rooms Cleaning, and create invoice snapshot.
- `POST /bookings/:id/extras` — body `{serviceId,quantity}`; checked-in stays only; updates booking totals and tax.
- `GET /bookings/:id/invoice` — returns invoice snapshot with subtotal, tax, discount, total, paid and balance.

## Payments and services
- `GET /payments` — paginated payment ledger.
- `POST /bookings/:id/payments` — body `{amount,type:"advance"|"partial"|"full"|"deposit",method:"cash"|"card"|"bank"|"jazzcash"|"easypaisa"}`; amount cannot exceed balance.
- `POST /bookings/:id/refunds` — body `{amount,method}`; refund ledger entry is negative and cannot exceed paid amount.
- `GET /services` — extra services and current prices.
- `GET /promos` — active and inactive promo definitions.

## Operations, settings and reports
- `GET /dashboard` — room status board, today's arrivals/departures, cleaning turnover, occupancy and outstanding balances.
- `GET /settings`, `PATCH /settings` — hotel currency, tax, check-in/out times, cancellation policy, pending expiry and early/late fee settings.
- `GET /reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` — bookings, revenue, ADR, RevPAR, occupancy, cancellations and no-shows.
- `GET /reports/export.csv?from=...&to=...` — CSV download.
- `GET /api/docs` — Swagger UI; `GET /health` — liveness probe outside /api.

## Domain rules and limitations in Prompt 1
Prices use category nightly base rate with seasonal override, then weekend override, plus configured extra-person/extra-bed amounts, discount, and tax. Active bookings cannot overlap for the same room. Booking references are generated server-side. Check-out sets rooms to Cleaning; only housekeeping can set them Ready. Unpaid Pending bookings are automatically cancelled by a one-minute cron job after configured expiry. All service writes use the repository transaction interface and append audit records where implemented.

The current adapter is intentionally in-memory: data resets when the Node process restarts and separate server instances do not share state. Replace `InMemoryHotelRepository` with the database adapter in Prompt 3. Payment methods, refunds, email/SMS delivery, document binary storage, and walk-in workflow require provider integrations / additional UI flows; the current payment ledger is not a payment gateway and never moves real money. Role permissions are enforced server-side at route middleware, but guest self-service scoping and fine-grained field-level policies need to be expanded before public production deployment.

## Additional CRUD and operations endpoints
- `POST/PATCH/DELETE /room-categories[/:id]` — Manager/Super Admin manage category records; category payload: `{name,description,baseRate,capacity,amenities}`.
- `POST/PATCH/DELETE /rooms[/:id]` — Manager/Super Admin manage rooms; payload: `{number,floor,categoryId,status,capacity,notes?}`; deleting a room with active bookings is rejected.
- `PATCH /guests/:id` — update profile, phone/CNIC (duplicate checks), VIP/blacklist flags, notes and document metadata.
- `POST/PATCH/DELETE /pricing-rules[/:id]` — manage rate rules with `{categoryId,kind,amount,startDate?,endDate?,dayOfWeek?,active}`.
- `POST/PATCH/DELETE /services[/:id]` — manage extra service records `{name,price,active}`.
- `POST/PATCH/DELETE /promos[/:id]` — manage promo code records `{code,percent?,amount?,validFrom,validTo,active}`.
- `PATCH /bookings/:id` — modify dates, room assignment, adults or children on Pending/Confirmed bookings only; availability and paid-total checks apply.
- `GET /bookings/:id/history` — immutable-style status history entries with actor and timestamp.
- `GET /invoices` — invoice snapshots.
- `GET /audit-logs?entity=booking&action=booking.created&limit=100` — Super Admin/Manager audit trail.
- `GET /notifications` — list queued notification records.
- `POST /notifications` — Super Admin/Manager queue `{recipient,channel,subject,message}`; it does not send externally.
- `POST /bookings/:id/check-in` — body `{earlyCheckIn?:boolean}`; optional configured early-arrival fee.
- `POST /bookings/:id/check-out` — body `{lateCheckout?:boolean}`; optional configured late-departure fee.
- `POST /bookings/:id/cancel` — cancellation status transition; configured notice window and cancellation percentage determine charge and automatic ledger refund.

The Swagger document is served at `/api/docs`; this API reference is the complete human-readable route contract for the current prompt.

## Guest self-service
- `GET /guest/bookings` — authenticated Guest role only; returns bookings belonging to the guest profile embedded in the signed access token.
- `POST /guest/bookings` — authenticated Guest role only; body: `{roomId? ,roomIds?,checkIn,checkOut,adults,children,source?,promoCode?}`; server derives guestId from JWT and ignores any client-supplied guest identity.
- `GET /availability/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD&guests=2&categoryId=...` — returns each date's available room inventory; range limited to 32 calendar dates.
