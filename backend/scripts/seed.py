"""Seed sample HomeMaade services and initial admin/customer accounts (idempotent)."""

from __future__ import annotations

import os
import sys
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app import create_app  # noqa: E402
from app.models import Booking, Service, User, db  # noqa: E402

SAMPLE_SERVICES = [
    # Home Cleaning
    ("Room Cleaning", "cleaning", "Dusting, bed linen straightening, floor sweeping, mopping, and tidy-up for bedrooms and living rooms.", Decimal("450.00")),
    ("Kitchen Cleaning", "cleaning", "Degreasing countertops, stovetop, sink, backsplash tiles, and exterior cabinet doors.", Decimal("650.00")),
    ("Bathroom Cleaning", "cleaning", "Scrubbing tiles, fittings, mirrors, basins, and commodes for fresh, hygienic bathrooms.", Decimal("550.00")),
    ("General Home Cleaning", "cleaning", "Whole-home upkeep combining rooms, living areas, kitchen surfaces, and bathrooms in one visit.", Decimal("1200.00")),
    # Cooking Assistance
    ("Meal Preparation", "cooking", "Washing, chopping vegetables, kneading dough, grinding batters, and prepping meals ahead.", Decimal("600.00")),
    ("Daily Cooking Assistance", "cooking", "Fresh home-style breakfast, lunch, or dinner cooked in your own kitchen with your ingredients.", Decimal("500.00")),
    ("Kitchen Assistance", "cooking", "Hands-on support alongside you during busy dinners, meal hosting, or pantry sorting.", Decimal("380.00")),
    # Childcare Assistance
    ("General Childcare Requests", "childcare", "In-home non-medical support for reading, quiet play, meal assistance, and tidy routines. Requires verification.", Decimal("450.00")),
    ("Supervision Assistance", "childcare", "Attentive home supervision while parents work from home, attend calls, or handle errands. Requires verification.", Decimal("400.00")),
    ("Customer-Provided Requirements", "childcare", "Tailored non-medical childcare assistance matched to your specific family schedule and notes. Requires verification.", Decimal("520.00")),
    # Elderly Care Assistance
    ("Daily Assistance", "elderly", "Non-medical support with meals, tea service, light room upkeep, and calm daily routines. Requires verification.", Decimal("500.00")),
    ("Companionship", "elderly", "Warm conversation, reading aloud, light indoor games, and gentle accompanied walks. Requires verification.", Decimal("400.00")),
    ("Basic Household Support", "elderly", "Light dusting, bed-making, linen changing, grocery unpacking, and kitchen straightening. Requires verification.", Decimal("420.00")),
]


def seed_database() -> None:
    app = create_app()
    with app.app_context():
        db.create_all()

        created_services = 0
        for name, category, desc, price in SAMPLE_SERVICES:
            if Service.query.filter_by(service_name=name, category=category).first() is None:
                db.session.add(
                    Service(
                        service_name=name,
                        category=category,
                        description=desc,
                        base_price=price,
                        is_active=True,
                    )
                )
                created_services += 1

        # Seed Admin account from env (fallback for local dev only)
        admin_email = os.environ.get("ADMIN_EMAIL", "admin@homemaade.example").strip().lower()
        admin_password = os.environ.get("ADMIN_PASSWORD", "AdminPass@2026")
        admin_name = os.environ.get("ADMIN_NAME", "Nithya Balasubramanian")
        if User.query.filter_by(email=admin_email).first() is None:
            admin_user = User(
                name=admin_name,
                email=admin_email,
                phone="+91 80 4120 8900",
                address="HomeMaade Operations Desk, Adyar, Chennai 600020",
                role="admin",
            )
            admin_user.set_password(admin_password)
            db.session.add(admin_user)

        # Seed demo customer account for local testing
        customer_email = "divya.krishnan@example.com"
        customer = User.query.filter_by(email=customer_email).first()
        if customer is None:
            customer = User(
                name="Divya Krishnan",
                email=customer_email,
                phone="+91 98450 22148",
                address="Flat 302, Banyan Court, 2nd Avenue, Adyar, Chennai 600020",
                role="customer",
            )
            customer.set_password("Customer@2026")
            db.session.add(customer)

        db.session.commit()

        # Seed one sample upcoming booking if none exist
        if Booking.query.count() == 0:
            cooking = Service.query.filter_by(service_name="Daily Cooking Assistance").first()
            if cooking and customer:
                db.session.add(
                    Booking(
                        booking_reference=f"HM-{date.today().year}-1001",
                        user_id=customer.id,
                        service_id=cooking.id,
                        service_date=date.today() + timedelta(days=2),
                        preferred_time="08:00",
                        duration=2.0,
                        address=customer.address,
                        special_instructions="Vegetarian breakfast and lunch for three adults. Mild spice.",
                        status="Confirmed",
                    )
                )
                db.session.commit()

        print(
            f"Seed complete: {created_services} new services added "
            f"(total services={Service.query.count()}, users={User.query.count()}, bookings={Booking.query.count()})."
        )


if __name__ == "__main__":
    seed_database()
