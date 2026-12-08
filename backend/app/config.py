"""Settings, read from environment variables or backend/.env (never committed)."""

import re
from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
PUBLIC_DIR = BACKEND_DIR.parent / "public"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    # Supabase project URL and SECRET key (service_role / sb_secret_...).
    # The secret key lives only here, on the server. It is never sent to the browser.
    supabase_url: str = ""
    supabase_secret_key: str = ""

    # Sites allowed to call the API from a browser, comma separated.
    # Leave empty when the backend also serves the website (same address).
    allowed_origins: str = ""

    serve_frontend: bool = True       # also serve the "public" folder
    debug: bool = False               # true enables /docs
    contact_limit_per_hour: int = 5   # contact messages per visitor
    cache_seconds: int = 60           # how long portfolio content is kept in memory

    @field_validator("supabase_url")
    @classmethod
    def _check_url(cls, value: str) -> str:
        value = value.strip().rstrip("/")
        if value and not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", value):
            raise ValueError("SUPABASE_URL must look like https://<project>.supabase.co")
        return value

    @field_validator("supabase_secret_key")
    @classmethod
    def _clean_key(cls, value: str) -> str:
        # A pasted key often carries a line break, a space or quotes, which makes
        # an invalid HTTP header. Keep only the characters a key can contain.
        return re.sub(r"[^A-Za-z0-9_.\-]", "", value)

    @property
    def origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def database_ready(self) -> bool:
        return bool(self.supabase_url and self.supabase_secret_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
