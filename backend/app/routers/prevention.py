from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, Query, status

from app.database import get_supabase_client
from app.models.schemas import (
    GeneratePreventionRequest,
    PreventionActionCreate,
    PreventionActionUpdate,
)
from app.services import gemini_service

router = APIRouter(prefix="/api/prevention", tags=["prevention"])


def _enrich_prevention_items(
    items: list[dict],
    root_causes: list[dict],
    complaints: list[dict],
) -> list[dict]:
    rc_map = {rc["id"]: rc for rc in root_causes if rc.get("id")}
    by_rc: dict[str, list[dict]] = {}
    by_dept: dict[str, list[dict]] = {}

    for comp in complaints:
        summary_row = {
            "id": comp.get("id"),
            "tracking_code": comp.get("tracking_code"),
            "title": comp.get("title"),
            "location": comp.get("location"),
            "status": comp.get("status"),
            "severity": comp.get("severity"),
            "similarity_score": comp.get("similarity_score"),
        }
        rc_id = comp.get("root_cause_id")
        if rc_id:
            by_rc.setdefault(rc_id, []).append(summary_row)
        dept = comp.get("department")
        if dept:
            by_dept.setdefault(dept, []).append(summary_row)

    for item in items:
        rc_id = item.get("root_cause_id")
        rc = rc_map.get(rc_id) if rc_id else None
        item["root_cause"] = rc
        if not item.get("problem_identified"):
            item["problem_identified"] = (
                rc.get("issue_title") if rc else item.get("title")
            )
        if not item.get("underlying_cause"):
            item["underlying_cause"] = (
                rc.get("possible_root_cause") if rc else item.get("rationale")
            )
        if not item.get("expected_impact"):
            pct = item.get("expected_reduction_pct", 40)
            item["expected_impact"] = (
                f"Projected -{pct}% reduction in repeat complaints once implemented."
            )

        supporting = by_rc.get(rc_id, []) if rc_id else []
        if not supporting and item.get("department"):
            supporting = by_dept.get(item["department"], [])[:4]
        item["supporting_complaints"] = supporting[:8]

    return items


@router.get("")
def list_prevention_actions(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    department: Optional[str] = Query(default=None),
) -> dict:
    client = get_supabase_client()
    query = client.table("prevention_actions").select("*").order("created_at", desc=True)
    if status_filter and status_filter != "All":
        query = query.eq("status", status_filter)
    if department and department != "All":
        query = query.eq("department", department)
    items = query.execute().data or []

    root_causes = (
        client.table("root_causes")
        .select("id,issue_title,possible_root_cause,complaint_count,avg_similarity,location")
        .execute()
        .data
        or []
    )
    complaints = (
        client.table("complaints")
        .select("id,tracking_code,title,department,location,status,severity,similarity_score,root_cause_id")
        .order("created_at", desc=True)
        .limit(400)
        .execute()
        .data
        or []
    )

    enriched = _enrich_prevention_items(items, root_causes, complaints)
    return {"items": enriched, "total": len(enriched)}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_prevention_action(payload: PreventionActionCreate) -> dict:
    client = get_supabase_client()
    data = payload.model_dump()
    data["checklist"] = [c.model_dump() for c in payload.checklist]
    if not data.get("problem_identified"):
        data["problem_identified"] = payload.title
    if not data.get("underlying_cause"):
        data["underlying_cause"] = payload.rationale
    if not data.get("expected_impact"):
        data["expected_impact"] = (
            f"Projected -{payload.expected_reduction_pct}% reduction in repeat complaints."
        )
    created = client.table("prevention_actions").insert(data).execute().data
    return {"item": created[0] if created else data}


def _create_playbook_for_root_cause(
    client,
    root_cause: dict,
    target_date: Optional[str] = None,
) -> dict:
    related = (
        client.table("complaints")
        .select("*")
        .eq("root_cause_id", root_cause["id"])
        .limit(15)
        .execute()
        .data
        or []
    )

    generated = gemini_service.generate_prevention_playbook(
        root_cause=root_cause,
        related_complaints=related,
    )
    playbook = generated["playbook"]

    record = {
        "root_cause_id": root_cause["id"],
        "problem_identified": playbook["problem_identified"],
        "underlying_cause": playbook["underlying_cause"],
        "title": playbook["title"],
        "department": root_cause["department"],
        "owner": playbook["owner"],
        "priority": playbook["priority"],
        "status": "pending",
        "target_date": target_date,
        "expected_reduction_pct": playbook["expected_reduction_pct"],
        "actual_reduction_pct": 0,
        "expected_impact": playbook["expected_impact"],
        "rationale": playbook["rationale"],
        "checklist": playbook["checklist"],
    }
    inserted = client.table("prevention_actions").insert(record).execute().data
    client.table("root_causes").update({"status": "mitigating"}).eq("id", root_cause["id"]).execute()

    client.table("ai_intelligence_logs").insert(
        {
            "interaction_type": "prevention_plan",
            "prompt_or_query": f"Preventive recommendation for {root_cause['issue_title']}",
            "model": generated["model"],
            "response_summary": playbook["title"],
            "structured_payload": playbook,
            "tokens_used": generated["tokens_used"],
        }
    ).execute()

    return {
        "item": inserted[0] if inserted else record,
        "model": generated["model"],
        "tokens_used": generated["tokens_used"],
    }


@router.post("/generate", status_code=status.HTTP_201_CREATED)
def generate_prevention_from_root_cause(payload: GeneratePreventionRequest) -> dict:
    client = get_supabase_client()
    rc_rows = (
        client.table("root_causes")
        .select("*")
        .eq("id", payload.root_cause_id)
        .limit(1)
        .execute()
        .data
        or []
    )
    if not rc_rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Root cause cluster not found.",
        )
    return _create_playbook_for_root_cause(client, rc_rows[0], payload.target_date)


@router.post("/generate-all", status_code=status.HTTP_201_CREATED)
def generate_prevention_for_all_root_causes() -> dict:
    client = get_supabase_client()
    root_causes = (
        client.table("root_causes")
        .select("*")
        .order("complaint_count", desc=True)
        .limit(12)
        .execute()
        .data
        or []
    )
    if not root_causes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No root causes found. Run Root Cause Scan before generating preventive recommendations.",
        )

    existing = client.table("prevention_actions").select("root_cause_id").execute().data or []
    covered_ids = {row["root_cause_id"] for row in existing if row.get("root_cause_id")}
    uncovered = [rc for rc in root_causes if rc["id"] not in covered_ids]

    if not uncovered:
        return {
            "generated_count": 0,
            "items": [],
            "tokens_used": 0,
            "message": "All active root causes already have preventive recommendations.",
        }

    created_items: list[dict] = []
    total_tokens = 0
    model_used = ""
    for rc in uncovered[:6]:
        res = _create_playbook_for_root_cause(client, rc)
        created_items.append(res["item"])
        total_tokens += res["tokens_used"]
        model_used = res["model"]

    return {
        "generated_count": len(created_items),
        "items": created_items,
        "model": model_used,
        "tokens_used": total_tokens,
    }


@router.patch("/{action_id}")
def update_prevention_action(action_id: str, payload: PreventionActionUpdate) -> dict:
    client = get_supabase_client()
    updates = payload.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update.")
    if "checklist" in updates and payload.checklist is not None:
        updates["checklist"] = [item.model_dump() for item in payload.checklist]

    resp = client.table("prevention_actions").update(updates).eq("id", action_id).execute()
    rows = resp.data or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prevention plan not found.")
    updated = rows[0]

    # Sync linked root-cause lifecycle status cleanly
    rc_id = updated.get("root_cause_id")
    if rc_id and "status" in updates:
        if updates["status"] == "implemented":
            client.table("root_causes").update({"status": "resolved"}).eq("id", rc_id).execute()
        elif updates["status"] in ("under_review", "approved"):
            client.table("root_causes").update({"status": "mitigating"}).eq("id", rc_id).execute()

    return {"item": updated}


@router.delete("/{action_id}")
def delete_prevention_action(action_id: str) -> dict:
    client = get_supabase_client()
    resp = client.table("prevention_actions").delete().eq("id", action_id).execute()
    if not resp.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prevention plan not found.")
    return {"deleted": True, "id": action_id}
