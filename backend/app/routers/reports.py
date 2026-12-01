from __future__ import annotations

import csv
import io
from typing import Literal, Optional

from fastapi import APIRouter, Query
from fastapi.responses import PlainTextResponse, StreamingResponse

from app.database import get_supabase_client
from app.models.schemas import ReportBriefRequest
from app.services import gemini_service
from app.services.analytics_service import build_report_summary, format_report_markdown

router = APIRouter(prefix="/api/reports", tags=["reports"])


def _fetch_report_inputs(client):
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
    return complaints, root_causes, prevention_actions


@router.get("/summary")
def get_report_summary(
    days: int = Query(default=30, ge=1, le=365),
    department: Optional[str] = Query(default=None),
) -> dict:
    client = get_supabase_client()
    complaints, root_causes, prevention_actions = _fetch_report_inputs(client)
    return build_report_summary(
        complaints=complaints,
        root_causes=root_causes,
        prevention_actions=prevention_actions,
        days=days,
        department=department,
    )


@router.post("/executive-brief")
def generate_report_brief(payload: ReportBriefRequest) -> dict:
    client = get_supabase_client()
    complaints, root_causes, prevention_actions = _fetch_report_inputs(client)
    report = build_report_summary(
        complaints=complaints,
        root_causes=root_causes,
        prevention_actions=prevention_actions,
        days=payload.days,
        department=payload.department,
    )
    generated = gemini_service.generate_executive_report_brief(report)

    client.table("ai_intelligence_logs").insert(
        {
            "interaction_type": "executive_report",
            "prompt_or_query": f"Executive report brief ({report['window_days']}d, {report['department_scope']})",
            "model": generated["model"],
            "response_summary": generated["brief"]["executive_summary"][:400],
            "structured_payload": generated["brief"],
            "tokens_used": generated["tokens_used"],
        }
    ).execute()

    return generated


@router.get("/export")
def export_report(
    format: Literal["markdown", "csv"] = Query(default="markdown"),
    days: int = Query(default=30, ge=1, le=365),
    department: Optional[str] = Query(default=None),
):
    client = get_supabase_client()
    complaints, root_causes, prevention_actions = _fetch_report_inputs(client)
    report = build_report_summary(
        complaints=complaints,
        root_causes=root_causes,
        prevention_actions=prevention_actions,
        days=days,
        department=department,
    )

    if format == "markdown":
        md = format_report_markdown(report)
        return PlainTextResponse(
            content=md,
            media_type="text/markdown; charset=utf-8",
            headers={
                "Content-Disposition": "attachment; filename=resolveai-intelligence-report.md"
            },
        )

    output = io.StringIO()
    fieldnames = [
        "department",
        "total_complaints",
        "pending",
        "resolved",
        "repeat",
        "resolution_rate_pct",
        "repeat_rate_pct",
        "avg_resolution_hours",
    ]
    writer = csv.DictWriter(output, fieldnames=fieldnames)
    writer.writeheader()
    for dept in report["department_performance"]:
        writer.writerow(
            {
                "department": dept["department"],
                "total_complaints": dept["count"],
                "pending": dept["pending"],
                "resolved": dept["resolved"],
                "repeat": dept["repeat"],
                "resolution_rate_pct": dept["resolution_rate"],
                "repeat_rate_pct": dept["repeat_rate"],
                "avg_resolution_hours": dept["avg_resolution_hours"] or "",
            }
        )
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=resolveai-department-performance.csv"
        },
    )
