"""Unit and PostgreSQL-backed tests for Pass 5 resume intelligence."""

from uuid import uuid4

from tests.support import TestClient
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.individual import IndividualProfile, IndividualSkill, Skill
from app.models.resume import Resume, ResumeAnalysis
from app.services.nlp.education_extractor import extract_education
from app.services.nlp.experience_extractor import extract_experience
from app.services.resume.parser import detect_sections, normalize_text
from app.services.nlp.pipeline import analyze_resume_text
from app.services.nlp.skill_extractor import extract_skills
from test_auth import auth_fixture  # noqa: F401


def _headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


def test_skill_extraction_is_cross_domain_normalized_and_deduplicated() -> None:
    result = analyze_resume_text(
        "Skills\nPython, py, JS, JavaScript, postgres, PostgreSQL, project management, accounting, patient care",
        {
            "skills": "Python, py, JS, JavaScript, postgres, PostgreSQL, project management, accounting, patient care"
        },
    )
    names = {item.canonical for item in result.skills}
    assert {"Python", "JavaScript", "PostgreSQL", "Project Management", "Accounting", "Patient Care"} <= names
    assert len(names) == len(result.skills)
    assert all(0.0 < item.confidence <= 1.0 and item.evidence for item in result.skills)
    categories = {item.canonical: item.category for item in result.skills}
    assert categories["Accounting"] == "Accounting"
    assert categories["Patient Care"] == "Healthcare"


def test_education_extraction_supports_non_software_degrees() -> None:
    result = extract_education(
        "B.E. Mechanical Engineering, Example University, 2020\n"
        "B.Com Accounting, City College, 2019\n"
        "MBA Marketing, Business School, 2022",
        {
            "education": "B.E. Mechanical Engineering, Example University, 2020\nB.Com Accounting, City College, 2019\nMBA Marketing, Business School, 2022"
        },
    )
    assert {item.field for item in result} >= {"Mechanical Engineering", "Accounting", "Marketing"}
    assert any(item.institution == "Example University" and item.graduation_year == 2020 for item in result)


def test_experience_extraction_returns_conservative_role_evidence() -> None:
    result = extract_experience(
        "Mechanical Engineer at Acme Corp 2019 - 2022\nDesigned production systems\n"
        "Marketing Manager | Bright Co 2022 - Present\nOwned campaign planning",
        {
            "experience": "Mechanical Engineer at Acme Corp 2019 - 2022\nDesigned production systems\nMarketing Manager | Bright Co 2022 - Present\nOwned campaign planning"
        },
    )
    assert result[0].title == "Mechanical Engineer"
    assert result[0].organisation == "Acme Corp"
    assert result[0].date_range == "2019 - 2022"
    assert result[1].organisation == "Bright Co"


def test_authenticated_analysis_persists_owned_canonical_skills(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    individual = auth_fixture["individual_a"]
    profile_id = individual["user"]["profile"]["id"]
    resume_id = uuid4()
    with SessionLocal() as db:
        resume = Resume(
            id=resume_id,
            profile_id=profile_id,
            file_name="nlp-fixture.pdf",
            storage_key=f"test-nlp/{resume_id}.pdf",
            content_hash=uuid4().hex + uuid4().hex,
            content_type="application/pdf",
            file_size_bytes=100,
            status="completed",
        )
        resume.analysis = ResumeAnalysis(
            status="completed",
            extracted_text=(
                "Skills\nPython, py, JS, PostgreSQL, accounting\n"
                "Education\nB.Com Accounting, City College, 2019\n"
                "Experience\nAccountant at Acme Corp 2019 - 2022"
            ),
            sections={
                "skills": "Python, py, JS, PostgreSQL, accounting",
                "education": "B.Com Accounting, City College, 2019",
                "experience": "Accountant at Acme Corp 2019 - 2022",
            },
        )
        db.add(resume)
        db.commit()

    response = client.post(f"/api/v1/resumes/{resume_id}/analyze", headers=_headers(individual))
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["analysisStatus"] == "completed"
    assert body["analysisVersion"] == "nlp-skill-extraction-v1"
    assert {item["canonicalSkill"] for item in body["skills"]} >= {
        "Python",
        "JavaScript",
        "PostgreSQL",
        "Accounting",
    }
    assert body["education"][0]["field"] == "Accounting"
    assert body["experience"][0]["organisation"] == "Acme Corp"
    retrieved = client.get(f"/api/v1/resumes/{resume_id}/analysis", headers=_headers(individual))
    assert retrieved.status_code == 200
    assert retrieved.json()["analysisVersion"] == "nlp-skill-extraction-v1"

    repeat = client.post(f"/api/v1/intelligence/resume/{resume_id}/analyze", headers=_headers(individual))
    assert repeat.status_code == 200
    with SessionLocal() as db:
        profile = db.get(IndividualProfile, profile_id)
        python_skill = db.scalar(select(Skill).where(Skill.name == "Python"))
        associations = db.scalars(
            select(IndividualSkill).where(
                IndividualSkill.profile_id == profile.id,
                IndividualSkill.skill_id == python_skill.id,
            )
        ).all()
    assert len(associations) == 1
    assert associations[0].source == "resume:nlp"
    assert associations[0].confidence is not None


def test_analysis_requires_individual_auth_and_ownership(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    resume_id = uuid4()
    individual = auth_fixture["individual_a"]
    with SessionLocal() as db:
        profile_id = db.scalar(
            select(IndividualProfile.id).where(IndividualProfile.account_id == individual["user"]["id"])
        )
        db.add(
            Resume(
                id=resume_id,
                profile_id=profile_id,
                file_name="owned.pdf",
                storage_key=f"test-nlp/{resume_id}.pdf",
                content_hash=uuid4().hex + uuid4().hex,
                status="completed",
                analysis=ResumeAnalysis(status="completed", extracted_text="Skills\nPython"),
            )
        )
        db.commit()

    assert client.post(f"/api/v1/resumes/{resume_id}/analyze").status_code == 401
    assert (
        client.post(
            f"/api/v1/resumes/{resume_id}/analyze",
            headers=_headers(auth_fixture["organisation_a"]),
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/v1/resumes/{resume_id}/analyze",
            headers=_headers(auth_fixture["individual_b"]),
        ).status_code
        == 404
    )


def test_role_and_organisation_on_separate_lines_are_extracted() -> None:
    text = "Data Analyst\nExample Retail Company\nMarch 2021 - Present\n• Maintained weekly dashboards."
    records = extract_experience(text, {"experience": text})
    assert [(item.title, item.organisation, item.date_range) for item in records] == [
        ("Data Analyst", "Example Retail Company", "March 2021 - Present")
    ]


def test_responsibility_above_a_date_is_not_mistaken_for_a_role() -> None:
    text = "• Maintained weekly dashboards.\nMarch 2021 - Present"
    assert extract_experience(text, {"experience": text}) == []


def test_experience_tolerates_a_bullet_alone_above_the_dates() -> None:
    records = extract_experience("•\nJan 2022 - Mar 2023\nBuilt reports")
    assert isinstance(records, list)


def test_skills_studies_and_languages_are_not_mistaken_for_jobs() -> None:
    text = (
        "Asha Example\nBengaluru | asha@example.test\nSkills\nExcel, Communication\n"
        "Education\nB.Tech in Computer Science, Sample University 2018 - 2022\n"
        "Projects\nSales Dashboard | Python, SQL 2021 - 2022\nLanguages\nEnglish, Hindi"
    )
    assert extract_experience(text, detect_sections(text)) == []


def test_dated_job_under_an_unknown_heading_is_still_found() -> None:
    text = "Skills\nExcel, SQL\nMy journey\nAccountant at Acme Corp 2019 - 2022"
    records = extract_experience(text, detect_sections(text))
    assert [(item.title, item.organisation) for item in records] == [("Accountant", "Acme Corp")]


def test_wrapped_and_undated_duties_are_not_mistaken_for_jobs() -> None:
    work = """Senior Engineer | Example Systems | Apr 2022 - Present
- Led the move to containers, working with
three teams, two vendors and one auditor
• Wrote guides, reports and training notes
Volunteer Tutor, Example Library"""
    records = extract_experience(work, {"experience": work})
    assert [(item.title, item.organisation) for item in records] == [
        ("Senior Engineer", "Example Systems"),
        ("Volunteer Tutor", "Example Library"),
    ]


def test_tabs_and_unusual_bullets_are_understood() -> None:
    text = normalize_text(
        "EXPERIENCE\nData Analyst\tSample Travel Company\tJan 2021 – Dec 2023\n"
        "\uf0b7\tPrepared reports, charts and notes\n\x7f Checked data, then shared it"
    )
    assert text.splitlines()[2:] == ["• Prepared reports, charts and notes", "• Checked data, then shared it"]
    [record] = extract_experience(text, detect_sections(text))
    assert (record.title, record.organisation) == ("Data Analyst", "Sample Travel Company")


def test_full_institution_names_are_kept() -> None:
    for line, institution in (
        ("B.E. in Civil Engineering, Example College of Engineering, 2020", "Example College of Engineering"),
        ("B.E. in AI and DS, Sample Academy of Technology, 2027", "Sample Academy of Technology"),
        ("M.Sc in Physics, University of Example, 2021", "University of Example"),
        (
            "B.Tech in CSE | Example Institute of Arts and Science | 2022",
            "Example Institute of Arts and Science",
        ),
        ("B.Com, SAMPLE COLLEGE 2019", "SAMPLE COLLEGE"),
    ):
        [record] = extract_education(line, {"education": line})
        assert record.institution == institution


def test_communication_counts_as_a_skill_only_when_listed_as_one() -> None:
    degree = "B.E. in Electronics and Communication Engineering"
    assert extract_skills(degree, {"education": degree}) == []
    [skill] = extract_skills(f"{degree} Skills Communication", {"skills": "Communication"})
    assert skill.canonical == "Communication"
