"""Input validation helpers and domain rules for HomeMaade."""

from __future__ import annotations

import re
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from typing import Any

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
TIME_24_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")
PHONE_DIGITS_RE = re.compile(r"^\d{10,15}$")

ALLOWED_CATEGORIES: dict[str, str] = {
    "cleaning": "Home Cleaning",
    "cooking": "Cooking Assistance",
    "childcare": "Childcare Assistance",
    "elderly": "Elderly Care Assistance",
}

VERIFICATION_REQUIRED_CATEGORIES = {"childcare", "elderly"}

ALLOWED_STATUSES = ("Pending", "Confirmed", "In Progress", "Completed", "Cancelled")

STATUS_TRANSITIONS: dict[str, set[str]] = {
    "Pending": {"Confirmed", "Cancelled"},
    "Confirmed": {"In Progress", "Cancelled"},
    "In Progress": {"Completed"},
    "Completed": set(),
    "Cancelled": set(),
}

MIN_DURATION_HOURS = 1.0
MAX_DURATION_HOURS = 12.0


class ValidationError(Exception):
    """Raised when request data fails domain validation."""

    def __init__(self, message: str, fields: dict[str, str] | None = None):
        super().__init__(message)
        self.message = message
        self.fields = fields or {}


def normalize_email(value: Any) -> str:
    return str(value or "").strip().lower()


def validate_email(value: Any) -> str:
    email = normalize_email(value)
    if not email or not EMAIL_RE.match(email):
        raise ValidationError("Enter a valid email address.", {"email": "Invalid email address."})
    return email


def validate_phone(value: Any) -> str:
    phone = str(value or "").strip()
    digits = re.sub(r"\D", "", phone)
    if not PHONE_DIGITS_RE.match(digits):
        raise ValidationError(
            "Enter a valid phone number (10 to 15 digits).",
            {"phone": "Invalid phone number."},
        )
    return phone


def validate_password(value: Any, min_length: int = 8) -> str:
    pwd = str(value or "")
    if len(pwd) < min_length:
        raise ValidationError(
            f"Password must be at least {min_length} characters long.",
            {"password": f"Minimum {min_length} characters required."},
        )
    return pwd


def validate_booking_date(value: Any) -> date:
    raw = str(value or "").strip()
    try:
        parsed = date.fromisoformat(raw)
    except ValueError as exc:
        raise ValidationError(
            "Enter a valid service date in YYYY-MM-DD format.",
            {"service_date": "Use YYYY-MM-DD format."},
        ) from exc
    if parsed < date.today():
        raise ValidationError(
            "Service date cannot be in the past.",
            {"service_date": "Choose today or an upcoming date."},
        )
    return parsed


def validate_preferred_time(value: Any, service_date: date | None = None) -> str:
    raw = str(value or "").strip()
    match = TIME_24_RE.match(raw)
    if not match:
        raise ValidationError(
            "Enter preferred time in 24-hour HH:MM format (e.g., 09:00 or 16:30).",
            {"preferred_time": "Use HH:MM format (00:00 to 23:59)."},
        )
    if service_date == date.today():
        hour, minute = int(match.group(1)), int(match.group(2))
        now = datetime.now()
        selected = datetime(service_date.year, service_date.month, service_date.day, hour, minute)
        if selected <= now:
            raise ValidationError(
                "For same-day bookings, choose a time later than the current time.",
                {"preferred_time": "Choose an upcoming time slot today."},
            )
    return raw


def validate_duration(value: Any) -> float:
    try:
        dur = float(value)
    except (TypeError, ValueError) as exc:
        raise ValidationError(
            "Duration must be a number of hours.",
            {"duration": "Enter a numeric duration in hours."},
        ) from exc
    if dur < MIN_DURATION_HOURS or dur > MAX_DURATION_HOURS:
        raise ValidationError(
            f"Duration must be between {MIN_DURATION_HOURS:g} and {MAX_DURATION_HOURS:g} hours.",
            {"duration": f"Allowed range: {MIN_DURATION_HOURS:g} to {MAX_DURATION_HOURS:g} hours."},
        )
    return round(dur, 2)


def validate_price(value: Any) -> Decimal:
    try:
        price = Decimal(str(value)).quantize(Decimal("0.01"))
    except (InvalidOperation, TypeError, ValueError) as exc:
        raise ValidationError(
            "Base price must be a valid positive number.",
            {"base_price": "Enter a valid numeric amount."},
        ) from exc
    if price <= 0:
        raise ValidationError(
            "Base price must be greater than zero.",
            {"base_price": "Price must be greater than 0."},
        )
    return price


def parse_positive_int(value: Any, field_name: str = "id") -> int:
    try:
        num = int(value)
    except (TypeError, ValueError) as exc:
        raise ValidationError(f"Invalid {field_name}.", {field_name: "Must be a positive integer."}) from exc
    if num <= 0:
        raise ValidationError(f"Invalid {field_name}.", {field_name: "Must be a positive integer."})
    return num


def normalize_category(value: Any) -> str:
    raw = str(value or "").strip().lower()
    if raw in ALLOWED_CATEGORIES:
        return raw
    # Allow display labels like "Home Cleaning" or "Elderly Care"
    alias_map = {
        "home cleaning": "cleaning",
        "cooking assistance": "cooking",
        "childcare assistance": "childcare",
        "elderly care assistance": "elderly",
        "elderly care": "elderly",
    }
    if raw in alias_map:
        return alias_map[raw]
    raise ValidationError(
        "Category must be one of: cleaning, cooking, childcare, elderly.",
        {"category": "Unsupported service category."},
    )


def validate_service_payload(data: dict[str, Any], partial: bool = False) -> dict[str, Any]:
    fields: dict[str, str] = {}
    cleaned: dict[str, Any] = {}

    if not partial or "service_name" in data:
        name = str(data.get("service_name") or "").strip()
        if len(name) < 2 or len(name) > 120:
            fields["service_name"] = "Service name must be between 2 and 120 characters."
        else:
            cleaned["service_name"] = name

    if not partial or "category" in data:
        try:
            cleaned["category"] = normalize_category(data.get("category"))
        except ValidationError as err:
            fields.update(err.fields)

    if not partial or "description" in data:
        desc = str(data.get("description") or "").strip()
        if len(desc) < 10:
            fields["description"] = "Description must be at least 10 characters."
        else:
            cleaned["description"] = desc

    if not partial or "base_price" in data:
        try:
            cleaned["base_price"] = validate_price(data.get("base_price"))
        except ValidationError as err:
            fields.update(err.fields)

    if "is_active" in data:
        if not isinstance(data.get("is_active"), bool):
            fields["is_active"] = "is_active must be a boolean."
        else:
            cleaned["is_active"] = data["is_active"]

    if fields:
        raise ValidationError("Invalid service data.", fields)
    return cleaned


def normalize_status(value: Any) -> str:
    raw = str(value or "").strip()
    canonical = {s.lower(): s for s in ALLOWED_STATUSES}
    canonical["in_progress"] = "In Progress"
    key = raw.lower()
    if key in canonical:
        return canonical[key]
    raise ValidationError(
        f"Status must be one of: {', '.join(ALLOWED_STATUSES)}.",
        {"status": "Unsupported booking status."},
    )

# Backend PR check #28
