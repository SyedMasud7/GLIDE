"""Future-skill signal service boundary."""

from app.models.market import MarketSignal
from app.services.market.data_sources import MarketDataProvider
from app.services.market.market_service import MarketContext


def get_future_skill_signals(
    provider: MarketDataProvider,
    context: MarketContext,
    *,
    limit: int = 10,
) -> list[MarketSignal]:
    return provider.get_future_skill_signals(context, limit=limit)
