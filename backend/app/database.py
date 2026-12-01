from __future__ import annotations

from fastapi import HTTPException, status
from supabase import Client, create_client

from app.config import get_settings


class SupabaseNotConfiguredError(HTTPException):
    def __init__(self) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "SUPABASE_NOT_CONFIGURED",
                "message": (
                    "Supabase credentials are not configured. Set SUPABASE_URL and "
                    "SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_ANON_KEY) in backend/.env."
                ),
            },
        )


def get_supabase_client() -> Client:
    settings = get_settings()
    if not settings.supabase_configured:
        raise SupabaseNotConfiguredError()
    return create_client(settings.supabase_url, settings.active_supabase_key)


def check_supabase_connection() -> dict:
    settings = get_settings()
    if not settings.supabase_configured:
        return {
            "configured": False,
            "connected": False,
            "schema_ready": False,
            "error": "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY.",
        }
    try:
        client = create_client(settings.supabase_url, settings.active_supabase_key)
        client.table("complaints").select("id").limit(1).execute()
        return {
            "configured": True,
            "connected": True,
            "schema_ready": True,
            "error": None,
        }
    except Exception as exc:  # noqa: BLE001
        msg = str(exc)
        schema_missing = "relation" in msg.lower() or "does not exist" in msg.lower() or "pgrst" in msg.lower()
        return {
            "configured": True,
            "connected": True if schema_missing else False,
            "schema_ready": False,
            "error": msg,
        }
