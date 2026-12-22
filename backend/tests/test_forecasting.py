"""PostgreSQL-backed Pass 9 demand-forecasting tests."""

from datetime import date, datetime, UTC
from decimal import Decimal
from uuid import uuid4

from tests.support import TestClient

from app.models.market import MarketSignal
from app.services.forecasting.validation import validate_history
from test_auth import auth_fixture  # noqa: F401


def _headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


def test_role_forecast_is_location_aware_and_metadata_labelled(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    headers = _headers(auth_fixture["individual_a"])

    bengaluru = client.get(
        "/api/v1/market/forecast/roles",
        params={"location": "Bangalore", "career": "Data Analyst", "horizon_months": 3},
        headers=headers,
    )
    pune = client.get(
        "/api/v1/market/forecast/roles",
        params={"location": "Pune", "career": "Data Analyst", "horizon_months": 3},
        headers=headers,
    )
    assert bengaluru.status_code == 200, bengaluru.text
    assert pune.status_code == 200, pune.text
    first = bengaluru.json()["forecasts"][0]
    second = pune.json()["forecasts"][0]
    assert first["target"] == "Data Analyst"
    assert first["targetType"] == "career"
    assert first["location"]["name"] == "Bengaluru"
    assert len(first["forecast"]) == 3
    assert first["trend"] == "up"
    assert first["method"] == "linear_trend_reference_fallback"
    assert first["dataQuality"] == "good"
    assert first["confidence"] is None
    assert first["forecast"][0]["lowerBound"] is None
    assert first["isSimulation"] is True
    assert first["isReferenceData"] is True
    assert first["forecast"][0]["demandIndex"] != second["forecast"][0]["demandIndex"]
    assert "not a guaranteed prediction" in bengaluru.json()["referenceDataNotice"].casefold()


def test_skill_forecast_supports_domain_and_skill_filters(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    headers = _headers(auth_fixture["individual_a"])
    response = client.get(
        "/api/v1/market/forecast/skills",
        params={
            "location": "Mumbai",
            "domain": "Finance & Accounting",
            "skill": "Excel",
            "horizon_months": 6,
        },
        headers=headers,
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["forecasts"]
    item = body["forecasts"][0]
    assert item["target"] == "Excel"
    assert item["targetType"] == "skill"
    assert item["domain"] == "Finance & Accounting"
    assert len(item["forecast"]) == 6
    assert item["historicalPeriodStart"] < item["historicalPeriodEnd"]
    assert item["sourceType"] == "reference"
    assert item["limitations"]


def test_forecast_rejects_invalid_horizon_and_reports_insufficient_history(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    headers = _headers(auth_fixture["individual_a"])
    invalid = client.get(
        "/api/v1/market/forecast/roles",
        params={"location": "Pune", "career": "Data Analyst", "horizon_months": 9},
        headers=headers,
    )
    insufficient = client.get(
        "/api/v1/market/forecast/roles",
        params={
            "location": "Pune",
            "career": "Data Analyst",
            "period_start": "2026-01-01",
            "period_end": "2026-01-01",
        },
        headers=headers,
    )
    assert invalid.status_code == 422
    assert insufficient.status_code == 200, insufficient.text
    item = insufficient.json()["forecasts"][0]
    assert item["forecast"] == []
    assert item["dataQuality"] == "insufficient_data"
    assert item["method"] == "not_available"
    assert "required" in item["explanation"]
    assert "no sufficient" in insufficient.json()["referenceDataNotice"].casefold()


def test_forecast_authentication_and_organisation_isolation(auth_fixture) -> None:
    client: TestClient = auth_fixture["client"]
    assert (
        client.get(
            "/api/v1/market/forecast/roles",
            params={"location": "Pune"},
        ).status_code
        == 401
    )
    assert (
        client.get(
            "/api/v1/market/forecast/roles",
            params={"location": "Pune"},
            headers=_headers(auth_fixture["organisation_a"]),
        ).status_code
        == 403
    )


def test_history_validation_resolves_duplicates_without_filling_gaps() -> None:
    def signal(period: date, updated_at: datetime, value: str) -> MarketSignal:
        return MarketSignal(
            id=uuid4(),
            period_start=period,
            numeric_value=Decimal(value),
            updated_at=updated_at,
        )

    duplicate_history = validate_history(
        [
            signal(date(2025, 1, 1), datetime(2025, 1, 2, tzinfo=UTC), "60"),
            signal(date(2025, 2, 1), datetime(2025, 2, 2, tzinfo=UTC), "61"),
            signal(date(2025, 2, 1), datetime(2025, 2, 3, tzinfo=UTC), "62"),
            signal(date(2025, 3, 1), datetime(2025, 3, 2, tzinfo=UTC), "63"),
        ]
    )
    gapped_history = validate_history(
        [
            signal(date(2025, 1, 1), datetime(2025, 1, 2, tzinfo=UTC), "60"),
            signal(date(2025, 3, 1), datetime(2025, 3, 2, tzinfo=UTC), "63"),
            signal(date(2025, 4, 1), datetime(2025, 4, 2, tzinfo=UTC), "64"),
        ]
    )
    assert duplicate_history.data_quality == "good_duplicate_periods_resolved"
    assert duplicate_history.duplicate_periods_removed == 1
    assert [item.numeric_value for item in duplicate_history.signals] == [60, 62, 63]
    assert gapped_history.data_quality == "gapped_history"
    assert gapped_history.signals
