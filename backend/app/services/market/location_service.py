"""Location normalization and profile-aware market location resolution."""

from __future__ import annotations

import re
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.market import Location
from app.services.market.reference_data import REFERENCE_LOCATIONS, LocationSeed


@dataclass(frozen=True)
class MarketLocation:
    name: str | None
    region: str | None
    country_code: str | None
    location_id: UUID | None
    reference_supported: bool


def _location_key(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", value.casefold()).strip()


def _reference_for(value: str) -> LocationSeed | None:
    key = _location_key(value)
    for location in REFERENCE_LOCATIONS:
        if key == location.key or key in {_location_key(alias) for alias in location.aliases}:
            return location
        if "," in value:
            city = _location_key(value.split(",", 1)[0])
            if city == location.key or city in {_location_key(alias) for alias in location.aliases}:
                return location
    return None


def normalize_location_name(value: str) -> str:
    """Resolve known aliases while preserving support for arbitrary cities."""

    cleaned = " ".join(value.strip().split())
    if not cleaned:
        return ""
    reference = _reference_for(cleaned)
    if reference is not None:
        return reference.name
    return cleaned.title()


def resolve_market_location(
    db: Session,
    *,
    requested: str | None,
    profile_location: Location | None,
) -> MarketLocation:
    value = requested.strip() if requested else (profile_location.name if profile_location else None)
    if not value:
        return MarketLocation(None, None, None, None, False)

    reference = _reference_for(value)
    canonical_name = reference.name if reference is not None else normalize_location_name(value)
    database_location = None
    if reference is not None:
        database_location = db.scalar(
            select(Location).where(
                Location.country_code == reference.country_code,
                Location.name.ilike(reference.name),
            )
        )
    if database_location is None:
        database_location = db.scalar(
            select(Location).where(
                Location.name.ilike(canonical_name),
            )
        )
    if database_location is not None:
        return MarketLocation(
            name=reference.name if reference else database_location.name,
            region=reference.region if reference else database_location.region,
            country_code=reference.country_code if reference else database_location.country_code,
            location_id=database_location.id,
            reference_supported=reference is not None,
        )
    return MarketLocation(
        name=reference.name if reference else canonical_name,
        region=reference.region if reference else None,
        country_code=reference.country_code if reference else None,
        location_id=None,
        reference_supported=False,
    )
