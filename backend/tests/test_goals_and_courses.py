"""Saved goals, free-course recommendations and the wider engineering catalogue."""

from uuid import uuid4

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.career import Career
from app.models.individual import Skill
from app.services.career.career_name_resolver import resolve_career_by_name
from app.services.career.engineering_reference_data import ENGINEERING_CAREERS
from app.services.learning.course_catalog import COURSES, courses_for
from app.services.nlp.skill_extractor import extract_skills, skill_slug
from test_auth import auth_fixture  # noqa: F401

GOALS = "/api/v1/individual/goals"


def _headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


def test_goals_are_saved_edited_and_private(auth_fixture) -> None:  # noqa: F811
    client = auth_fixture["client"]
    owner, other = _headers(auth_fixture["individual_a"]), _headers(auth_fixture["individual_b"])
    goal = {
        "title": "  Finish SQL course ",
        "targetDate": "2027-03-31",
        "milestones": [{"id": str(uuid4()), "title": "Week 1", "completed": False}],
    }
    created = client.post(GOALS, headers=owner, json=goal)
    assert created.status_code == 201, created.text
    body = created.json()
    assert (body["title"], body["status"]) == ("Finish SQL course", "active")
    address = f"{GOALS}/{body['id']}"

    body["milestones"][0]["completed"] = True
    assert client.put(address, headers=owner, json={**body, "status": "completed"}).status_code == 200
    saved = client.get(GOALS, headers=owner).json()
    assert saved[0]["status"] == "completed"
    assert saved[0]["milestones"][0]["completed"] is True

    assert client.get(GOALS, headers=other).json() == []
    assert client.put(address, headers=other, json=body).status_code == 404
    assert client.delete(address, headers=other).status_code == 404
    assert client.get(GOALS, headers=_headers(auth_fixture["organisation_a"])).status_code == 403
    assert client.get(GOALS).status_code == 401
    assert client.post(GOALS, headers=owner, json={**goal, "title": "  "}).status_code == 422
    assert client.delete(address, headers=owner).status_code == 204
    assert client.get(GOALS, headers=owner).json() == []


def test_learning_recommendations_link_free_courses(auth_fixture) -> None:  # noqa: F811
    client = auth_fixture["client"]
    headers = _headers(auth_fixture["individual_a"])
    response = client.get(
        "/api/v1/recommendations/learning", headers=headers, params={"targetCareer": "VLSI Engineer"}
    )
    assert response.status_code == 200, response.text
    courses = {item["relatedSkills"][0]: item["courses"] for item in response.json()["recommendations"]}
    assert courses["Verilog"][0]["title"].startswith("HDLBits")
    assert courses["Verilog"][0]["freeToStudy"] is True
    assert courses["Problem Solving"][0]["certificate"]


def test_course_catalogue_is_consistent() -> None:
    assert len({course.url for course in COURSES}) == len(COURSES)
    assert all(course.url.startswith("https://") and course.skills for course in COURSES)
    assert courses_for("python")[0].provider == "Harvard University"
    assert courses_for("Unknown skill") == []
    with SessionLocal() as db:
        known = {name.casefold() for name in db.scalars(select(Skill.name))}
    # MySQL is only added when a resume mentions it.
    assert {skill.casefold() for course in COURSES for skill in course.skills} - known <= {"mysql"}


def test_engineering_careers_exist_with_requirements() -> None:
    with SessionLocal() as db:
        for seed in ENGINEERING_CAREERS:
            career = db.scalar(select(Career).where(Career.slug == seed.slug))
            assert career is not None
            assert len(career.skill_requirements) == len(seed.requirements)
        for name, slug in (
            ("Full Stack Developer", "full-stack-developer"),
            ("AI Engineer", "ai-ml-engineer"),
            ("Software Engineer", "software-developer"),
            ("Structural Engineer", "structural-engineer"),
        ):
            career = resolve_career_by_name(db, name)
            assert career is not None and career.slug == slug


def test_engineering_skills_are_recognised_and_kept_apart() -> None:
    text = "Skills: C++, C#, Verilog, STM32, RESTful APIs, PyTorch, AutoCAD, ANSYS, HTML5"
    found = {item.canonical for item in extract_skills(text)}
    assert {
        "C++",
        "C#",
        "Verilog",
        "Microcontrollers",
        "REST APIs",
        "PyTorch",
        "AutoCAD",
        "Finite Element Analysis",
        "HTML",
    } <= found
    assert len({skill_slug(name) for name in ("C", "C++", "C#")}) == 3
