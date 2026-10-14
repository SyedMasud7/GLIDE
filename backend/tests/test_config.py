"""Configuration loading smoke tests."""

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
