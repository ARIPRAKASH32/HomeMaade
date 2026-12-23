"""Consistent JSON response helpers for all HomeMaade API endpoints."""

from __future__ import annotations

from typing import Any

from flask import jsonify


def success_response(
    data: Any = None,
    message: str | None = None,
    status_code: int = 200,
    meta: dict[str, Any] | None = None,
):
    payload: dict[str, Any] = {"ok": True}
    if message:
        payload["message"] = message
    if data is not None:
        payload["data"] = data
    if meta:
        payload["meta"] = meta
    return jsonify(payload), status_code


def error_response(
    message: str,
    status_code: int = 400,
    fields: dict[str, str] | None = None,
):
    payload: dict[str, Any] = {"ok": False, "error": message}
    if fields:
        payload["fields"] = fields
    return jsonify(payload), status_code

# Backend PR check #27
