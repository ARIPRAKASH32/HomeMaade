# HomeMaade

**HomeMaade** is a responsive **Home Assistance and Household Service Booking Platform** organized into separate `frontend/` and `backend/` workspaces.

## Folder Structure

```text
frontend/
  templates/
    index.html             Public landing page
    services.html          Public service catalog (search, filter, sort)
    service-details.html   Service details (sign-in gate for public, booking form for customers)
    login.html             Guest-only login page
    register.html          Guest-only registration page
    dashboard.html         Customer dashboard & quick booking
    bookings.html          Customer bookings list & cancellation
    booking-details.html   Individual booking details & timeline
    profile.html           Customer profile, password & saved addresses
    admin.html             Admin console (separate sidebar navigation)
  static/
    css/
      styles.css           Design tokens, Manrope + DM Sans typography, shared components
      admin.css            Dedicated admin workspace layout
    js/
      config.js            Global config & Flask toggle (USE_MOCK_API)
      data.js              Temporary sample data for frontend development
      api.js               Flask-ready async API service layer with role checks
      validators.js        Reusable form validation helpers
      ui.js                Badges, modals, toasts, states, role-based nav & route guards
      pages/               Page-specific interaction controllers
    images/                Editorial household photography (local assets)

backend/
  routes/                  Placeholder for Flask blueprints
  models/                  Placeholder for database models
  services/                Placeholder for business logic
  api_contract.json        REST endpoint specification matching frontend/static/js/api.js
  .env.example             Sample environment configuration
  README.md                Flask wiring instructions
```

## Previewing the Frontend Locally

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/frontend/templates/index.html`.

### Demo Accounts (Frontend Prototype Only)
- **Customer:** `divya.krishnan@example.com` / `password123`
- **Admin:** `admin@homemaade.example` / `password123`

Changes persist in browser `localStorage` under `homemaade_store_v1`. Reset anytime from **Admin Console → Reset sample data**.

### Testing Loading / Empty / Error States
Append `?state=empty` or `?state=error` to `services.html`, `bookings.html`, `dashboard.html`, or `admin.html`.

## Connecting to Flask

See [backend/README.md](./backend/README.md) and [backend/api_contract.json](./backend/api_contract.json) for full integration instructions.
