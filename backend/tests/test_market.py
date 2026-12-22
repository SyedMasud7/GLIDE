"""PostgreSQL-backed Pass 8 market-intelligence tests."""

from uuid import UUID

from tests.support import TestClient
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.individual import IndividualProfile
from app.models.market import Location
from test_auth import auth_fixture  # noqa: F401


def _headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


def test_market_pulse_normalizes_location_and_varies_by_city_and_career(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    headers = _headers(auth_fixture["individual_a"])

    bengaluru = client.get(
        "/api/v1/market/pulse",
        params={"location": "Bangalore", "career": "Data Analyst"},
        headers=headers,
    )
    pune = client.get(
        "/api/v1/market/pulse",
        params={"location": "Pune", "career": "Data Analyst"},
        headers=headers,
    )
    assert bengaluru.status_code == 200, bengaluru.text
    assert pune.status_code == 200, pune.text
    first = bengaluru.json()
    second = pune.json()
    assert first["location"]["name"] == "Bengaluru"
    assert first["career"] == "Data Analyst"
    assert first["demandIndex"] != second["demandIndex"]
    assert first["metadata"]["isSimulation"] is True
    assert first["metadata"]["sourceType"] == "reference"
    assert "not live" in first["referenceDataNotice"].casefold()
    assert first["topRoles"]
    assert first["topSkills"]
    assert first["emergingSkills"]


def test_role_skill_and_future_skill_queries_are_domain_aware(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    headers = _headers(auth_fixture["individual_a"])

    roles = client.get(
        "/api/v1/market/roles",
        params={"location": "Mumbai", "domain": "Finance & Accounting", "limit": 10},
        headers=headers,
    )
    skills = client.get(
        "/api/v1/market/skills",
        params={"location": "Mumbai", "career": "Financial Analyst", "skills": "Excel"},
        headers=headers,
    )
    future = client.get(
        "/api/v1/market/future-skills",
        params={"location": "Bengaluru", "career": "Data Analyst"},
        headers=headers,
    )
    assert roles.status_code == 200, roles.text
    assert skills.status_code == 200, skills.text
    assert future.status_code == 200, future.text
    assert roles.json()["roles"]
    assert all("Finance" in item["domain"] for item in roles.json()["roles"])
    assert skills.json()["skills"]
    assert skills.json()["skills"][0]["skill"] == "Excel"
    assert future.json()["signals"]
    assert all(item["trend"] == "up" for item in future.json()["signals"])
    assert all(item["metadata"]["isSimulation"] is True for item in future.json()["signals"])
    assert all(item["horizon"] for item in future.json()["signals"])


def test_profile_location_is_used_and_unknown_city_does_not_fallback(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    individual = auth_fixture["individual_a"]
    with SessionLocal() as db:
        profile = db.scalar(
            select(IndividualProfile).where(IndividualProfile.account_id == UUID(individual["user"]["id"]))
        )
        location = db.scalar(select(Location).where(Location.name == "Hyderabad"))
        assert profile is not None and location is not None
        profile.location_id = location.id
        db.commit()

    profile_location = client.get(
        "/api/v1/market/roles",
        params={"career": "Software Developer"},
        headers=_headers(individual),
    )
    unknown_city = client.get(
        "/api/v1/market/pulse",
        params={"location": "San Francisco", "career": "Software Developer"},
        headers=_headers(individual),
    )
    assert profile_location.status_code == 200, profile_location.text
    assert profile_location.json()["location"]["name"] == "Hyderabad"
    assert unknown_city.status_code == 200, unknown_city.text
    assert unknown_city.json()["location"]["name"] == "San Francisco"
    assert unknown_city.json()["topRoles"] == []
    assert "no controlled reference" in unknown_city.json()["referenceDataNotice"].casefold()


def test_market_security_and_parameter_validation(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    assert client.get("/api/v1/market/pulse", params={"location": "Pune"}).status_code == 401
    assert (
        client.get(
            "/api/v1/market/pulse",
            params={"location": "Pune"},
            headers=_headers(auth_fixture["organisation_a"]),
        ).status_code
        == 403
    )
    invalid_limit = client.get(
        "/api/v1/market/roles",
        params={"location": "Pune", "limit": 0},
        headers=_headers(auth_fixture["individual_a"]),
    )
    invalid_career = client.get(
        "/api/v1/market/roles",
        params={"location": "Pune", "career": "Not A GLIDE Career"},
        headers=_headers(auth_fixture["individual_a"]),
    )
    missing_location = client.get(
        "/api/v1/market/pulse",
        headers=_headers(auth_fixture["individual_a"]),
    )
    assert invalid_limit.status_code == 422
    assert invalid_career.status_code == 404
    assert missing_location.status_code == 400
