"""Pass 4 profile ownership and resume-ingestion integration tests."""

from io import BytesIO
from uuid import uuid4

from docx import Document
from tests.support import TestClient
from sqlalchemy import delete, select

from app.db.session import SessionLocal
from app.models.career import Career, CareerDomain
from app.models.individual import CareerTarget, IndividualProfile
from app.models.resume import Resume
from app.services.resume.storage import LocalResumeStorage
from test_auth import auth_fixture  # noqa: F401 - reuse the real PostgreSQL auth fixture


def _auth_headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


def _pdf_bytes(text: str = "GLIDE Resume Text") -> bytes:
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        f"<< /Length {len(text) + 43} >>\nstream\nBT /F1 12 Tf 72 720 Td ({text}) Tj ET\nendstream".encode(),
    ]
    data = b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"
    offsets = [0]
    for index, obj in enumerate(objects, 1):
        offsets.append(len(data))
        data += f"{index} 0 obj\n".encode() + obj + b"\nendobj\n"
    xref = len(data)
    data += f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode()
    data += b"".join(f"{offset:010d} 00000 n \n".encode() for offset in offsets[1:])
    data += f"trailer\n<< /Root 1 0 R /Size {len(objects) + 1} >>\nstartxref\n{xref}\n%%EOF\n".encode()
    return data


def _docx_bytes() -> bytes:
    document = Document()
    document.add_heading("GLIDE Resume", level=1)
    document.add_heading("Experience", level=2)
    document.add_paragraph("Backend engineer at GLIDE")
    output = BytesIO()
    document.save(output)
    return output.getvalue()


def test_profile_crud_and_account_scoping(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    headers = _auth_headers(auth_fixture["individual_a"])
    other_headers = _auth_headers(auth_fixture["individual_b"])

    profile = client.get("/api/v1/individual/profile", headers=headers)
    assert profile.status_code == 200
    assert profile.json()["firstName"] == "Individual A"

    updated = client.patch(
        "/api/v1/individual/profile",
        headers=headers,
        json={"phone": "+91-9999999999", "headline": "Builder", "interests": ["systems", "design"]},
    )
    assert updated.status_code == 200
    assert updated.json()["profile"]["phone"] == "+91-9999999999"

    education = client.post(
        "/api/v1/individual/profile/education",
        headers=headers,
        json={"institution": "GLIDE University", "degree": "BSc", "fieldOfStudy": "Computer Science"},
    )
    assert education.status_code == 201
    education_id = education.json()["id"]
    assert (
        client.get(f"/api/v1/individual/profile/education/{education_id}", headers=other_headers).status_code
        == 404
    )
    assert (
        client.patch(
            f"/api/v1/individual/profile/education/{education_id}", headers=headers, json={"degree": "MSc"}
        ).status_code
        == 200
    )

    experience = client.post(
        "/api/v1/individual/profile/experience",
        headers=headers,
        json={"companyName": "GLIDE", "title": "Engineer", "isCurrent": True},
    )
    assert experience.status_code == 201
    experience_id = experience.json()["id"]
    assert (
        client.delete(
            f"/api/v1/individual/profile/experience/{experience_id}", headers=other_headers
        ).status_code
        == 404
    )

    skill = client.post(
        "/api/v1/individual/profile/skills",
        headers=headers,
        json={"name": "Python", "proficiencyLevel": "advanced", "yearsExperience": 3},
    )
    assert skill.status_code == 201
    skill_id = skill.json()["id"]
    assert client.get("/api/v1/individual/profile/skills", headers=headers).json()[0]["name"] == "Python"
    assert (
        client.patch(
            f"/api/v1/individual/profile/skills/{skill_id}", headers=other_headers, json={"source": "x"}
        ).status_code
        == 404
    )

    certification = client.post(
        "/api/v1/individual/profile/certifications",
        headers=headers,
        json={"name": "Cloud Certificate", "issuer": "GLIDE Academy", "credentialId": "cred-1"},
    )
    assert certification.status_code == 201
    certification_id = certification.json()["id"]
    assert (
        client.delete(
            f"/api/v1/individual/profile/certifications/{certification_id}", headers=other_headers
        ).status_code
        == 404
    )

    location = client.put(
        "/api/v1/individual/profile/location", headers=headers, json={"location": "Bengaluru"}
    )
    assert location.status_code == 200
    assert location.json()["profile"]["location"] == "Bengaluru"

    assert (
        client.delete(f"/api/v1/individual/profile/education/{education_id}", headers=headers).status_code
        == 200
    )
    assert client.delete(f"/api/v1/individual/profile/skills/{skill_id}", headers=headers).status_code == 200


def test_career_target_is_profile_owned(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    headers = _auth_headers(auth_fixture["individual_a"])
    suffix = uuid4().hex
    with SessionLocal() as db:
        domain = CareerDomain(name=f"Domain {suffix}", slug=f"domain-{suffix}")
        db.add(domain)
        db.flush()
        career = Career(career_domain_id=domain.id, name=f"Career {suffix}", slug=f"career-{suffix}")
        db.add(career)
        db.commit()
        career_id = str(career.id)
        domain_id = domain.id
    try:
        response = client.put(
            "/api/v1/individual/profile/career-target", headers=headers, json={"careerId": career_id}
        )
        assert response.status_code == 200
        assert response.json()["profile"]["targetCareerId"] == career_id
        target_id = response.json()["profile"]["careerTargets"][0]["id"]
        assert (
            client.delete(
                f"/api/v1/individual/profile/career-target/{target_id}", headers=headers
            ).status_code
            == 200
        )
    finally:
        with SessionLocal() as db:
            db.execute(delete(CareerTarget).where(CareerTarget.career_id == career_id))
            db.execute(delete(Career).where(Career.id == career_id))
            db.execute(delete(CareerDomain).where(CareerDomain.id == domain_id))
            db.commit()


def test_resume_pdf_docx_validation_and_ownership(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    headers = _auth_headers(auth_fixture["individual_a"])
    other_headers = _auth_headers(auth_fixture["individual_b"])
    uploaded_ids: list[str] = []

    try:
        pdf = client.post(
            "/api/v1/intelligence/resume/upload",
            headers=headers,
            files={"file": ("resume.pdf", _pdf_bytes(), "application/pdf")},
        )
        assert pdf.status_code == 201, pdf.text
        pdf_body = pdf.json()
        uploaded_ids.append(pdf_body["resumeId"])
        assert pdf_body["status"] == "completed"
        assert "GLIDE Resume Text" in pdf_body["parsedData"]["extractedText"]

        docx = client.post(
            "/api/v1/intelligence/resume/upload",
            headers=headers,
            files={
                "file": (
                    "resume.docx",
                    _docx_bytes(),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert docx.status_code == 201, docx.text
        uploaded_ids.append(docx.json()["resumeId"])
        assert "Backend engineer" in docx.json()["parsedData"]["extractedText"]
        assert (
            client.get(f"/api/v1/intelligence/resume/{uploaded_ids[0]}", headers=other_headers).status_code
            == 404
        )
        assert (
            client.post(
                "/api/v1/intelligence/resume/upload",
                headers=headers,
                files={"file": ("resume.txt", b"not allowed", "text/plain")},
            ).status_code
            == 415
        )
        assert (
            client.post(
                "/api/v1/intelligence/resume/upload",
                headers=headers,
                files={"file": ("resume.pdf", b"%PDF-invalid", "application/pdf")},
            ).status_code
            == 422
        )
    finally:
        with SessionLocal() as db:
            profile_id = db.scalar(
                select(IndividualProfile.id).where(
                    IndividualProfile.account_id == auth_fixture["individual_a"]["user"]["id"]
                )
            )
            keys = (
                list(db.scalars(select(Resume.storage_key).where(Resume.profile_id == profile_id)))
                if profile_id
                else []
            )
        storage = LocalResumeStorage()
        for key in keys:
            storage.remove(key)
