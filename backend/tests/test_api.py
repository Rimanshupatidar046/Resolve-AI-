from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any
from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import app
from app.models.schemas import PreventionActionCreate, PreventionActionUpdate
from app.routers.prevention import _enrich_prevention_items
from app.services.analytics_service import (
    build_report_summary,
    compute_overview_metrics,
    format_report_markdown,
)


client = TestClient(app)


def test_root_endpoint() -> None:
    resp = client.get("/")
    assert resp.status_code == 200
    assert resp.json()["name"] == "ResolveAI Backend"


def test_health_endpoint_reports_clean_status() -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] in ("ready", "setup_required")
    assert "supabase" in body
    assert "gemini" in body


def test_schema_endpoint_returns_latest_prevention_statuses() -> None:
    resp = client.get("/api/setup/schema")
    assert resp.status_code == 200
    sql = resp.json()["sql"]
    assert "create table if not exists public.complaints" in sql
    assert "create table if not exists public.root_causes" in sql
    assert "create table if not exists public.prevention_actions" in sql
    assert "'pending', 'under_review', 'approved', 'implemented'" in sql


def test_unconfigured_endpoints_fail_honestly_without_fake_ai() -> None:
    settings = get_settings()
    if not settings.supabase_configured:
        for method, path, payload in [
            ("GET", "/api/complaints", None),
            ("GET", "/api/analytics/overview", None),
            ("GET", "/api/prevention", None),
            ("GET", "/api/reports/summary", None),
            ("POST", "/api/ai/query", {"question": "What are top causes?"}),
        ]:
            resp = client.request(method, path, json=payload)
            assert resp.status_code == 503
            assert resp.json()["detail"]["code"] == "SUPABASE_NOT_CONFIGURED"


def test_prevention_status_schema_accepts_all_four_admin_statuses() -> None:
    for status_val in ("pending", "under_review", "approved", "implemented"):
        model = PreventionActionUpdate(status=status_val)
        assert model.status == status_val
    created = PreventionActionCreate(
        title="Replace corroded junction valve",
        department="Water Department",
        owner="Hydro Ops",
        rationale="Stops recurring morning outages across Ward 14",
    )
    assert created.status == "pending"


def test_analytics_and_report_calculations_from_records() -> None:
    now = datetime.now(timezone.utc)
    yesterday = (now - timedelta(days=1)).isoformat()
    resolved_at = now.isoformat()
    last_month = (now - timedelta(days=32)).isoformat()

    complaints = [
        {
            "id": "c1",
            "tracking_code": "RS-2026-1001",
            "title": "Morning water cut",
            "department": "Water Department",
            "location": "North District",
            "status": "pending",
            "severity": "high",
            "is_repeat": True,
            "root_cause_id": "rc1",
            "created_at": yesterday,
        },
        {
            "id": "c2",
            "tracking_code": "RS-2026-1002",
            "title": "Low tap pressure",
            "department": "Water Department",
            "location": "North District",
            "status": "resolved",
            "severity": "medium",
            "is_repeat": True,
            "root_cause_id": "rc1",
            "created_at": yesterday,
            "resolved_at": resolved_at,
        },
        {
            "id": "c3",
            "tracking_code": "RS-2026-1003",
            "title": "Transformer trip",
            "department": "Electricity Board",
            "location": "South Zone",
            "status": "escalated",
            "severity": "critical",
            "is_repeat": False,
            "created_at": last_month,
        },
    ]
    root_causes = [
        {
            "id": "rc1",
            "issue_title": "Water supply disruption",
            "department": "Water Department",
            "location": "North District",
            "complaint_count": 2,
            "avg_similarity": 91.5,
            "severity": "high",
            "possible_root_cause": "Corroded feeder line valve drops pressure at peak load",
            "causal_chain": ["Valve corrosion", "Peak pressure drop", "Dry taps"],
            "recommended_action": "Replace main valve assembly",
            "status": "mitigating",
        }
    ]
    prevention_actions = [
        {
            "id": "p1",
            "root_cause_id": "rc1",
            "title": "Upgrade Ward 14 valve assembly",
            "department": "Water Department",
            "owner": "Pipe Maintenance Unit",
            "priority": "high",
            "status": "approved",
            "expected_reduction_pct": 60,
            "rationale": "Eliminates feeder pressure collapse",
        }
    ]

    metrics = compute_overview_metrics(complaints, root_causes, prevention_actions, days=30)
    assert metrics["kpis"]["total_complaints"] == 2
    assert metrics["kpis"]["pending"] == 1
    assert metrics["kpis"]["resolved"] == 1
    assert metrics["kpis"]["repeat"] == 2
    assert metrics["kpis"]["resolution_rate"] == 50.0
    assert len(metrics["trends_monthly"]) == 6
    assert sum(m["total"] for m in metrics["trends_monthly"]) == 3
    assert metrics["recurring_issues"][0]["issue_title"] == "Water supply disruption"

    enriched = _enrich_prevention_items([dict(prevention_actions[0])], root_causes, complaints)
    assert enriched[0]["problem_identified"] == "Water supply disruption"
    assert "Corroded feeder line" in enriched[0]["underlying_cause"]
    assert len(enriched[0]["supporting_complaints"]) == 2

    report = build_report_summary(complaints, root_causes, prevention_actions, days=60)
    assert report["complaint_statistics"]["total"] == 3
    assert len(report["recurring_issues"]) == 1
    assert len(report["root_cause_findings"]) == 1
    assert len(report["preventive_recommendations"]) == 1
    assert len(report["department_performance"]) == 2

    md = format_report_markdown(report)
    assert "## 1. Complaint Statistics" in md
    assert "## 4. Preventive Recommendations" in md
    assert "Water supply disruption" in md


class _FakeResponse:
    def __init__(self, data: Any) -> None:
        self.data = data


class _FakeQuery:
    def __init__(self, rows: list[dict[str, Any]]) -> None:
        self._rows = rows
        self._limit: int | None = None
        self._filters: list[tuple[str, Any]] = []
        self._op = "select"
        self._payload: Any = None

    def select(self, *_args: Any) -> "_FakeQuery":
        self._op = "select"
        return self

    def insert(self, payload: Any) -> "_FakeQuery":
        self._op = "insert"
        self._payload = payload
        return self

    def update(self, payload: dict[str, Any]) -> "_FakeQuery":
        self._op = "update"
        self._payload = payload
        return self

    def delete(self) -> "_FakeQuery":
        self._op = "delete"
        return self

    def eq(self, col: str, val: Any) -> "_FakeQuery":
        self._filters.append((col, val))
        return self

    def neq(self, *_args: Any) -> "_FakeQuery":
        return self

    def order(self, *_args: Any, **_kwargs: Any) -> "_FakeQuery":
        return self

    def limit(self, val: int) -> "_FakeQuery":
        self._limit = val
        return self

    def execute(self) -> _FakeResponse:
        matched = [
            r
            for r in self._rows
            if all(r.get(col) == val for col, val in self._filters)
        ]
        if self._op == "select":
            return _FakeResponse(matched[: self._limit] if self._limit else matched)
        if self._op == "insert":
            items = self._payload if isinstance(self._payload, list) else [self._payload]
            created = []
            for item in items:
                row = {"id": f"fake-{len(self._rows)+1}", "created_at": datetime.now(timezone.utc).isoformat(), **item}
                self._rows.append(row)
                created.append(row)
            return _FakeResponse(created)
        if self._op == "update":
            updated = []
            for r in matched:
                r.update(self._payload)
                updated.append(dict(r))
            return _FakeResponse(updated)
        if self._op == "delete":
            deleted = list(matched)
            for d in deleted:
                self._rows.remove(d)
            return _FakeResponse(deleted)
        return _FakeResponse([])


class _FakeSupabaseClient:
    def __init__(self, store: dict[str, list[dict[str, Any]]]) -> None:
        self.store = store

    def table(self, name: str) -> _FakeQuery:
        return _FakeQuery(self.store.setdefault(name, []))


def test_routes_with_mocked_supabase_store(monkeypatch) -> None:
    now = datetime.now(timezone.utc).isoformat()
    store = {
        "root_causes": [
            {
                "id": "rc-1",
                "issue_title": "Voltage fluctuations",
                "department": "Electricity Board",
                "location": "South Zone",
                "complaint_count": 3,
                "avg_similarity": 89.0,
                "severity": "critical",
                "possible_root_cause": "Overloaded evening transformer on Feeder 4",
                "causal_chain": ["Peak load", "Transformer thermal trip", "Voltage drops"],
                "recommended_action": "Load-balance Feeder 4",
                "status": "active",
                "created_at": now,
            }
        ],
        "complaints": [
            {
                "id": "cmp-1",
                "tracking_code": "RS-2026-2001",
                "title": "Nightly voltage drop",
                "description": "Voltage dips below 170V every evening.",
                "department": "Electricity Board",
                "location": "South Zone",
                "status": "pending",
                "severity": "critical",
                "is_repeat": True,
                "root_cause_id": "rc-1",
                "created_at": now,
            }
        ],
        "prevention_actions": [],
        "ai_intelligence_logs": [],
    }
    fake_db = _FakeSupabaseClient(store)

    monkeypatch.setattr("app.routers.analytics.get_supabase_client", lambda: fake_db)
    monkeypatch.setattr("app.routers.prevention.get_supabase_client", lambda: fake_db)
    monkeypatch.setattr("app.routers.reports.get_supabase_client", lambda: fake_db)

    # Create manual prevention plan -> pending -> approved -> implemented
    create_resp = client.post(
        "/api/prevention",
        json={
            "root_cause_id": "rc-1",
            "title": "Install automated load balancer on Feeder 4",
            "department": "Electricity Board",
            "owner": "Grid Maintenance",
            "priority": "critical",
            "rationale": "Eliminates thermal breaker trips during peak evening draw.",
        },
    )
    assert create_resp.status_code == 201
    plan_id = create_resp.json()["item"]["id"]

    patch_resp = client.patch(f"/api/prevention/{plan_id}", json={"status": "implemented"})
    assert patch_resp.status_code == 200
    assert patch_resp.json()["item"]["status"] == "implemented"
    assert store["root_causes"][0]["status"] == "resolved"

    list_resp = client.get("/api/prevention")
    assert list_resp.status_code == 200
    assert len(list_resp.json()["items"][0]["supporting_complaints"]) == 1

    # Overview Analytics endpoint
    analytics_resp = client.get("/api/analytics/overview?days=30")
    assert analytics_resp.status_code == 200
    assert analytics_resp.json()["kpis"]["total_complaints"] == 1
    assert len(analytics_resp.json()["trends_monthly"]) == 6

    # Reports summary & exports
    rep_resp = client.get("/api/reports/summary?days=30")
    assert rep_resp.status_code == 200
    assert rep_resp.json()["complaint_statistics"]["total"] == 1
    assert len(rep_resp.json()["preventive_recommendations"]) == 1

    md_resp = client.get("/api/reports/export?format=markdown&days=30")
    assert md_resp.status_code == 200
    assert "ResolveAI — Grievance Root-Cause & Prevention Report" in md_resp.text

    csv_resp = client.get("/api/reports/export?format=csv&days=30")
    assert csv_resp.status_code == 200
    assert "Electricity Board" in csv_resp.text
