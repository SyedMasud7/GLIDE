"""Official certification catalog with explicit verification state.

The catalog contains only official provider URLs and conservative metadata.
Prices are omitted unless the provider publishes an unambiguous price; no
currency conversion or inferred fee is performed.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone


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
    delivery_mode: str | None
    validity: str | None
    estimated_hours: int | None
    source: str
    retrieved_at: datetime
    freshness: str
    verified: bool
    verification_note: str


class OfficialCertificationProvider:
    """Curated official-source records; live verification is intentionally explicit."""

    _catalog = (
        {
            "name": "Professional Machine Learning Engineer",
            "provider": "Google Cloud",
            "official_url": "https://cloud.google.com/learn/certification/machine-learning-engineer",
            "level": "professional",
            "skills": ("Machine Learning", "Python", "Cloud Computing", "MLOps"),
            "career_slugs": ("ai-ml-engineer", "machine-learning-engineer", "data-scientist"),
            "prerequisites": ("Recommended hands-on cloud and ML experience; provider states no formal prerequisite." ,),
            "price": 200.0,
            "currency": "USD",
            "delivery_mode": "online or testing center",
            "validity": "See official renewal policy",
            "estimated_hours": 40,
        },
        {
            "name": "AWS Certified Machine Learning Engineer - Associate",
            "provider": "Amazon Web Services",
            "official_url": "https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/",
            "level": "associate",
            "skills": ("Machine Learning", "Cloud Computing", "MLOps", "Python"),
            "career_slugs": ("ai-ml-engineer", "machine-learning-engineer", "data-scientist"),
            "prerequisites": ("Provider describes the target candidate as having practical AI/ML experience." ,),
            "price": None,
            "currency": None,
            "delivery_mode": "online or testing center",
            "validity": "See official AWS certification policy",
            "estimated_hours": 30,
        },
        {
            "name": "NVIDIA-Certified Associate: Generative AI LLMs",
            "provider": "NVIDIA",
            "official_url": "https://www.nvidia.com/en-us/learn/certification/generative-ai-llm-associate/",
            "level": "associate",
            "skills": ("Generative AI", "LLMs", "Prompt Engineering", "Deep Learning"),
            "career_slugs": ("ai-ml-engineer", "generative-ai-engineer", "nlp-engineer", "ai-content-creator"),
            "prerequisites": ("Basic understanding of generative AI and large language models." ,),
            "price": 125.0,
            "currency": "USD",
            "delivery_mode": "online proctored",
            "validity": "Two years from issuance, according to the official page",
            "estimated_hours": 24,
        },
        {
            "name": "Microsoft Certified: Azure AI Cloud Developer Associate",
            "provider": "Microsoft",
            "official_url": "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-cloud-developer-associate/",
            "level": "associate",
            "skills": ("Artificial Intelligence", "Python", "Cloud Computing", "MLOps"),
            "career_slugs": ("ai-ml-engineer", "generative-ai-engineer", "ai-automation-engineer"),
            "prerequisites": ("Azure development and AI solution implementation experience are recommended by the provider." ,),
            "price": None,
            "currency": None,
            "delivery_mode": "proctored exam",
            "validity": "See official Microsoft credential policy",
            "estimated_hours": 30,
        },
    )

    def list_current(self) -> list[CertificationRecord]:
        # A source-linked record is not presented as independently verified.
        # A future scheduled refresh can promote it after checking the official
        # page and recording a retrieved timestamp and result.
        now = datetime.now(timezone.utc)
        return [
            CertificationRecord(
                **item,
                exam_status="official_source_linked; verify current availability before purchase",
                source=str(item["official_url"]),
                retrieved_at=now,
                freshness="source_linked_not_live_verified",
                verified=False,
                verification_note="Official provider URL is supplied; GLIDE has not independently verified current availability in this request.",
            )
            for item in self._catalog
        ]
