"""Pass 12 integration and provenance tests against local PostgreSQL."""

from types import SimpleNamespace
from uuid import UUID

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.individual import IndividualProfile, IndividualSkill, Skill
from app.services.certifications.provider import OfficialCertificationProvider
from app.services.career.engine import LEVEL_SCORES, UNKNOWN_PROFICIENCY_SCORE, SkillEvidence
from app.services.simulator import should_preserve_existing_evidence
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
    assert first_body["readinessImprovement"] == round(
        first_body["projectedReadiness"] - first_body["baselineReadiness"], 2
    )
    assert first_body["careerFit"]["change"] == round(
        first_body["careerFit"]["scenario"] - first_body["careerFit"]["baseline"], 2
    )
    assert first_body["marketAlignment"]["scenario"] > first_body["marketAlignment"]["baseline"]

    with SessionLocal() as db:
        profile = db.scalar(select(IndividualProfile).where(IndividualProfile.account_id == account_id))
        assert profile is not None
        assert len(profile.skills) == before_skill_count


def test_simulator_preferred_skill_is_explained_without_readiness_gap_impact(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    headers = _headers(auth_fixture["individual_a"])
    response = client.post(
        "/api/v1/simulator/run",
        json={
            "targetCareer": "AI/ML",
            "hypotheticalSkills": ["NLP"],
            "hypotheticalSkillLevels": {"NLP": "working"},
            "horizonMonths": 6,
        },
        headers=headers,
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["targetCareer"] == "AI/ML Engineer"
    assert body["readinessImprovement"] == round(body["projectedReadiness"] - body["baselineReadiness"], 2)
    assert body["skillGapReduction"] == 0
    assert body["careerFit"]["change"] == round(
        body["careerFit"]["scenario"] - body["careerFit"]["baseline"], 2
    )
    assert body["careerFit"]["change"] >= 0
    assert any("preferred" in message and "readiness" in message for message in body["impactExplanation"])


def test_simulator_does_not_downgrade_stronger_profile_or_resume_evidence() -> None:
    confidence_only = SkillEvidence(SimpleNamespace(proficiency_level=None, confidence=0.94))
    recorded = SkillEvidence(SimpleNamespace(proficiency_level="advanced", confidence=None))
    assert should_preserve_existing_evidence(confidence_only, "working") is False
    assert should_preserve_existing_evidence(recorded, "working") is True
    assert should_preserve_existing_evidence(recorded, "expert") is False


def test_simulator_applies_level_to_evidence_without_recorded_proficiency(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    headers = _headers(auth_fixture["individual_a"])
    account_id = UUID(auth_fixture["individual_a"]["user"]["id"])
    with SessionLocal() as db:
        profile = db.scalar(select(IndividualProfile).where(IndividualProfile.account_id == account_id))
        skill = db.scalar(select(Skill).where(Skill.name == "Artificial Intelligence"))
        assert profile is not None and skill is not None
        profile.skills.append(
            IndividualSkill(
                skill_id=skill.id,
                proficiency_level=None,
                confidence=0.94,
                source="resume",
            )
        )
        db.commit()

    response = client.post(
        "/api/v1/simulator/run",
        json={
            "targetCareer": "AI/ML",
            "hypotheticalSkills": ["Artificial Intelligence"],
            "hypotheticalSkillLevels": {"Artificial Intelligence": "working"},
            "horizonMonths": 6,
        },
        headers=headers,
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["targetCareer"] == "AI/ML Engineer"
    assert body["preservedSkills"] == []
    assert body["hypotheticalSkillLevels"] == {"Artificial Intelligence": "working"}
    assert body["evidenceGapReduction"] == body["skillGapReduction"] == 0
    assert body["proficiencyGapReduction"] == 0
    assert body["careerFit"]["scenario"] == body["careerFit"]["baseline"]
    ai_gap = next(item for item in body["remainingSkillGaps"] if item["skill"] == "Artificial Intelligence")
    assert ai_gap["currentLevel"] == "working"
    assert ai_gap["evidencePresent"] is True
    assert ai_gap["gap"] is not None and ai_gap["gap"] > 0
    assert "below" in ai_gap["rationale"]
    assert any("no recorded proficiency" in message for message in body["impactExplanation"])
    assert any("Readiness is unchanged" in message for message in body["impactExplanation"])
    assert any("Required-gap reduction is unchanged" in message for message in body["impactExplanation"])
    assert any("No numeric proficiency-gap reduction" in message for message in body["impactExplanation"])
    assert body["readinessImprovement"] == round(body["projectedReadiness"] - body["baselineReadiness"], 2)
    assert body["careerFit"]["change"] == round(
        body["careerFit"]["scenario"] - body["careerFit"]["baseline"], 2
    )

    proficient_response = client.post(
        "/api/v1/simulator/run",
        json={
            "targetCareer": "AI/ML",
            "hypotheticalSkills": ["Artificial Intelligence"],
            "hypotheticalSkillLevels": {"Artificial Intelligence": "proficient"},
            "horizonMonths": 6,
        },
        headers=headers,
    )
    assert proficient_response.status_code == 200, proficient_response.text
    proficient_body = proficient_response.json()
    target_score = LEVEL_SCORES["proficient"]
    expected_reduction = round(target_score - UNKNOWN_PROFICIENCY_SCORE, 2)
    assert proficient_body["evidenceGapReduction"] == 0
    assert proficient_body["proficiencyGapReduction"] == expected_reduction
    assert not any(
        item["skill"] == "Artificial Intelligence" for item in proficient_body["remainingSkillGaps"]
    )
    assert proficient_body["readinessImprovement"] == round(
        proficient_body["projectedReadiness"] - proficient_body["baselineReadiness"], 2
    )
    assert proficient_body["careerFit"]["change"] == round(
        proficient_body["careerFit"]["scenario"] - proficient_body["careerFit"]["baseline"], 2
    )

    with SessionLocal() as db:
        profile = db.scalar(select(IndividualProfile).where(IndividualProfile.account_id == account_id))
        assert profile is not None
        ai_evidence = next(item for item in profile.skills if item.skill_id == skill.id)
        assert ai_evidence.proficiency_level is None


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
    assert (
        client.post(
            "/api/v1/simulator/run",
            json={"targetCareer": "AI/ML Engineer", "hypotheticalSkills": [], "horizonMonths": 6},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/simulator/run",
            json={"targetCareer": "AI/ML Engineer", "hypotheticalSkills": [], "horizonMonths": 6},
            headers=_headers(auth_fixture["organisation_a"]),
        ).status_code
        == 403
    )


def test_simulator_options_and_saved_scenarios_are_taxonomy_backed_and_account_scoped(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    account_a = auth_fixture["individual_a"]
    account_b = auth_fixture["individual_b"]
    headers_a = _headers(account_a)
    headers_b = _headers(account_b)

    for account in (headers_a, headers_b):
        response = client.patch(
            "/api/v1/individual/profile",
            json={"careerDomain": "Technology & Data", "targetCareer": "AI/ML"},
            headers=account,
        )
        assert response.status_code == 200, response.text

    options = client.get("/api/v1/simulator/options", headers=headers_a)
    assert options.status_code == 200, options.text
    assert options.json()["targetCareer"] == "AI/ML Engineer"
    statistics = next(item for item in options.json()["skills"] if item["name"] == "Statistics")
    assert statistics["targetRequirement"] is True

    before = client.get("/api/v1/individual/profile", headers=headers_a).json()
    saved = client.post(
        "/api/v1/simulator/scenarios",
        json={
            "name": "Statistics readiness experiment",
            "targetCareer": "AI/ML",
            "hypotheticalSkills": ["Statistics"],
            "hypotheticalSkillLevels": {"Statistics": "proficient"},
            "horizonMonths": 6,
        },
        headers=headers_a,
    )
    assert saved.status_code == 201, saved.text
    assert saved.json()["targetCareer"] == "AI/ML Engineer"
    assert saved.json()["hypotheticalSkills"] == ["Statistics"]
    assert saved.json()["hypotheticalSkillLevels"] == {"Statistics": "proficient"}

    listed_a = client.get("/api/v1/simulator/scenarios", headers=headers_a)
    listed_b = client.get("/api/v1/simulator/scenarios", headers=headers_b)
    assert listed_a.status_code == 200
    assert listed_b.status_code == 200
    assert [item["name"] for item in listed_a.json()["scenarios"]] == ["Statistics readiness experiment"]
    assert listed_b.json()["scenarios"] == []

    run = client.post(
        "/api/v1/simulator/run",
        json={
            "targetCareer": "AI/ML",
            "hypotheticalSkills": ["Statistics"],
            "hypotheticalSkillLevels": {"Statistics": "proficient"},
            "horizonMonths": 6,
        },
        headers=headers_a,
    )
    assert run.status_code == 200, run.text
    assert run.json()["readinessSource"] == "career_readiness_engine"
    readiness = client.get(
        f"/api/v1/career/{options.json()['targetCareerId']}/readiness",
        headers=headers_a,
    )
    assert readiness.status_code == 200, readiness.text
    assert run.json()["baselineReadiness"] == readiness.json()["overallScore"]
    assert "Statistics" in run.json()["addressedSkills"]
    assert run.json()["hypotheticalSkillLevels"] == {"Statistics": "proficient"}
    assert run.json()["remainingSkillGaps"]

    after = client.get("/api/v1/individual/profile", headers=headers_a).json()
    assert after["skills"] == before["skills"]
    assert after["targetCareer"] == before["targetCareer"] == "AI/ML Engineer"

    scenario_id = saved.json()["id"]
    assert client.delete(f"/api/v1/simulator/scenarios/{scenario_id}", headers=headers_b).status_code == 404
    assert client.delete(f"/api/v1/simulator/scenarios/{scenario_id}", headers=headers_a).status_code == 204
