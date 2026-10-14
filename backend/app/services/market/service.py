"""Market service interface; forecasting is deferred."""

from typing import Protocol


class MarketService(Protocol):
    """Contract for future market demand and signal workflows."""
