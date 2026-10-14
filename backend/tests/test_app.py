"""Foundation smoke tests."""

from app import __version__
from app.main import app
from tests.support import TestClient

client = TestClient(app)


def test_application_imports_and_health_endpoint() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "GLIDE",
        "version": __version__,
        "environment": "development",
    }


def test_versioned_health_endpoint() -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_openapi_contains_versioned_router_structure() -> None:
    paths = app.openapi()["paths"]

    assert "/api/v1/health" in paths
    assert "/api/v1/auth/individual/register" in paths
    assert "/api/v1/auth/organisation/me" in paths
    assert "/api/v1/profiles" not in paths
