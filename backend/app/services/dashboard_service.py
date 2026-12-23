"""Dashboard aggregation helpers for customer and admin overviews."""

from __future__ import annotations

from datetime import date

from sqlalchemy import func

from app.models import Booking, User, db


def get_customer_dashboard(user: User) -> dict:
    today = date.today()
    rows = (
        db.session.query(Booking.status, func.count(Booking.id))
        .filter(Booking.user_id == user.id)
        .group_by(Booking.status)
        .all()
    )
    counts = {status: count for status, count in rows}
    total = sum(counts.values())

    upcoming = (
        Booking.query.filter(
            Booking.user_id == user.id,
            Booking.status.in_(["Pending", "Confirmed", "In Progress"]),
            Booking.service_date >= today,
        )
        .order_by(Booking.service_date.asc(), Booking.preferred_time.asc())
        .limit(10)
        .all()
    )

    return {
        "total_bookings": total,
        "pending_bookings": counts.get("Pending", 0),
        "confirmed_bookings": counts.get("Confirmed", 0),
        "in_progress_bookings": counts.get("In Progress", 0),
        "completed_bookings": counts.get("Completed", 0),
        "cancelled_bookings": counts.get("Cancelled", 0),
        "upcoming_bookings": [b.to_dict(include_customer=False) for b in upcoming],
    }


def get_admin_dashboard() -> dict:
    total_customers = db.session.query(func.count(User.id)).filter(User.role == "customer").scalar() or 0
    rows = (
        db.session.query(Booking.status, func.count(Booking.id))
        .group_by(Booking.status)
        .all()
    )
    counts = {status: count for status, count in rows}
    total_bookings = sum(counts.values())

    return {
        "total_customers": total_customers,
        "total_bookings": total_bookings,
        "pending_bookings": counts.get("Pending", 0),
        "confirmed_bookings": counts.get("Confirmed", 0),
        "in_progress_bookings": counts.get("In Progress", 0),
        "completed_bookings": counts.get("Completed", 0),
        "cancelled_bookings": counts.get("Cancelled", 0),
    }

# Backend PR check #23
