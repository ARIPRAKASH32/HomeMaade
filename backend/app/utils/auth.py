"""Session authentication and role-based authorization decorators."""

from __future__ import annotations

from functools import wraps
from typing import Callable

from flask import g, request, session

from app.models import User, db
from app.utils.csrf import validate_csrf_request
from app.utils.responses import error_response

USER_SESSION_KEY = "user_id"


def load_current_user() -> User | None:
    user_id = session.get(USER_SESSION_KEY)
    if not user_id:
        g.current_user = None
        return None
    user = db.session.get(User, user_id)
    if user is None:
        session.clear()
        g.current_user = None
        return None
    g.current_user = user
    return user


def _check_csrf_if_mutating():
    if request.method in ("POST", "PUT", "PATCH", "DELETE"):
        if not validate_csrf_request():
            return error_response(
                "Missing or invalid CSRF token. Fetch a token via /api/auth/csrf-token and send it in the X-CSRFToken header.",
                403,
            )
    return None


def login_required(fn: Callable):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = getattr(g, "current_user", None) or load_current_user()
        if user is None:
            return error_response("Authentication required. Please log in.", 401)
        csrf_err = _check_csrf_if_mutating()
        if csrf_err is not None:
            return csrf_err
        return fn(*args, **kwargs)

    return wrapper


def admin_required(fn: Callable):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = getattr(g, "current_user", None) or load_current_user()
        if user is None:
            return error_response("Authentication required. Please log in.", 401)
        if user.role != "admin":
            return error_response("Administrator access required.", 403)
        csrf_err = _check_csrf_if_mutating()
        if csrf_err is not None:
            return csrf_err
        return fn(*args, **kwargs)

    return wrapper


def customer_required(fn: Callable):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = getattr(g, "current_user", None) or load_current_user()
        if user is None:
            return error_response("Authentication required. Please log in.", 401)
        if user.role != "customer":
            return error_response("Customer account access required.", 403)
        csrf_err = _check_csrf_if_mutating()
        if csrf_err is not None:
            return csrf_err
        return fn(*args, **kwargs)

    return wrapper

# Backend PR check #25
