"""ATS resume: faithful drafts, valid files, and account isolation."""

import re
from io import BytesIO
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4

import pytest
from docx import Document
from pypdf import PdfReader
from resume_samples import SAMPLES, write_docx
from sqlalchemy import func, select
from test_auth import auth_fixture  # noqa: F401

from app.db.session import SessionLocal
from app.models.resume import Resume
from app.schemas.ats_resume import AtsResume
from app.services.resume.ats_builder import build_ats_draft
from app.services.nlp.pipeline import EXTRACTED_RECORD_NOTE
from app.services.resume.ats_renderer import AtsExportError, render_ats_resume
from app.services.resume.parser import extract_resume_text

DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
FULL_SAMPLES = [name for name in SAMPLES if name != "incomplete"]


def _profile(**overrides) -> SimpleNamespace:
    values = {
        "first_name": "Profile",
        "last_name": "Person",
        "headline": None,
        "phone": None,
        "location": None,
        "account": SimpleNamespace(email="profile.person@example.test"),
        "skills": [],
        "experience": [],
        "education": [],
        "certifications": [],
        "portfolio_projects": [],
    }
    return SimpleNamespace(**(values | overrides))


def _words(value: object) -> set[str]:
    return set(re.findall(r"[^\W_]+", str(value).casefold()))


def _all_text(resume: AtsResume) -> str:
    parts: list[str] = []

    def collect(value: object) -> None:
        if isinstance(value, dict):
            for item in value.values():
                collect(item)
        elif isinstance(value, list):
            for item in value:
                collect(item)
        else:
            parts.append(str(value))

    collect(resume.model_dump())
    return " ".join(parts)


def _sample_draft(name: str, tmp_path: Path):
    text, _ = extract_resume_text(write_docx(SAMPLES[name], tmp_path / f"{name}.docx"), ".docx")
    return build_ats_draft(text, _profile())


@pytest.mark.parametrize("name", FULL_SAMPLES)
def test_draft_keeps_every_word_and_adds_none(name: str, tmp_path: Path) -> None:
    draft = _sample_draft(name, tmp_path)
    source, result = _words(SAMPLES[name]), _words(_all_text(draft.resume))
    headings = _words(
        "professional summary career objective technical skills work experience employment history "
        "education academic projects certifications achievements internships"
    )
    assert result - source == set()
    assert source - result <= headings
    assert draft.unplaced == []


def test_word_bullets_stay_responsibilities(tmp_path: Path) -> None:
    resume = _sample_draft("ai_ml_engineer", tmp_path).resume
    assert len(resume.experience) == 1
    assert resume.experience[0].bullets == [
        "Built a text classification service in Python.",
        "Added automated checks for training data.",
    ]
    assert [entry.heading.split(" - ")[0] for entry in resume.internships] == ["Data Science Intern"]


def test_incomplete_resume_reports_gaps_and_does_not_fill_them(tmp_path: Path) -> None:
    draft = _sample_draft("incomplete", tmp_path)
    assert draft.resume.contact.name == "Profile Person"
    assert draft.sources["contact"] == "profile"
    missing = {item.section for item in draft.missing}
    assert {"contact", "summary", "experience", "education", "projects"} <= missing
    assert draft.resume.summary == ""
    assert draft.resume.experience == draft.resume.education == draft.resume.projects == []


def test_unrecognised_sections_and_long_lines_are_never_lost() -> None:
    long_line = "Delivered " + "careful work " * 400
    text = f"Asha Example\nExperience\n{long_line}\nHobbies\nChess\nReferences\nOn request"
    draft = build_ats_draft(text, _profile())
    assert draft.unplaced == ["Hobbies", "Chess", "References", "On request"]
    entry = draft.resume.experience[0]
    assert " ".join(entry.bullets).split() == long_line.split()
    AtsResume.model_validate(draft.resume.model_dump())


@pytest.mark.parametrize("name", list(SAMPLES))
def test_exports_are_single_column_selectable_text(name: str, tmp_path: Path) -> None:
    resume = _sample_draft(name, tmp_path).resume
    document = Document(BytesIO(render_ats_resume(resume, "docx")))
    docx_text = "\n".join(paragraph.text for paragraph in document.paragraphs)
    assert document.tables == [] and len(document.inline_shapes) == 0
    assert "txbxContent" not in document.element.xml
    assert not any(paragraph.text for paragraph in document.sections[0].header.paragraphs)
    pdf_text = "\n".join(
        page.extract_text() for page in PdfReader(BytesIO(render_ats_resume(resume, "pdf"))).pages
    )
    expected = _words(_all_text(resume))
    assert expected <= _words(docx_text)
    assert expected <= _words(pdf_text)
    for title, content in (("Education", resume.education), ("Projects", resume.projects)):
        assert (title in docx_text.splitlines()) == bool(content)


def test_export_handles_markup_control_and_unsupported_characters() -> None:
    resume = AtsResume.model_validate(
        {
            "contact": {"name": "Zoë <b>Example</b>\x0b & Co"},
            "skills": ["C++ & <script>", "Saved ₹500 → goal"],
        }
    )
    pdf_text = PdfReader(BytesIO(render_ats_resume(resume, "pdf"))).pages[0].extract_text()
    assert "Zoë <b>Example</b> & Co" in pdf_text and "INR 500 -> goal" in pdf_text
    resume.skills = ["हिन्दी"]
    with pytest.raises(AtsExportError, match="DOCX"):
        render_ats_resume(resume, "pdf")
    assert render_ats_resume(resume, "docx").startswith(b"PK")


def _upload(client, headers: dict[str, str], name: str, tmp_path: Path) -> str:
    content = write_docx(SAMPLES[name], tmp_path / f"{name}.docx").read_bytes()
    response = client.post(
        "/api/v1/intelligence/resume/upload",
        headers=headers,
        files={"file": (f"{name}.docx", content, DOCX_TYPE)},
    )
    assert response.status_code == 201, response.text
    return response.json()["resumeId"]


def test_ats_endpoints_are_private_and_store_nothing(auth_fixture, tmp_path: Path) -> None:
    client = auth_fixture["client"]
    owner, other, organisation = (
        {"Authorization": f"Bearer {auth_fixture[name]['token']}"}
        for name in ("individual_a", "individual_b", "organisation_a")
    )
    resume_id = _upload(client, owner, "ai_ml_engineer", tmp_path)
    draft_url = f"/api/v1/intelligence/resume/{resume_id}/ats-draft"
    export_url = "/api/v1/intelligence/resume/ats-export"

    assert client.get(draft_url).status_code == 401
    assert client.get(draft_url, headers=organisation).status_code in (401, 403)
    assert client.get(draft_url, headers=other).status_code == 404
    assert client.get(f"/api/v1/intelligence/resume/{uuid4()}/ats-draft", headers=owner).status_code == 404

    draft = client.get(draft_url, headers=owner)
    assert draft.status_code == 200, draft.text
    resume = draft.json()["resume"]
    assert client.post(f"{export_url}?format=pdf", json=resume).status_code == 401
    assert client.post(f"{export_url}?format=exe", json=resume, headers=owner).status_code == 422
    assert client.post(f"{export_url}?format=pdf", json={}, headers=owner).status_code == 422

    for export_format, signature in (("pdf", b"%PDF"), ("docx", b"PK")):
        exported = client.post(f"{export_url}?format={export_format}", json=resume, headers=owner)
        assert exported.status_code == 200, exported.text
        assert exported.content.startswith(signature)
        assert exported.headers["cache-control"] == "no-store"
        assert f"Asha_Example_Resume.{export_format}" in exported.headers["content-disposition"]
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(Resume).where(Resume.id == resume_id)) == 1
    listed = client.get("/api/v1/intelligence/resume/", headers=owner).json()
    assert [item["resumeId"] for item in listed] == [resume_id]


def test_draft_handles_a_document_title_and_empty_bullets() -> None:
    text = "Curriculum Vitae\nAsha Example\nSkills\nPython\n•\nSQL\nExperience\n•\nJan 2022 - Mar 2023"
    draft = build_ats_draft(text, _profile())
    assert draft.resume.contact.name == "Asha Example"
    assert draft.resume.skills == ["Python", "SQL"]


def test_draft_uses_entered_records_but_not_ones_guessed_from_a_resume() -> None:
    def job(title: str, description: str | None) -> SimpleNamespace:
        dates = {"start_date": None, "end_date": None, "is_current": False}
        return SimpleNamespace(title=title, company_name="Acme", description=description, **dates)

    profile = _profile(experience=[job("Excel", EXTRACTED_RECORD_NOTE), job("Accountant", "Closed books")])
    resume = build_ats_draft("Skills\nExcel, Communication", profile).resume
    assert [entry.heading for entry in resume.experience] == ["Accountant"]
    assert "resume:nlp" not in _all_text(resume)


def test_college_letterhead_and_qualification_table_are_read_correctly() -> None:
    text = """EXAMPLE COLLEGE OF ENGINEERING
PLACEMENT PROFILE | 7TH SEMESTER
ASHA EXAMPLE
Civil Engineering
EMAIL
asha@example.test
PROFILE
Final-year student building water-
powered models.
PROFESSIONAL SKILLS
Teamwork
ACADEMIC QUALIFICATIONS
QUALIFICATION INSTITUTION / BOARD YEAR RESULT
10th Sample Board 2020 70%
12th Sample Board 2022 72%
B.E. - Civil
and Structural Engineering
Example College of
Engineering
2026
PROJECTS
Sample Bridge Model
• Compared load, cost,
Weight and span.
→ Wrote the report.
EXTRACURRICULAR
• Sample College Fest"""
    draft = build_ats_draft(text, _profile(first_name="Asha", last_name="Example"))
    resume = draft.resume
    assert (resume.contact.name, resume.contact.headline) == ("ASHA EXAMPLE", "Civil Engineering")
    assert resume.contact.email == "asha@example.test"
    assert resume.summary == "Final-year student building water-powered models."
    assert resume.skills == ["Teamwork"]
    assert [entry.heading for entry in resume.education] == [
        "10th Sample Board 2020 70%",
        "12th Sample Board 2022 72%",
        "B.E. - Civil and Structural Engineering",
    ]
    assert resume.education[-1].details == "Example College of Engineering | 2026"
    assert [entry.heading for entry in resume.projects] == ["Sample Bridge Model"]
    assert resume.projects[0].bullets == ["Compared load, cost, Weight and span. → Wrote the report."]
    for left_over in ("EXAMPLE COLLEGE OF ENGINEERING", "7TH SEMESTER", "• Sample College Fest"):
        assert left_over in draft.unplaced
