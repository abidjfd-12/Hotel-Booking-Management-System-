# STAYFLOW Backend API — Prompt 1

Base URL: `http://localhost:4000/api`. All request bodies are JSON except CSV downloads. Protected endpoints require `Authorization: Bearer <accessToken>`. Dates are ISO calendar dates (`YYYY-MM-DD`); times are 24-hour `HH:mm`. Currency is PKR by default.

## Common response contracts

- **Success:** endpoint-specific JSON object, or `{ "data": [...], "pagination": { "page": 1, "limit": 20, "total": 40, "pages": 2 } }` for paginated lists.
- **Application error:** `{ "error": "Human-readable message", "code": "BAD_REQUEST|UNAUTHORIZED|FORBIDDEN|NOT_FOUND|CONFLICT|APP_ERROR" }`.
- **Validation error (Zod):** `{ "error": "Validation failed", "issues": [{ "code": "invalid_type", "path": ["field"], "message": "..." }] }`.
- **Common HTTP errors:** 400 invalid input/date; 401 missing, invalid or expired token; 403 role/ownership restriction; 404 missing resource; 409 business-rule conflict; 429 rate limit; 500 unexpected server error.
- **Auth abbreviations:** Public = no token; Bearer = valid access token. `Super Admin` and `Manager` have broad module access; `Receptionist` has front-desk permissions; `Accountant` has payment/invoice/report permissions; `Guest` is limited to self-service routes.

## Role and permission matrix

| Role | Allowed module access |
|---|---|
| Super Admin | All modules; only role allowed to create staff accounts |
| Manager | Hotel operations, inventory, guests, bookings, payments, invoices, reports, settings and audit/notification management |
| Receptionist | Room/amenity read, housekeeping, bookings, guest profiles, availability, check-in/out, extra services and dashboard; no payment or settings access |
| Accountant | Payments, refunds, receipts, invoices, reports and dashboard; no booking/guest mutation |
| Guest | Own profile, documents, bookings, payments, receipts and invoices only; guestId is derived from signed JWT claims |

Module middleware is applied after authentication. Role checks on guest self-service routes additionally enforce Guest role; the service layer checks record ownership for receipts and guest-specific data. Manager/Super Admin broad permissions do not bypass business-rule validation.

## Authentication

### POST /auth/signup
- **Auth / role:** Public; creates role `Guest`.
- **Path/query:** none.
- **Body:** `{ name: string (min 2), email: string, password: string (min 8), phone: string (min 7), cnic?: string }`.
- **201 response:** `{ accessToken: string, refreshToken: string, user: { id, name, email, role: "Guest" } }`. Guest profile and user are created in one repository transaction.
- **Errors:** 400 validation; 409 duplicate email/phone/CNIC.

### POST /auth/login
- **Auth / role:** Public; authenticates seeded administrator or guest/staff account.
- **Body:** `{ email: string, password: string (min 8) }`.
- **200 response:** same token pair and safe user projection as signup.
- **Errors:** 400 validation; 401 invalid credentials; 403 blacklisted guest account.

### POST /auth/refresh
- **Auth / role:** Public; refresh token required in body.
- **Body:** `{ refreshToken: string }`.
- **200 response:** new `{ accessToken, refreshToken, user }`; old refresh token is invalidated (rotation).
- **Errors:** 400 validation; 401 invalid, expired, replayed or revoked refresh token.

### POST /auth/logout
- **Auth / role:** Bearer; any authenticated role.
- **Body/query/path:** none.
- **204 response:** empty body; stored refresh token and the current access token are revoked in the running process. Access tokens also expire after the configured short TTL.
- **Errors:** 401 invalid access token.

### POST /staff
- **Auth / role:** Bearer; Super Admin only.
- **Body:** `{ name: string, email: string, password: string (min 12), role: "Manager" | "Receptionist" | "Accountant" }`. Guest and Super Admin roles cannot be assigned through this endpoint.
- **201 response:** `{ id, name, email, role }`; password is bcrypt-hashed and never returned.
- **Errors:** 400 validation; 401; 403; 409 duplicate email.

## Availability and inventory

### GET /availability
- **Auth / role:** Public.
- **Query:** `checkIn: YYYY-MM-DD` (required), `checkOut: YYYY-MM-DD` (required), `guests?: positive integer` (default 1), `categoryId?: string`.
- **200 response:** `{ data: RoomWithCategory[] }`; only Ready rooms with sufficient base capacity (or configured priced extra-person capacity) and no overlapping active reservation are returned.
- **Errors:** 400 invalid dates/range.

### GET /availability/calendar
- **Auth / role:** Public.
- **Query:** `from: YYYY-MM-DD`, `to: YYYY-MM-DD`, `guests?: positive integer` (default 1), `categoryId?: string`. Maximum 32 calendar dates.
- **200 response:** `{ data: [{ date: string, rooms: RoomWithCategory[] }] }`.
- **Errors:** 400 invalid dates or range greater than 32 days.

### GET /room-categories
- **Auth / role:** Public; returns the non-sensitive room catalogue used by guest discovery.
- **Query:** `search?: string`, `page?: integer`, `limit?: integer (1–100)`.
- **200 response:** paginated `RoomCategory[]`; category includes `id,name,description,baseRate,capacity,amenities:string[]`.

### GET /amenities
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`rooms:read`).
- **Query:** `search?: string`, `page?: integer`, `limit?: integer`.
- **200 response:** paginated `Amenity[]`; each record is `{ id, name, description?, active }`.

### POST /amenities
- **Auth / role:** Bearer; Super Admin or Manager.
- **Body:** `{ name: string (min 2), description?: string, active?: boolean }`.
- **201 response:** created `Amenity`.
- **Errors:** 400 validation; 401; 403; 409 duplicate amenity name.

### PATCH /amenities/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` amenity ID.
- **Body:** partial `{ name?, description?, active? }`.
- **200 response:** updated `Amenity`.
- **Errors:** 400; 401; 403; 404; 409 duplicate name.

### DELETE /amenities/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` amenity ID.
- **204 response:** empty body; amenity name is removed from room-category amenity lists.
- **Errors:** 401; 403; 404.

### POST /room-categories
- **Auth / role:** Bearer; Super Admin or Manager.
- **Body:** `{ name: string, description: string, baseRate: positive number, capacity: positive integer, amenities: string[] }`.
- **201 response:** created `RoomCategory`.
- **Errors:** 400 validation; 401; 403.

### PATCH /room-categories/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` category ID.
- **Body:** partial category schema.
- **200 response:** updated `RoomCategory`.
- **Errors:** 400; 401; 403; 404.

### DELETE /room-categories/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` category ID.
- **204 response:** empty body.
- **Errors:** 401; 403; 404; 409 category is assigned to rooms.

### GET /rooms
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`rooms:read`).
- **Query:** `search?: string`, `status?: Ready|Occupied|Cleaning|Maintenance|Blocked`, `categoryId?: string`, `page?: integer`, `limit?: integer`.
- **200 response:** paginated `Room[]`; each room has `id,number,floor,categoryId,status,capacity,notes?`.

### POST /rooms
- **Auth / role:** Bearer; Super Admin or Manager.
- **Body:** `{ number: string, floor: integer, categoryId: string, status?: "Ready"|"Cleaning"|"Maintenance"|"Blocked", capacity: positive integer, notes?: string }`.
- **201 response:** created `Room`.
- **Errors:** 400 unknown category/duplicate room number/invalid body; 401; 403.

### PATCH /rooms/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` room ID.
- **Body:** partial room schema; occupied rooms assigned to active bookings cannot have their category or status edited.
- **200 response:** updated `Room`.
- **Errors:** 400; 401; 403; 404; 409 duplicate room number.

### DELETE /rooms/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` room ID.
- **204 response:** empty body.
- **Errors:** 401; 403; 404; 409 room has active bookings.

### PATCH /rooms/:id/housekeeping
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`rooms:write`).
- **Path:** `id` room ID.
- **Body:** `{ status: "Ready" | "Cleaning" | "Maintenance" }`.
- **200 response:** updated `Room`; occupied rooms cannot be changed by housekeeping; checked-out rooms are set to Cleaning and can subsequently become Ready.
- **Errors:** 400; 401; 403; 404; 409 occupied room.

### GET /pricing-rules
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`rooms:read`).
- **Query:** `search?,page?,limit?`.
- **200 response:** paginated `PricingRule[]`; kind is `weekend|seasonal|extra-person|extra-bed`.

### POST /pricing-rules
- **Auth / role:** Bearer; Super Admin or Manager.
- **Body:** `{ categoryId: string, kind: "weekend"|"seasonal"|"extra-person"|"extra-bed", amount: positive number, startDate?: YYYY-MM-DD, endDate?: YYYY-MM-DD, dayOfWeek?: 0..6, active?: boolean }`. Weekend rules require dayOfWeek; seasonal rules require an ordered start/end date range.
- **201 response:** created `PricingRule`.
- **Errors:** 400 invalid rule/category; 401; 403.

### PATCH /pricing-rules/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` pricing rule ID.
- **Body:** partial pricing rule schema; resulting rule must remain valid.
- **200 response:** updated `PricingRule`.
- **Errors:** 400; 401; 403; 404.

### DELETE /pricing-rules/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` pricing rule ID.
- **204 response:** empty body.
- **Errors:** 401; 403; 404.

## Guest management and privacy

### GET /guests
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`guests:read`).
- **Query:** `search?,page?,limit?`.
- **200 response:** paginated `Guest[]`.

### POST /guests
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`guests:write`).
- **Body:** `{ name, email, phone, cnic?, country?, vip?, blacklisted?, notes?, documents?: string[] }`.
- **201 response:** created `Guest`.
- **Errors:** 400; 401; 403; 409 duplicate phone/CNIC.

### GET /guests/:id
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`guests:read`).
- **Path:** `id` guest profile ID.
- **200 response:** `Guest`.
- **Errors:** 401; 403; 404.

### PATCH /guests/:id
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`guests:write`).
- **Path:** `id` guest profile ID.
- **Body:** partial `{ name?, email?, phone?, cnic?, country?, vip?, blacklisted?, notes?, documents?: string[] }`.
- **200 response:** updated `Guest`.
- **Errors:** 400; 401; 403; 404; 409 duplicate phone/CNIC.

### DELETE /guests/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` guest profile ID.
- **204 response:** empty body; guest with active bookings cannot be deleted; linked guest login is detached and refresh token revoked.
- **Errors:** 401; 403; 404; 409 active bookings.

### POST /guests/:id/documents
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`guests:write`).
- **Path:** `id` guest profile ID.
- **Body:** `{ document: string (1–500 characters) }`; metadata/reference only, no binary file upload.
- **201 response:** updated `Guest` with document metadata.
- **Errors:** 400; 401; 403; 404.

### GET /guest/profile
- **Auth / role:** Bearer; Guest only.
- **Body/path/query:** none.
- **200 response:** the profile linked to the authenticated token's guestId.
- **Errors:** 401; 403 missing guest profile; 404.

### PATCH /guest/profile
- **Auth / role:** Bearer; Guest only.
- **Body:** partial `{ name?, phone?, cnic?, country? }`; guestId is always derived from JWT.
- **200 response:** own updated `Guest`.
- **Errors:** 400; 401; 403; 404; 409 duplicate phone/CNIC.

### POST /guest/documents
- **Auth / role:** Bearer; Guest only.
- **Body:** `{ document: string (1–500 characters) }`.
- **201 response:** own updated `Guest` with appended document metadata.
- **Errors:** 400; 401; 403; 404.

## Bookings and stay operations

### GET /bookings
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`bookings:read`).
- **Query:** `search?,status?,page?,limit?`.
- **200 response:** paginated `Booking[]`.

### POST /bookings
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`bookings:write`).
- **Body:** `{ guestId: string, roomId?: string, roomIds?: string[], checkIn: YYYY-MM-DD, checkOut: YYYY-MM-DD, adults?: positive integer, children?: non-negative integer, extraBeds?: non-negative integer, source?: string, promoCode?: string, groupId?: string }`. Supply roomId or a non-empty roomIds. One priced extra person per assigned room is allowed when an active extra-person rate exists.
- **201 response:** `Booking` with unique reference, pricing breakdown, balance and initial Pending history.
- **Errors:** 400 invalid dates/capacity/promo; 401; 403 blacklisted guest; 404 guest/room; 409 overlapping reservation or unavailable room.

### POST /bookings/group
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`bookings:write`).
- **Body:** same as POST /bookings; use roomIds for a multi-room group. A groupId is generated for a multi-room reservation if omitted. In Prompt 1, a group reservation is represented by one booking record assigned to multiple rooms, not separate child booking records.
- **201 response:** `Booking` with all assigned room IDs and groupId.
- **Errors:** same as POST /bookings.

### PATCH /bookings/:id
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`bookings:write`).
- **Path:** `id` booking ID.
- **Body:** partial `{ roomIds?: string[], checkIn?: YYYY-MM-DD, checkOut?: YYYY-MM-DD, adults?: positive integer, children?: non-negative integer, extraBeds?: non-negative integer }`.
- **200 response:** updated `Booking` with repriced dates/rooms.
- **Errors:** 400; 401; 403; 404; 409 only Pending/Confirmed bookings may be edited, overlaps or paid amount exceeds new total.

### PATCH /bookings/:id/status
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`bookings:write`).
- **Path:** `id` booking ID.
- **Body:** `{ status: "Confirmed" | "Cancelled" | "No-show", note?: string }`. Checked-in and Checked-out must use their dedicated operations.
- **200 response:** updated `Booking`; every transition records from/to, timestamp and actor.
- **Errors:** 400; 401; 403; 404; 409 invalid transition.

### POST /bookings/:id/confirm
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`bookings:write`).
- **Path:** `id` booking ID. **Body:** none.
- **200 response:** booking transitioned Pending → Confirmed.
- **Errors:** 401; 403; 404; 409 invalid transition.

### POST /bookings/:id/cancel
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`bookings:write`).
- **Path:** `id` booking ID. **Body:** optional `{ reason?: string }`.
- **200 response:** Cancelled booking with cancellationCharge; policy window/percentage determines charge and excess paid amount is refunded in the in-memory payment ledger.
- **Errors:** 401; 403; 404; 409 invalid transition.

### GET /bookings/:id/history
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`bookings:read`).
- **Path:** `id` booking ID.
- **200 response:** `{ data: [{ from: BookingStatus|null, to: BookingStatus, at: ISODateTime, by: userId, note?: string }] }`.
- **Errors:** 401; 403; 404.

### POST /bookings/:id/check-in
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`checkin:write`).
- **Path:** `id` booking ID.
- **Body:** `{ earlyCheckIn?: boolean }`.
- **200 response:** updated Checked-in booking; all assigned rooms become Occupied; optional configured early-check-in fee is applied atomically.
- **Errors:** 400; 401; 403; 404; 409 invalid transition or any assigned room is not Ready.

### POST /check-in/walk-in
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`checkin:write`).
- **Body:** `{ guestId: string, roomId: string, checkIn: YYYY-MM-DD, checkOut: YYYY-MM-DD, adults?: positive integer, children?: non-negative integer, extraBeds?: non-negative integer, earlyCheckIn?: boolean }`.
- **201 response:** new Checked-in `Booking`; Pending → Confirmed → Checked-in history is created and room becomes Occupied in one transaction.
- **Errors:** 400 invalid dates/capacity; 401; 403 blacklisted guest; 404 guest/room; 409 room unavailable.

### PATCH /bookings/:id/rooms
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`checkin:write`).
- **Path:** `id` checked-in booking ID.
- **Body:** `{ roomIds: string[] }`.
- **200 response:** booking with new room assignment; old rooms become Cleaning and destination rooms become Occupied; room-rate differences are applied to the booking total.
- **Errors:** 400 capacity/empty room list; 401; 403; 404; 409 booking not checked in, destination not Ready or overlapping.

### POST /bookings/:id/extras
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`checkin:write`).
- **Path:** `id` booking ID.
- **Body:** `{ serviceId: string, quantity: positive integer }`.
- **200 response:** updated booking; extra service record, subtotal, tax, total and balance are updated.
- **Errors:** 400; 401; 403; 404 service/booking; 409 stay is not Checked-in.

### POST /bookings/:id/check-out
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`checkout:write`).
- **Path:** `id` booking ID.
- **Body:** `{ lateCheckout?: boolean }`.
- **200 response:** invoice snapshot `{ id, bookingId, number, issuedAt, currency, subtotal, tax, discount, total, paid, balance }`; status changes to Checked-out and all assigned rooms become Cleaning atomically; optional late fee is applied.
- **Errors:** 400; 401; 403; 404; 409 invalid transition.

### GET /bookings/:id/invoice
- **Auth / role:** Bearer; Super Admin, Manager, Accountant (`invoices:read`).
- **Path:** `id` booking ID.
- **200 response:** existing invoice snapshot; invoice is not duplicated.
- **Errors:** 401; 403; 404; 409 invoice is issued at check-out.

## Payments, receipts, invoices and services

### GET /payments
- **Auth / role:** Bearer; Super Admin, Manager, Accountant (`payments:read`).
- **Query:** `search?,page?,limit?`.
- **200 response:** paginated `Payment[]`; refund entries have negative amount and refunded status.
- **Errors:** 401; 403.

### POST /bookings/:id/payments
- **Auth / role:** Bearer; Super Admin, Manager, Accountant (`payments:write`).
- **Path:** `id` booking ID.
- **Body:** `{ amount: positive number, type: "advance"|"partial"|"full"|"deposit", method: "cash"|"card"|"bank"|"jazzcash"|"easypaisa" }`. Full payment must equal outstanding balance; other payments cannot exceed balance.
- **201 response:** `{ payment: Payment, balance: number, paid: number }`.
- **Errors:** 400 invalid amount/full amount; 401; 403; 404; 409 amount exceeds balance.

### POST /bookings/:id/refunds
- **Auth / role:** Bearer; Super Admin, Manager, Accountant (`payments:write`).
- **Path:** `id` booking ID.
- **Body:** `{ amount: positive number, method: "cash"|"card"|"bank"|"jazzcash"|"easypaisa" }`.
- **201 response:** `{ payment: Payment, balance: number, paid: number }`; refund cannot exceed net amount paid; payment/refund collection is closed for Cancelled and No-show bookings.
- **Errors:** 400; 401; 403; 404; 409 refund exceeds amount paid.

### GET /payments/:id/receipt
- **Auth / role:** Bearer; Super Admin, Manager, Accountant (`payments:read`).
- **Path:** `id` payment ID.
- **200 response:** `{ receiptNumber, issuedAt, currency, payment, bookingReference, guest, balance }`.
- **Errors:** 401; 403; 404.

### GET /guest/payments
- **Auth / role:** Bearer; Guest only.
- **Body/path:** none.
- **200 response:** `{ data: Payment[] }` for bookings belonging to the authenticated guest profile only.
- **Errors:** 401; 403 missing profile.

### GET /guest/payments/:id/receipt
- **Auth / role:** Bearer; Guest only.
- **Path:** `id` payment ID.
- **200 response:** payment receipt for the authenticated guest's own booking.
- **Errors:** 401; 403 payment belongs to another guest; 404.

### GET /guest/invoices
- **Auth / role:** Bearer; Guest only.
- **200 response:** `{ data: Invoice[] }` belonging to the authenticated guest's bookings only.
- **Errors:** 401; 403 missing guest profile.

### GET /invoices
- **Auth / role:** Bearer; Super Admin, Manager, Accountant (`invoices:read`).
- **Query:** none.
- **200 response:** `{ data: Invoice[] }`.
- **Errors:** 401; 403.

### GET /services
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`services:read`).
- **Query:** `search?,page?,limit?`.
- **200 response:** paginated `ExtraService[]`.

### POST /services
- **Auth / role:** Bearer; Super Admin or Manager.
- **Body:** `{ name: string, price: positive number, active?: boolean }`.
- **201 response:** created `ExtraService`.
- **Errors:** 400; 401; 403.

### PATCH /services/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` service ID. **Body:** partial service schema.
- **200 response:** updated `ExtraService`.
- **Errors:** 400; 401; 403; 404.

### DELETE /services/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` service ID.
- **204 response:** empty body.
- **Errors:** 401; 403; 404; 409 service is used by booking extras.

### GET /promos
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`bookings:read`).
- **Query:** `search?,page?,limit?`.
- **200 response:** paginated `PromoCode[]` including server-managed `usedCount` and optional `usageLimit`.

### POST /promos
- **Auth / role:** Bearer; Super Admin or Manager.
- **Body:** `{ code: string, percent?: number (0–100), amount?: non-negative number, validFrom: YYYY-MM-DD, validTo: YYYY-MM-DD, active?: boolean, usageLimit?: positive integer }`. Exactly one positive discount type must be supplied; validity dates are inclusive. `usageLimit` is optional; when supplied, the promo is rejected after that many successful bookings. `usedCount` is server-managed and is never accepted from clients.
- **201 response:** created `PromoCode`.
- **Errors:** 400 invalid discount/date; 401; 403.

### PATCH /promos/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` promo ID. **Body:** partial `{ code?, percent?, amount?, validFrom?, validTo?, active?, usageLimit? }`; resulting promo must have one valid discount type. `usedCount` is server-managed.
- **200 response:** updated `PromoCode`.
- **Errors:** 400; 401; 403; 404.

### DELETE /promos/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` promo ID.
- **204 response:** empty body.
- **Errors:** 401; 403; 404.

## Dashboard, settings, reports, notifications and audit

### GET /dashboard
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist, Accountant (`dashboard:read`).
- **200 response:** `{ rooms: RoomWithCurrentBooking[], arrivals: Booking[], departures: Booking[], turnover: Room[], occupancy: { occupied, total, percent }, pendingPayments: [{ booking, balance }], activeBookings }`.
- **Errors:** 401; 403.

### GET /settings
- **Auth / role:** Bearer; Super Admin or Manager.
- **200 response:** `Settings { currency, taxRate, checkInTime, checkOutTime, cancellationHours, cancellationPercent, pendingTtlMinutes, earlyCheckInFee, lateCheckoutFee }`.
- **Errors:** 401; 403.

### PATCH /settings
- **Auth / role:** Bearer; Super Admin or Manager.
- **Body:** partial Settings; `currency` is three uppercase letters, `taxRate` 0–1, times HH:mm, cancellationPercent 0–100, non-negative cancellationHours/fees, positive pendingTtlMinutes.
- **200 response:** updated `Settings`.
- **Errors:** 400 validation; 401; 403.

### GET /reports/summary
- **Auth / role:** Bearer; Super Admin, Manager, Accountant (`reports:read`).
- **Query:** `from: YYYY-MM-DD`, `to: YYYY-MM-DD` (inclusive, from must not exceed to).
- **200 response:** `{ bookings, revenue, roomRevenue, adr, revpar, occupancy, roomNights, availableNights, cancellations, noShows, bookingSources: Record<string,number>, paymentMethods: Record<string,number>, paymentsByType: Record<string,number> }`. `revenue` is net payment-ledger cash flow in the selected payment-date window. `roomRevenue` excludes extras/discounts and is prorated over overlapping stay nights; ADR and RevPAR use roomRevenue.
- **Errors:** 400; 401; 403.

### GET /reports/export.csv
- **Auth / role:** Bearer; Super Admin, Manager, Accountant (`reports:read`).
- **Query:** `from: YYYY-MM-DD`, `to: YYYY-MM-DD`.
- **200 response:** attachment `stayflow-report.csv` with columns `reference,guest,status,checkIn,checkOut,total,paid,balance`.
- **Errors:** 400; 401; 403.

### GET /notifications
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist.
- **Query:** `search?: string`, `status?: queued|sent|failed`, `channel?: in-app|email|sms`, `limit?: 1–200`.
- **200 response:** `{ data: Notification[] }`; newest first.
- **Errors:** 401; 403.

### POST /notifications
- **Auth / role:** Bearer; Super Admin or Manager.
- **Body:** `{ recipient: string, channel: "in-app"|"email"|"sms", subject: string, message: string }`.
- **201 response:** queued `Notification`.
- **Errors:** 400; 401; 403.

### PATCH /notifications/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **Path:** `id` notification ID.
- **Body:** `{ status: "sent" | "failed" }`; only queued items can be marked complete.
- **200 response:** updated `Notification`.
- **Errors:** 400; 401; 403; 404; 409 notification is not queued. This changes queue state only; no email/SMS provider is connected.

### GET /audit-logs
- **Auth / role:** Bearer; Super Admin or Manager.
- **Query:** `entity?: string`, `action?: string`, `actorId?: string`, `search?: string`, `page?: integer`, `limit?: 1–200`.
- **200 response:** `{ data: AuditLog[], pagination }`; search matches action, entity, entityId, actorId and serialized details.
- **Errors:** 401; 403.

## Guest self-service bookings

### GET /guest/bookings
- **Auth / role:** Bearer; Guest only.
- **200 response:** `{ data: Booking[] }` for the guestId in the signed token only.
- **Errors:** 401; 403 missing guest profile.

### POST /guest/bookings
- **Auth / role:** Bearer; Guest only.
- **Body:** `{ roomId?: string, roomIds?: string[], checkIn: YYYY-MM-DD, checkOut: YYYY-MM-DD, adults?: positive integer, children?: non-negative integer, source?: string, promoCode?: string }`. The server derives guestId from the authenticated token; caller-supplied guestId is not accepted.
- **201 response:** created `Booking`.
- **Errors:** 400; 401; 403 blacklisted guest; 404 room/profile; 409 overlap/unavailable room.

### PATCH /guest/bookings/:id
- **Auth / role:** Bearer; Guest only; booking ownership is checked against the authenticated guest profile.
- **Body:** At least one of `checkIn`, `checkOut`, `adults`, or `children`; strict schema rejects room reassignment and unknown fields. Only Pending or Confirmed stays can be modified. The server rechecks availability, capacity and price.
- **200 response:** updated `Booking`.
- **Errors:** 400; 401; 403 booking belongs to another guest; 404; 409 dates/room conflict or booking is no longer modifiable.

### POST /guest/bookings/:id/cancel
- **Auth / role:** Bearer; Guest only; booking ownership is checked against the authenticated guest profile.
- **Body:** `{ reason: string }` (3–500 characters). Cancellation charges/refunds are calculated by the server policy; clients cannot supply a charge.
- **200 response:** cancelled `Booking` including the cancellation charge.
- **Errors:** 400; 401; 403 booking belongs to another guest; 404; 409 invalid status transition.

## Liveness and interactive API docs

### GET /health
- **Auth / role:** Public; outside the `/api` prefix.
- **200 response:** `{ status: "ok", service: "stayflow-backend" }`.

### GET /api/docs
- **Auth / role:** Public; Swagger UI for the OpenAPI document.
- **200 response:** Swagger UI HTML.

## Core business rules and implementation boundary

- Only Ready rooms can be newly booked; Pending, Confirmed and Checked-in reservations block overlapping dates using half-open stay intervals (`checkIn < other.checkOut && checkOut > other.checkIn`).
- Base nightly rate is overridden by an applicable seasonal rule, then weekend rule, then category base rate. Configured extra-person and extra-bed charges are calculated per night; taxable subtotal is reduced by discount before tax.
- A valid active promo must be within its inclusive validity dates, have exactly one supported discount type, and have remaining usage capacity. Its `usedCount` increments only when booking creation succeeds. Discount is capped at subtotal.
- Allowed status flow: Pending → Confirmed → Checked-in → Checked-out; Pending/Confirmed may also become Cancelled or No-show. Dedicated check-in/check-out operations apply room and invoice effects.
- Every booking status transition records actor and timestamp. Cancellation policy applies the configured charge and records any excess refund.
- A check-out creates one invoice snapshot; repeated invoice reads return that invoice. Payments/refunds update the paid/balance figures on existing invoices.
- Check-out changes rooms to Cleaning; housekeeping can later mark them Ready. Walk-in registration creates Pending → Confirmed → Checked-in history and occupies the selected room atomically.
- Unpaid Pending bookings are auto-cancelled by a one-minute scheduled job after the configured TTL. Seeded bookings are Confirmed and are not auto-cancelled.
- The seed dataset defaults to exactly 4 categories, 40 rooms, 12 guests, 8 bookings and 8 payments, with PKR currency. `SEED_DEMO=false` disables demo records and the demo administrator; in production, provide `ADMIN_EMAIL` and `ADMIN_PASSWORD` to bootstrap the first Super Admin. The standalone `npm run seed` command validates and reports the in-memory seed; the running API initializes its own in-memory state at startup. Demo admin is `admin@stayflow.test` / `ChangeMe123!`; change this before any shared environment.
- When `DATABASE_URL` is configured, the API uses `PostgresHotelRepository` with a PostgreSQL JSONB state row and row-locked transactions, so committed hotel records survive API restarts and concurrent API processes serialize writes. Production startup rejects a missing `DATABASE_URL`; local development may omit it and use the process-local memory adapter. Configure managed PostgreSQL backups and TLS. Document fields are metadata only; payment/refund entries are accounting records, not real gateway transactions; notifications are queued only. No payment gateway, email/SMS provider, or binary document storage is connected.

## Room date blocks

### GET /room-blocks
- **Auth / role:** Bearer; Super Admin, Manager, Receptionist (`rooms:read`).
- **Query:** `roomId?: string`, `from?: YYYY-MM-DD`, `to?: YYYY-MM-DD`.
- **200 response:** `{ data: RoomBlock[] }`.

### POST /room-blocks
- **Auth / role:** Bearer; Super Admin or Manager.
- **Body:** `{ roomId: string, startDate: YYYY-MM-DD, endDate: YYYY-MM-DD, reason: string }`.
- **201 response:** created room block.
- **Errors:** 400 invalid dates/reason; 401; 403; 404 room; 409 overlapping reservation or room block.

### DELETE /room-blocks/:id
- **Auth / role:** Bearer; Super Admin or Manager.
- **204 response:** room block removed.
- **Errors:** 401; 403; 404.
