"""Typed environment-backed application settings."""

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables and ``.env``."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/glide"
    environment: str = "development"
    secret_key: str = Field(default="", repr=False)
    frontend_url: str = "http://localhost:5173"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=60, ge=1, le=1440)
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


@lru_cache
def get_settings() -> Settings:
    """Return the process-wide settings object."""

    return Settings()
