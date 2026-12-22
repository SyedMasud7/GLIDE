"""Every endpoint is checked, so a new one cannot be left open by accident."""

import re
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt
import pytest

from app.core.config import get_settings
from app.main import app
from test_auth import auth_fixture  # noqa: F401

# Endpoints that are meant to work without signing in.
PUBLIC = {
    ("get", "/"),
    ("get", "/health"),
    ("get", "/api/v1/health"),
    ("post", "/api/v1/auth/individual/register"),
    ("post", "/api/v1/auth/individual/login"),
    ("post", "/api/v1/auth/organisation/register"),
    ("post", "/api/v1/auth/organisation/login"),
    ("get", "/api/v1/public/portfolios/{slug}"),
}
ENDPOINTS = [
    (method, path)
    for path, methods in app.openapi()["paths"].items()
    for method in methods
    if (method, path) not in PUBLIC
]


def _call(client, method: str, path: str, token: str | None = None):
    address = re.sub(r"\{[^}]+\}", str(uuid4()), path)
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    return client.request(method.upper(), address, headers=headers)


def test_every_private_endpoint_needs_a_valid_session(auth_fixture) -> None:  # noqa: F811
    client = auth_fixture["client"]
    for token in (None, "not-a-token"):
        open_endpoints = [
            (method, path, status)
            for method, path in ENDPOINTS
            if (status := _call(client, method, path, token).status_code) != 401
        ]
        assert open_endpoints == []


@pytest.mark.parametrize(
    ("other", "marker"), [("individual_a", "/organisation"), ("organisation_a", "/individual")]
)
def test_one_portal_cannot_use_the_other(auth_fixture, other, marker) -> None:  # noqa: F811
    client, token = auth_fixture["client"], auth_fixture[other]["token"]
    checked = [(method, path) for method, path in ENDPOINTS if marker in path]
    assert len(checked) > 5
    allowed = [
        (method, path, status)
        for method, path in checked
        if (status := _call(client, method, path, token).status_code) not in {401, 403}
    ]
    assert allowed == []


def test_expired_forged_and_altered_tokens_are_rejected(auth_fixture) -> None:  # noqa: F811
    client, token = auth_fixture["client"], auth_fixture["individual_a"]["token"]
    settings = get_settings()
    secret = settings.secret_key
    claims = jwt.decode(token, options={"verify_signature": False})
    expired = {**claims, "exp": datetime.now(UTC) - timedelta(minutes=1)}
    other_account = {**claims, "sub": auth_fixture["individual_b"]["user"]["id"]}
    algorithm = jwt.get_unverified_header(token)["alg"]

    def status(value: str) -> int:
        headers = {"Authorization": f"Bearer {value}"}
        return client.get("/api/v1/individual/profile", headers=headers).status_code

    assert status(token) == 200
    assert status(jwt.encode(claims, secret, algorithm)) == 200
    assert status(jwt.encode(expired, secret, algorithm)) == 401
    assert status(jwt.encode(other_account, "x" * 64, algorithm)) == 401
    assert status(jwt.encode(claims, None, "none")) == 401
