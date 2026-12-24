"""Customer booking API routes (strictly scoped to booking owner)."""

from __future__ import annotations

from flask import Blueprint, g, request

from app.models import Booking, db
from app.services.booking_service import cancel_booking, create_booking
from app.utils.auth import customer_required, login_required
from app.utils.responses import error_response, success_response
from app.utils.validators import ValidationError, normalize_status

bookings_bp = Blueprint("bookings", __name__, url_prefix="/api/bookings")


@bookings_bp.post("")
@customer_required
def create():
    payload = request.get_json(silent=True) or {}
    try:
        booking = create_booking(g.current_user, payload)
    except ValidationError as err:
        return error_response(err.message, 400, err.fields)
    return success_response(
        {"booking": booking.to_dict(include_customer=False)},
        message="Booking request submitted.",
        status_code=201,
    )


@bookings_bp.get("")
@customer_required
def list_my_bookings():
    query = Booking.query.filter(Booking.user_id == g.current_user.id)

    status_param = request.args.get("status", "").strip()
    if status_param and status_param.lower() != "all":
        try:
            normalized = normalize_status(status_param)
        except ValidationError as err:
            return error_response(err.message, 400, err.fields)
        query = query.filter(Booking.status == normalized)

    bookings = query.order_by(Booking.service_date.desc(), Booking.created_at.desc()).all()
    return success_response(
        {"bookings": [b.to_dict(include_customer=False) for b in bookings]},
        meta={"count": len(bookings)},
    )


@bookings_bp.get("/<int:booking_id>")
@login_required
def get_booking(booking_id: int):
    booking = db.session.get(Booking, booking_id)
    if booking is None:
        return error_response("Booking not found.", 404)

    is_admin = g.current_user.role == "admin"
    if not is_admin and booking.user_id != g.current_user.id:
        return error_response("You do not have permission to view this booking.", 403)

    return success_response({"booking": booking.to_dict(include_customer=is_admin)})


@bookings_bp.put("/<int:booking_id>/cancel")
@login_required
def cancel(booking_id: int):
    booking = db.session.get(Booking, booking_id)
    if booking is None:
        return error_response("Booking not found.", 404)

    is_admin = g.current_user.role == "admin"
    if not is_admin and booking.user_id != g.current_user.id:
        return error_response("You do not have permission to cancel this booking.", 403)

    try:
        updated = cancel_booking(booking)
    except ValidationError as err:
        return error_response(err.message, 400, err.fields)

    return success_response(
        {"booking": updated.to_dict(include_customer=is_admin)},
        message="Booking cancelled successfully.",
    )

# Backend PR check #18

# Backend PR check #18
