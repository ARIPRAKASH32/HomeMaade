# HomeMaade — Flask Backend

Backend API for **HomeMaade – Home Assistance and Household Service Booking Platform**, built strictly with **Python, Flask, SQLite, Flask-SQLAlchemy, and Werkzeug**.

## Folder Structure

```text
backend/
  app/
    __init__.py          Flask app factory, security headers, error handlers
    config/              Environment configuration & lightweight .env loader
    models/              SQLAlchemy models (User, Service, Booking)
    routes/              API blueprints (auth, services, bookings, admin, dashboard, profile)
    services/            Business logic (booking transitions, dashboards)
    utils/               Responses, validators, CSRF & role decorators
  instance/              SQLite database file (created on init)
  scripts/
    init_db.py           Database schema initializer
    seed.py              Idempotent sample services + demo users seed script
  tests/
    test_api.py          Integration tests covering auth, CSRF, RBAC, bookings & dashboards
  run.py                 Local dev server entrypoint
  requirements.txt       Python dependencies
  .env.example           Sample environment variables
  API_DOCS.md            Full REST API documentation
```

## Quick Start

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

python scripts/init_db.py
python scripts/seed.py
python run.py
```

The API listens on `http://127.0.0.1:5000` (check `GET /api/health`).

### Seeded Local Dev Accounts
- **Admin:** `admin@homemaade.example` / `AdminPass@2026` (override via `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`)
- **Customer:** `divya.krishnan@example.com` / `Customer@2026`

## Running Tests

```bash
python -m unittest discover -s tests -v
```

## API Documentation

See [API_DOCS.md](./API_DOCS.md) for full endpoint definitions, request/response JSON, authentication/CSRF headers, and error responses.

<!-- Backend docs check #3 -->

<!-- Backend PR docs check #3 -->

<!-- Backend PR docs check #12 -->
