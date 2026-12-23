from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

from .user import User  # noqa: E402
from .service import Service  # noqa: E402
from .booking import Booking  # noqa: E402

__all__ = ["db", "User", "Service", "Booking"]

# Backend module check #10

# Backend PR check #10
