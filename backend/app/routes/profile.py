"""Customer/user profile API routes."""

from __future__ import annotations

from flask import Blueprint, g, request

from app.models import db
from app.utils.auth import login_required
from app.utils.responses import error_response, success_response
from app.utils.validators import ValidationError, validate_phone

profile_bp = Blueprint("profile", __name__, url_prefix="/api/profile")


@profile_bp.get("")
@login_required
def get_profile():
    return success_response({"user": g.current_user.to_dict()})


@profile_bp.put("")
@login_required
def update_profile():
    payload = request.get_json(silent=True) or {}
    user = g.current_user
    fields: dict[str, str] = {}

    if "name" in payload:
        name = str(payload.get("name") or "").strip()
        if len(name) < 2 or len(name) > 120:
            fields["name"] = "Full name must be between 2 and 120 characters."
        else:
            user.name = name

    if "phone" in payload:
        try:
            user.phone = validate_phone(payload.get("phone"))
        except ValidationError as err:
            fields.update(err.fields)

    if "address" in payload:
        address = str(payload.get("address") or "").strip()
        if len(address) > 500:
            fields["address"] = "Address must be 500 characters or fewer."
        else:
            user.address = address

    if fields:
        db.session.rollback()
        return error_response("Please fix the highlighted profile fields.", 400, fields)

    db.session.commit()
    return success_response({"user": user.to_dict()}, message="Profile updated successfully.")

# Backend PR check #16
