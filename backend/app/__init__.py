"""Flask application factory for the HomeMaade backend."""

from __future__ import annotations

from pathlib import Path

from flask import Flask, request
from sqlalchemy import event
from sqlalchemy.engine import Engine
from werkzeug.exceptions import HTTPException

from app.config import get_config
from app.models import db
from app.utils.auth import load_current_user
from app.utils.responses import error_response, success_response


@event.listens_for(Engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, connection_record) -> None:  # pragma: no cover
    cursor = dbapi_connection.cursor()
    try:
        cursor.execute("PRAGMA foreign_keys=ON")
    except Exception:
        pass
    finally:
        cursor.close()


def create_app(config_name: str | None = None) -> Flask:
    app = Flask(__name__)
    cfg_cls = get_config(config_name)
    app.config.from_object(cfg_cls)

    # Ensure instance/ exists for the SQLite database file
    instance_dir = Path(app.root_path).parent / "instance"
    instance_dir.mkdir(parents=True, exist_ok=True)

    db.init_app(app)

    # Register API blueprints
    from app.routes import (
        admin_bp,
        auth_bp,
        bookings_bp,
        dashboard_bp,
        profile_bp,
        services_bp,
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(services_bp)
    app.register_blueprint(bookings_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(profile_bp)

    @app.before_request
    def _attach_user() -> None:
        load_current_user()

    @app.after_request
    def _security_and_cors_headers(response):
        origin = request.headers.get("Origin")
        allowed = app.config.get("ALLOWED_ORIGINS", [])
        if origin and origin in allowed:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
            response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-CSRFToken, X-CSRF-Token"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            response.headers["Vary"] = "Origin"
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "same-origin")
        return response

    @app.route("/api/health", methods=["GET"])
    def health():
        return success_response({"status": "healthy", "service": "HomeMaade API"})

    @app.errorhandler(400)
    def handle_400(err):
        return error_response(getattr(err, "description", "Bad request."), 400)

    @app.errorhandler(401)
    def handle_401(err):
        return error_response("Authentication required.", 401)

    @app.errorhandler(403)
    def handle_403(err):
        return error_response("Access forbidden.", 403)

    @app.errorhandler(404)
    def handle_404(err):
        return error_response("Requested resource was not found.", 404)

    @app.errorhandler(405)
    def handle_405(err):
        return error_response("HTTP method not allowed on this endpoint.", 405)

    @app.errorhandler(413)
    def handle_413(err):
        return error_response("Request payload is too large.", 413)

    @app.errorhandler(Exception)
    def handle_unexpected(err):
        if isinstance(err, HTTPException):
            return error_response(err.description or err.name, err.code or 500)
        app.logger.exception("Unhandled server error: %s", err)
        db.session.rollback()
        return error_response("An unexpected server error occurred.", 500)

    return app

# Backend module check #7

# Backend PR check #7

# Backend PR check #15
