"""Service catalog model for HomeMaade household services."""

from __future__ import annotations

from datetime import datetime, timezone

from app.utils.validators import ALLOWED_CATEGORIES, VERIFICATION_REQUIRED_CATEGORIES

from . import db


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Service(db.Model):
    __tablename__ = "services"

    id = db.Column(db.Integer, primary_key=True)
    service_name = db.Column(db.String(120), nullable=False)
    category = db.Column(db.String(40), nullable=False, index=True)
    description = db.Column(db.Text, nullable=False)
    base_price = db.Column(db.Numeric(10, 2), nullable=False)
    is_active = db.Column(db.Boolean, nullable=False, default=True, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=_utcnow)

    bookings = db.relationship("Booking", back_populates="service", lazy="dynamic")

    __table_args__ = (
        db.CheckConstraint(
            "category IN ('cleaning', 'cooking', 'childcare', 'elderly')",
            name="ck_services_category",
        ),
        db.CheckConstraint("base_price > 0", name="ck_services_base_price_positive"),
    )

    @property
    def requires_verification(self) -> bool:
        return self.category in VERIFICATION_REQUIRED_CATEGORIES

    def to_dict(self) -> dict:
        notice = None
        if self.requires_verification:
            notice = (
                "Requires pre-visit verification. Non-medical household assistance only "
                "and not a substitute for professional medical care."
            )
        return {
            "id": self.id,
            "service_name": self.service_name,
            "category": self.category,
            "category_label": ALLOWED_CATEGORIES.get(self.category, self.category),
            "description": self.description,
            "base_price": float(self.base_price),
            "is_active": bool(self.is_active),
            "requires_verification": self.requires_verification,
            "verification_notice": notice,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

# Backend module check #12

# Backend PR check #12
