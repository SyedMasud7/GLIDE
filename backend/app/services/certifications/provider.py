"""Official certification records with explicit verification state."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime

from app.services.certifications.catalog import CATALOG_REVIEWED_AT, CERTIFICATIONS


@dataclass(frozen=True)
class CertificationRecord:
    name: str
    provider: str
    official_url: str
    level: str
    skills: tuple[str, ...]
    career_slugs: tuple[str, ...]
    prerequisites: tuple[str, ...]
    exam_status: str
    price: float | None
    currency: str | None
    estimated_hours: int | None
    source: str
    retrieved_at: datetime
    freshness: str
    verified: bool


class OfficialCertificationProvider:
    """Curated official-source records; pages are linked but not checked live."""

    def list_current(self) -> list[CertificationRecord]:
        return [
            CertificationRecord(
                name=item.name,
                provider=item.provider,
                official_url=item.official_url,
                level=item.level,
                skills=item.skills,
                career_slugs=item.career_slugs,
                prerequisites=(item.prerequisite,),
                exam_status=item.exam_status,
                price=item.price,
                currency=item.currency,
                estimated_hours=item.estimated_hours,
                source=item.official_url,
                retrieved_at=CATALOG_REVIEWED_AT,
                freshness="source_linked_not_live_verified",
                verified=False,
            )
            for item in CERTIFICATIONS
        ]
