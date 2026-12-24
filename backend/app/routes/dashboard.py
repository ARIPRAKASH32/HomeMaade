"""Customer and admin dashboard summary API routes."""

from __future__ import annotations

from flask import Blueprint, g

from app.services.dashboard_service import get_admin_dashboard, get_customer_dashboard
from app.utils.auth import admin_required, customer_required
from app.utils.responses import success_response

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")


@dashboard_bp.get("/customer")
@customer_required
def customer_dashboard():
    return success_response(get_customer_dashboard(g.current_user))


@dashboard_bp.get("/admin")
@admin_required
def admin_dashboard():
    return success_response(get_admin_dashboard())

# Backend PR check #19

# Backend PR check #19
