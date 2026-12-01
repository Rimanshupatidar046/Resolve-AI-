from __future__ import annotations

import uuid
from typing import Any, Optional

import numpy as np
from fastapi import HTTPException, status
from google import genai

from app.config import get_settings
from app.models.schemas import (
    ComplaintTriageResult,
    IntelligenceQueryResult,
    PreventionPlaybookResult,
    ReportBriefResult,
    RootCauseSynthesis,
)


class GeminiNotConfiguredError(HTTPException):
    def __init__(self) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "GEMINI_NOT_CONFIGURED",
                "message": (
                    "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to backend/.env "
                    "to run live Gemini root-cause intelligence."
                ),
            },
        )


def _get_client() -> genai.Client:
    settings = get_settings()
    if not settings.gemini_configured:
        raise GeminiNotConfiguredError()
    return genai.Client(api_key=settings.gemini_api_key)


def _extract_tokens(interaction: Any) -> int:
    usage = getattr(interaction, "usage", None)
    if usage is None:
        return 0
    total = getattr(usage, "total_tokens", None)
    if isinstance(total, int):
        return total
    return 0


def _cosine_similarity(vec_a: list[float], vec_b: list[float]) -> float:
    a = np.asarray(vec_a, dtype=np.float32)
    b = np.asarray(vec_b, dtype=np.float32)
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0.0:
        return 0.0
    return float(np.dot(a, b) / denom)


def embed_texts(texts: list[str], task_type: str = "CLUSTERING") -> list[list[float]]:
    """Generate real vector embeddings via Gemini Embeddings API."""
    if not texts:
        return []
    settings = get_settings()
    client = _get_client()
    model = settings.gemini_embedding_model

    vectors: list[list[float]] = []
    # Batch in chunks of 32 for reliability
    chunk_size = 32
    for start in range(0, len(texts), chunk_size):
        batch = texts[start : start + chunk_size]
        if model == "gemini-embedding-2":
            prefix = (
                "task: clustering | query: "
                if task_type == "CLUSTERING"
                else "task: sentence similarity | query: "
            )
            for item in batch:
                resp = client.models.embed_content(
                    model=model,
                    contents=f"{prefix}{item}",
                )
                vectors.append(list(resp.embeddings[0].values))
        else:
            resp = client.models.embed_content(
                model=model,
                contents=batch,
                config={"task_type": task_type},
            )
            for emb in resp.embeddings:
                vectors.append(list(emb.values))
    return vectors


def triage_complaint(
    *,
    title: str,
    description: str,
    department: str,
    location: str,
    existing_complaints: list[dict[str, Any]],
) -> dict[str, Any]:
    """Run real Gemini triage and semantic similarity check against existing complaints."""
    settings = get_settings()
    client = _get_client()

    prompt = (
        f"Analyze this newly submitted grievance:\n"
        f"- Title: {title}\n"
        f"- Department: {department}\n"
        f"- Location: {location}\n"
        f"- Description: {description}\n"
    )
    interaction = client.interactions.create(
        model=settings.gemini_model,
        system_instruction=(
            "You are ResolveAI's grievance triage and root-cause analyst. "
            "Distinguish symptoms from systemic root causes, assign accurate operational severity, "
            "and recommend concrete remediation."
        ),
        input=prompt,
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": ComplaintTriageResult.model_json_schema(),
        },
    )
    triage = ComplaintTriageResult.model_validate_json(interaction.output_text)
    tokens_used = _extract_tokens(interaction)

    # Check real semantic similarity against existing complaints via embeddings
    is_repeat = False
    max_similarity = 0.0
    matched_root_cause_id: Optional[str] = None
    matched_codes: list[str] = []

    recent = existing_complaints[:40]
    if recent:
        target_text = f"[{department}] {title}: {description}"
        candidate_texts = [
            f"[{c.get('department', '')}] {c.get('title', '')}: {c.get('description', '')}"
            for c in recent
        ]
        all_vectors = embed_texts([target_text, *candidate_texts], task_type="SEMANTIC_SIMILARITY")
        target_vec = all_vectors[0]
        scored: list[tuple[float, dict[str, Any]]] = []
        for idx, comp in enumerate(recent):
            sim = _cosine_similarity(target_vec, all_vectors[idx + 1]) * 100.0
            scored.append((sim, comp))
        scored.sort(key=lambda item: item[0], reverse=True)
        if scored:
            max_similarity = round(max(0.0, min(99.9, scored[0][0])), 2)
            for sim, comp in scored[:5]:
                if sim >= 78.0:
                    is_repeat = True
                    if comp.get("tracking_code"):
                        matched_codes.append(comp["tracking_code"])
                    if not matched_root_cause_id and comp.get("root_cause_id"):
                        matched_root_cause_id = comp["root_cause_id"]

    return {
        "triage": triage.model_dump(),
        "is_repeat": is_repeat,
        "similarity_score": max_similarity if is_repeat or max_similarity >= 50.0 else None,
        "matched_root_cause_id": matched_root_cause_id,
        "matched_tracking_codes": matched_codes,
        "model": settings.gemini_model,
        "tokens_used": tokens_used,
    }


def cluster_and_synthesize_root_causes(
    complaints: list[dict[str, Any]],
) -> dict[str, Any]:
    """Cluster complaints with Gemini embeddings + synthesize systemic root causes with Gemini 3.8 Flash."""
    settings = get_settings()
    client = _get_client()

    if len(complaints) < 2:
        return {
            "clusters": [],
            "model": settings.gemini_model,
            "tokens_used": 0,
        }

    # Cap at 120 most recent complaints for responsive single-call analysis
    batch = complaints[:120]
    texts = [
        f"Department: {c.get('department')} | Location: {c.get('location')} | "
        f"Title: {c.get('title')} | Description: {c.get('description')}"
        for c in batch
    ]
    vectors = embed_texts(texts, task_type="CLUSTERING")

    # Connected-components clustering via cosine similarity >= 0.78 within same or related issue space
    n = len(batch)
    visited = [False] * n
    threshold = 0.78
    raw_clusters: list[tuple[list[int], float]] = []

    for i in range(n):
        if visited[i]:
            continue
        queue = [i]
        visited[i] = True
        component: list[int] = []
        pair_sims: list[float] = []
        while queue:
            curr = queue.pop(0)
            component.append(curr)
            for j in range(n):
                if not visited[j]:
                    sim = _cosine_similarity(vectors[curr], vectors[j])
                    if sim >= threshold:
                        visited[j] = True
                        queue.append(j)
                        pair_sims.append(sim * 100.0)
        if len(component) >= 2:
            avg_sim = round(sum(pair_sims) / max(1, len(pair_sims)), 2)
            raw_clusters.append((component, avg_sim))

    # Fallback: if embeddings find very tight distinct topics by department with >=2 items at 0.70 threshold
    if not raw_clusters:
        visited = [False] * n
        for i in range(n):
            if visited[i]:
                continue
            queue = [i]
            visited[i] = True
            component = []
            pair_sims = []
            while queue:
                curr = queue.pop(0)
                component.append(curr)
                for j in range(n):
                    if not visited[j]:
                        sim = _cosine_similarity(vectors[curr], vectors[j])
                        if sim >= 0.70:
                            visited[j] = True
                            queue.append(j)
                            pair_sims.append(sim * 100.0)
            if len(component) >= 2:
                avg_sim = round(sum(pair_sims) / max(1, len(pair_sims)), 2)
                raw_clusters.append((component, avg_sim))

    # Sort largest clusters first, synthesize top 8
    raw_clusters.sort(key=lambda item: len(item[0]), reverse=True)
    synthesized: list[dict[str, Any]] = []
    total_tokens = 0

    for indices, avg_sim in raw_clusters[:8]:
        cluster_items = [batch[idx] for idx in indices]
        dept_counts: dict[str, int] = {}
        loc_counts: dict[str, int] = {}
        for item in cluster_items:
            d = item.get("department", "General")
            l = item.get("location", "Multiple Regions")
            dept_counts[d] = dept_counts.get(d, 0) + 1
            loc_counts[l] = loc_counts.get(l, 0) + 1
        primary_dept = max(dept_counts, key=dept_counts.get)
        primary_loc = ", ".join(sorted(loc_counts, key=loc_counts.get, reverse=True)[:2])

        snippets = "\n".join(
            f"- [{c.get('tracking_code')}] ({c.get('location')}, {c.get('status')}) "
            f"{c.get('title')}: {c.get('description')}"
            for c in cluster_items[:15]
        )
        prompt = (
            f"You are analyzing a semantically clustered group of {len(cluster_items)} recurring grievances "
            f"(average embedding similarity: {avg_sim:.1f}%, primary department: {primary_dept}, regions: {primary_loc}).\n\n"
            f"Complaint Records:\n{snippets}\n\n"
            f"Synthesize the canonical recurring issue title, the underlying systemic root cause, "
            f"a 3-5 step causal chain, concrete recommended remediation, and evidence summary."
        )
        interaction = client.interactions.create(
            model=settings.gemini_model,
            system_instruction=(
                "You are a senior root-cause intelligence engineer. Identify structural infrastructure, "
                "process, or operational failures behind recurring complaints. Be specific and concise."
            ),
            input=prompt,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": RootCauseSynthesis.model_json_schema(),
            },
        )
        synthesis = RootCauseSynthesis.model_validate_json(interaction.output_text)
        total_tokens += _extract_tokens(interaction)

        synthesized.append(
            {
                "issue_title": synthesis.issue_title,
                "department": primary_dept,
                "location": primary_loc,
                "complaint_count": len(cluster_items),
                "avg_similarity": avg_sim,
                "severity": synthesis.severity,
                "possible_root_cause": synthesis.possible_root_cause,
                "causal_chain": synthesis.causal_chain,
                "recommended_action": synthesis.recommended_action,
                "evidence_summary": synthesis.evidence_summary,
                "complaint_ids": [c["id"] for c in cluster_items],
                "tracking_codes": [c["tracking_code"] for c in cluster_items],
            }
        )

    return {
        "clusters": synthesized,
        "model": settings.gemini_model,
        "tokens_used": total_tokens,
    }


def query_grievance_intelligence(
    *,
    question: str,
    complaints: list[dict[str, Any]],
    root_causes: list[dict[str, Any]],
    department: Optional[str] = None,
    previous_interaction_id: Optional[str] = None,
) -> dict[str, Any]:
    """Answer natural-language analytical questions grounded in live Supabase records via Gemini."""
    settings = get_settings()
    client = _get_client()

    filtered = [
        c for c in complaints
        if not department or c.get("department") == department
    ]
    complaint_context = "\n".join(
        f"- [{c.get('tracking_code')}] dept={c.get('department')} loc={c.get('location')} "
        f"status={c.get('status')} sev={c.get('severity')} repeat={c.get('is_repeat')} | "
        f"{c.get('title')}: {c.get('description')[:220]}"
        for c in filtered[:60]
    ) or "No complaint records found for this scope."

    root_cause_context = "\n".join(
        f"- {rc.get('issue_title')} ({rc.get('department')}, count={rc.get('complaint_count')}, "
        f"sim={rc.get('avg_similarity')}%): {rc.get('possible_root_cause')} -> Action: {rc.get('recommended_action')}"
        for rc in root_causes[:20]
    ) or "No root cause clusters synthesized yet."

    prompt = (
        f"User Question: {question}\n\n"
        f"=== Active Root Cause Clusters ({len(root_causes)} total) ===\n{root_cause_context}\n\n"
        f"=== Grievance Records ({len(filtered)} matching records, showing up to 60) ===\n{complaint_context}\n\n"
        f"Ground every claim and tracking code strictly in the records above. Do not invent records."
    )

    kwargs: dict[str, Any] = {
        "model": settings.gemini_model,
        "system_instruction": (
            "You are ResolveAI Intelligence Copilot for operations leaders. "
            "Provide crisp, factual root-cause intelligence grounded strictly in the provided grievance records. "
            "Only cite tracking codes present in the data."
        ),
        "input": prompt,
        "response_format": {
            "type": "text",
            "mime_type": "application/json",
            "schema": IntelligenceQueryResult.model_json_schema(),
        },
    }
    if previous_interaction_id:
        kwargs["previous_interaction_id"] = previous_interaction_id

    interaction = client.interactions.create(**kwargs)
    parsed = IntelligenceQueryResult.model_validate_json(interaction.output_text)

    return {
        "interaction_id": getattr(interaction, "id", None),
        "model": settings.gemini_model,
        "tokens_used": _extract_tokens(interaction),
        "grounded_complaint_count": len(filtered),
        "result": parsed.model_dump(),
    }


def generate_prevention_playbook(
    *,
    root_cause: dict[str, Any],
    related_complaints: list[dict[str, Any]],
) -> dict[str, Any]:
    """Generate a structured CAPA prevention playbook from a diagnosed root cause via Gemini."""
    settings = get_settings()
    client = _get_client()

    sample_complaints = "\n".join(
        f"- [{c.get('tracking_code')}] ({c.get('location')}) {c.get('title')}: {c.get('description')[:180]}"
        for c in related_complaints[:12]
    ) or "No individual complaints attached."

    prompt = (
        f"Design a systemic repeat-complaint prevention plan for this diagnosed root cause:\n"
        f"- Issue Pattern: {root_cause.get('issue_title')}\n"
        f"- Department: {root_cause.get('department')}\n"
        f"- Location(s): {root_cause.get('location') or 'Multiple regions'}\n"
        f"- Complaint Volume: {root_cause.get('complaint_count', 1)}\n"
        f"- Average Similarity: {root_cause.get('avg_similarity', 0)}%\n"
        f"- Diagnosed Root Cause: {root_cause.get('possible_root_cause')}\n"
        f"- Initial Recommended Action: {root_cause.get('recommended_action')}\n\n"
        f"Supporting Grievances:\n{sample_complaints}"
    )

    interaction = client.interactions.create(
        model=settings.gemini_model,
        system_instruction=(
            "You are a Corrective & Preventive Action (CAPA) planner for enterprise and civic operations. "
            "Create realistic, measurable prevention plans with concrete verification checklists."
        ),
        input=prompt,
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": PreventionPlaybookResult.model_json_schema(),
        },
    )
    playbook = PreventionPlaybookResult.model_validate_json(interaction.output_text)

    checklist = [
        {"id": str(uuid.uuid4())[:8], "step": step, "done": False}
        for step in playbook.checklist_steps
    ]

    return {
        "playbook": {
            "problem_identified": playbook.problem_identified,
            "underlying_cause": playbook.underlying_cause,
            "title": playbook.title,
            "owner": playbook.owner,
            "priority": playbook.priority,
            "expected_reduction_pct": playbook.expected_reduction_pct,
            "expected_impact": playbook.expected_impact,
            "rationale": playbook.rationale,
            "checklist": checklist,
        },
        "model": settings.gemini_model,
        "tokens_used": _extract_tokens(interaction),
    }


def generate_executive_report_brief(report_summary: dict[str, Any]) -> dict[str, Any]:
    """Synthesize an executive report brief from computed Supabase statistics via Gemini."""
    settings = get_settings()
    client = _get_client()

    stats = report_summary.get("complaint_statistics", {})
    recurring = report_summary.get("recurring_issues", [])[:6]
    root_causes = report_summary.get("root_cause_findings", [])[:6]
    preventions = report_summary.get("preventive_recommendations", [])[:6]
    depts = report_summary.get("department_performance", [])[:8]

    prompt = (
        f"Prepare an executive governance brief from these real ResolveAI metrics "
        f"(window: {report_summary.get('window_days', 30)} days, scope: {report_summary.get('department_scope', 'All')}):\n\n"
        f"Complaint Statistics: {stats}\n\n"
        f"Top Recurring Issues: {recurring}\n\n"
        f"Root-Cause Findings: {root_causes}\n\n"
        f"Preventive Recommendations: {preventions}\n\n"
        f"Department Performance: {depts}\n\n"
        f"Strictly ground all numbers and entities in the data above."
    )

    interaction = client.interactions.create(
        model=settings.gemini_model,
        system_instruction=(
            "You are ResolveAI's Chief Operations Intelligence Analyst. Produce concise, "
            "factual executive briefs grounded strictly in the provided statistics."
        ),
        input=prompt,
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": ReportBriefResult.model_json_schema(),
        },
    )
    brief = ReportBriefResult.model_validate_json(interaction.output_text)
    return {
        "brief": brief.model_dump(),
        "model": settings.gemini_model,
        "tokens_used": _extract_tokens(interaction),
    }
