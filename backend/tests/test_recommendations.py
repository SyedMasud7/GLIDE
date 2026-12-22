"""PostgreSQL-backed Pass 7 recommendation tests."""

from uuid import UUID

from tests.support import TestClient
from sqlalchemy import func, select

from app.db.session import SessionLocal
from app.models.individual import IndividualProfile, IndividualSkill, Skill
from app.models.learning import Recommendation
from test_auth import auth_fixture  # noqa: F401


def _headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


def _add_skills(profile_id: UUID, values: list[tuple[str, str]]) -> None:
    with SessionLocal() as db:
        for name, proficiency in values:
            skill = db.scalar(select(Skill).where(Skill.name == name))
            assert skill is not None, name
            db.add(
                IndividualSkill(
                    profile_id=profile_id,
                    skill_id=skill.id,
                    proficiency_level=proficiency,
                    source="pass7-test",
                )
            )
        db.commit()


def test_learning_projects_pathway_and_next_move_are_personalized(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    individual = auth_fixture["individual_a"]
    with SessionLocal() as db:
        profile = db.scalar(
            select(IndividualProfile).where(IndividualProfile.account_id == UUID(individual["user"]["id"]))
        )
        assert profile is not None
        profile_id = profile.id
    _add_skills(profile_id, [("Financial Analysis", "proficient"), ("Excel", "proficient")])

    learning = client.get(
        "/api/v1/recommendations/learning",
        params={"targetCareer": "Financial Analyst"},
        headers=_headers(individual),
    )
    assert learning.status_code == 200, learning.text
    learning_body = learning.json()
    assert learning_body["targetCareer"] == "Financial Analyst"
    assert learning_body["recommendations"]
    assert all("Financial Analysis" not in item["relatedSkills"] for item in learning_body["recommendations"])
    assert all(item["status"] == "recommended" for item in learning_body["recommendations"])
    learning_again = client.get(
        "/api/v1/recommendations/learning",
        params={"targetCareer": "Financial Analyst"},
        headers=_headers(individual),
    )
    assert learning_again.status_code == 200
    assert [item["id"] for item in learning_again.json()["recommendations"]] == [
        item["id"] for item in learning_body["recommendations"]
    ]
    with SessionLocal() as db:
        count = db.scalar(
            select(func.count(Recommendation.id)).where(
                Recommendation.profile_id == profile_id,
                Recommendation.recommendation_type == "learning",
            )
        )
    assert count == len(learning_body["recommendations"])

    project = client.get(
        "/api/v1/recommendations/projects",
        params={"targetCareer": "Financial Analyst"},
        headers=_headers(individual),
    )
    assert project.status_code == 200, project.text
    assert project.json()["recommendations"]
    assert any("finance" in item["domain"].casefold() for item in project.json()["recommendations"])

    pathway = client.get(
        "/api/v1/recommendations/pathway",
        params={"targetCareer": "Financial Analyst"},
        headers=_headers(individual),
    )
    assert pathway.status_code == 200, pathway.text
    assert [stage["key"] for stage in pathway.json()["stages"]] == [
        "current_state",
        "near_term",
        "intermediate",
        "advanced",
        "career_ready",
    ]
    assert pathway.json()["stages"][1]["targetSkills"]

    next_move = client.get(
        "/api/v1/recommendations/next-best-move",
        params={"targetCareer": "Financial Analyst"},
        headers=_headers(individual),
    )
    assert next_move.status_code == 200, next_move.text
    moves = next_move.json()["moves"]
    assert 1 <= len(moves) <= 3
    assert moves[0]["title"].startswith("Next: ")


def test_category_level_projects_name_the_skill_they_address(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    response = client.get(
        "/api/v1/recommendations/projects",
        params={"targetCareer": "Data Scientist"},
        headers=_headers(auth_fixture["individual_b"]),
    )
    assert response.status_code == 200, response.text
    recommendations = response.json()["recommendations"]
    assert recommendations
    for item in recommendations:
        assert item["relatedSkills"]
        assert f"demonstrates {', '.join(item['relatedSkills'])} for the" in item["reason"]


def test_certification_relevance_and_lifecycle_ownership(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    individual_a = auth_fixture["individual_a"]
    individual_b = auth_fixture["individual_b"]

    response = client.get(
        "/api/v1/recommendations/certifications",
        params={"targetCareer": "UX Designer"},
        headers=_headers(individual_a),
    )
    assert response.status_code == 200, response.text
    recommendations = response.json()["recommendations"]
    assert recommendations
    assert all(item["targetCareer"] == "UX Designer" for item in recommendations)
    assert all(item["isReferenceData"] is True for item in recommendations)
    recommendation_id = recommendations[0]["id"]

    saved = client.patch(
        f"/api/v1/recommendations/certifications/{recommendation_id}",
        headers=_headers(individual_a),
        json={"status": "saved"},
    )
    assert saved.status_code == 200, saved.text
    assert saved.json()["status"] == "saved"

    cross_user = client.patch(
        f"/api/v1/recommendations/certifications/{recommendation_id}",
        headers=_headers(individual_b),
        json={"status": "completed"},
    )
    assert cross_user.status_code == 404


def test_recommendation_endpoints_preserve_authentication_boundaries(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    assert client.get("/api/v1/recommendations/learning").status_code == 401
    assert (
        client.get(
            "/api/v1/recommendations/learning",
            headers=_headers(auth_fixture["organisation_a"]),
        ).status_code
        == 403
    )


def test_entry_level_data_scientist_receives_official_certifications(auth_fixture) -> None:
    response = auth_fixture["client"].get(
        "/api/v1/recommendations/certifications",
        params={"targetCareer": "Data Scientist"},
        headers=_headers(auth_fixture["individual_a"]),
    )
    assert response.status_code == 200, response.text
    items = response.json()["recommendations"]
    assert items
    assert all(item["sourceUrl"].startswith("https://") for item in items)
    assert not any("Azure Data Scientist" in item["title"] for item in items)
