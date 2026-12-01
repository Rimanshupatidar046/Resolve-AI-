from __future__ import annotations

from pathlib import Path
from fastapi import APIRouter

from app.config import get_settings, reload_settings
from app.database import check_supabase_connection, get_supabase_client
from app.services.seed_data import build_seed_complaints

router = APIRouter(tags=["health"])

SCHEMA_PATH = Path(__file__).resolve().parent.parent.parent / "supabase" / "schema.sql"


@router.get("/api/health")
def health_check() -> dict:
    settings = reload_settings()
    sb_status = check_supabase_connection()
    gemini_status = {
        "configured": settings.gemini_configured,
        "model": settings.gemini_model,
        "embedding_model": settings.gemini_embedding_model,
    }
    ready = bool(sb_status["connected"] and sb_status["schema_ready"] and gemini_status["configured"])
    return {
        "status": "ready" if ready else "setup_required",
        "supabase": sb_status,
        "gemini": gemini_status,
    }


@router.get("/api/setup/schema")
def get_schema_sql() -> dict:
    sql_text = SCHEMA_PATH.read_text(encoding="utf-8") if SCHEMA_PATH.is_file() else ""
    return {
        "filename": "backend/supabase/schema.sql",
        "sql": sql_text,
    }


@router.post("/api/setup/seed")
def seed_sample_complaints() -> dict:
    client = get_supabase_client()
    existing = client.table("complaints").select("tracking_code").execute().data or []
    existing_codes = {row["tracking_code"] for row in existing}

    rows = [row for row in build_seed_complaints() if row["tracking_code"] not in existing_codes]
    if not rows:
        return {
            "inserted": 0,
            "message": "Sample complaints already exist in Supabase.",
        }

    resp = client.table("complaints").insert(rows).execute()
    inserted_count = len(resp.data or rows)
    return {
        "inserted": inserted_count,
        "message": (
            f"Inserted {inserted_count} sample complaints into Supabase. "
            "Run Root Cause Scan to cluster and analyze them with Gemini."
        ),
    }
