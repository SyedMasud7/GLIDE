"""Typed environment-backed application settings."""

from functools import lru_cache

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


LOCAL_DATABASE_URL = "postgresql+psycopg://postgres:postgres@localhost:5432/glide"
DEPLOYED_ENVIRONMENTS = {"staging", "production"}
PLACEHOLDER_SECRET_PREFIX = "replace-with"


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables and ``.env``."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
        # Startup errors must not print the database address or secret key.
        hide_input_in_errors=True,
    )

    database_url: str = LOCAL_DATABASE_URL
    environment: str = "development"
    secret_key: str = Field(default="", repr=False)
    frontend_url: str = "http://localhost:5173"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=60, ge=1, le=1440)
    # Limits for one connection; see app/core/rate_limit.py.
    max_failed_logins: int = Field(default=10, ge=1, le=100_000)
    max_registrations_per_hour: int = Field(default=20, ge=1, le=100_000)
    resume_storage_dir: str = "storage/resumes"
    resume_max_size_bytes: int = Field(default=10_000_000, ge=1_024, le=50_000_000)
    market_provider: str = "reference"
    adzuna_app_id: str | None = Field(default=None, repr=False)
    adzuna_app_key: str | None = Field(default=None, repr=False)
    market_cache_ttl_seconds: int = Field(default=21_600, ge=60, le=604_800)

    @property
    def cors_origins(self) -> list[str]:
        """Return configured browser origins for the CORS middleware."""

        return [origin.strip() for origin in self.frontend_url.split(",") if origin.strip()]

    @model_validator(mode="after")
    def reject_development_defaults_when_deployed(self) -> "Settings":
        """Stop a staging or production server from starting with local defaults."""

        if self.environment.lower() not in DEPLOYED_ENVIRONMENTS:
            return self
        problems = []
        if len(self.secret_key) < 32 or self.secret_key.startswith(PLACEHOLDER_SECRET_PREFIX):
            problems.append("SECRET_KEY must be a private random value of at least 32 characters")
        if self.database_url == LOCAL_DATABASE_URL:
            problems.append("DATABASE_URL must point to the deployed database")
        if not self.cors_origins or any(
            origin == "*" or "localhost" in origin or "127.0.0.1" in origin for origin in self.cors_origins
        ):
            problems.append("FRONTEND_URL must list the deployed website addresses")
        if problems:
            raise ValueError("; ".join(problems))
        return self


@lru_cache
def get_settings() -> Settings:
    """Return the process-wide settings object."""

    return Settings()
