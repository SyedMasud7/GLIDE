"""Portfolio editing, publishing, privacy, and evidence rules."""

import pytest
from sqlalchemy import select
from test_auth import auth_fixture  # noqa: F401

from app.db.session import SessionLocal
from app.models.individual import IndividualAccount
from app.services.career.engine import load_profile_evidence

BASE = "/api/v1/individual/portfolio"
PUBLIC = "/api/v1/public/portfolios"


def _headers(auth_fixture, name: str = "individual_a") -> dict[str, str]:  # noqa: F811
    return {"Authorization": f"Bearer {auth_fixture[name]['token']}"}


def _create(client, headers, **values) -> dict:
    response = client.post(f"{BASE}/projects", headers=headers, json={"title": "Sample project", **values})
    assert response.status_code == 201, response.text
    return response.json()


def test_publish_update_and_unpublish_flow(auth_fixture) -> None:
    client, headers = auth_fixture["client"], _headers(auth_fixture)
    portfolio = client.get(BASE, headers=headers).json()
    assert portfolio["isPublished"] is False and portfolio["projects"] == []
    assert portfolio["slug"].startswith("individual-a-tester-")
    assert client.get(BASE, headers=headers).json()["slug"] == portfolio["slug"]
    page = f"{PUBLIC}/{portfolio['slug']}"
    assert client.post(f"{BASE}/publish", headers=headers).status_code == 409

    _create(client, headers, title="Private draft")
    public = _create(client, headers, title="Dashboard", skills=["SQL"], isPublic=True)
    assert client.get(page).status_code == 404
    assert client.post(f"{BASE}/publish", headers=headers).json()["isPublished"] is True

    visitor = client.get(page)
    assert visitor.status_code == 200
    assert [item["title"] for item in visitor.json()["projects"]] == ["Dashboard"]

    updated = client.patch(
        f"{BASE}/projects/{public['id']}", headers=headers, json={"outcomes": "Used by a class"}
    )
    assert updated.json()["title"] == "Dashboard" and updated.json()["skills"] == ["SQL"]
    assert client.get(page).json()["projects"][0]["outcomes"] == "Used by a class"

    assert client.post(f"{BASE}/unpublish", headers=headers).json()["isPublished"] is False
    assert client.get(page).status_code == 404
    assert client.delete(f"{BASE}/projects/{public['id']}", headers=headers).status_code == 204
    assert [item["title"] for item in client.get(BASE, headers=headers).json()["projects"]] == [
        "Private draft"
    ]


def test_public_page_never_exposes_contact_details(auth_fixture) -> None:
    client, headers = auth_fixture["client"], _headers(auth_fixture)
    client.patch("/api/v1/individual/profile", headers=headers, json={"phone": "+91 90000 00009"})
    _create(client, headers, isPublic=True)
    slug = client.post(f"{BASE}/publish", headers=headers).json()["slug"]
    body = client.get(f"{PUBLIC}/{slug}").text
    assert auth_fixture["individual_a_email"] not in body
    assert "90000" not in body
    assert auth_fixture["individual_a"]["user"]["id"] not in body


def test_portfolio_is_private_to_its_owner(auth_fixture) -> None:
    client, owner = auth_fixture["client"], _headers(auth_fixture)
    project_url = f"{BASE}/projects/{_create(client, owner)['id']}"
    other, organisation = (_headers(auth_fixture, name) for name in ("individual_b", "organisation_a"))
    assert client.get(BASE).status_code == 401
    assert client.get(BASE, headers=organisation).status_code in (401, 403)
    assert client.patch(project_url, headers=other, json={"title": "Taken"}).status_code == 404
    assert client.delete(project_url, headers=other).status_code == 404
    assert client.get(BASE, headers=other).json()["projects"] == []


def test_page_address_is_unique_and_validated(auth_fixture) -> None:
    client = auth_fixture["client"]
    first, second = _headers(auth_fixture), _headers(auth_fixture, "individual_b")
    slug = client.get(BASE, headers=first).json()["slug"]
    taken = client.patch(BASE, headers=second, json={"slug": slug.upper()})
    assert taken.status_code == 409
    for invalid in ("ab", "has space", "../admin", "-edge", "a" * 61):
        assert client.patch(BASE, headers=second, json={"slug": invalid}).status_code == 422, invalid


@pytest.mark.parametrize("link", ["javascript:alert(1)", "data:text/html,x", "ftp://example.test", "example"])
@pytest.mark.parametrize("field", ["url", "repositoryUrl", "imageUrls"])
def test_only_web_links_are_accepted(auth_fixture, field: str, link: str) -> None:
    value = [link] if field == "imageUrls" else link
    response = auth_fixture["client"].post(
        f"{BASE}/projects", headers=_headers(auth_fixture), json={"title": "Link test", field: value}
    )
    assert response.status_code == 422


def test_required_fields_cannot_be_cleared(auth_fixture) -> None:
    client, headers = auth_fixture["client"], _headers(auth_fixture)
    url = f"{BASE}/projects/{_create(client, headers)['id']}"
    for values in ({"title": " "}, {"title": None}, {"skills": None}, {"isPublic": None}):
        assert client.patch(url, headers=headers, json=values).status_code == 422, values


def test_drafts_do_not_count_as_career_evidence(auth_fixture) -> None:
    client, headers = auth_fixture["client"], _headers(auth_fixture)
    project = _create(client, headers, title="Tableau blueprint")

    def evidence() -> str:
        with SessionLocal() as db:
            account_id = db.scalar(
                select(IndividualAccount.id).where(
                    IndividualAccount.email == auth_fixture["individual_a_email"]
                )
            )
            return load_profile_evidence(db, account_id).portfolio_text

    assert evidence() == ""
    client.patch(f"{BASE}/projects/{project['id']}", headers=headers, json={"isPublic": True})
    assert "Tableau blueprint" in evidence()
