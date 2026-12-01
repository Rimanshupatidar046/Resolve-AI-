from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Optional


def _parse_dt(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str) and value:
        cleaned = value.replace("Z", "+00:00")
        try:
            dt = datetime.fromisoformat(cleaned)
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            pass
    return datetime.now(timezone.utc)


def _month_sequence(now: datetime, count: int = 6) -> list[tuple[int, int, str]]:
    months: list[tuple[int, int, str]] = []
    year = now.year
    month = now.month
    for _ in range(count):
        label = datetime(year, month, 1, tzinfo=timezone.utc).strftime("%b %Y")
        months.append((year, month, label))
        month -= 1
        if month == 0:
            month = 12
            year -= 1
    months.reverse()
    return months


def compute_department_performance(complaints: list[dict[str, Any]]) -> list[dict[str, Any]]:
    stats: dict[str, dict[str, Any]] = {}
    for comp in complaints:
        dept = comp.get("department") or "Others"
        if dept not in stats:
            stats[dept] = {
                "department": dept,
                "short_name": dept.split()[0] if len(dept) > 12 else dept,
                "count": 0,
                "pending": 0,
                "resolved": 0,
                "repeat": 0,
                "_res_hours": [],
            }
        bucket = stats[dept]
        bucket["count"] += 1
        if comp.get("status") == "resolved":
            bucket["resolved"] += 1
            if comp.get("resolved_at"):
                delta = _parse_dt(comp["resolved_at"]) - _parse_dt(comp.get("created_at"))
                hrs = max(0.5, delta.total_seconds() / 3600.0)
                bucket["_res_hours"].append(hrs)
        else:
            bucket["pending"] += 1
        if comp.get("is_repeat"):
            bucket["repeat"] += 1

    output: list[dict[str, Any]] = []
    for bucket in stats.values():
        total = bucket["count"]
        hrs_list = bucket.pop("_res_hours")
        bucket["resolution_rate"] = round((bucket["resolved"] / total) * 100, 1) if total > 0 else 0.0
        bucket["repeat_rate"] = round((bucket["repeat"] / total) * 100, 1) if total > 0 else 0.0
        bucket["avg_resolution_hours"] = (
            round(sum(hrs_list) / len(hrs_list), 1) if hrs_list else None
        )
        output.append(bucket)

    output.sort(key=lambda item: item["count"], reverse=True)
    return output


def compute_overview_metrics(
    complaints: list[dict[str, Any]],
    root_causes: list[dict[str, Any]],
    prevention_actions: list[dict[str, Any]],
    days: int = 30,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=days)
    scoped = [c for c in complaints if _parse_dt(c.get("created_at")) >= cutoff]

    total = len(scoped)
    pending = sum(1 for c in scoped if c.get("status") in ("pending", "in_progress", "escalated"))
    resolved = sum(1 for c in scoped if c.get("status") == "resolved")
    repeat = sum(1 for c in scoped if c.get("is_repeat"))

    # Weekly trend (Mon-Sun)
    day_labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    weekday_counts = {label: {"day": label, "complaints": 0, "repeat": 0} for label in day_labels}
    for comp in scoped:
        dt = _parse_dt(comp.get("created_at"))
        label = day_labels[dt.weekday()]
        weekday_counts[label]["complaints"] += 1
        if comp.get("is_repeat"):
            weekday_counts[label]["repeat"] += 1
    trends_weekly = [weekday_counts[label] for label in day_labels]

    # Daily chronological series for last 14 days
    daily_map: dict[str, dict[str, Any]] = {}
    for offset in range(13, -1, -1):
        d = (now - timedelta(days=offset)).strftime("%b %d")
        daily_map[d] = {"date": d, "total": 0, "repeat": 0, "resolved": 0}
    for comp in complaints:
        dt = _parse_dt(comp.get("created_at"))
        key = dt.strftime("%b %d")
        if key in daily_map:
            daily_map[key]["total"] += 1
            if comp.get("is_repeat"):
                daily_map[key]["repeat"] += 1
            if comp.get("status") == "resolved":
                daily_map[key]["resolved"] += 1

    # Monthly complaint trends across last 6 months from all database records
    month_slots = _month_sequence(now, count=6)
    monthly_map: dict[tuple[int, int], dict[str, Any]] = {
        (y, m): {
            "month": label,
            "total": 0,
            "pending": 0,
            "resolved": 0,
            "repeat": 0,
        }
        for (y, m, label) in month_slots
    }
    for comp in complaints:
        dt = _parse_dt(comp.get("created_at"))
        ym = (dt.year, dt.month)
        if ym in monthly_map:
            monthly_map[ym]["total"] += 1
            if comp.get("status") == "resolved":
                monthly_map[ym]["resolved"] += 1
            else:
                monthly_map[ym]["pending"] += 1
            if comp.get("is_repeat"):
                monthly_map[ym]["repeat"] += 1
    trends_monthly = [monthly_map[(y, m)] for (y, m, _) in month_slots]

    # Department breakdown
    all_departments = compute_department_performance(scoped)

    # Location breakdown
    loc_counts: dict[str, dict[str, Any]] = {}
    for comp in scoped:
        loc = comp.get("location") or "Unknown"
        if loc not in loc_counts:
            loc_counts[loc] = {"location": loc, "total": 0, "repeat": 0, "pending": 0, "resolved": 0}
        loc_counts[loc]["total"] += 1
        if comp.get("is_repeat"):
            loc_counts[loc]["repeat"] += 1
        if comp.get("status") == "resolved":
            loc_counts[loc]["resolved"] += 1
        else:
            loc_counts[loc]["pending"] += 1
    location_hotspots = sorted(loc_counts.values(), key=lambda x: x["total"], reverse=True)

    # Severity distribution
    sev_counts = {"low": 0, "medium": 0, "high": 0, "critical": 0}
    for comp in scoped:
        sev = comp.get("severity", "medium")
        if sev in sev_counts:
            sev_counts[sev] += 1

    # Most recurring issues from actual root_causes + repeat complaint counts
    recurring_issues = sorted(
        [
            {
                "id": rc.get("id"),
                "issue_title": rc.get("issue_title"),
                "department": rc.get("department"),
                "location": rc.get("location"),
                "complaint_count": rc.get("complaint_count", 0),
                "avg_similarity": float(rc.get("avg_similarity") or 0),
                "status": rc.get("status", "active"),
                "severity": rc.get("severity", "high"),
            }
            for rc in root_causes
        ],
        key=lambda r: r["complaint_count"],
        reverse=True,
    )

    resolution_rate = round((resolved / total) * 100, 1) if total > 0 else 0.0
    repeat_rate = round((repeat / total) * 100, 1) if total > 0 else 0.0

    implemented_preventions = sum(
        1 for p in prevention_actions if p.get("status") == "implemented"
    )
    approved_preventions = sum(
        1 for p in prevention_actions if p.get("status") in ("approved", "implemented")
    )

    return {
        "kpis": {
            "total_complaints": total,
            "pending": pending,
            "resolved": resolved,
            "repeat": repeat,
            "resolution_rate": resolution_rate,
            "repeat_rate": repeat_rate,
            "active_root_causes": len(root_causes),
            "prevention_plans": len(prevention_actions),
            "approved_preventions": approved_preventions,
            "verified_preventions": implemented_preventions,
        },
        "trends_weekly": trends_weekly,
        "trends_daily": list(daily_map.values()),
        "trends_monthly": trends_monthly,
        "top_departments": all_departments[:6],
        "all_departments": all_departments,
        "location_hotspots": location_hotspots,
        "recurring_issues": recurring_issues[:8],
        "severity_breakdown": [
            {"severity": k.capitalize(), "count": v} for k, v in sev_counts.items()
        ],
    }


def build_report_summary(
    complaints: list[dict[str, Any]],
    root_causes: list[dict[str, Any]],
    prevention_actions: list[dict[str, Any]],
    days: int = 30,
    department: Optional[str] = None,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=days)
    dept_filter = department if department and department != "All" else None

    scoped_complaints = [
        c
        for c in complaints
        if _parse_dt(c.get("created_at")) >= cutoff
        and (not dept_filter or c.get("department") == dept_filter)
    ]
    scoped_rc = [
        rc
        for rc in root_causes
        if not dept_filter or rc.get("department") == dept_filter
    ]
    scoped_prev = [
        p
        for p in prevention_actions
        if not dept_filter or p.get("department") == dept_filter
    ]

    total = len(scoped_complaints)
    pending = sum(1 for c in scoped_complaints if c.get("status") == "pending")
    in_progress = sum(1 for c in scoped_complaints if c.get("status") == "in_progress")
    escalated = sum(1 for c in scoped_complaints if c.get("status") == "escalated")
    resolved = sum(1 for c in scoped_complaints if c.get("status") == "resolved")
    repeat = sum(1 for c in scoped_complaints if c.get("is_repeat"))

    res_hours = []
    for c in scoped_complaints:
        if c.get("status") == "resolved" and c.get("resolved_at"):
            hrs = (_parse_dt(c["resolved_at"]) - _parse_dt(c.get("created_at"))).total_seconds() / 3600.0
            res_hours.append(max(0.5, hrs))

    complaint_statistics = {
        "total": total,
        "pending": pending,
        "in_progress": in_progress,
        "escalated": escalated,
        "resolved": resolved,
        "repeat": repeat,
        "resolution_rate": round((resolved / total) * 100, 1) if total > 0 else 0.0,
        "repeat_rate": round((repeat / total) * 100, 1) if total > 0 else 0.0,
        "avg_resolution_hours": round(sum(res_hours) / len(res_hours), 1) if res_hours else None,
    }

    rc_map = {rc["id"]: rc for rc in root_causes if rc.get("id")}

    recurring_issues = sorted(
        [
            {
                "id": rc.get("id"),
                "issue_title": rc.get("issue_title"),
                "department": rc.get("department"),
                "location": rc.get("location") or "Multiple",
                "complaint_count": rc.get("complaint_count", 0),
                "avg_similarity": float(rc.get("avg_similarity") or 0),
                "severity": rc.get("severity", "high"),
                "status": rc.get("status", "active"),
            }
            for rc in scoped_rc
        ],
        key=lambda r: r["complaint_count"],
        reverse=True,
    )

    root_cause_findings = [
        {
            "id": rc.get("id"),
            "issue_title": rc.get("issue_title"),
            "department": rc.get("department"),
            "possible_root_cause": rc.get("possible_root_cause"),
            "causal_chain": rc.get("causal_chain") or [],
            "recommended_action": rc.get("recommended_action"),
            "evidence_summary": rc.get("evidence_summary"),
            "complaint_count": rc.get("complaint_count", 0),
        }
        for rc in sorted(scoped_rc, key=lambda r: r.get("complaint_count", 0), reverse=True)
    ]

    preventive_recommendations = [
        {
            "id": p.get("id"),
            "title": p.get("title"),
            "problem_identified": p.get("problem_identified")
            or (rc_map.get(p.get("root_cause_id"), {}).get("issue_title") if p.get("root_cause_id") else p.get("title")),
            "underlying_cause": p.get("underlying_cause")
            or (rc_map.get(p.get("root_cause_id"), {}).get("possible_root_cause") if p.get("root_cause_id") else p.get("rationale")),
            "department": p.get("department"),
            "owner": p.get("owner"),
            "priority": p.get("priority", "high"),
            "status": p.get("status", "pending"),
            "expected_reduction_pct": p.get("expected_reduction_pct", 0),
            "expected_impact": p.get("expected_impact")
            or f"Projected -{p.get('expected_reduction_pct', 40)}% reduction in repeat complaints",
        }
        for p in scoped_prev
    ]

    department_performance = compute_department_performance(scoped_complaints)

    return {
        "generated_at": now.isoformat(),
        "window_days": days,
        "department_scope": dept_filter or "All Departments",
        "complaint_statistics": complaint_statistics,
        "recurring_issues": recurring_issues,
        "root_cause_findings": root_cause_findings,
        "preventive_recommendations": preventive_recommendations,
        "department_performance": department_performance,
    }


def format_report_markdown(report: dict[str, Any]) -> str:
    stats = report["complaint_statistics"]
    lines = [
        "# ResolveAI — Grievance Root-Cause & Prevention Report",
        f"- **Generated:** {report['generated_at']}",
        f"- **Window:** Last {report['window_days']} days",
        f"- **Scope:** {report['department_scope']}",
        "",
        "## 1. Complaint Statistics",
        f"- Total Complaints: {stats['total']}",
        f"- Pending: {stats['pending']} | In Progress: {stats['in_progress']} | Escalated: {stats['escalated']} | Resolved: {stats['resolved']}",
        f"- Repeat Complaints: {stats['repeat']} ({stats['repeat_rate']}%)",
        f"- Resolution Rate: {stats['resolution_rate']}%",
        f"- Avg Resolution Time: {stats['avg_resolution_hours']} hrs" if stats["avg_resolution_hours"] is not None else "- Avg Resolution Time: N/A",
        "",
        "## 2. Recurring Issues",
    ]
    if report["recurring_issues"]:
        lines.append("| Issue | Department | Location | Count | Similarity | Status |")
        lines.append("|---|---|---|---|---|---|")
        for r in report["recurring_issues"]:
            lines.append(
                f"| {r['issue_title']} | {r['department']} | {r['location']} | {r['complaint_count']} | {round(r['avg_similarity'])}% | {r['status']} |"
            )
    else:
        lines.append("_No recurring clusters recorded in this scope._")

    lines.extend(["", "## 3. Root-Cause Findings"])
    if report["root_cause_findings"]:
        for rc in report["root_cause_findings"]:
            lines.append(f"### {rc['issue_title']} ({rc['department']})")
            lines.append(f"- **Possible Underlying Cause:** {rc['possible_root_cause']}")
            lines.append(f"- **Recommended Action:** {rc['recommended_action']}")
            lines.append("")
    else:
        lines.append("_No root-cause findings generated yet._")

    lines.extend(["", "## 4. Preventive Recommendations"])
    if report["preventive_recommendations"]:
        for p in report["preventive_recommendations"]:
            lines.append(f"- **[{p['status'].upper()} | {p['priority'].upper()}] {p['title']}** ({p['department']} — {p['owner']})")
            lines.append(f"  - Problem Identified: {p['problem_identified']}")
            lines.append(f"  - Expected Impact: {p['expected_impact']}")
    else:
        lines.append("_No preventive recommendations logged yet._")

    lines.extend(["", "## 5. Department Performance"])
    if report["department_performance"]:
        lines.append("| Department | Total | Pending | Resolved | Repeat | Resolution Rate |")
        lines.append("|---|---|---|---|---|---|")
        for d in report["department_performance"]:
            lines.append(
                f"| {d['department']} | {d['count']} | {d['pending']} | {d['resolved']} | {d['repeat']} | {d['resolution_rate']}% |"
            )
    else:
        lines.append("_No department records in this window._")

    return "\n".join(lines) + "\n"
