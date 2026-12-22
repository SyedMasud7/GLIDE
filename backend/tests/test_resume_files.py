"""Upload and analysis of whole synthetic resumes, as Word and PDF, through the API."""

from io import BytesIO
from zipfile import ZipFile

import pytest

from resume_samples import SAMPLES, write_docx, write_pdf
from test_auth import auth_fixture  # noqa: F401

RESUMES = "/api/v1/intelligence/resume"
WORD = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
WRITERS = {".docx": (write_docx, WORD), ".pdf": (write_pdf, "application/pdf")}

# Skills that must be found, job titles in resume order, and number of education entries.
EXPECTED = {
    "ai_ml_engineer": (
        {"Python", "Machine Learning", "NLP", "SQL"},
        ["Machine Learning Engineer", "Data Science Intern"],
        1,
    ),
    "data_analyst": ({"SQL", "Excel", "Tableau", "Power BI"}, ["Data Analyst"], 1),
    "software_developer": (
        {"React", "TypeScript", "JavaScript", "Python", "REST APIs"},
        ["Software Developer"],
        1,
    ),
    "entry_level_student": ({"Excel", "Statistics"}, ["Student Intern"], 1),
    "experienced_engineer": (
        {"Java", "Docker", "Kubernetes", "AWS", "Linux"},
        ["Senior Software Engineer", "Software Engineer", "Junior Software Engineer"],
        1,
    ),
    "data_science_student": ({"Pandas", "NumPy", "scikit-learn", "Statistics"}, [], 1),
    "civil_engineer": (
        {"AutoCAD", "Structural Analysis", "Surveying", "Civil Engineering"},
        ["Site Engineering Intern"],
        1,
    ),
    "mba_marketing": (
        {"Market Research", "Brand Management", "Digital Marketing", "Negotiation"},
        ["Marketing Executive"],
        2,
    ),
    "unusual_formatting": ({"Python", "SQL", "Tableau", "Excel"}, ["Data Analyst"], 1),
    "bullet_only_experience": ({"Excel", "Communication"}, [], 0),
    "incomplete": ({"Excel", "Communication"}, [], 0),
}


def _headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


@pytest.mark.parametrize("suffix", WRITERS)
@pytest.mark.parametrize("name", SAMPLES)
def test_whole_resume_is_read_without_invented_details(auth_fixture, tmp_path, name, suffix) -> None:  # noqa: F811
    client, headers = auth_fixture["client"], _headers(auth_fixture["individual_a"])
    write, content_type = WRITERS[suffix]
    path = write(SAMPLES[name], tmp_path / f"{name}{suffix}")
    upload = client.post(
        f"{RESUMES}/upload", headers=headers, files={"file": (path.name, path.read_bytes(), content_type)}
    )
    assert upload.status_code == 201, upload.text
    address = f"{RESUMES}/{upload.json()['resumeId']}"
    assert client.post(f"{address}/analyze", headers=headers).status_code == 200

    skills, titles, education_count = EXPECTED[name]
    profile = client.get("/api/v1/individual/profile", headers=headers).json()
    assert skills <= {item["name"] for item in profile["skills"]}
    assert sorted(item["title"] for item in profile["experience"]) == sorted(titles)
    assert len(profile["education"]) == education_count

    # Finding a skill in a resume says nothing about how strong it is.
    assert all(item["proficiencyLevel"] is None for item in profile["skills"])

    # Analysing the same file again must not duplicate anything.
    assert client.post(f"{address}/analyze", headers=headers).status_code == 200
    again = client.get("/api/v1/individual/profile", headers=headers).json()
    for section in ("skills", "experience", "education"):
        assert len(again[section]) == len(profile[section])


def _damaged_docx() -> bytes:
    output = BytesIO()
    with ZipFile(output, "w") as archive:
        archive.writestr("word/document.xml", "<w:document")
    return output.getvalue()


@pytest.mark.parametrize(
    ("name", "content", "content_type"),
    [
        ("empty.docx", b"", WORD),
        ("empty.pdf", b"", "application/pdf"),
        ("not-word.docx", b"plain text", WORD),
        ("damaged.docx", _damaged_docx(), WORD),
        ("not-a-pdf.pdf", b"plain text", "application/pdf"),
        ("damaged.pdf", b"%PDF-1.7\n1 0 obj\n<< /Type /Cat", "application/pdf"),
        ("resume.txt", b"Skills: Python", "text/plain"),
        ("resume.exe", b"MZ\x90", "application/octet-stream"),
        ("renamed.pdf", b"PK\x03\x04", "application/pdf"),
    ],
)
def test_unreadable_files_are_refused_with_a_clear_message(auth_fixture, name, content, content_type) -> None:  # noqa: F811
    client, headers = auth_fixture["client"], _headers(auth_fixture["individual_a"])
    response = client.post(
        f"{RESUMES}/upload", headers=headers, files={"file": (name, content, content_type)}
    )
    assert 400 <= response.status_code < 500, response.text
    assert isinstance(response.json()["detail"], str)
    assert "Traceback" not in response.text
