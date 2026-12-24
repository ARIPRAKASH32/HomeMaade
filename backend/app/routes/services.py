"""Public and admin service catalog API routes."""

from __future__ import annotations

from flask import Blueprint, g, request

from app.models import Service, db
from app.utils.auth import admin_required, load_current_user
from app.utils.responses import error_response, success_response
from app.utils.validators import ValidationError, normalize_category, validate_service_payload

services_bp = Blueprint("services", __name__)


@services_bp.get("/api/services")
def list_services():
    user = getattr(g, "current_user", None) or load_current_user()
    is_admin = bool(user and user.role == "admin")
    include_inactive = is_admin and request.args.get("include_inactive", "").lower() in ("1", "true", "yes")

    query = Service.query
    if not include_inactive:
        query = query.filter(Service.is_active.is_(True))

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
            db.or_(Service.service_name.ilike(pattern), Service.description.ilike(pattern))
        )

    sort = request.args.get("sort", "").strip().lower()
    if sort == "price_asc":
        query = query.order_by(Service.base_price.asc())
    elif sort == "price_desc":
        query = query.order_by(Service.base_price.desc())
    elif sort == "name_asc":
        query = query.order_by(Service.service_name.asc())
    else:
        query = query.order_by(Service.id.asc())

    services = query.all()
    return success_response(
        {"services": [s.to_dict() for s in services]},
        meta={"count": len(services)},
    )


@services_bp.get("/api/services/<int:service_id>")
def get_service(service_id: int):
    service = db.session.get(Service, service_id)
    user = getattr(g, "current_user", None) or load_current_user()
    is_admin = bool(user and user.role == "admin")

    if service is None or (not service.is_active and not is_admin):
        return error_response("Service not found.", 404)
    return success_response({"service": service.to_dict()})


@services_bp.post("/api/admin/services")
@admin_required
def admin_create_service():
    payload = request.get_json(silent=True) or {}
    try:
        cleaned = validate_service_payload(payload, partial=False)
    except ValidationError as err:
        return error_response(err.message, 400, err.fields)

    service = Service(
        service_name=cleaned["service_name"],
        category=cleaned["category"],
        description=cleaned["description"],
        base_price=cleaned["base_price"],
        is_active=cleaned.get("is_active", True),
    )
    db.session.add(service)
    db.session.commit()
    return success_response(
        {"service": service.to_dict()},
        message="Service created successfully.",
        status_code=201,
    )


@services_bp.put("/api/admin/services/<int:service_id>")
@admin_required
def admin_update_service(service_id: int):
    service = db.session.get(Service, service_id)
    if service is None:
        return error_response("Service not found.", 404)

    payload = request.get_json(silent=True) or {}
    try:
        cleaned = validate_service_payload(payload, partial=True)
    except ValidationError as err:
        return error_response(err.message, 400, err.fields)

    if not cleaned:
        return error_response("No valid fields provided for update.", 400)

    for key, value in cleaned.items():
        setattr(service, key, value)
    db.session.commit()

    return success_response(
        {"service": service.to_dict()},
        message="Service updated successfully.",
    )


@services_bp.delete("/api/admin/services/<int:service_id>")
@admin_required
def admin_deactivate_service(service_id: int):
    service = db.session.get(Service, service_id)
    if service is None:
        return error_response("Service not found.", 404)

    # Soft deactivate so existing historical bookings keep referential integrity
    service.is_active = False
    db.session.commit()
    return success_response(
        {"service": service.to_dict()},
        message="Service deactivated successfully.",
    )

# Backend PR check #17

# Backend PR check #17
