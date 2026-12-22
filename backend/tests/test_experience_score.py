"""Work experience: relevance, length, and what is read from a resume."""

from datetime import date
from types import SimpleNamespace
from uuid import uuid4

import pytest
from resume_samples import SAMPLES, write_docx
from test_auth import auth_fixture  # noqa: F401

from app.services.career.experience import JobEvidence, _match_career, experience_score
from app.services.nlp.experience_extractor import extract_experience, months_in_range

TODAY = date(2026, 12, 22)
EXPERIENCE = "/api/v1/individual/profile/experience"
WORD = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def _career(name: str, *skills: str, level: str = "entry") -> SimpleNamespace:
    return SimpleNamespace(
        id=uuid4(),
        name=name,
        slug=name.lower().replace(" ", "-"),
        typical_experience_level=level,
        skill_requirements=[SimpleNamespace(skill=SimpleNamespace(name=skill)) for skill in skills],
    )


def _job(career=None, months=None, title="", skills=()) -> JobEvidence:
    return JobEvidence(
        frozenset(title.lower().split()), career.id if career else None, frozenset(skills), months
    )


@pytest.mark.parametrize(
    ("text", "months"),
    [
        ("Jan 2021 - Mar 2021", 3),
        ("January 2020 – December 2021", 24),
        ("2021 - 2023", 24),
        ("2022 - 2022", 1),
        ("Nov 2026 - Present", 2),
        ("Jan 2023 - Jan 2021", None),
        ("2021", None),
        ("", None),
    ],
)
def test_length_of_a_date_range(text: str, months: int | None) -> None:
    assert months_in_range(text, TODAY) == months


def test_relevance_and_length_both_count() -> None:
    nurse, accountant = _career("Registered Nurse", "Patient Care"), _career("Accountant", "Excel")
    assert experience_score([], nurse) == 0.25
    assert experience_score([_job(accountant, 60)], nurse) == 0.25
    assert experience_score([_job(nurse, 12)], nurse) == 1
    assert experience_score([_job(nurse, 3)], nurse) == pytest.approx(0.4375)
    assert experience_score([_job(nurse, 6), _job(nurse, 6)], nurse) == 1
    # Same occupation under another title.
    assert experience_score([_job(None, 12, "Staff Nurse")], nurse) == pytest.approx(0.625)
    # Ten years of partly related work earn no more than its relevance.
    data = _career("Data Scientist", "Python", "Statistics", "Communication")
    related = [_job(accountant, 60, skills=("python", "communication"))] * 2
    assert experience_score(related, data) == pytest.approx(0.625)
    # Without dates the length is unknown, and more entries do not add up.
    undated = _job(nurse)
    assert experience_score([undated], nurse) == experience_score([undated] * 20, nurse) < 1


def test_senior_careers_need_longer_experience() -> None:
    manager = _career("Project Manager", level="mid")
    assert experience_score([], manager) == pytest.approx(0.10)
    assert experience_score([_job(manager, 18)], manager) == pytest.approx(0.55)
    assert experience_score([_job(manager, 36)], manager) == 1


@pytest.mark.parametrize(
    ("title", "expected"),
    [
        ("Senior Software Engineer", "Software Developer"),
        ("Data Analyst Intern", "Data Analyst"),
        ("Mathematics Teacher", "Teacher"),
        ("Data Entry Clerk", None),
        ("Engineer", None),
        ("", None),
    ],
)
def test_job_titles_are_matched_without_seniority(title: str, expected: str | None) -> None:
    careers = [_career(name) for name in ("Software Developer", "Data Analyst", "Teacher")]
    match = _match_career(title, careers)
    assert (match.name if match else None) == expected


def test_duties_keep_full_sentences_and_leave_out_the_next_role() -> None:
    text = """Accountant | Sample Firm | Jan 2020 - Dec 2021
- Prepared monthly accounts in Excel.
- Checked invoices
Clerk, Example Office
Jan 2018 - Dec 2019
- Filed records."""
    records = extract_experience(text, {"experience": text})
    assert [record.title for record in records] == ["Accountant", "Clerk"]
    assert records[0].responsibilities == ["- Prepared monthly accounts in Excel.", "- Checked invoices"]


def _score(client, headers, role: str) -> float:
    careers = client.get("/api/v1/career/recommendations", headers=headers).json()["recommendations"]
    return next(item for item in careers if item["role"] == role)["components"]["experienceAlignment"]


def test_uploaded_resume_and_typed_jobs_are_scored(auth_fixture, tmp_path) -> None:  # noqa: F811
    client = auth_fixture["client"]
    uploaded = {"Authorization": f"Bearer {auth_fixture['individual_a']['token']}"}
    path = write_docx(SAMPLES["experienced_engineer"], tmp_path / "resume.docx")
    upload = client.post(
        "/api/v1/intelligence/resume/upload",
        headers=uploaded,
        files={"file": (path.name, path.read_bytes(), WORD)},
    )
    resume = f"/api/v1/intelligence/resume/{upload.json()['resumeId']}/analyze"
    assert client.post(resume, headers=uploaded).status_code == 200
    assert _score(client, uploaded, "Software Developer") == 100
    assert 25 < _score(client, uploaded, "Cloud Engineer") < 100
    assert _score(client, uploaded, "Registered Nurse") == 25

    typed = {"Authorization": f"Bearer {auth_fixture['individual_b']['token']}"}
    assert _score(client, typed, "Accountant") == 25
    body = {"companyName": "Sample Firm", "title": "Accountant", "startDate": "2020-01-01"}
    created = client.post(EXPERIENCE, headers=typed, json={**body, "endDate": "2021-12-31"})
    assert created.status_code == 201
    assert _score(client, typed, "Accountant") == 100
    assert _score(client, typed, "Registered Nurse") == 25
