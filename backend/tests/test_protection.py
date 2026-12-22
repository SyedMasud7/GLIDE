"""Sign-in limits, security headers, the hiring forecast and related skills."""

from uuid import uuid4

import pytest
from test_auth import auth_fixture  # noqa: F401

from app.core import rate_limit
from app.core.config import get_settings
from app.services.market.city_forecast import forecast_city
from app.services.market.india_hiring import CITIES
from app.services.nlp.experience_extractor import extract_experience

LOGIN = "/api/v1/auth/individual/login"
REGISTER = "/api/v1/auth/individual/register"


@pytest.fixture
def strict_limits(monkeypatch):
    monkeypatch.setattr(get_settings(), "max_failed_logins", 3)
    monkeypatch.setattr(get_settings(), "max_registrations_per_hour", 2)
    monkeypatch.setattr(rate_limit, "registrations", rate_limit.SlidingWindow(60))


def test_password_guessing_is_stopped_for_that_account_only(auth_fixture, strict_limits) -> None:  # noqa: F811
    client = auth_fixture["client"]
    guess = {"email": f"{uuid4().hex}@example.test", "password": "Wrong-password-1"}
    for _ in range(3):
        assert client.post(LOGIN, json=guess).status_code == 401
    blocked = client.post(LOGIN, json=guess)
    assert blocked.status_code == 429 and int(blocked.headers["Retry-After"]) > 0
    assert "Try again" in blocked.json()["detail"]
    other = {**guess, "email": f"{uuid4().hex}@example.test"}
    assert client.post(LOGIN, json=other).status_code == 401


def test_mass_registration_is_stopped(auth_fixture, strict_limits) -> None:  # noqa: F811
    client = auth_fixture["client"]
    # Refused requests count too, so invalid data cannot be used to get around the limit.
    codes = [client.post(REGISTER, json={}).status_code for _ in range(3)]
    assert codes[-1] == 429


def test_a_window_forgets_old_events(monkeypatch) -> None:
    now = [100.0]
    monkeypatch.setattr(rate_limit, "monotonic", lambda: now[0])
    window = rate_limit.SlidingWindow(60)
    window.add("a")
    assert window.retry_after("a", 1) == 60 and window.retry_after("b", 1) is None
    now[0] += 61
    assert window.retry_after("a", 1) is None
    assert window._events == {}


def test_every_reply_carries_protection_headers(auth_fixture) -> None:  # noqa: F811
    client = auth_fixture["client"]
    for path in ("/health", "/api/v1/individual/profile", "/api/v1/unknown"):
        headers = client.get(path).headers
        assert headers["X-Content-Type-Options"] == "nosniff" and headers["X-Frame-Options"] == "DENY"
        assert "frame-ancestors 'none'" in headers["Content-Security-Policy"]
    assert client.get("/api/v1/individual/profile").headers["Cache-Control"] == "no-store"
    assert "Content-Security-Policy" not in client.get("/docs").headers


@pytest.mark.parametrize("name", CITIES)
def test_forecast_follows_the_season_and_states_its_error(name: str) -> None:
    city = CITIES[name]
    forecast = forecast_city(city)
    assert [month for month, _ in forecast.points] == [
        "2026-12",
        "2027-01",
        "2027-02",
        "2027-03",
        "2027-04",
        "2027-05",
    ]
    # January is the weakest of these months and February the strongest, as in the published year.
    values = dict(forecast.points)
    assert min(values, key=values.get) == "2027-01" and max(values, key=values.get) == "2027-02"
    assert 0 < forecast.typical_error_percent < 15


def test_a_tool_shows_part_of_its_wider_skill(auth_fixture) -> None:  # noqa: F811
    client = auth_fixture["client"]
    headers = {"Authorization": f"Bearer {auth_fixture['individual_a']['token']}"}
    url = "/api/v1/individual/profile/skills"
    body = {"name": "AWS", "proficiencyLevel": "Expert"}
    assert client.post(url, headers=headers, json=body).status_code == 201

    def cloud() -> dict:
        careers = client.get("/api/v1/career/recommendations", headers=headers).json()["recommendations"]
        career = next(item for item in careers if item["role"] == "Cloud Engineer")
        gaps = client.get(f"/api/v1/career/{career['id']}/skill-gaps", headers=headers).json()["gaps"]
        return next(item for item in gaps if item["skill"] == "Cloud Computing")

    assert cloud()["evidencePresent"] and cloud()["currentLevel"] == "working"
    # The person's own entry always counts more than the hint from a tool.
    client.post(url, headers=headers, json={"name": "Cloud Computing", "proficiencyLevel": "Beginner"})
    assert cloud()["currentLevel"] == "Beginner"
    assert [item["name"] for item in client.get(url, headers=headers).json()].count("Cloud Computing") == 1


@pytest.mark.parametrize(
    ("line", "title", "organisation"),
    [
        ("Data Analyst Sample Travel Company Jan 2021 – Dec 2023", "Data Analyst", "Sample Travel Company"),
        (
            "Site Engineer Intern Example Builders Jun 2025 - Jul 2025",
            "Site Engineer Intern",
            "Example Builders",
        ),
        ("Senior Software Engineer Example Labs 2020 - 2022", "Senior Software Engineer", "Example Labs"),
    ],
)
def test_a_job_without_a_separator_is_split_after_its_title(line, title, organisation) -> None:
    record = extract_experience(line, {"experience": line})[0]
    assert (record.title, record.organisation) == (title, organisation)
