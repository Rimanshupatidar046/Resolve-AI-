from __future__ import annotations

import sys
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Ensure backend root is importable when importing supabase.seed_data
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.config import get_settings
from app.routers import ai, analytics, complaints, health, prevention, reports

settings = get_settings()

app = FastAPI(
    title="ResolveAI API",
    description="Grievance Root-Cause Intelligence and Repeat-Complaint Prevention API",
    version="1.0.0",
)

extra_origins = [
    origin.strip()
    for origin in settings.frontend_origin.split(",")
    if origin.strip()
]
allowed_origins = {
    *extra_origins,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
}

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(allowed_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(complaints.router)
app.include_router(ai.router)
app.include_router(prevention.router)
app.include_router(analytics.router)
app.include_router(reports.router)


@app.get("/")
def root() -> dict:
    return {
        "name": "ResolveAI Backend",
        "docs": "/docs",
        "health": "/api/health",
    }
