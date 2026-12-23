"""Admin booking management API routes."""

from __future__ import annotations

from flask import Blueprint, request

from app.models import Booking, Service, User, db
from app.services.booking_service import update_booking_status
from app.utils.auth import admin_required
from app.utils.responses import error_response, success_response
from app.utils.validators import ValidationError, normalize_category, normalize_status

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/bookings")
@admin_required
def list_all_bookings():
    query = Booking.query.join(Service, Booking.service_id == Service.id).join(
        User, Booking.user_id == User.id
    )

    status_param = request.args.get("status", "").strip()
    if status_param and status_param.lower() != "all":
        try:
            normalized = normalize_status(status_param)
        except ValidationError as err:
            return error_response(err.message, 400, err.fields)
        query = query.filter(Booking.status == normalized)

    category_param = request.args.get("category", "").strip()
    if category_param and category_param.lower() != "all":
        try:
            cat = normalize_category(category_param)
        except ValidationError as err:
            return error_response(err.message, 400, err.fields)
        query = query.filter(Service.category == cat)

    search = request.args.get("q", "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                Booking.booking_reference.ilike(pattern),
                Service.service_name.ilike(pattern),
                User.name.ilike(pattern),
                User.phone.ilike(pattern),
            )
        )

    bookings = query.order_by(Booking.service_date.desc(), Booking.created_at.desc()).all()
    return success_response(
        {"bookings": [b.to_dict(include_customer=True) for b in bookings]},
        meta={"count": len(bookings)},
    )


@admin_bp.put("/bookings/<int:booking_id>/status")
@admin_required
def change_booking_status(booking_id: int):
    booking = db.session.get(Booking, booking_id)
    if booking is None:
        return error_response("Booking not found.", 404)

    payload = request.get_json(silent=True) or {}
    if "status" not in payload:
        return error_response("Status field is required.", 400, {"status": "Provide a status."})

    try:
        updated = update_booking_status(booking, payload.get("status"))
    except ValidationError as err:
        return error_response(err.message, 400, err.fields)

    return success_response(
        {"booking": updated.to_dict(include_customer=True)},
        message=f"Booking status updated to {updated.status}.",
    )

# Backend PR check #20
