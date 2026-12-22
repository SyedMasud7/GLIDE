"""Real PostgreSQL authentication and authorization tests."""

from uuid import uuid4

import pytest
from sqlalchemy import delete, select

from app.db.session import SessionLocal
from app.main import app
from app.models.individual import IndividualAccount
from app.models.organisation import OrganisationAccount
from tests.support import TestClient


@pytest.fixture
def auth_fixture():
    suffix = uuid4().hex
    individual_a_email = f"individual-a-{suffix}@example.test"
    individual_b_email = f"individual-b-{suffix}@example.test"
    organisation_a_email = f"organisation-a-{suffix}@example.test"
    organisation_b_email = f"organisation-b-{suffix}@example.test"
    client = TestClient(app)
    created_individual_ids: list[str] = []
    created_organisation_ids: list[str] = []

    def register_individual(email: str, first_name: str) -> dict:
        response = client.post(
            "/api/v1/auth/individual/register",
            json={
                "email": email,
                "password": "correct-horse-battery-staple",
                "accountType": "professional",
                "firstName": first_name,
                "lastName": "Tester",
            },
        )
        assert response.status_code == 201, response.text
        body = response.json()
        created_individual_ids.append(body["user"]["id"])
        return body

    def register_organisation(email: str, name: str) -> dict:
        response = client.post(
            "/api/v1/auth/organisation/register",
            json={
                "email": email,
                "password": "correct-horse-battery-staple",
                "organisationType": "employer",
                "companyName": name,
            },
        )
        assert response.status_code == 201, response.text
        body = response.json()
        created_organisation_ids.append(body["organisation"]["id"])
        return body

    fixture = {
        "client": client,
        "individual_a": register_individual(individual_a_email, "Individual A"),
        "individual_b": register_individual(individual_b_email, "Individual B"),
        "organisation_a": register_organisation(organisation_a_email, f"Organisation A {suffix}"),
        "organisation_b": register_organisation(organisation_b_email, f"Organisation B {suffix}"),
        "individual_a_email": individual_a_email,
        "organisation_a_email": organisation_a_email,
        "created_individual_ids": created_individual_ids,
        "created_organisation_ids": created_organisation_ids,
    }
    try:
        yield fixture
    finally:
        with SessionLocal() as db:
            db.execute(delete(IndividualAccount).where(IndividualAccount.id.in_(created_individual_ids)))
            db.execute(
                delete(OrganisationAccount).where(OrganisationAccount.id.in_(created_organisation_ids))
            )
            db.commit()


def test_individual_registration_hashes_password_and_returns_safe_response(auth_fixture) -> None:
    account_id = auth_fixture["individual_a"]["user"]["id"]

    with SessionLocal() as db:
        account = db.scalar(select(IndividualAccount).where(IndividualAccount.id == account_id))

    assert account is not None
    assert account.password_hash is not None
    assert account.password_hash != "correct-horse-battery-staple"
    assert account.password_hash.startswith("$argon2id$")
    assert "password_hash" not in str(auth_fixture["individual_a"]).lower()
    assert auth_fixture["individual_a"]["user"]["firstName"] == "Individual A"


def test_individual_duplicate_email_and_login_behaviour(auth_fixture) -> None:
    client = auth_fixture["client"]
    duplicate = client.post(
        "/api/v1/auth/individual/register",
        json={
            "email": f"  {auth_fixture['individual_a_email'].upper()} ",
            "password": "correct-horse-battery-staple",
            "firstName": "Duplicate",
            "lastName": "Tester",
        },
    )
    assert duplicate.status_code == 409

    valid_login = client.post(
        "/api/v1/auth/individual/login",
        json={
            "email": auth_fixture["individual_a_email"],
            "password": "correct-horse-battery-staple",
        },
    )
    invalid_login = client.post(
        "/api/v1/auth/individual/login",
        json={
            "email": auth_fixture["individual_a_email"],
            "password": "wrong-password",
        },
    )

    assert valid_login.status_code == 200
    assert valid_login.json()["user"]["accountType"] == "professional"
    assert valid_login.json()["user"]["firstName"] == "Individual A"
    assert invalid_login.status_code == 401
    assert invalid_login.json()["detail"] == "Invalid email or password"


def test_individual_current_user_requires_authentication(auth_fixture) -> None:
    client = auth_fixture["client"]
    unauthenticated = client.get("/api/v1/auth/individual/me")
    authenticated = client.get(
        "/api/v1/auth/individual/me",
        headers={"Authorization": f"Bearer {auth_fixture['individual_a']['token']}"},
    )

    assert unauthenticated.status_code == 401
    assert authenticated.status_code == 200
    assert authenticated.json()["user"]["id"] == auth_fixture["individual_a"]["user"]["id"]


def test_organisation_registration_hashes_password_and_login_behaviour(auth_fixture) -> None:
    account_id = auth_fixture["organisation_a"]["organisation"]["id"]
    with SessionLocal() as db:
        account = db.scalar(select(OrganisationAccount).where(OrganisationAccount.id == account_id))

    assert account is not None
    assert account.password_hash is not None
    assert account.password_hash.startswith("$argon2id$")
    assert account.password_hash != "correct-horse-battery-staple"
    assert auth_fixture["organisation_a"]["organisation"]["companyName"].startswith("Organisation A")

    client = auth_fixture["client"]
    valid_login = client.post(
        "/api/v1/auth/organisation/login",
        json={
            "email": auth_fixture["organisation_a_email"],
            "password": "correct-horse-battery-staple",
        },
    )
    invalid_login = client.post(
        "/api/v1/auth/organisation/login",
        json={
            "email": auth_fixture["organisation_a_email"],
            "password": "wrong-password",
        },
    )

    assert valid_login.status_code == 200
    assert valid_login.json()["organisation"]["organisationType"] == "employer"
    assert invalid_login.status_code == 401


def test_organisation_duplicate_email_and_current_user(auth_fixture) -> None:
    client = auth_fixture["client"]
    duplicate = client.post(
        "/api/v1/auth/organisation/register",
        json={
            "email": auth_fixture["organisation_a_email"].upper(),
            "password": "correct-horse-battery-staple",
            "companyName": "Duplicate Organisation",
        },
    )
    unauthenticated = client.get("/api/v1/auth/organisation/me")
    authenticated = client.get(
        "/api/v1/auth/organisation/me",
        headers={"Authorization": f"Bearer {auth_fixture['organisation_a']['token']}"},
    )

    assert duplicate.status_code == 409
    assert unauthenticated.status_code == 401
    assert authenticated.status_code == 200


def test_account_types_cannot_cross_access_protected_endpoints(auth_fixture) -> None:
    client = auth_fixture["client"]
    individual_token = auth_fixture["individual_a"]["token"]
    organisation_token = auth_fixture["organisation_a"]["token"]

    individual_to_org = client.get(
        "/api/v1/auth/organisation/me",
        headers={"Authorization": f"Bearer {individual_token}"},
    )
    organisation_to_individual = client.get(
        "/api/v1/auth/individual/me",
        headers={"Authorization": f"Bearer {organisation_token}"},
    )

    assert individual_to_org.status_code == 403
    assert organisation_to_individual.status_code == 403


def test_individual_idor_attempt_cannot_read_another_profile(auth_fixture) -> None:
    client = auth_fixture["client"]
    other_profile_id = auth_fixture["individual_b"]["user"]["profile"]["id"]

    response = client.get(
        f"/api/v1/auth/individual/profile/{other_profile_id}",
        headers={"Authorization": f"Bearer {auth_fixture['individual_a']['token']}"},
    )

    assert response.status_code == 404


def test_organisation_idor_attempt_cannot_read_another_profile(auth_fixture) -> None:
    client = auth_fixture["client"]
    other_profile_id = auth_fixture["organisation_b"]["organisation"]["profile"]["id"]

    response = client.get(
        f"/api/v1/auth/organisation/profile/{other_profile_id}",
        headers={"Authorization": f"Bearer {auth_fixture['organisation_a']['token']}"},
    )

    assert response.status_code == 404


def test_logout_invalidates_existing_token_without_deleting_account(auth_fixture) -> None:
    client = auth_fixture["client"]
    token = auth_fixture["individual_a"]["token"]
    account_id = auth_fixture["individual_a"]["user"]["id"]

    logout = client.post(
        "/api/v1/auth/individual/logout",
        headers={"Authorization": f"Bearer {token}"},
    )
    rejected = client.get(
        "/api/v1/auth/individual/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    with SessionLocal() as db:
        persisted = db.scalar(select(IndividualAccount).where(IndividualAccount.id == account_id))

    assert logout.status_code == 200
    assert rejected.status_code == 401
    assert persisted is not None
