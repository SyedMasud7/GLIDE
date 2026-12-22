"""PostgreSQL-backed career matching, readiness, and skill-gap tests."""

import pytest
from tests.support import TestClient
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.career import Career
from app.models.individual import Education, IndividualProfile, IndividualSkill, Skill
from test_auth import auth_fixture  # noqa: F401


def _headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


def _add_skills(db, profile_id, values: list[tuple[str, str | None]]) -> None:
    for name, proficiency in values:
        skill = db.scalar(select(Skill).where(Skill.name == name))
        assert skill is not None, f"reference skill missing: {name}"
        db.add(
            IndividualSkill(
                profile_id=profile_id,
                skill_id=skill.id,
                proficiency_level=proficiency,
                source="test-profile",
            )
        )


def test_ai_and_data_career_taxonomy_is_reference_backed() -> None:
    expected = {
        "AI/ML Engineer",
        "Machine Learning Engineer",
        "Data Scientist",
        "Data Analyst",
        "Generative AI Engineer",
        "AI Automation Engineer",
        "NLP Engineer",
        "Computer Vision Engineer",
        "AI Content Creator",
    }
    with SessionLocal() as db:
        careers = db.scalars(select(Career).where(Career.name.in_(expected))).all()
        assert {career.name for career in careers} == expected
        for career in careers:
            assert career.domain is not None
            assert career.subdomain
            assert career.education_signals
            assert career.skill_requirements


def test_recommendations_are_multi_domain_and_profile_specific(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    individual_a = auth_fixture["individual_a"]
    individual_b = auth_fixture["individual_b"]
    with SessionLocal() as db:
        profile_a = db.scalar(
            select(IndividualProfile).where(IndividualProfile.account_id == individual_a["user"]["id"])
        )
        profile_b = db.scalar(
            select(IndividualProfile).where(IndividualProfile.account_id == individual_b["user"]["id"])
        )
        profile_a.interests = ["mechanical systems", "engineering"]
        profile_b.interests = ["accounting", "finance"]
        db.add_all(
            [
                Education(
                    profile_id=profile_a.id,
                    institution="Engineering University",
                    degree="B.E.",
                    field_of_study="Mechanical Engineering",
                ),
                Education(
                    profile_id=profile_b.id,
                    institution="Commerce College",
                    degree="B.Com",
                    field_of_study="Accounting",
                ),
            ]
        )
        _add_skills(
            db,
            profile_a.id,
            [
                ("Mechanical Engineering", "proficient"),
                ("CAD", "proficient"),
                ("Problem Solving", "advanced"),
            ],
        )
        _add_skills(
            db,
            profile_b.id,
            [("Accounting", "advanced"), ("Excel", "proficient"), ("Auditing", "proficient")],
        )
        db.commit()

    first = client.get("/api/v1/career/recommendations", headers=_headers(individual_a))
    second = client.get("/api/v1/career/recommendations", headers=_headers(individual_b))
    assert first.status_code == 200, first.text
    assert second.status_code == 200, second.text
    first_roles = [item["role"] for item in first.json()["recommendations"]]
    second_roles = [item["role"] for item in second.json()["recommendations"]]
    assert first_roles[0] == "Mechanical Engineer"
    assert second_roles[0] == "Accountant"
    assert first_roles != second_roles
    assert len(first_roles) >= 10
    assert "Mechanical Engineer" in first_roles
    assert "Accountant" in second_roles


def test_career_switching_target_does_not_require_degree_match(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    individual = auth_fixture["individual_a"]
    response = client.get(
        "/api/v1/career/recommendations",
        params={"targetCareer": "Data Analyst"},
        headers=_headers(individual),
    )
    assert response.status_code == 200, response.text
    data_analyst = next(item for item in response.json()["recommendations"] if item["role"] == "Data Analyst")
    assert data_analyst["components"]["targetAlignment"] == 100
    assert data_analyst["matchScore"] > 0
    assert "degree" not in data_analyst["explanation"].casefold()


def test_ai_ml_target_flows_through_profile_and_career_engines(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    individual = auth_fixture["individual_a"]
    headers = _headers(individual)

    profile = client.patch(
        "/api/v1/individual/profile",
        json={"careerDomain": "Technology & Data", "targetCareer": "AI/ML"},
        headers=headers,
    )
    assert profile.status_code == 200, profile.text
    assert profile.json()["profile"]["targetCareer"] == "AI/ML Engineer"

    with SessionLocal() as db:
        career = db.scalar(select(Career).where(Career.slug == "ai-ml-engineer"))
        assert career is not None
        career_id = career.id

    recommendations = client.get(
        "/api/v1/career/recommendations",
        params={"targetCareer": "AI/ML"},
        headers=headers,
    )
    assert recommendations.status_code == 200, recommendations.text
    assert any(item["role"] == "AI/ML Engineer" for item in recommendations.json()["recommendations"])

    for endpoint in (
        f"/api/v1/career/{career_id}/skill-gaps",
        f"/api/v1/career/{career_id}/readiness",
        "/api/v1/recommendations/learning?targetCareer=AI%2FML",
        "/api/v1/recommendations/certifications?targetCareer=AI%2FML",
        "/api/v1/recommendations/pathway?targetCareer=AI%2FML",
        "/api/v1/recommendations/next-best-move?targetCareer=AI%2FML",
    ):
        response = client.get(endpoint, headers=headers)
        assert response.status_code == 200, f"{endpoint}: {response.text}"


def test_current_readiness_is_consistent_across_intelligence_endpoints(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    individual = auth_fixture["individual_a"]
    headers = _headers(individual)

    profile = client.patch(
        "/api/v1/individual/profile",
        json={"careerDomain": "Technology & Data", "targetCareer": "AI/ML"},
        headers=headers,
    )
    assert profile.status_code == 200, profile.text
    assert profile.json()["profile"]["targetCareer"] == "AI/ML Engineer"

    with SessionLocal() as db:
        career = db.scalar(select(Career).where(Career.slug == "ai-ml-engineer"))
        assert career is not None
        career_id = career.id

    readiness = client.get(f"/api/v1/career/{career_id}/readiness", headers=headers)
    pathway = client.get("/api/v1/recommendations/pathway?targetCareer=AI%2FML", headers=headers)
    learning = client.get("/api/v1/recommendations/learning?targetCareer=AI%2FML", headers=headers)
    assert readiness.status_code == 200, readiness.text
    assert pathway.status_code == 200, pathway.text
    assert learning.status_code == 200, learning.text

    score = readiness.json()["overallScore"]
    assert pathway.json()["currentReadiness"] == score
    assert learning.json()["readinessScore"] == score


def test_skill_gaps_and_readiness_are_deterministic_and_explainable(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    individual = auth_fixture["individual_a"]
    with SessionLocal() as db:
        profile = db.scalar(
            select(IndividualProfile).where(IndividualProfile.account_id == individual["user"]["id"])
        )
        _add_skills(db, profile.id, [("Mechanical Engineering", "beginner"), ("CAD", None)])
        career = db.scalar(select(Career).where(Career.slug == "mechanical-engineer"))
        assert career is not None
        career_id = career.id
        db.commit()

    gaps = client.get(f"/api/v1/career/{career_id}/skill-gaps", headers=_headers(individual))
    assert gaps.status_code == 200, gaps.text
    gap_items = {item["skill"]: item for item in gaps.json()["gaps"]}
    assert gap_items["Mechanical Engineering"]["currentLevel"] == "beginner"
    assert gap_items["Mechanical Engineering"]["gap"] > 0
    assert gap_items["CAD"]["currentLevel"] is None
    assert "proficiency" in gap_items["CAD"]["rationale"].casefold()

    readiness_one = client.get(f"/api/v1/career/{career_id}/readiness", headers=_headers(individual))
    readiness_two = client.get(f"/api/v1/career/{career_id}/readiness", headers=_headers(individual))
    assert readiness_one.status_code == 200
    assert readiness_one.json() == readiness_two.json()
    assert 0 <= readiness_one.json()["overallScore"] <= 100
    assert "hiring" in readiness_one.json()["disclaimer"].casefold()


def test_career_intelligence_requires_individual_auth_and_ownership(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    with SessionLocal() as db:
        career = db.scalar(select(Career).where(Career.slug == "data-analyst"))
        assert career is not None
        career_id = career.id
    assert client.get("/api/v1/career/recommendations").status_code == 401
    assert (
        client.get(
            "/api/v1/career/recommendations",
            headers=_headers(auth_fixture["organisation_a"]),
        ).status_code
        == 403
    )
    # Career reference data is shared, but the user evidence is always derived
    # from the authenticated account, never from a client account_id.
    assert (
        client.get(
            f"/api/v1/career/{career_id}/match", headers=_headers(auth_fixture["individual_b"])
        ).status_code
        == 200
    )


def test_missing_required_skill_is_listed_before_skills_with_unknown_level(auth_fixture) -> None:  # noqa: F811
    client, account = auth_fixture["client"], auth_fixture["individual_a"]
    headers = {"Authorization": f"Bearer {account['token']}"}
    careers = client.get("/api/v1/career/recommendations", headers=headers).json()["recommendations"]
    career = next(item for item in careers if item["role"] == "AI/ML Engineer")
    for name in ("Artificial Intelligence", "Deep Learning", "Machine Learning", "Python"):
        body = {"name": name, "category": "Technology"}
        assert client.post("/api/v1/individual/profile/skills", headers=headers, json=body).status_code == 201
    gaps = client.get(f"/api/v1/career/{career['id']}/skill-gaps", headers=headers).json()["gaps"]
    assert gaps[0]["skill"] == "Statistics"


@pytest.mark.parametrize(
    ("degree", "field", "institution", "career", "expected"),
    [
        ("B.Com", "Business Analytics", "Sample College", "Data Analyst", 100),
        ("B.E.", "Artificial Intelligence and Data Science", "Sample College", "AI/ML Engineer", 100),
        ("B.Sc", "Nursing", "Sample College", "Registered Nurse", 100),
        ("B.A.", "Psychology", "Sample College", "HR Specialist", 100),
        # "Engineering" alone covers very different degrees.
        ("B.E.", "Civil Engineering", "Sample College", "AI/ML Engineer", 50),
        ("B.E.", "Civil Engineering", "Sample College", "Civil Engineer", 100),
        # The name of the college is not a field of study.
        ("B.Com", "Accounting", "Sample College of Engineering", "Mechanical Engineer", 0),
        ("B.Sc", "Nursing", "Sample College", "Accountant", 0),
    ],
)
def test_one_suitable_field_of_study_is_enough(
    auth_fixture, degree, field, institution, career, expected
) -> None:  # noqa: F811
    client, headers = auth_fixture["client"], _headers(auth_fixture["individual_a"])
    body = {"institution": institution, "degree": degree, "fieldOfStudy": field}
    assert client.post("/api/v1/individual/profile/education", headers=headers, json=body).status_code == 201
    careers = client.get("/api/v1/career/recommendations", headers=headers).json()["recommendations"]
    score = next(item for item in careers if item["role"] == career)["components"]["educationAlignment"]
    assert score == expected


def test_fields_from_two_qualifications_are_not_combined(auth_fixture) -> None:  # noqa: F811
    client, headers = auth_fixture["client"], _headers(auth_fixture["individual_a"])
    for field in ("Computer Applications", "Political Science"):
        body = {"institution": "Sample College", "degree": "Diploma", "fieldOfStudy": field}
        assert (
            client.post("/api/v1/individual/profile/education", headers=headers, json=body).status_code == 201
        )
    careers = client.get("/api/v1/career/recommendations", headers=headers).json()["recommendations"]
    career = next(item for item in careers if item["role"] == "Software Developer")
    assert career["components"]["educationAlignment"] < 50
