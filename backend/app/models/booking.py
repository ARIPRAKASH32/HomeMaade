"""Booking model linking customers and household services."""

from __future__ import annotations

from datetime import datetime, timezone

from . import db


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Booking(db.Model):
    __tablename__ = "bookings"

    id = db.Column(db.Integer, primary_key=True)
    booking_reference = db.Column(db.String(32), unique=True, nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    service_id = db.Column(db.Integer, db.ForeignKey("services.id", ondelete="RESTRICT"), nullable=False, index=True)
    service_date = db.Column(db.Date, nullable=False, index=True)
    preferred_time = db.Column(db.String(5), nullable=False)  # HH:MM (24-hour)
    duration = db.Column(db.Float, nullable=False)  # hours
    address = db.Column(db.Text, nullable=False)
    special_instructions = db.Column(db.Text, nullable=True, default="")
    status = db.Column(db.String(20), nullable=False, default="Pending", index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=_utcnow)
    updated_at = db.Column(
        db.DateTime(timezone=True),
        nullable=False,
        default=_utcnow,
        onupdate=_utcnow,
    )

    user = db.relationship("User", back_populates="bookings")
    service = db.relationship("Service", back_populates="bookings")

    __table_args__ = (
        db.CheckConstraint(
            "status IN ('Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled')",
            name="ck_bookings_status",
        ),
        db.CheckConstraint("duration >= 1 AND duration <= 12", name="ck_bookings_duration_range"),
    )

    @property
    def estimated_total(self) -> float:
        base = float(self.service.base_price) if self.service else 0.0
        return round(base * float(self.duration), 2)

    def to_dict(self, include_customer: bool = False) -> dict:
        data = {
            "id": self.id,
            "booking_reference": self.booking_reference,
            "user_id": self.user_id,
            "service_id": self.service_id,
            "service_name": self.service.service_name if self.service else None,
            "category": self.service.category if self.service else None,
            "requires_verification": self.service.requires_verification if self.service else False,
            "service_date": self.service_date.isoformat() if self.service_date else None,
            "preferred_time": self.preferred_time,
            "duration": float(self.duration),
            "address": self.address,
            "special_instructions": self.special_instructions or "",
            "status": self.status,
            "estimated_total": self.estimated_total,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_customer and self.user:
            data["customer"] = {
                "id": self.user.id,
                "name": self.user.name,
                "email": self.user.email,
                "phone": self.user.phone,
            }
        return data

# Backend module check #13

# Backend PR check #13
