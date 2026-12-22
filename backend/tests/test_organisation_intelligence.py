"""PostgreSQL-backed organisation intelligence tests."""

from uuid import UUID

from tests.support import TestClient
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.market import Location
from app.models.organisation import OrganisationAccount
from test_auth import auth_fixture  # noqa: F401


def _headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


def _configure_organisations(auth_fixture) -> None:
    with SessionLocal() as db:
        organisation_a = db.scalar(
            select(OrganisationAccount).where(
                OrganisationAccount.id == UUID(auth_fixture["organisation_a"]["organisation"]["id"])
            )
        )
        organisation_b = db.scalar(
            select(OrganisationAccount).where(
                OrganisationAccount.id == UUID(auth_fixture["organisation_b"]["organisation"]["id"])
            )
        )
        mumbai = db.scalar(select(Location).where(Location.name == "Mumbai", Location.country_code == "IN"))
        pune = db.scalar(select(Location).where(Location.name == "Pune", Location.country_code == "IN"))
        assert organisation_a is not None and organisation_b is not None
        assert organisation_a.profile is not None and organisation_b.profile is not None
        assert mumbai is not None and pune is not None
        organisation_a.organisation_type = "business"
        organisation_a.profile.industry = "Finance & Accounting"
        organisation_a.profile.size = "medium"
        organisation_a.profile.location_id = mumbai.id
        organisation_b.organisation_type = "institution"
        organisation_b.profile.industry = "Engineering and Manufacturing"
        organisation_b.profile.size = "large"
        organisation_b.profile.location_id = pune.id
        db.commit()


def test_organisation_intelligence_endpoints_are_typed_and_labelled(auth_fixture) -> None:
    _configure_organisations(auth_fixture)
    client: TestClient = auth_fixture["client"]
    headers = _headers(auth_fixture["organisation_a"])
    routes = (
        "/api/v1/organisation/command-center",
        "/api/v1/organisation/talent-intelligence",
        "/api/v1/organisation/role-demand",
        "/api/v1/organisation/workforce-insights",
        "/api/v1/organisation/future-skills",
        "/api/v1/organisation/talent-gap-radar",
    )
    responses = [client.get(route, headers=headers) for route in routes]
    assert all(response.status_code == 200 for response in responses), [
        response.text for response in responses
    ]
    command_center = responses[0].json()
    assert command_center["context"]["organisationType"] == "business"
    assert command_center["context"]["industry"] == "Finance & Accounting"
    assert command_center["context"]["location"]["name"] == "Mumbai"
    assert command_center["criticalSkillGaps"]
    assert command_center["roleDemandIndicators"]
    assert command_center["emergingSkills"]
    assert command_center["metadata"]["isSimulation"] is True
    assert command_center["metadata"]["isReferenceData"] is True
    assert "not actual employee counts" in command_center["referenceDataNotice"]
    assert responses[1].json()["skills"]
    assert responses[2].json()["roles"]
    assert responses[2].json()["skills"]
    assert responses[3].json()["readinessTrend"]
    assert responses[4].json()["signals"]
    for signal in responses[4].json()["signals"]:
        periods = [point["period"] for point in signal["history"]]
        assert periods == sorted(set(periods))
        assert all(0 <= point["demandIndex"] <= 100 for point in signal["history"])
    assert any(signal["history"] for signal in responses[4].json()["signals"])
    talent_severity = {item["skill"]: item["severity"] for item in responses[1].json()["skills"]}
    assert all(
        talent_severity.get(gap["capability"], gap["severity"]) == gap["severity"]
        for gap in responses[5].json()["gaps"]
    )
    assert responses[5].json()["gaps"]
    assert responses[3].json()["coveragePercent"] == responses[5].json()["coveragePercent"]
    assert responses[3].json()["indicators"]["criticalGapCount"] == sum(
        gap["severity"] == "Critical" for gap in responses[5].json()["gaps"]
    )
    assert {gap["severity"] for gap in responses[5].json()["gaps"]} <= {
        "Critical",
        "High",
        "Moderate",
        "Healthy",
    }


def test_organisation_context_varies_by_industry_location_and_account(auth_fixture) -> None:
    _configure_organisations(auth_fixture)
    client: TestClient = auth_fixture["client"]
    first = client.get(
        "/api/v1/organisation/role-demand",
        params={"location": "Mumbai"},
        headers=_headers(auth_fixture["organisation_a"]),
    )
    second = client.get(
        "/api/v1/organisation/role-demand",
        params={"location": "Pune", "organisation_id": auth_fixture["organisation_a"]["organisation"]["id"]},
        headers=_headers(auth_fixture["organisation_b"]),
    )
    assert first.status_code == 200, first.text
    assert second.status_code == 200, second.text
    first_body = first.json()
    second_body = second.json()
    assert first_body["context"]["organisationId"] != second_body["context"]["organisationId"]
    assert first_body["context"]["industry"] != second_body["context"]["industry"]
    assert first_body["roles"][0]["domain"] != second_body["roles"][0]["domain"]
    assert first_body["roles"][0]["demandIndex"] != second_body["roles"][0]["demandIndex"]


def test_organisation_intelligence_rejects_individuals_and_exposes_no_private_data(auth_fixture) -> None:
    _configure_organisations(auth_fixture)
    client: TestClient = auth_fixture["client"]
    response = client.get(
        "/api/v1/organisation/command-center",
        headers=_headers(auth_fixture["individual_a"]),
    )
    assert response.status_code == 403
    organisation_b = client.get(
        "/api/v1/organisation/command-center",
        headers=_headers(auth_fixture["organisation_b"]),
    )
    assert organisation_b.status_code == 200
    body = organisation_b.text.casefold()
    assert "password_hash" not in body
    assert "resume" not in body
    assert "individualprofile" not in body


def test_city_without_reference_signals_uses_the_labelled_baseline(auth_fixture) -> None:
    client, headers = auth_fixture["client"], _headers(auth_fixture["organisation_a"])
    saved = client.patch(
        "/api/v1/organisation/profile", headers=headers, json={"industry": "Technology", "location": "mysuru"}
    )
    assert saved.status_code == 200, saved.text
    assert saved.json()["location"] == "Mysuru"
    body = client.get("/api/v1/organisation/role-demand", headers=headers).json()
    assert body["context"]["location"]["name"] == "Mysuru"
    assert body["roles"]
    assert "No location-specific controlled signal" in str(body)
    assert (
        client.patch("/api/v1/organisation/profile", headers=headers, json={"location": " "}).status_code
        == 422
    )


def test_organisation_profile_changes_stay_within_the_account(auth_fixture) -> None:
    client = auth_fixture["client"]
    first, second = (_headers(auth_fixture[name]) for name in ("organisation_a", "organisation_b"))
    before = client.get("/api/v1/organisation/profile", headers=second).json()
    client.patch(
        "/api/v1/organisation/profile",
        headers=first,
        json={"industry": "Healthcare", "size": "1-10", "settings": {"goals": ["Private goal"]}},
    )
    assert client.get("/api/v1/organisation/profile", headers=second).json() == before
    duplicate = client.patch(
        "/api/v1/organisation/profile", headers=first, json={"companyName": before["companyName"]}
    )
    assert duplicate.status_code == 409


def test_shared_metrics_agree_across_organisation_modules(auth_fixture) -> None:
    _configure_organisations(auth_fixture)
    client, headers = auth_fixture["client"], _headers(auth_fixture["organisation_a"])

    def fetch(module: str) -> dict:
        response = client.get(f"/api/v1/organisation/{module}", headers=headers)
        assert response.status_code == 200, response.text
        return response.json()

    radar = {item["capability"]: item for item in fetch("talent-gap-radar")["gaps"]}
    for item in fetch("command-center")["criticalSkillGaps"]:
        if item["capability"] in radar:
            assert item["gap"] == radar[item["capability"]]["gap"]
            assert item["severity"] == radar[item["capability"]]["severity"]
    coverage = {fetch(module)["coveragePercent"] for module in ("command-center", "talent-intelligence")}
    assert len(coverage) == 1


def test_city_names_are_matched_literally(auth_fixture) -> None:
    client, headers = auth_fixture["client"], _headers(auth_fixture["organisation_a"])
    for city in ("%", "Mum_ai"):
        saved = client.patch("/api/v1/organisation/profile", headers=headers, json={"location": city})
        assert saved.status_code == 200, saved.text
        assert saved.json()["location"].casefold() == city.casefold()
