"""Skill-demand service boundary."""

from app.models.market import MarketSignal
from app.services.market.data_sources import MarketDataProvider
from app.services.market.market_service import MarketContext


def get_skill_demand(
    provider: MarketDataProvider,
    context: MarketContext,
    *,
    limit: int = 10,
) -> list[MarketSignal]:
    return provider.get_skill_demand(context, limit=limit)
