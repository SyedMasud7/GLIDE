"""Configuration loading smoke tests."""

import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_settings_load_from_environment_without_exposing_secret(monkeypatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://example:example@localhost/glide_test")
    monkeypatch.setenv("ENVIRONMENT", "test")
    monkeypatch.setenv("SECRET_KEY", "test-only-secret")
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:5173,http://localhost:4173")

    settings = Settings(_env_file=None)

    assert settings.database_url.endswith("/glide_test")
    assert settings.environment == "test"
    assert settings.cors_origins == ["http://localhost:5173", "http://localhost:4173"]
    assert "test-only-secret" not in repr(settings)


def test_production_refuses_development_defaults(monkeypatch) -> None:
    for name in ("DATABASE_URL", "SECRET_KEY", "FRONTEND_URL"):
        monkeypatch.delenv(name, raising=False)
    with pytest.raises(ValidationError) as error:
        Settings(
            _env_file=None,
            environment="production",
            secret_key="replace-with-a-local-secret-at-least-32-characters",
        )
    for name in ("SECRET_KEY", "DATABASE_URL", "FRONTEND_URL"):
        assert name in str(error.value)


def test_production_accepts_deployed_settings() -> None:
    settings = Settings(
        _env_file=None,
        environment="production",
        secret_key="x" * 40,
        database_url="postgresql+psycopg://user:pass@db.example.test/glide",
        frontend_url="https://glide.example.test",
    )
    assert settings.cors_origins == ["https://glide.example.test"]


def test_rejected_production_settings_do_not_print_their_values() -> None:
    with pytest.raises(ValidationError) as error:
        Settings(_env_file=None, environment="production", frontend_url="*", secret_key="tiny-secret")
    assert "tiny-secret" not in str(error.value)
    assert "input_value" not in str(error.value)
