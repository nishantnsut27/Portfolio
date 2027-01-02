"""Centralized application settings.

Environment variables are loaded from the `.env` file (see `.env.example`)
via python-dotenv, then exposed as typed, validated Pydantic settings. The
rest of the codebase reads configuration only from this module.
"""

import os
from functools import lru_cache

from dotenv import load_dotenv
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

load_dotenv()

# Number of numbered API key slots (GROQ_API_1 ... GROQ_API_N). Empty slots
# are ignored; only non-empty keys are loaded.
MAX_GROQ_API_KEYS = 6

# Local development origins that should always be permitted for CORS.
DEV_CORS_ORIGINS = {
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5197",
    "http://localhost:5197",
}


class Settings(BaseSettings):
    """Application settings, typed and validated by Pydantic."""

    app_name: str = "AI Portfolio API"
    api_version: str = "0.1.0"
    environment: str = "development"
    debug: bool = False

    frontend_url: str = "http://localhost:5173"
    groq_api_key: str = ""
    groq_api_keys: list[str] = []
    groq_model: str = "openai/gpt-oss-120b"
    groq_request_timeout: float = 30.0
    groq_max_retries: int = 2

    memory_max_messages: int = 50
    memory_window: int = 12

    recruiter_max_upload_mb: float = 10.0
    recruiter_max_pages: int = 50
    recruiter_max_jd_chars: int = 20000
    recruiter_max_prompt_chars: int = 4000
    recruiter_max_report_tokens: int = 4000

    cors_origins: list[str] = []

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @model_validator(mode="after")
    def load_groq_api_keys(self) -> "Settings":
        """Collect all non-empty `GROQ_API_N` keys in order.

        Empty slots are skipped. Falls back to the legacy single `GROQ_API_KEY`
        so existing deployments keep working unchanged.
        """
        keys = [
            value.strip()
            for index in range(1, MAX_GROQ_API_KEYS + 1)
            if (value := os.getenv(f"GROQ_API_{index}")) and value.strip()
        ]
        if not keys and self.groq_api_key:
            keys = [self.groq_api_key]
        self.groq_api_keys = keys
        return self

    @model_validator(mode="after")
    def validate_ai_config(self) -> "Settings":
        """Fail fast on structurally invalid AI configuration.

        A missing API key is intentionally NOT rejected here — the
        application degrades gracefully and logs a warning at startup
        instead of crashing.
        """
        if not self.groq_model.strip():
            raise ValueError("GROQ_MODEL must not be empty")
        if self.groq_request_timeout <= 0:
            raise ValueError("GROQ_REQUEST_TIMEOUT must be a positive number")
        if self.groq_max_retries < 0:
            raise ValueError("GROQ_MAX_RETRIES cannot be negative")
        return self

    @model_validator(mode="after")
    def validate_memory_config(self) -> "Settings":
        """Memory settings must allow a sane history window."""
        if self.memory_max_messages < 1:
            raise ValueError("MEMORY_MAX_MESSAGES must be at least 1")
        if self.memory_window < 1:
            raise ValueError("MEMORY_WINDOW must be at least 1")
        return self

    @model_validator(mode="after")
    def validate_recruiter_config(self) -> "Settings":
        """Recruiter limits must be positive and bounded."""
        if self.recruiter_max_upload_mb <= 0:
            raise ValueError("RECRUITER_MAX_UPLOAD_MB must be a positive number")
        if self.recruiter_max_pages < 1:
            raise ValueError("RECRUITER_MAX_PAGES must be at least 1")
        if self.recruiter_max_jd_chars < 1:
            raise ValueError("RECRUITER_MAX_JD_CHARS must be at least 1")
        if self.recruiter_max_prompt_chars < 1:
            raise ValueError("RECRUITER_MAX_PROMPT_CHARS must be at least 1")
        if self.recruiter_max_report_tokens < 1:
            raise ValueError("RECRUITER_MAX_REPORT_TOKENS must be at least 1")
        return self

    @model_validator(mode="after")
    def default_cors_origins(self) -> "Settings":
        """Always allow the frontend URL plus local dev origins.

        Explicit `CORS_ORIGINS` (when set) are merged in, never replaced.
        """
        origins = set(self.cors_origins)
        origins.add(self.frontend_url)
        if self.environment != "production":
            origins.update(DEV_CORS_ORIGINS)
        self.cors_origins = sorted(origins)
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
