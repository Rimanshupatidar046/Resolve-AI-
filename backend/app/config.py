from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from dotenv import load_dotenv
from pydantic import BaseModel


BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent


def load_env_files() -> None:
    """Load environment variables from backend/.env, root .env, and ~/.env if present."""
    candidates = [
        Path.home() / ".env",
        PROJECT_ROOT / ".env",
        BACKEND_DIR / ".env",
    ]
    for env_path in candidates:
        if env_path.is_file():
            load_dotenv(dotenv_path=env_path, override=True)


load_env_files()


class Settings(BaseModel):
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip() or "gemini-3.8-flash"
    gemini_embedding_model: str = (
        os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-001").strip()
        or "gemini-embedding-001"
    )
    supabase_url: str = os.getenv("SUPABASE_URL", "").strip()
    supabase_anon_key: str = os.getenv("SUPABASE_ANON_KEY", "").strip()
    supabase_service_role_key: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    supabase_key_fallback: str = os.getenv("SUPABASE_KEY", "").strip()
    frontend_origin: str = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173").strip()

    @property
    def active_supabase_key(self) -> str:
        return (
            self.supabase_service_role_key
            or self.supabase_anon_key
            or self.supabase_key_fallback
        )

    @property
    def supabase_configured(self) -> bool:
        return bool(self.supabase_url and self.active_supabase_key)

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_key)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    load_env_files()
    return Settings(
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        gemini_model=os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip() or "gemini-3.8-flash",
        gemini_embedding_model=(
            os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-001").strip()
            or "gemini-embedding-001"
        ),
        supabase_url=os.getenv("SUPABASE_URL", "").strip(),
        supabase_anon_key=os.getenv("SUPABASE_ANON_KEY", "").strip(),
        supabase_service_role_key=os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip(),
        supabase_key_fallback=os.getenv("SUPABASE_KEY", "").strip(),
        frontend_origin=os.getenv("FRONTEND_ORIGIN", "http://localhost:5173").strip(),
    )


def reload_settings() -> Settings:
    get_settings.cache_clear()
    return get_settings()
