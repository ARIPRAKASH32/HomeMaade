"""Authentication API routes: register, login, logout, me, csrf-token."""

from __future__ import annotations

from flask import Blueprint, g, request, session
from sqlalchemy.exc import IntegrityError

from app.models import User, db
from app.utils.auth import USER_SESSION_KEY, load_current_user, login_required
from app.utils.csrf import get_or_create_csrf_token, rotate_csrf_token
from app.utils.responses import error_response, success_response
from app.utils.validators import (
    ValidationError,
    normalize_email,
    validate_email,
    validate_password,
    validate_phone,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.get("/csrf-token")
def csrf_token():
    return success_response({"csrf_token": get_or_create_csrf_token()})


@auth_bp.post("/register")
def register():
    payload = request.get_json(silent=True) or {}
    fields: dict[str, str] = {}

    name = str(payload.get("name") or "").strip()
    if len(name) < 2 or len(name) > 120:
        fields["name"] = "Full name must be between 2 and 120 characters."

    email = ""
    try:
        email = validate_email(payload.get("email"))
    except ValidationError as err:
        fields.update(err.fields)

    phone = ""
    try:
        phone = validate_phone(payload.get("phone"))
    except ValidationError as err:
        fields.update(err.fields)

    password = ""
    try:
        password = validate_password(payload.get("password"), min_length=8)
    except ValidationError as err:
        fields.update(err.fields)

    if fields:
        return error_response("Please fix the highlighted registration fields.", 400, fields)

    if User.query.filter_by(email=email).first() is not None:
        return error_response(
            "An account with this email already exists.",
            409,
            {"email": "This email is already registered."},
        )

    address = str(payload.get("address") or "").strip()
    user = User(
        name=name,
        email=email,
        phone=phone,
        address=address,
        role="customer",  # Public registration always creates a customer account
    )
    user.set_password(password)

    try:
        db.session.add(user)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return error_response("An account with this email already exists.", 409)

    session.clear()
    session.permanent = True
    session[USER_SESSION_KEY] = user.id
    token = rotate_csrf_token()

    return success_response(
        {"user": user.to_dict(), "csrf_token": token},
        message="Account created successfully.",
        status_code=201,
    )


@auth_bp.post("/login")
def login():
    payload = request.get_json(silent=True) or {}
    email = normalize_email(payload.get("email"))
    password = str(payload.get("password") or "")

    if not email or not password:
        return error_response("Email and password are required.", 400)

    user = User.query.filter_by(email=email).first()
    if user is None or not user.check_password(password):
        return error_response("Invalid email or password.", 401)

    session.clear()
    session.permanent = bool(payload.get("remember", True))
    session[USER_SESSION_KEY] = user.id
    token = rotate_csrf_token()

    return success_response(
        {"user": user.to_dict(), "csrf_token": token},
        message="Signed in successfully.",
    )


@auth_bp.post("/logout")
@login_required
def logout():
    session.clear()
    return success_response(message="Signed out successfully.")


@auth_bp.get("/me")
def me():
    user = getattr(g, "current_user", None) or load_current_user()
    if user is None:
        return error_response("Not authenticated.", 401)
    return success_response({"user": user.to_dict(), "csrf_token": get_or_create_csrf_token()})

# Backend PR check #15

# Backend PR check #16
