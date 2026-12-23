"""Session-based CSRF protection helpers (zero external dependencies)."""

from __future__ import annotations

import hmac
import secrets

from flask import current_app, request, session

CSRF_SESSION_KEY = "csrf_token"
CSRF_HEADERS = ("X-CSRFToken", "X-CSRF-Token")


def get_or_create_csrf_token() -> str:
    token = session.get(CSRF_SESSION_KEY)
    if not token:
        token = secrets.token_urlsafe(32)
        session[CSRF_SESSION_KEY] = token
    return token


def rotate_csrf_token() -> str:
    token = secrets.token_urlsafe(32)
    session[CSRF_SESSION_KEY] = token
    return token


def validate_csrf_request() -> bool:
    """Return True if CSRF check passes for the current request."""
    if not current_app.config.get("CSRF_ENABLED", True):
        return True
    expected = session.get(CSRF_SESSION_KEY)
    if not expected:
        return False
    provided = ""
    for header in CSRF_HEADERS:
        val = request.headers.get(header)
        if val:
            provided = val.strip()
            break
    if not provided:
        return False
    return hmac.compare_digest(expected, provided)

# Backend PR check #26
