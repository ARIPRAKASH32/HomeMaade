# HomeMaade — Frontend

**HomeMaade** is a responsive frontend for a Home Assistance and Household Service Booking Platform built strictly with **HTML5, CSS3, Vanilla JavaScript, Bootstrap 5, and Bootstrap Icons**. No backend logic or JS frameworks are included.

## Folder Structure

```text
templates/
  index.html             Landing page
  login.html             Customer / admin login
  register.html          Customer registration
  dashboard.html         Customer dashboard & quick booking
  services.html          Service directory (search, filter, sort)
  service-details.html   Service details & validated booking form
  bookings.html          Customer booking list & cancellation
  booking-details.html   Individual booking details & timeline
  profile.html           Customer profile, password & saved addresses
  admin.html             Admin console (separate sidebar navigation)
static/
  css/
    styles.css           Design tokens, shared components, customer pages
    admin.css            Dedicated admin workspace layout
  js/
    config.js            Global config & Flask toggle (USE_MOCK_API)
    data.js              Temporary sample data for frontend development
    api.js               Flask-ready async API service layer
    validators.js        Reusable form validation helpers
    ui.js                Badges, modals, toasts, states, nav hydration
    pages/               Page-specific interaction controllers
  images/                Editorial household photography (local assets)
```

## Previewing Locally

Open `templates/index.html` directly or serve the project root with Python:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/templates/index.html`.

### Demo Accounts (Frontend Prototype Only)
- **Customer:** `priya.nair@example.com` / `password123`
- **Admin:** `admin@homemaade.example` / `password123`

Changes (new bookings, cancellations, saved addresses, added services, status updates) persist in browser `localStorage` under `homemaade_store_v1`. Reset anytime from **Admin Console → Reset sample data**.

### Testing Loading / Empty / Error States
Append `?state=empty` or `?state=error` to `services.html`, `bookings.html`, `dashboard.html`, or `admin.html`.

## Connecting to a Flask Backend

1. Define Flask JSON routes matching the contract documented at the top of `static/js/api.js` (e.g., `/api/services`, `/api/bookings`, `/api/profile`, `/api/admin/overview`).
2. Before `api.js` loads, override:
   ```html
   <script>
     window.HOMEMAADE_CONFIG = {
       USE_MOCK_API: false,
       API_BASE_URL: '/api',
       STATIC_PREFIX: "{{ url_for('static', filename='') }}"
     };
   </script>
   ```
3. Optional CSRF support: add `<meta name="csrf-token" content="{{ csrf_token() }}">` and `api.js` will automatically attach `X-CSRFToken` on `POST`/`PATCH`/`DELETE` requests.
4. Optionally extract the shared `<header>` and `<footer>` blocks into a Jinja `base.html` template.
