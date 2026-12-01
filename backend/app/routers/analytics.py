from __future__ import annotations

import csv
import io
from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse

from app.database import get_supabase_client
from app.services.analytics_service import compute_overview_metrics

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/overview")
def get_overview(days: int = Query(default=30, ge=1, le=365)) -> dict:
    client = get_supabase_client()
    complaints = (
        client.table("complaints")
        .select("*")
        .order("created_at", desc=True)
        .limit(1000)
        .execute()
        .data
        or []
    )
    root_causes = client.table("root_causes").select("*").execute().data or []
    prevention_actions = client.table("prevention_actions").select("*").execute().data or []

    metrics = compute_overview_metrics(
        complaints=complaints,
        root_causes=root_causes,
        prevention_actions=prevention_actions,
        days=days,
    )
    metrics["recent_complaints"] = complaints[:6]
    metrics["top_root_causes"] = sorted(
        root_causes, key=lambda r: r.get("complaint_count", 0), reverse=True
    )[:5]
    return metrics


@router.get("/export")
def export_complaints_csv() -> StreamingResponse:
    client = get_supabase_client()
    complaints = (
        client.table("complaints")
        .select("tracking_code,title,department,location,status,severity,is_repeat,similarity_score,ai_category,created_at")
        .order("created_at", desc=True)
        .limit(2000)
        .execute()
        .data
        or []
    )
    output = io.StringIO()
    fieldnames = [
        "tracking_code",
        "title",
        "department",
        "location",
        "status",
        "severity",
        "is_repeat",
        "similarity_score",
        "ai_category",
        "created_at",
    ]
    writer = csv.DictWriter(output, fieldnames=fieldnames)
    writer.writeheader()
    for row in complaints:
        writer.writerow({k: row.get(k, "") for k in fieldnames})

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=resolveai-grievances.csv"},
    )
