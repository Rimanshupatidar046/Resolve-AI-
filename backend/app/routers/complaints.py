from __future__ import annotations

from datetime import datetime, timezone
import random
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, status

from app.config import get_settings
from app.database import get_supabase_client
from app.models.schemas import ComplaintCreate, ComplaintUpdate
from app.services import gemini_service

router = APIRouter(prefix="/api/complaints", tags=["complaints"])


def _generate_tracking_code(existing_codes: set[str]) -> str:
    year = datetime.now(timezone.utc).year
    for _ in range(25):
        code = f"RS-{year}-{random.randint(1000, 9999)}"
        if code not in existing_codes:
            return code
    return f"RS-{year}-{int(datetime.now(timezone.utc).timestamp()) % 100000}"


@router.get("")
def list_complaints(
    q: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    severity: Optional[str] = Query(default=None),
    is_repeat: Optional[bool] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
) -> dict:
    client = get_supabase_client()
    query = client.table("complaints").select("*").order("created_at", desc=True).limit(limit)

    if department and department != "All":
        query = query.eq("department", department)
    if status_filter and status_filter != "All":
        query = query.eq("status", status_filter)
    if severity and severity != "All":
        query = query.eq("severity", severity)
    if is_repeat is not None:
        query = query.eq("is_repeat", is_repeat)

    rows = query.execute().data or []

    if q and q.strip():
        needle = q.strip().lower()
        rows = [
            r
            for r in rows
            if needle in (r.get("title") or "").lower()
            or needle in (r.get("description") or "").lower()
            or needle in (r.get("tracking_code") or "").lower()
            or needle in (r.get("department") or "").lower()
            or needle in (r.get("location") or "").lower()
        ]

    return {"items": rows, "total": len(rows)}


@router.get("/track/{tracking_code}")
def track_complaint(tracking_code: str) -> dict:
    client = get_supabase_client()
    resp = (
        client.table("complaints")
        .select("*")
        .eq("tracking_code", tracking_code.strip().upper())
        .limit(1)
        .execute()
    )
    rows = resp.data or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No grievance found with tracking code {tracking_code}.",
        )
    complaint = rows[0]
    root_cause = None
    if complaint.get("root_cause_id"):
        rc_rows = (
            client.table("root_causes")
            .select("*")
            .eq("id", complaint["root_cause_id"])
            .limit(1)
            .execute()
            .data
            or []
        )
        root_cause = rc_rows[0] if rc_rows else None

    return {"complaint": complaint, "root_cause": root_cause}


@router.get("/{complaint_id}")
def get_complaint(complaint_id: str) -> dict:
    client = get_supabase_client()
    rows = (
        client.table("complaints")
        .select("*")
        .eq("id", complaint_id)
        .limit(1)
        .execute()
        .data
        or []
    )
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")
    complaint = rows[0]

    root_cause = None
    similar_complaints: list[dict] = []
    if complaint.get("root_cause_id"):
        rc_rows = (
            client.table("root_causes")
            .select("*")
            .eq("id", complaint["root_cause_id"])
            .limit(1)
            .execute()
            .data
            or []
        )
        root_cause = rc_rows[0] if rc_rows else None
        similar_complaints = (
            client.table("complaints")
            .select("id,tracking_code,title,department,location,status,similarity_score,created_at")
            .eq("root_cause_id", complaint["root_cause_id"])
            .neq("id", complaint_id)
            .order("created_at", desc=True)
            .limit(6)
            .execute()
            .data
            or []
        )

    return {
        "complaint": complaint,
        "root_cause": root_cause,
        "similar_complaints": similar_complaints,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_complaint(payload: ComplaintCreate) -> dict:
    client = get_supabase_client()
    settings = get_settings()

    existing_rows = (
        client.table("complaints")
        .select("id,tracking_code,title,description,department,location,root_cause_id")
        .order("created_at", desc=True)
        .limit(60)
        .execute()
        .data
        or []
    )
    existing_codes = {r["tracking_code"] for r in existing_rows if r.get("tracking_code")}
    tracking_code = _generate_tracking_code(existing_codes)

    insert_data: dict = {
        "tracking_code": tracking_code,
        "title": payload.title.strip(),
        "description": payload.description.strip(),
        "department": payload.department.strip(),
        "location": payload.location.strip(),
        "status": "pending",
        "severity": payload.severity,
        "reporter_name": payload.reporter_name.strip() if payload.reporter_name else None,
        "reporter_email": payload.reporter_email.strip() if payload.reporter_email else None,
        "is_repeat": False,
        "repeat_count": 1,
    }

    ai_status = "disabled"
    ai_error: Optional[str] = None
    matched_codes: list[str] = []

    if payload.auto_analyze:
        if settings.gemini_configured:
            try:
                analysis = gemini_service.triage_complaint(
                    title=insert_data["title"],
                    description=insert_data["description"],
                    department=insert_data["department"],
                    location=insert_data["location"],
                    existing_complaints=existing_rows,
                )
                triage = analysis["triage"]
                insert_data.update(
                    {
                        "severity": triage["severity"],
                        "ai_summary": triage["ai_summary"],
                        "ai_category": triage["ai_category"],
                        "ai_recommended_action": triage["recommended_action"],
                        "ai_confidence": triage["confidence"],
                        "is_repeat": analysis["is_repeat"],
                        "similarity_score": analysis["similarity_score"],
                        "root_cause_id": analysis["matched_root_cause_id"],
                        "repeat_count": 1 + len(analysis["matched_tracking_codes"]),
                    }
                )
                matched_codes = analysis["matched_tracking_codes"]
                ai_status = "analyzed"

                client.table("ai_intelligence_logs").insert(
                    {
                        "interaction_type": "triage",
                        "prompt_or_query": f"{tracking_code}: {insert_data['title']}",
                        "model": analysis["model"],
                        "response_summary": triage["ai_summary"],
                        "structured_payload": triage,
                        "tokens_used": analysis["tokens_used"],
                    }
                ).execute()
            except Exception as exc:  # noqa: BLE001
                ai_status = "error"
                ai_error = str(exc)
        else:
            ai_status = "skipped_gemini_not_configured"

    created = client.table("complaints").insert(insert_data).execute().data
    record = created[0] if created else insert_data

    return {
        "complaint": record,
        "ai_status": ai_status,
        "ai_error": ai_error,
        "matched_tracking_codes": matched_codes,
    }


@router.patch("/{complaint_id}")
def update_complaint(complaint_id: str, payload: ComplaintUpdate) -> dict:
    client = get_supabase_client()
    updates = payload.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update.")

    if updates.get("status") == "resolved":
        updates["resolved_at"] = datetime.now(timezone.utc).isoformat()
    elif "status" in updates and updates["status"] != "resolved":
        updates["resolved_at"] = None

    resp = client.table("complaints").update(updates).eq("id", complaint_id).execute()
    rows = resp.data or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")
    return {"complaint": rows[0]}


@router.delete("/{complaint_id}")
def delete_complaint(complaint_id: str) -> dict:
    client = get_supabase_client()
    resp = client.table("complaints").delete().eq("id", complaint_id).execute()
    if not resp.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")
    return {"deleted": True, "id": complaint_id}
