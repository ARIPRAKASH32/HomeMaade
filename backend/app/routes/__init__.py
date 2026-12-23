from .admin import admin_bp
from .auth import auth_bp
from .bookings import bookings_bp
from .dashboard import dashboard_bp
from .profile import profile_bp
from .services import services_bp

__all__ = [
    "admin_bp",
    "auth_bp",
    "bookings_bp",
    "dashboard_bp",
    "profile_bp",
    "services_bp",
]

# Backend PR check #14
