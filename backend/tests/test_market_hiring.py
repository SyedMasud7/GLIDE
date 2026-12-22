"""Published Indian hiring figures, readiness history and saved simulations."""

from sqlalchemy import func, select
from test_auth import auth_fixture  # noqa: F401

from app.db.session import SessionLocal
from app.models.analytics import CareerReadinessSnapshot
from app.models.career import Career
from app.services.market.india_hiring import CATEGORIES, CITIES, MONTHS

PROFILE = "/api/v1/individual/profile"


def _headers(fixture, name="individual_a"):
    return {"Authorization": f"Bearer {fixture[name]['token']}"}


def _career_id(name: str) -> str:
    with SessionLocal() as db:
        return str(db.scalar(select(Career.id).where(Career.name == name)))


def test_every_career_has_one_hiring_category() -> None:
    slugs = [slug for category in CATEGORIES for slug in category.careers]
    assert len(slugs) == len(set(slugs))
    with SessionLocal() as db:
        known = set(db.scalars(select(Career.slug).where(Career.skill_requirements.any())))
    assert {slug for slug in known if not slug.startswith(("career-", "test-career-"))} == set(slugs)
    assert all(len(city.index) == len(MONTHS) for city in CITIES.values())


def test_hiring_differs_between_skills_and_names_its_source(auth_fixture) -> None:  # noqa: F811
    client, headers = auth_fixture["client"], _headers(auth_fixture)
    params = {"location": "Bangalore", "career": "AI/ML Engineer"}
    body = client.get("/api/v1/market/hiring", params=params, headers=headers).json()
    assert body["city"]["name"] == "Bengaluru" and body["city"]["changePercent"] == 2
    assert body["city"]["series"][-1] == {"month": "2026-11", "index": 2943}
    assert body["career"]["changePercent"] == 20
    assert body["source"]["url"].startswith("https://www.infoedge.in/")
    assert "not a count of all jobs" in body["source"]["note"]
    changes = [item["changePercent"] for item in body["skills"]]
    assert len(set(changes)) >= len(changes) - 2
    assert all(item["career"] != "AI/ML Engineer" for item in body["related"])


def test_a_city_outside_the_report_is_not_replaced(auth_fixture) -> None:  # noqa: F811
    client, headers = auth_fixture["client"], _headers(auth_fixture)
    params = {"location": "London", "career": "Data Analyst"}
    assert client.get("/api/v1/market/hiring", params=params, headers=headers).json()["city"] is None
    assert client.get("/api/v1/market/hiring").status_code == 401


def test_readiness_history_grows_only_when_the_score_changes(auth_fixture) -> None:  # noqa: F811
    client, headers = auth_fixture["client"], _headers(auth_fixture)
    history = "/api/v1/career/readiness-history"
    assert client.get(history, headers=headers).json() == {"career": None, "points": []}
    client.patch(PROFILE, headers=headers, json={"targetCareer": "Data Analyst"})
    readiness = f"/api/v1/career/{_career_id('Data Analyst')}/readiness"
    client.get(readiness, headers=headers)
    client.get(readiness, headers=headers)
    # Another career must not add a point to the main one.
    client.get(f"/api/v1/career/{_career_id('Accountant')}/readiness", headers=headers)
    assert len(client.get(history, headers=headers).json()["points"]) == 1

    body = {"name": "SQL", "proficiencyLevel": "Advanced"}
    added = client.post(f"{PROFILE}/skills", headers=headers, json=body).json()
    score = client.get(readiness, headers=headers).json()["overallScore"]
    points = client.get(history, headers=headers).json()["points"]
    assert len(points) == 2 and points[1]["readiness"] == score > points[0]["readiness"]
    assert points[1]["skillLevel"] > points[0]["skillLevel"]
    # A preferred skill does not change readiness, but it does change the skill level.
    client.post(f"{PROFILE}/skills", headers=headers, json={"name": "Power BI"})
    points = client.get(history, headers=headers).json()["points"]
    assert len(points) == 3 and points[2]["readiness"] == points[1]["readiness"]
    assert points[2]["skillLevel"] > points[1]["skillLevel"]
    client.patch(f"{PROFILE}/skills/{added['id']}", headers=headers, json={"proficiencyLevel": "Expert"})
    assert len(client.get(history, headers=headers).json()["points"]) == 4
    other = client.get(history, headers=_headers(auth_fixture, "individual_b")).json()
    assert other["points"] == []


def test_simulation_uses_time_and_experience_and_saves_its_result(auth_fixture) -> None:  # noqa: F811
    client, headers = auth_fixture["client"], _headers(auth_fixture)
    client.patch(PROFILE, headers=headers, json={"targetCareer": "Civil Engineer"})
    options = client.get(
        "/api/v1/simulator/options", params={"targetCareer": "Structural Engineer"}, headers=headers
    ).json()
    assert options["targetCareer"] == "Structural Engineer" and "Teacher" in options["careers"]

    request = {
        "targetCareer": "Structural Engineer",
        "hypotheticalSkills": ["Structural Analysis", "Civil Engineering"],
        "hypotheticalSkillLevels": {"Structural Analysis": "proficient", "Civil Engineering": "intermediate"},
        "horizonMonths": 3,
    }
    short = client.post("/api/v1/simulator/run", json=request, headers=headers).json()
    long = client.post("/api/v1/simulator/run", json={**request, "horizonMonths": 12}, headers=headers).json()
    assert short["studyPlan"]["totalHours"] == long["studyPlan"]["totalHours"] > 0
    assert short["studyPlan"]["hoursPerWeek"] > long["studyPlan"]["hoursPerWeek"]
    working = client.post(
        "/api/v1/simulator/run", json={**request, "experienceMonths": 6}, headers=headers
    ).json()
    assert working["projectedReadiness"] > short["projectedReadiness"]

    scenarios = "/api/v1/simulator/scenarios"
    saved = client.post(
        scenarios, json={**request, "experienceMonths": 6, "name": "Plan A"}, headers=headers
    ).json()
    assert saved["result"]["projectedReadiness"] == working["projectedReadiness"]
    # The same name updates the scenario instead of adding a copy.
    again = client.post(scenarios, json={**request, "name": "Plan A"}, headers=headers).json()
    assert again["id"] == saved["id"]
    listed = client.get(scenarios, headers=headers).json()["scenarios"]
    assert len(listed) == 1 and listed[0]["experienceMonths"] == 0
    assert listed[0]["result"]["projectedReadiness"] == short["projectedReadiness"]
    assert client.get(scenarios, headers=_headers(auth_fixture, "individual_b")).json()["scenarios"] == []
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(CareerReadinessSnapshot)) is not None
    assert client.get(PROFILE, headers=headers).json()["skills"] == []
