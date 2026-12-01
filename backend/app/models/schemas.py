from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


ComplaintStatus = Literal["pending", "in_progress", "resolved", "escalated"]
SeverityLevel = Literal["low", "medium", "high", "critical"]
PreventionStatus = Literal["pending", "under_review", "approved", "implemented"]


class ComplaintCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10, max_length=5000)
    department: str = Field(..., min_length=2, max_length=100)
    location: str = Field(..., min_length=2, max_length=120)
    severity: SeverityLevel = "medium"
    reporter_name: Optional[str] = Field(default=None, max_length=120)
    reporter_email: Optional[str] = Field(default=None, max_length=160)
    auto_analyze: bool = True


class ComplaintUpdate(BaseModel):
    status: Optional[ComplaintStatus] = None
    severity: Optional[SeverityLevel] = None
    department: Optional[str] = None
    root_cause_id: Optional[str] = None


class ComplaintTriageResult(BaseModel):
    ai_summary: str = Field(description="Concise 1-2 sentence synthesis of the core grievance.")
    ai_category: str = Field(description="Operational category such as Infrastructure Failure, Service Outage, Billing Error, Safety Hazard.")
    severity: SeverityLevel = Field(description="Assessed severity based on urgency, safety, and disruption scope.")
    likely_root_cause: str = Field(description="Specific systemic cause hypothesis rather than restating the symptom.")
    recommended_action: str = Field(description="Concrete corrective action to resolve and prevent recurrence.")
    confidence: float = Field(ge=0, le=100, description="Confidence score from 0 to 100.")


class RootCauseSynthesis(BaseModel):
    issue_title: str = Field(description="Short canonical label for the recurring grievance pattern, e.g. 'Water supply disruption'.")
    possible_root_cause: str = Field(description="Clear systemic root cause explanation backed by the clustered complaints.")
    causal_chain: list[str] = Field(description="3 to 5 sequential causal factors linking the systemic failure to the user symptom.")
    recommended_action: str = Field(description="Actionable long-term remediation plan to eliminate repeat complaints.")
    evidence_summary: str = Field(description="Short summary citing shared locations, symptoms, and recurrence patterns.")
    severity: SeverityLevel = Field(description="Cluster severity.")


class IntelligenceQueryRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=1500)
    department: Optional[str] = None
    previous_interaction_id: Optional[str] = None


class IntelligenceQueryResult(BaseModel):
    executive_answer: str = Field(description="Direct, evidence-based answer grounded strictly in the provided complaints and root causes.")
    key_findings: list[str] = Field(description="3 to 5 bullet-style key findings observed in the grievance records.")
    cited_tracking_codes: list[str] = Field(description="Tracking codes (e.g. RS-2026-1001) of supporting complaints referenced.")
    recommended_next_steps: list[str] = Field(description="2 to 4 concrete operational steps for resolution or prevention.")
    confidence_note: str = Field(description="Brief note on evidence coverage and data completeness.")


class PreventionChecklistItem(BaseModel):
    id: str
    step: str
    done: bool = False


class PreventionPlaybookResult(BaseModel):
    problem_identified: str = Field(description="Concise summary of the recurring complaint pattern being addressed.")
    underlying_cause: str = Field(description="Specific systemic root cause behind the recurring complaints.")
    title: str = Field(description="Recommended preventive action title (concise imperative action).")
    owner: str = Field(description="Recommended operational owner role or engineering team.")
    priority: SeverityLevel = Field(description="Execution priority level.")
    expected_reduction_pct: int = Field(ge=5, le=95, description="Estimated percentage reduction in repeat complaints once implemented.")
    expected_impact: str = Field(description="Measurable operational impact statement (e.g. 'Cuts repeat ward outages by ~55% within 30 days').")
    rationale: str = Field(description="Detailed justification explaining why this preventive measure eliminates recurrence.")
    checklist_steps: list[str] = Field(description="4 to 6 concrete implementation and verification steps.")


class PreventionActionCreate(BaseModel):
    root_cause_id: Optional[str] = None
    problem_identified: Optional[str] = Field(default=None, max_length=400)
    underlying_cause: Optional[str] = Field(default=None, max_length=1000)
    title: str = Field(..., min_length=3, max_length=200)
    department: str = Field(..., min_length=2, max_length=100)
    owner: str = Field(..., min_length=2, max_length=120)
    priority: SeverityLevel = "high"
    status: PreventionStatus = "pending"
    target_date: Optional[str] = None
    expected_reduction_pct: int = Field(default=40, ge=1, le=100)
    expected_impact: Optional[str] = Field(default=None, max_length=400)
    rationale: str = Field(..., min_length=5, max_length=2000)
    checklist: list[PreventionChecklistItem] = Field(default_factory=list)


class PreventionActionUpdate(BaseModel):
    status: Optional[PreventionStatus] = None
    priority: Optional[SeverityLevel] = None
    actual_reduction_pct: Optional[int] = Field(default=None, ge=0, le=100)
    checklist: Optional[list[PreventionChecklistItem]] = None


class GeneratePreventionRequest(BaseModel):
    root_cause_id: str
    target_date: Optional[str] = None


class ReportBriefRequest(BaseModel):
    days: int = Field(default=30, ge=1, le=365)
    department: Optional[str] = None


class ReportBriefResult(BaseModel):
    executive_summary: str = Field(description="Concise leadership summary grounded strictly in the report metrics.")
    critical_risks: list[str] = Field(description="2 to 4 priority systemic risks visible in the current metrics.")
    department_highlights: list[str] = Field(description="2 to 4 observations on department resolution and repeat rates.")
    prevention_priorities: list[str] = Field(description="2 to 4 immediate prevention actions recommended for approval.")
