"""Role-demand service boundary."""

from app.models.market import MarketSignal
from app.services.market.data_sources import MarketDataProvider
from app.services.market.market_service import MarketContext


def get_role_demand(
    provider: MarketDataProvider,
    context: MarketContext,
    *,
    limit: int = 10,
) -> list[MarketSignal]:
    return provider.get_role_demand(context, limit=limit)
