# HomeMaade Backend — API Documentation

All endpoints return consistent JSON:
- **Success:** `{ "ok": true, "message"?: string, "data"?: object, "meta"?: object }`
- **Error:** `{ "ok": false, "error": string, "fields"?: { [field]: string } }`

## Authentication & CSRF

- Sessions use signed `HttpOnly`, `SameSite=Lax` cookies (`homemaade_session`).
- All **authenticated state-changing requests** (`POST`, `PUT`, `PATCH`, `DELETE`) require the `X-CSRFToken` header matching the session token returned by `/api/auth/login`, `/api/auth/register`, `/api/auth/me`, or `/api/auth/csrf-token`.
- Public endpoints `/api/auth/register` and `/api/auth/login` do not require a prior CSRF token.

---

## 1. Health & Auth

### `GET /api/health`
- **Auth:** Public
- **Response `200`:** `{ "ok": true, "data": { "status": "healthy", "service": "HomeMaade API" } }`

### `GET /api/auth/csrf-token`
- **Auth:** Public
- **Response `200`:** `{ "ok": true, "data": { "csrf_token": "<token>" } }`

### `POST /api/auth/register`
- **Auth:** Public (always creates role `customer`)
- **Request JSON:**
  ```json
  {
    "name": "Divya Krishnan",
    "email": "divya.krishnan@example.com",
    "phone": "+91 98450 22148",
    "address": "Flat 302, Adyar, Chennai 600020",
    "password": "Password123"
  }
  ```
- **Response `201`:** `{ "ok": true, "message": "Account created successfully.", "data": { "user": { ... }, "csrf_token": "..." } }`
- **Errors:** `400` validation errors, `409` duplicate email

### `POST /api/auth/login`
- **Auth:** Public
- **Request JSON:** `{ "email": "...", "password": "...", "remember": true }`
- **Response `200`:** `{ "ok": true, "message": "Signed in successfully.", "data": { "user": { ... }, "csrf_token": "..." } }`
- **Errors:** `400` missing credentials, `401` invalid email/password

### `POST /api/auth/logout`
- **Auth:** Authenticated + `X-CSRFToken`
- **Response `200`:** `{ "ok": true, "message": "Signed out successfully." }`

### `GET /api/auth/me`
- **Auth:** Authenticated
- **Response `200`:** `{ "ok": true, "data": { "user": { ... }, "csrf_token": "..." } }`
- **Errors:** `401` not authenticated

---

## 2. Services

### `GET /api/services`
- **Auth:** Public (inactive services hidden unless caller is admin with `?include_inactive=1`)
- **Query Params:** `category` (`cleaning`, `cooking`, `childcare`, `elderly`), `q` (search), `sort` (`price_asc`, `price_desc`, `name_asc`), `include_inactive` (admin only)
- **Response `200`:** `{ "ok": true, "data": { "services": [ ... ] }, "meta": { "count": 13 } }`

### `GET /api/services/<id>`
- **Auth:** Public (inactive services return `404` for non-admins)
- **Response `200`:** `{ "ok": true, "data": { "service": { ... } } }`

### `POST /api/admin/services`
- **Auth:** Admin + `X-CSRFToken`
- **Request JSON:**
  ```json
  {
    "service_name": "Balcony Cleaning",
    "category": "cleaning",
    "description": "Sweeping and wiping balcony tiles and railings.",
    "base_price": 350.0,
    "is_active": true
  }
  ```
- **Response `201`:** Created service
- **Errors:** `400` validation error, `401`, `403`

### `PUT /api/admin/services/<id>`
- **Auth:** Admin + `X-CSRFToken`
- **Request JSON:** Any subset of `service_name`, `category`, `description`, `base_price`, `is_active`
- **Response `200`:** Updated service
- **Errors:** `400`, `401`, `403`, `404`

### `DELETE /api/admin/services/<id>`
- **Auth:** Admin + `X-CSRFToken` (soft-deactivates `is_active = false` to preserve booking history)
- **Response `200`:** Deactivated service

---

## 3. Customer Bookings

### `POST /api/bookings`
- **Auth:** Customer + `X-CSRFToken`
- **Request JSON:**
  ```json
  {
    "service_id": 1,
    "service_date": "2026-12-25",
    "preferred_time": "09:30",
    "duration": 2,
    "address": "Flat 302, Adyar, Chennai 600020",
    "special_instructions": "Ring main bell once."
  }
  ```
- **Validation:** active service ID, date >= today, `HH:MM` 24-hour time (upcoming if today), duration `1`–`12` hours, address >= 10 chars.
- **Response `201`:** Created booking (`status: "Pending"`, auto-generated `booking_reference`)
- **Errors:** `400`, `401`, `403`

### `GET /api/bookings`
- **Auth:** Customer (returns strictly the signed-in customer's own bookings)
- **Query Params:** `status` (`Pending`, `Confirmed`, `In Progress`, `Completed`, `Cancelled`)
- **Response `200`:** `{ "ok": true, "data": { "bookings": [ ... ] }, "meta": { "count": 2 } }`

### `GET /api/bookings/<id>`
- **Auth:** Booking owner or Admin
- **Response `200`:** `{ "ok": true, "data": { "booking": { ... } } }`
- **Errors:** `401`, `403` (another customer's booking), `404`

### `PUT /api/bookings/<id>/cancel`
- **Auth:** Booking owner or Admin + `X-CSRFToken`
- **Allowed from:** `Pending`, `Confirmed`
- **Response `200`:** Updated booking with `status: "Cancelled"`
- **Errors:** `400` invalid transition, `401`, `403`, `404`

---

## 4. Admin Bookings

### `GET /api/admin/bookings`
- **Auth:** Admin
- **Query Params:** `status`, `category`, `q` (booking reference, service name, customer name, or phone)
- **Response `200`:** Bookings including `customer` contact info

### `PUT /api/admin/bookings/<id>/status`
- **Auth:** Admin + `X-CSRFToken`
- **Request JSON:** `{ "status": "Confirmed" }`
- **Allowed transitions:**
  - `Pending` → `Confirmed`, `Cancelled`
  - `Confirmed` → `In Progress`, `Cancelled`
  - `In Progress` → `Completed`
  - `Completed` / `Cancelled` → *(final states)*
- **Response `200`:** Updated booking
- **Errors:** `400` invalid status/transition, `401`, `403`, `404`

---

## 5. Dashboards

### `GET /api/dashboard/customer`
- **Auth:** Customer
- **Response `200`:** `total_bookings`, `pending_bookings`, `confirmed_bookings`, `in_progress_bookings`, `completed_bookings`, `cancelled_bookings`, `upcoming_bookings`

### `GET /api/dashboard/admin`
- **Auth:** Admin
- **Response `200`:** `total_customers`, `total_bookings`, `pending_bookings`, `confirmed_bookings`, `in_progress_bookings`, `completed_bookings`, `cancelled_bookings`

---

## 6. Profile

### `GET /api/profile`
- **Auth:** Authenticated
- **Response `200`:** `{ "ok": true, "data": { "user": { id, name, email, phone, address, role, created_at } } }`

### `PUT /api/profile`
- **Auth:** Authenticated + `X-CSRFToken`
- **Request JSON:** Subset of `name`, `phone`, `address`
- **Response `200`:** Updated user object
- **Errors:** `400` validation errors, `401`, `403`

---

> **Care Safety Note:** Childcare (`childcare`) and Elderly Care (`elderly`) services automatically return `requires_verification: true` and a non-medical care notice.

<!-- Backend docs check #4 -->

<!-- Backend PR docs check #4 -->

<!-- Backend PR docs check #13 -->
