"""GLIDE must work for students of any field, not only technology."""

import pytest
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from test_auth import auth_fixture  # noqa: F401

from app.db.session import SessionLocal
from app.models.career import Career, CareerSkillRequirement
from app.services.career.broad_reference_data import BROAD_CAREERS, BROAD_DOMAINS
from app.services.certifications.catalog import CERTIFICATIONS, LEVELS
from app.services.nlp.education_extractor import extract_education
from app.services.nlp.skill_extractor import extract_skills, taxonomy

CAREER = "/api/v1/career"
PROFILE = "/api/v1/individual/profile"
CERTIFICATES = "/api/v1/recommendations/certifications"

# Degree as typed during onboarding, a resume line, a skill in it, the career, another field's career.
STUDENTS = [
    ("B.E. Civil Engineering", "Used AutoCAD and STAAD Pro", "Structural Engineer", "Registered Nurse"),
    ("B.E. Mechanical Engineering", "SolidWorks and CAD models", "Mechanical Design Engineer", "Accountant"),
    ("MBA Finance", "Financial modelling in Excel", "Investment Analyst", "Structural Engineer"),
    ("MBA Marketing", "Brand management and market research", "Brand Manager", "VLSI Engineer"),
    ("B.Com", "GST filing and Tally Prime", "Tax Consultant", "Physiotherapist"),
    ("LL.B", "Legal research and contract drafting", "Legal Associate", "Data Scientist"),
    ("B.Pharm", "Pharmacology and dispensing", "Pharmacist", "Site Engineer"),
    ("B.Arch", "Revit and architectural drawing", "Architect", "Auditor"),
    ("B.Sc Agriculture", "Crop production and soil testing", "Agronomist", "Backend Developer"),
    ("B.A. Journalism and Mass Communication", "News writing and editing", "Journalist", "Chemist"),
    ("BHM Hotel Management", "Front office operations", "Hotel Operations Executive", "Economist"),
    ("B.Ed", "Teaching and classroom management", "Teacher", "Network Engineer"),
]


def _careers(db) -> list[Career]:
    query = (
        select(Career)
        .where(Career.skill_requirements.any())
        .options(selectinload(Career.skill_requirements).selectinload(CareerSkillRequirement.skill))
    )
    return list(db.scalars(query))


@pytest.mark.parametrize(("degree", "resume", "target", "unrelated"), STUDENTS)
def test_student_gets_a_fitting_plan(auth_fixture, degree, resume, target, unrelated) -> None:  # noqa: F811
    client = auth_fixture["client"]
    headers = {"Authorization": f"Bearer {auth_fixture['individual_a']['token']}"}
    body = {"institution": "Not provided", "degree": degree}
    assert client.post(f"{PROFILE}/education", headers=headers, json=body).status_code == 201
    found = [item.canonical for item in extract_skills(resume)]
    assert found, resume
    for name in found:
        body = {"name": name, "proficiencyLevel": "Intermediate"}
        assert client.post(f"{PROFILE}/skills", headers=headers, json=body).status_code == 201
    assert client.patch(PROFILE, headers=headers, json={"targetCareer": target}).status_code == 200

    careers = client.get(f"{CAREER}/recommendations", headers=headers).json()["recommendations"]
    assert careers[0]["role"] == target
    chosen = careers[0]
    other = next(item for item in careers if item["role"] == unrelated)
    assert chosen["components"]["educationAlignment"] == 100 > other["components"]["educationAlignment"]
    assert chosen["matchScore"] > other["matchScore"] + 20

    learning = client.get("/api/v1/recommendations/learning", headers=headers).json()["recommendations"]
    assert any(item["courses"] for item in learning)
    certificates = client.get(CERTIFICATES, headers=headers).json()["recommendations"]
    assert len(certificates) >= 5
    assert all(item["sourceUrl"].startswith("https://") for item in certificates)
    assert "GLIDE" not in " ".join(item["provider"] for item in certificates)
    scores = [item["matchScore"] for item in certificates]
    assert scores == sorted(scores, reverse=True) and len(set(scores)) > 1
    projects = client.get("/api/v1/recommendations/projects", headers=headers).json()["recommendations"]
    if "Mechanical" not in target:
        assert "mechanical" not in " ".join(item["title"] for item in projects)


def test_certification_score_follows_the_persons_level(auth_fixture) -> None:  # noqa: F811
    client = auth_fixture["client"]
    headers = {"Authorization": f"Bearer {auth_fixture['individual_a']['token']}"}
    client.patch(PROFILE, headers=headers, json={"targetCareer": "Civil Engineer"})

    def scores() -> dict[str, float]:
        items = client.get(CERTIFICATES, headers=headers).json()["recommendations"]
        return {item["title"]: item["matchScore"] for item in items}

    before = scores()
    # A foundation certificate suits a beginner better than a professional one.
    capm = "Certified Associate in Project Management (CAPM)"
    drafting = "Autodesk Certified Professional in AutoCAD for Design and Drafting"
    assert before[capm] > before.get(drafting, 0)
    for name in ("AutoCAD", "CAD"):
        body = {"name": name, "proficiencyLevel": "Beginner"}
        assert client.post(f"{PROFILE}/skills", headers=headers, json=body).status_code == 201
    assert scores()[drafting] != before.get(drafting)


def test_every_career_has_certifications_that_exist_in_the_catalogue() -> None:
    with SessionLocal() as db:
        careers = {career.slug: career for career in _careers(db)}
    skills = {item.canonical for item in taxonomy()}
    for career in BROAD_CAREERS:
        assert career.slug in careers
    for slug in careers:
        if not slug.startswith(("career-", "test-career-")):
            listed = [item for item in CERTIFICATIONS if slug in item.career_slugs]
            assert len(listed) >= 4, slug
    assert len({item.name for item in CERTIFICATIONS}) == len(CERTIFICATIONS)
    for item in CERTIFICATIONS:
        assert set(item.career_slugs) <= set(careers), item.name
        assert set(item.skills) <= skills, item.name
        assert item.level in LEVELS and item.official_url.startswith("https://")
        assert (item.price is None) == (item.currency is None)


def test_every_required_skill_can_be_read_from_a_resume() -> None:
    skills = {item.canonical.casefold() for item in taxonomy()}
    with SessionLocal() as db:
        needed = {
            requirement.skill.name
            for career in _careers(db)
            for requirement in career.skill_requirements
            if requirement.skill
        }
    assert {name for name in needed if name.casefold() not in skills} == set()
    assert len(BROAD_DOMAINS) == 4


@pytest.mark.parametrize(
    ("line", "degree", "field"),
    [
        ("MBA in Finance, Example Business School, 2025", "MBA", "Finance"),
        ("LL.B, Sample Law College, 2024", "LL.B", None),
        ("B.Pharm, Example College of Pharmacy, 2023", "B.Pharm", None),
        ("B.Com, Sample College of Engineering, 2023", "B.Com", None),
        ("B.A. in Journalism, Example University, 2022", "B.A", "Journalism"),
        ("BBA, Sample College, 2025", "BBA", None),
    ],
)
def test_degrees_of_many_fields_are_read(line: str, degree: str, field: str | None) -> None:
    record = extract_education(line)[0]
    assert (record.degree, record.field) == (degree, field)
    assert record.institution


def test_places_and_words_are_not_degrees_or_skills() -> None:
    assert extract_education("Boston, MA") == []
    assert [item.canonical for item in extract_skills("Clerk at Sample Bank PLC")] == []
