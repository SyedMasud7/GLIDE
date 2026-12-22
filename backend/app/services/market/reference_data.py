"""Controlled, explicitly simulated market reference data for Pass 8."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from app.services.career.reference_data import REFERENCE_CAREERS, REFERENCE_SKILLS

REFERENCE_SOURCE = "GLIDE market reference catalog"
REFERENCE_SOURCE_TYPE = "reference"
REFERENCE_PERIOD_START = date(2026, 1, 1)


@dataclass(frozen=True)
class LocationSeed:
    key: str
    name: str
    region: str
    country_code: str
    aliases: tuple[str, ...]
    latitude: float | None = None
    longitude: float | None = None


@dataclass(frozen=True)
class MarketSignalSeed:
    signal_type: str
    location_key: str
    career_slug: str | None
    skill_name: str | None
    domain_slug: str | None
    numeric_value: float
    trend_direction: str
    confidence: float
    horizon: str | None = None
    rationale: str | None = None


REFERENCE_LOCATIONS = (
    LocationSeed("bengaluru", "Bengaluru", "Karnataka", "IN", ("bangalore", "bengaluru"), 12.9716, 77.5946),
    LocationSeed("mumbai", "Mumbai", "Maharashtra", "IN", ("mumbai", "bombay"), 19.0760, 72.8777),
    LocationSeed("delhi", "Delhi", "Delhi", "IN", ("delhi", "new delhi"), 28.6139, 77.2090),
    LocationSeed("hyderabad", "Hyderabad", "Telangana", "IN", ("hyderabad",), 17.3850, 78.4867),
    LocationSeed("chennai", "Chennai", "Tamil Nadu", "IN", ("chennai", "madras"), 13.0827, 80.2707),
    LocationSeed("pune", "Pune", "Maharashtra", "IN", ("pune",), 18.5204, 73.8567),
    LocationSeed("kolkata", "Kolkata", "West Bengal", "IN", ("kolkata", "calcutta"), 22.5726, 88.3639),
    LocationSeed("london", "London", "England", "GB", ("london",), 51.5072, -0.1276),
)

LOCATION_MULTIPLIERS = {
    "bengaluru": 1.10,
    "mumbai": 1.05,
    "delhi": 0.98,
    "hyderabad": 1.02,
    "chennai": 0.95,
    "pune": 0.96,
    "kolkata": 0.88,
    "london": 1.08,
}

CAREER_BASE_INDEX = {
    "ai-ml-engineer": (84, "up"),
    "machine-learning-engineer": (83, "up"),
    "data-scientist": (82, "up"),
    "generative-ai-engineer": (86, "up"),
    "ai-automation-engineer": (80, "up"),
    "nlp-engineer": (79, "up"),
    "computer-vision-engineer": (78, "up"),
    "ai-content-creator": (73, "up"),
    "data-analyst": (78, "up"),
    "software-developer": (82, "up"),
    "accountant": (69, "flat"),
    "financial-analyst": (76, "up"),
    "marketing-specialist": (68, "up"),
    "sales-operations-analyst": (67, "flat"),
    "hr-specialist": (64, "up"),
    "mechanical-engineer": (72, "flat"),
    "civil-engineer": (69, "up"),
    "electrical-engineer": (71, "up"),
    "ux-designer": (74, "up"),
    "graphic-designer": (62, "flat"),
    "registered-nurse": (80, "up"),
    "teacher": (66, "flat"),
    "research-assistant": (63, "up"),
    "operations-coordinator": (70, "up"),
    "project-manager": (73, "up"),
}

SKILL_CATEGORY_BASE_INDEX = {
    "Technology": 76,
    "Data & Analytics": 78,
    "Communication": 62,
    "Management": 70,
    "Accounting": 67,
    "Finance": 73,
    "Marketing": 70,
    "Sales": 67,
    "Human Resources": 64,
    "Engineering": 72,
    "Design": 71,
    "Research": 68,
    "Healthcare": 79,
    "Education": 65,
    "Operations": 72,
}

FUTURE_SKILL_SIGNALS = (
    (
        "Data Analysis",
        "technology-data",
        ("data-analyst", "research-assistant"),
        "12-24 months",
        0.72,
        "Growing signal in evidence-led decision work.",
    ),
    (
        "SQL",
        "technology-data",
        ("data-analyst", "software-developer"),
        "12-24 months",
        0.70,
        "Potential future relevance across data-enabled roles.",
    ),
    (
        "Financial Analysis",
        "finance-accounting",
        ("financial-analyst", "accountant"),
        "12-24 months",
        0.67,
        "Growing signal where planning and reporting workflows become more analytical.",
    ),
    (
        "Digital Marketing",
        "marketing-sales",
        ("marketing-specialist", "sales-operations-analyst"),
        "12-24 months",
        0.69,
        "Emerging signal for measurable customer and content workflows.",
    ),
    (
        "People Operations",
        "human-resources",
        ("hr-specialist",),
        "24-36 months",
        0.61,
        "Potential future relevance for structured workplace operations.",
    ),
    (
        "CAD",
        "engineering",
        ("mechanical-engineer", "civil-engineer"),
        "12-24 months",
        0.66,
        "Growing signal in design and engineering evidence workflows.",
    ),
    (
        "Project Management",
        "management",
        ("project-manager", "operations-coordinator"),
        "12-24 months",
        0.73,
        "Growing signal across cross-functional delivery work.",
    ),
    (
        "UX Design",
        "design",
        ("ux-designer",),
        "12-24 months",
        0.71,
        "Emerging signal for user-centered product work.",
    ),
    (
        "Healthcare Administration",
        "healthcare",
        ("registered-nurse",),
        "24-36 months",
        0.60,
        "Potential future relevance in coordinated care operations.",
    ),
    (
        "Curriculum Development",
        "education",
        ("teacher",),
        "24-36 months",
        0.58,
        "Potential future relevance for structured learning design.",
    ),
    (
        "Supply Chain",
        "operations",
        ("operations-coordinator",),
        "12-24 months",
        0.65,
        "Growing signal in operational planning workflows.",
    ),
    (
        "Research Methods",
        "research",
        ("research-assistant",),
        "12-24 months",
        0.64,
        "Growing signal for reproducible evidence work.",
    ),
    (
        "Technical Writing",
        "research",
        ("research-assistant", "software-developer"),
        "12-24 months",
        0.62,
        "Emerging signal for communicating technical evidence.",
    ),
)


def reference_signal_seeds() -> tuple[MarketSignalSeed, ...]:
    seeds: list[MarketSignalSeed] = []
    for location in REFERENCE_LOCATIONS:
        multiplier = LOCATION_MULTIPLIERS[location.key]
        for career in REFERENCE_CAREERS:
            base, trend = CAREER_BASE_INDEX.get(career.slug, (65, "flat"))
            # This is an abstract index, intentionally not a vacancy count or live statistic.
            value = round(min(99.0, max(1.0, base * multiplier)), 2)
            seeds.append(
                MarketSignalSeed(
                    "role_demand",
                    location.key,
                    career.slug,
                    None,
                    career.domain_slug,
                    value,
                    trend,
                    0.62,
                    rationale="Controlled reference index for development and testing; not live labour-market data.",
                )
            )
        for skill in REFERENCE_SKILLS:
            base = SKILL_CATEGORY_BASE_INDEX.get(skill.category, 64)
            trend = "up" if base >= 70 else "flat"
            value = round(min(99.0, max(1.0, base * multiplier)), 2)
            seeds.append(
                MarketSignalSeed(
                    "skill_demand",
                    location.key,
                    None,
                    skill.name,
                    None,
                    value,
                    trend,
                    0.58,
                    rationale="Controlled reference index for development and testing; not live labour-market data.",
                )
            )
        for skill_name, domain_slug, career_slugs, horizon, confidence, rationale in FUTURE_SKILL_SIGNALS:
            base = 72 + (len(skill_name) % 7)
            value = round(min(99.0, base * multiplier), 2)
            seeds.append(
                MarketSignalSeed(
                    "future_skill",
                    location.key,
                    career_slugs[0],
                    skill_name,
                    domain_slug,
                    value,
                    "up",
                    confidence,
                    horizon=horizon,
                    rationale=rationale,
                )
            )
    return tuple(seeds)
