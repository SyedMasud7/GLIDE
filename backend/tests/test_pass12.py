"""Pass 12 integration and provenance tests against local PostgreSQL."""

from uuid import UUID

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.individual import IndividualProfile
from app.services.certifications.provider import OfficialCertificationProvider
from tests.support import TestClient
from test_auth import auth_fixture  # noqa: F401


def _headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


def test_ai_market_pulse_and_forecast_have_reference_history(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    response = client.get(
        "/api/v1/market/pulse",
        params={"location": "Bengaluru, Karnataka", "career": "AI/ML Engineer"},
        headers=_headers(auth_fixture["individual_a"]),
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["location"]["name"] == "Bengaluru"
    assert body["career"] == "AI/ML Engineer"
    assert body["topRoles"]
    assert body["topSkills"]
    role_ids = [item["careerId"] for item in body["topRoles"]]
    assert len(role_ids) == len(set(role_ids))
    assert body["metadata"]["sourceType"] == "reference"
    assert body["metadata"]["isSimulation"] is True
    assert body["metadata"]["providerStatus"] == "not_configured"
    assert body["metadata"]["sourceUrl"] is None
    assert "not configured" in body["referenceDataNotice"].casefold()

    forecast = client.get(
        "/api/v1/market/forecast/roles",
        params={"location": "Bengaluru", "career": "AI/ML Engineer", "horizon_months": 6},
        headers=_headers(auth_fixture["individual_a"]),
    )
    assert forecast.status_code == 200, forecast.text
    item = forecast.json()["forecasts"][0]
    assert item["forecast"]
    assert item["sourceType"] == "reference"
    assert item["isReferenceData"] is True
    assert item["historicalPeriodStart"] < item["forecast"][0]["periodStart"]


def test_simulator_is_backend_deterministic_and_does_not_persist_scenario_skills(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    individual = auth_fixture["individual_a"]
    headers = _headers(individual)
    account_id = UUID(individual["user"]["id"])
    with SessionLocal() as db:
        profile = db.scalar(select(IndividualProfile).where(IndividualProfile.account_id == account_id))
        assert profile is not None
        before_skill_count = len(profile.skills)

    request = {
        "targetCareer": "AI/ML Engineer",
        "hypotheticalSkills": ["Cloud Computing", "Not A Real Skill"],
        "horizonMonths": 6,
        "location": "Bengaluru",
    }
    first = client.post("/api/v1/simulator/run", json=request, headers=headers)
    second = client.post("/api/v1/simulator/run", json=request, headers=headers)
    assert first.status_code == 200, first.text
    assert second.status_code == 200, second.text
    first_body = first.json()
    assert first_body == second.json()
    assert first_body["countryCode"] == "IN"
    assert first_body["compensation"]["currency"] == "INR"
    assert first_body["compensation"]["available"] is False
    assert first_body["compensation"]["message"].startswith("Insufficient compensation data")
    assert first_body["hypotheticalSkills"] == ["Cloud Computing"]
    assert first_body["ignoredSkills"] == ["Not A Real Skill"]
    assert first_body["projectedReadiness"] >= first_body["baselineReadiness"]

    with SessionLocal() as db:
        profile = db.scalar(select(IndividualProfile).where(IndividualProfile.account_id == account_id))
        assert profile is not None
        assert len(profile.skills) == before_skill_count


def test_certification_records_are_official_source_linked_and_explicitly_unverified() -> None:
    records = OfficialCertificationProvider().list_current()
    assert records
    assert all(record.official_url.startswith("https://") for record in records)
    assert all(record.source == record.official_url for record in records)
    assert all(record.verified is False for record in records)
    assert all(record.freshness == "source_linked_not_live_verified" for record in records)
    assert all(record.price is None or record.currency for record in records)


def test_simulator_requires_individual_authentication(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    assert client.post(
        "/api/v1/simulator/run",
        json={"targetCareer": "AI/ML Engineer", "hypotheticalSkills": [], "horizonMonths": 6},
    ).status_code == 401
    assert client.post(
        "/api/v1/simulator/run",
        json={"targetCareer": "AI/ML Engineer", "hypotheticalSkills": [], "horizonMonths": 6},
        headers=_headers(auth_fixture["organisation_a"]),
    ).status_code == 403
