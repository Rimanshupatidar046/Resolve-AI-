from __future__ import annotations

from datetime import datetime, timedelta, timezone
import random


def build_seed_complaints() -> list[dict]:
    """Generate realistic multi-department complaints with recurring structural themes.

    Note: AI fields (ai_summary, root_cause_id, etc.) are intentionally left null so that
    live Gemini API analysis populates them authentically when triggered.
    """
    now = datetime.now(timezone.utc)
    records = [
        {
            "tracking_code": "RS-2026-1001",
            "title": "Low water pressure and morning supply cutoff in Ward 14",
            "description": "Tap water stops completely between 6 AM and 10 AM every day for the past 11 days. Neighborhood overhead tanks are running dry and pressure drops below usable levels.",
            "department": "Water Department",
            "location": "North District",
            "status": "pending",
            "severity": "high",
            "days_ago": 1,
        },
        {
            "tracking_code": "RS-2026-1002",
            "title": "Zero water supply in Block C pipeline zone",
            "description": "Our apartment cluster in North District has received zero municipal water for three consecutive mornings. Neighbors report rust-colored discharge when supply briefly resumes.",
            "department": "Water Department",
            "location": "North District",
            "status": "escalated",
            "severity": "critical",
            "days_ago": 2,
        },
        {
            "tracking_code": "RS-2026-1003",
            "title": "Recurring water outage and muddy flow near Market Road",
            "description": "Water supply cuts off daily without schedule notice. When flow returns, sediment and pressure surges leak through older street joints.",
            "department": "Water Department",
            "location": "North District",
            "status": "in_progress",
            "severity": "high",
            "days_ago": 3,
        },
        {
            "tracking_code": "RS-2026-1004",
            "title": "Valve leakage causing low pressure across East Sector",
            "description": "Main feeder line junction near East Sector Park has visible seepage, leaving surrounding streets with barely a trickle during peak hours.",
            "department": "Water Department",
            "location": "East Sector",
            "status": "pending",
            "severity": "high",
            "days_ago": 4,
        },
        {
            "tracking_code": "RS-2026-1005",
            "title": "Intermittent municipal water disruption in residential lane 5",
            "description": "Fifth time this month our block lost water pressure mid-morning. Temporary tanker dispatch does not address the feeder line drop.",
            "department": "Water Department",
            "location": "East Sector",
            "status": "resolved",
            "severity": "medium",
            "days_ago": 8,
        },
        {
            "tracking_code": "RS-2026-1006",
            "title": "Evening voltage fluctuations and transformer trips",
            "description": "Between 7 PM and 11 PM, Feeder 4 trips almost every evening. Three households reported burnt inverter fuses after sudden voltage spikes.",
            "department": "Electricity Board",
            "location": "South Zone",
            "status": "pending",
            "severity": "critical",
            "days_ago": 1,
        },
        {
            "tracking_code": "RS-2026-1007",
            "title": "Unscheduled power outages lasting 3+ hours nightly",
            "description": "South Zone Commercial Street experiences repeated power blackouts every night around peak air-conditioning load. Substation breaker keeps tripping.",
            "department": "Electricity Board",
            "location": "South Zone",
            "status": "escalated",
            "severity": "high",
            "days_ago": 2,
        },
        {
            "tracking_code": "RS-2026-1008",
            "title": "Recurring transformer overload sparks near West Industrial Gate",
            "description": "Pole-mounted transformer emits loud humming and trips whenever industrial shift machinery starts up at 8 AM and 6 PM.",
            "department": "Electricity Board",
            "location": "West Industrial",
            "status": "in_progress",
            "severity": "critical",
            "days_ago": 5,
        },
        {
            "tracking_code": "RS-2026-1009",
            "title": "Frequent brownouts affecting clinic equipment",
            "description": "Voltage drops below 170V every evening in South Zone Lane 2, forcing local clinics to run backup diesel generators continuously.",
            "department": "Electricity Board",
            "location": "South Zone",
            "status": "pending",
            "severity": "high",
            "days_ago": 6,
        },
        {
            "tracking_code": "RS-2026-1010",
            "title": "Deep potholes re-forming along Central Metro Arterial",
            "description": "Patched asphalt from last month washed away again after two days of rain. Heavy commuter buses swerve into oncoming lanes to avoid 8-inch craters.",
            "department": "Public Works",
            "location": "Central Metro",
            "status": "pending",
            "severity": "high",
            "days_ago": 1,
        },
        {
            "tracking_code": "RS-2026-1011",
            "title": "Sub-base road collapse near Central Metro Bus Depot",
            "description": "Standing rainwater from blocked storm drains has eroded the asphalt edge for the third time this quarter, creating hazardous sinkholes for two-wheelers.",
            "department": "Public Works",
            "location": "Central Metro",
            "status": "in_progress",
            "severity": "critical",
            "days_ago": 3,
        },
        {
            "tracking_code": "RS-2026-1012",
            "title": "Clogged culvert causing road surface breakup",
            "description": "Because roadside stormwater drains remain silted, runoff pools across Junction 9 and strips fresh resurfacing within weeks.",
            "department": "Public Works",
            "location": "Central Metro",
            "status": "resolved",
            "severity": "medium",
            "days_ago": 10,
        },
        {
            "tracking_code": "RS-2026-1013",
            "title": "Morning Express Route 12 consistently delayed by 40 minutes",
            "description": "Buses on Route 12 arrive bunched together after 9:15 AM leaving morning commuters stranded for 40+ minutes at North District stops.",
            "department": "Transport",
            "location": "North District",
            "status": "pending",
            "severity": "medium",
            "days_ago": 2,
        },
        {
            "tracking_code": "RS-2026-1014",
            "title": "Bus bunching and skipped stops on Route 12 corridor",
            "description": "Two buses pass simultaneously at 9:30 AM after a 45-minute gap. Drivers cite missing signal priority at Central Metro crossing.",
            "department": "Transport",
            "location": "Central Metro",
            "status": "resolved",
            "severity": "medium",
            "days_ago": 7,
        },
        {
            "tracking_code": "RS-2026-1015",
            "title": "Primary health clinic out of insulin and blood test reagents",
            "description": "East Sector community clinic has turned away chronic care patients twice this week due to delayed cold-chain replenishment.",
            "department": "Health",
            "location": "East Sector",
            "status": "in_progress",
            "severity": "high",
            "days_ago": 4,
        },
        {
            "tracking_code": "RS-2026-1016",
            "title": "5-day backlog in diagnostic lab reports at Ward Clinic",
            "description": "Routine pathology reports that used to take 24 hours are taking 5 days because automated analyzer cartridges are out of stock.",
            "department": "Health",
            "location": "East Sector",
            "status": "resolved",
            "severity": "medium",
            "days_ago": 11,
        },
        {
            "tracking_code": "RS-2026-1017",
            "title": "Duplicate utility surcharge on monthly automated bill",
            "description": "Auto-debit charged two late-fee lines despite timely UPI payment receipt confirmed four days before due date.",
            "department": "Others",
            "location": "West Industrial",
            "status": "resolved",
            "severity": "low",
            "days_ago": 9,
        },
        {
            "tracking_code": "RS-2026-1018",
            "title": "Streetlight outage along Pedestrian Overpass",
            "description": "Twelve consecutive LED fixtures on the West Industrial overpass have been dark for 9 nights after underground cable trenching.",
            "department": "Electricity Board",
            "location": "West Industrial",
            "status": "resolved",
            "severity": "medium",
            "days_ago": 12,
        },
        # Multi-month baseline records for Monthly Complaint Trends
        {
            "tracking_code": "RS-2026-0912",
            "title": "Recurring water main pressure drop near North Pumping Station",
            "description": "Morning pressure drops affected Zone 2 households across three consecutive days before temporary valve bypass.",
            "department": "Water Department",
            "location": "North District",
            "status": "resolved",
            "severity": "high",
            "days_ago": 38,
        },
        {
            "tracking_code": "RS-2026-0845",
            "title": "Evening Feeder 4 voltage instability during heatwave load",
            "description": "Transformer tripping occurred across four consecutive nights in South Zone commercial blocks.",
            "department": "Electricity Board",
            "location": "South Zone",
            "status": "resolved",
            "severity": "high",
            "days_ago": 68,
        },
        {
            "tracking_code": "RS-2026-0791",
            "title": "Stormwater runoff pooling at Central Metro Junction 9",
            "description": "Blocked culvert drainage caused surface asphalt breakdown after seasonal rain.",
            "department": "Public Works",
            "location": "Central Metro",
            "status": "resolved",
            "severity": "medium",
            "days_ago": 96,
        },
        {
            "tracking_code": "RS-2026-0730",
            "title": "Morning Express Route 12 headway delays",
            "description": "Commuters experienced 35-minute intervals due to signal desynchronization.",
            "department": "Transport",
            "location": "Central Metro",
            "status": "resolved",
            "severity": "medium",
            "days_ago": 124,
        },
    ]

    output: list[dict] = []
    for rec in records:
        created_dt = now - timedelta(days=rec["days_ago"], hours=random.randint(1, 10))
        resolved_at = (
            (created_dt + timedelta(hours=random.randint(18, 64))).isoformat()
            if rec["status"] == "resolved"
            else None
        )
        output.append(
            {
                "tracking_code": rec["tracking_code"],
                "title": rec["title"],
                "description": rec["description"],
                "department": rec["department"],
                "location": rec["location"],
                "status": rec["status"],
                "severity": rec["severity"],
                "is_repeat": False,
                "repeat_count": 1,
                "reporter_name": "Sample Citizen Record",
                "resolved_at": resolved_at,
                "created_at": created_dt.isoformat(),
            }
        )
    return output
