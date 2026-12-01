from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, Query, status

from app.database import get_supabase_client
from app.models.schemas import IntelligenceQueryRequest
from app.services import gemini_service

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/analyze-complaint/{complaint_id}")
def analyze_single_complaint(complaint_id: str) -> dict:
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
    target = rows[0]

    others = (
        client.table("complaints")
        .select("id,tracking_code,title,description,department,location,root_cause_id")
        .neq("id", complaint_id)
        .order("created_at", desc=True)
        .limit(60)
        .execute()
        .data
        or []
    )

    analysis = gemini_service.triage_complaint(
        title=target["title"],
        description=target["description"],
        department=target["department"],
        location=target["location"],
        existing_complaints=others,
    )
    triage = analysis["triage"]
    update_fields = {
        "severity": triage["severity"],
        "ai_summary": triage["ai_summary"],
        "ai_category": triage["ai_category"],
        "ai_recommended_action": triage["recommended_action"],
        "ai_confidence": triage["confidence"],
        "is_repeat": analysis["is_repeat"],
        "similarity_score": analysis["similarity_score"],
        "repeat_count": max(1, 1 + len(analysis["matched_tracking_codes"])),
    }
    if analysis["matched_root_cause_id"]:
        update_fields["root_cause_id"] = analysis["matched_root_cause_id"]

    updated = client.table("complaints").update(update_fields).eq("id", complaint_id).execute().data
    client.table("ai_intelligence_logs").insert(
        {
            "interaction_type": "triage",
            "prompt_or_query": f"{target['tracking_code']}: {target['title']}",
            "model": analysis["model"],
            "response_summary": triage["ai_summary"],
            "structured_payload": triage,
            "tokens_used": analysis["tokens_used"],
        }
    ).execute()

    return {
        "complaint": updated[0] if updated else {**target, **update_fields},
        "triage": triage,
        "matched_tracking_codes": analysis["matched_tracking_codes"],
        "tokens_used": analysis["tokens_used"],
        "model": analysis["model"],
    }


@router.post("/scan-root-causes")
def scan_root_causes() -> dict:
    client = get_supabase_client()
    complaints = (
        client.table("complaints")
        .select("*")
        .order("created_at", desc=True)
        .limit(120)
        .execute()
        .data
        or []
    )
    if len(complaints) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least 2 complaints are required in Supabase to run semantic root-cause clustering.",
        )

    scan = gemini_service.cluster_and_synthesize_root_causes(complaints)
    clusters = scan["clusters"]

    # Clear previous root_cause links for re-clustered items & insert fresh root causes
    # Keep existing root causes cleanly replaced for repeatable live scans
    client.table("complaints").update({"root_cause_id": None}).neq("id", "00000000-0000-0000-0000-000000000000").execute()
    client.table("root_causes").delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()

    created_clusters: list[dict] = []
    for cluster in clusters:
        rc_payload = {
            "issue_title": cluster["issue_title"],
            "department": cluster["department"],
            "location": cluster["location"],
            "complaint_count": cluster["complaint_count"],
            "avg_similarity": cluster["avg_similarity"],
            "severity": cluster["severity"],
            "possible_root_cause": cluster["possible_root_cause"],
            "causal_chain": cluster["causal_chain"],
            "recommended_action": cluster["recommended_action"],
            "evidence_summary": cluster["evidence_summary"],
            "status": "active",
        }
        inserted = client.table("root_causes").insert(rc_payload).execute().data or []
        rc_row = inserted[0] if inserted else rc_payload
        created_clusters.append(rc_row)

        rc_id = rc_row.get("id")
        if rc_id:
            for cid in cluster["complaint_ids"]:
                client.table("complaints").update(
                    {
                        "root_cause_id": rc_id,
                        "is_repeat": True,
                        "repeat_count": cluster["complaint_count"],
                        "similarity_score": cluster["avg_similarity"],
                    }
                ).eq("id", cid).execute()

    client.table("ai_intelligence_logs").insert(
        {
            "interaction_type": "root_cause_scan",
            "prompt_or_query": f"Clustered {len(complaints)} complaints into {len(created_clusters)} root causes",
            "model": scan["model"],
            "response_summary": f"Synthesized {len(created_clusters)} systemic root-cause clusters via Gemini embeddings + reasoning.",
            "structured_payload": {"cluster_count": len(created_clusters)},
            "tokens_used": scan["tokens_used"],
        }
    ).execute()

    return {
        "root_causes": created_clusters,
        "scanned_complaints": len(complaints),
        "tokens_used": scan["tokens_used"],
        "model": scan["model"],
    }


@router.get("/root-causes")
def list_root_causes(
    department: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
) -> dict:
    client = get_supabase_client()
    query = client.table("root_causes").select("*").order("complaint_count", desc=True)
    if department and department != "All":
        query = query.eq("department", department)
    if status_filter and status_filter != "All":
        query = query.eq("status", status_filter)
    items = query.execute().data or []

    # Attach sample linked complaints for evidence transparency
    complaints = (
        client.table("complaints")
        .select("id,tracking_code,title,location,status,similarity_score,root_cause_id,created_at")
        .order("created_at", desc=True)
        .limit(300)
        .execute()
        .data
        or []
    )
    by_rc: dict[str, list[dict]] = {}
    for c in complaints:
        rc_id = c.get("root_cause_id")
        if rc_id:
            by_rc.setdefault(rc_id, []).append(c)

    for rc in items:
        rc["linked_complaints"] = by_rc.get(rc["id"], [])[:8]

    return {"items": items, "total": len(items)}


@router.post("/query")
def run_intelligence_query(payload: IntelligenceQueryRequest) -> dict:
    client = get_supabase_client()
    complaints = (
        client.table("complaints")
        .select("*")
        .order("created_at", desc=True)
        .limit(120)
        .execute()
        .data
        or []
    )
    root_causes = (
        client.table("root_causes")
        .select("*")
        .order("complaint_count", desc=True)
        .limit(30)
        .execute()
        .data
        or []
    )

    response = gemini_service.query_grievance_intelligence(
        question=payload.question,
        complaints=complaints,
        root_causes=root_causes,
        department=payload.department if payload.department != "All" else None,
        previous_interaction_id=payload.previous_interaction_id,
    )

    client.table("ai_intelligence_logs").insert(
        {
            "interaction_type": "query",
            "prompt_or_query": payload.question,
            "model": response["model"],
            "response_summary": response["result"]["executive_answer"][:400],
            "structured_payload": response["result"],
            "tokens_used": response["tokens_used"],
        }
    ).execute()

    return response


@router.get("/logs")
def list_ai_logs(limit: int = Query(default=20, ge=1, le=100)) -> dict:
    client = get_supabase_client()
    rows = (
        client.table("ai_intelligence_logs")
        .select("*")
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
        .data
        or []
    )
    return {"items": rows, "total": len(rows)}
