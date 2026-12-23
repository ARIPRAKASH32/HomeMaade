"""Booking creation, reference generation, cancellation, and status rules."""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Any

from app.models import Booking, Service, User, db
from app.utils.validators import (
    STATUS_TRANSITIONS,
    ValidationError,
    normalize_status,
    parse_positive_int,
    validate_booking_date,
    validate_duration,
    validate_preferred_time,
)


def generate_booking_reference(year: int | None = None) -> str:
    yr = year or date.today().year
    last = db.session.query(Booking.id).order_by(Booking.id.desc()).first()
    seq = (last[0] if last else 0) + 1001
    candidate = f"HM-{yr}-{seq}"
    while db.session.query(Booking.id).filter_by(booking_reference=candidate).first() is not None:
        seq += 1
        candidate = f"HM-{yr}-{seq}"
    return candidate


def can_transition(current_status: str, next_status: str) -> bool:
    return next_status in STATUS_TRANSITIONS.get(current_status, set())


def create_booking(user: User, payload: dict[str, Any]) -> Booking:
    service_id = parse_positive_int(payload.get("service_id"), "service_id")
    service = db.session.get(Service, service_id)
    if service is None:
        raise ValidationError("Selected service does not exist.", {"service_id": "Service not found."})
    if not service.is_active:
        raise ValidationError(
            "This service is currently inactive and cannot be booked.",
            {"service_id": "Service is unavailable."},
        )

    service_date = validate_booking_date(payload.get("service_date"))
    preferred_time = validate_preferred_time(payload.get("preferred_time"), service_date=service_date)
    duration = validate_duration(payload.get("duration"))

    address = str(payload.get("address") or user.address or "").strip()
    if len(address) < 10:
        raise ValidationError(
            "Provide a complete service address (at least 10 characters).",
            {"address": "Complete address is required."},
        )

    instructions = str(payload.get("special_instructions") or "").strip()

    booking = Booking(
        booking_reference=generate_booking_reference(),
        user_id=user.id,
        service_id=service.id,
        service_date=service_date,
        preferred_time=preferred_time,
        duration=duration,
        address=address,
        special_instructions=instructions,
        status="Pending",
    )
    db.session.add(booking)
    db.session.commit()
    return booking


def cancel_booking(booking: Booking) -> Booking:
    if not can_transition(booking.status, "Cancelled"):
        raise ValidationError(
            f"Bookings with status '{booking.status}' cannot be cancelled.",
            {"status": f"Cannot cancel a {booking.status} booking."},
        )
    booking.status = "Cancelled"
    booking.updated_at = datetime.now(timezone.utc)
    db.session.commit()
    return booking


def update_booking_status(booking: Booking, next_status_raw: Any) -> Booking:
    next_status = normalize_status(next_status_raw)
    if booking.status == next_status:
        return booking
    if not can_transition(booking.status, next_status):
        allowed = sorted(STATUS_TRANSITIONS.get(booking.status, set()))
        hint = f"Allowed next statuses: {', '.join(allowed)}." if allowed else "This booking is in a final state."
        raise ValidationError(
            f"Invalid status transition from '{booking.status}' to '{next_status}'. {hint}",
            {"status": hint},
        )
    booking.status = next_status
    booking.updated_at = datetime.now(timezone.utc)
    db.session.commit()
    return booking

# Backend PR check #22
