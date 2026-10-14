"""Career service extension point for future career-intelligence providers."""

from typing import Protocol


class CareerService(Protocol):
    """Provider contract kept separate from the deterministic Pass 6 engine."""
