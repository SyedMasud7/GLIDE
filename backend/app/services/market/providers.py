"""Optional verified market providers with bounded in-process caching.

The provider is disabled unless explicit developer credentials are configured.
No profile, resume, token, or password is sent to the external source; only a
role, city, country, and page-size query are used.
"""

from __future__ import annotations

import json
import math
import threading
from dataclasses import dataclass
from datetime import date, datetime, timedelta, UTC
from decimal import Decimal
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.career import Career, CareerDomain
from app.models.market import MarketSignal
from app.services.market.market_service import MarketContext


@dataclass(frozen=True)
class ExternalMarketObservation:
    role: str
    openings_count: int
    retrieved_at: datetime
    freshness: str
    source: str
    source_url: str
    external_id: str

    @property
    def demand_index(self) -> float:
        # A transparent comparative index derived from the provider count. It
        # is not presented as a vacancy count and the raw count is preserved.
        return round(min(100.0, 100.0 * math.log1p(max(self.openings_count, 0)) / math.log1p(10_000)), 2)


class AdzunaMarketDataProvider:
    """Adzuna's documented jobs API adapter, enabled only with credentials."""

    SOURCE = "Adzuna Jobs API"
    SOURCE_URL = "https://developer.adzuna.com/docs/search"
    API_ROOT = "https://api.adzuna.com/v1/api/jobs"
    _cache: dict[tuple[str, str, str], tuple[datetime, ExternalMarketObservation]] = {}
    _lock = threading.Lock()

    def __init__(self) -> None:
        settings = get_settings()
        self.app_id = settings.adzuna_app_id
        self.app_key = settings.adzuna_app_key
        self.ttl = timedelta(seconds=settings.market_cache_ttl_seconds)
        self.status = (
            "ready"
            if self.app_id and self.app_key and settings.market_provider.casefold() == "adzuna"
            else "not_configured"
        )

    @property
    def enabled(self) -> bool:
        return bool(self.app_id and self.app_key and get_settings().market_provider.casefold() == "adzuna")

    def _provider_failure(self, status: str) -> None:
        if self.status != "verified_live":
            self.status = status

    def _fetch(self, *, role: str, city: str, country_code: str) -> ExternalMarketObservation | None:
        if not self.enabled:
            return None
        now = datetime.now(UTC)
        key = (country_code.casefold(), city.casefold(), role.casefold())
        with self._lock:
            cached = self._cache.get(key)
            if cached and now - cached[0] <= self.ttl:
                return cached[1]
        params = urlencode(
            {
                "app_id": self.app_id,
                "app_key": self.app_key,
                "what": role,
                "where": city,
                "results_per_page": 1,
                "content-type": "application/json",
            }
        )
        request = Request(
            f"{self.API_ROOT}/{country_code.casefold()}/search/1?{params}",
            headers={"Accept": "application/json", "User-Agent": "GLIDE/12 market-provider"},
        )
        try:
            with urlopen(request, timeout=5) as response:
                payload: dict[str, Any] = json.loads(response.read().decode("utf-8"))
        except HTTPError as error:
            self._provider_failure(
                "provider_auth_failed" if error.code in {401, 403} else "temporarily_unavailable"
            )
            return None
        except (URLError, TimeoutError, OSError):
            self._provider_failure("temporarily_unavailable")
            return None
        except ValueError:
            self._provider_failure("temporarily_unavailable")
            return None
        count = payload.get("count")
        if not isinstance(count, int) or count < 0:
            self._provider_failure("temporarily_unavailable")
            return None
        observation = ExternalMarketObservation(
            role=role,
            openings_count=count,
            retrieved_at=now,
            freshness="fresh",
            source=self.SOURCE,
            source_url=self.SOURCE_URL,
            external_id=f"adzuna:{country_code.casefold()}:{city.casefold()}:{role.casefold()}",
        )
        with self._lock:
            self._cache[key] = (now, observation)
        self.status = "verified_live"
        return observation

    def get_role_demand(self, db: Session, context: MarketContext, *, limit: int) -> list[MarketSignal]:
        if not self.enabled or not context.location.name or not context.location.country_code:
            return []
        query = select(Career).order_by(Career.name).limit(limit)
        if context.career_id is not None:
            query = select(Career).where(Career.id == context.career_id)
        elif context.domain_slug is not None:
            query = query.join(CareerDomain, CareerDomain.id == Career.career_domain_id).where(
                CareerDomain.slug == context.domain_slug
            )
        careers = list(db.scalars(query))
        signals: list[MarketSignal] = []
        for career in careers:
            location_parts = [context.location.name, context.location.region]
            location_parts.append(
                "India" if context.location.country_code == "IN" else context.location.country_code
            )
            observation = self._fetch(
                role=career.name,
                city=", ".join(part for part in location_parts if part),
                country_code=context.location.country_code,
            )
            if observation is None:
                continue
            now = observation.retrieved_at
            signals.append(
                MarketSignal(
                    id=uuid4(),
                    created_at=now,
                    updated_at=now,
                    career=career,
                    career_domain=career.domain,
                    location_id=context.location.location_id,
                    signal_type="role_demand",
                    period_start=date.today().replace(day=1),
                    numeric_value=Decimal(str(observation.demand_index)),
                    unit="provider_relative_demand_index_0_100",
                    source=observation.source,
                    source_url=observation.source_url,
                    external_id=observation.external_id,
                    retrieved_at=observation.retrieved_at,
                    freshness=observation.freshness,
                    openings_count=observation.openings_count,
                    source_type="verified",
                    trend_direction="unknown",
                    confidence=None,
                    is_simulation=False,
                    horizon=None,
                    provenance={
                        "raw_measure": "provider_job_result_count",
                        "method": "log_scaled_comparative_index",
                    },
                )
            )
        return signals


def get_external_market_provider() -> AdzunaMarketDataProvider:
    return AdzunaMarketDataProvider()
