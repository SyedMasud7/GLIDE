"""Published hiring activity in India, linked to GLIDE's careers.

Source: the monthly Naukri JobSpeak reports of Info Edge (India) Ltd. The index follows
job posts and recruiter searches on Naukri.com (July 2008 = 1,000). Only the figures
GLIDE shows are kept here. Read on ``REVIEWED_ON``.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

SOURCE_NAME = "Naukri JobSpeak, October-November 2026"
SOURCE_URL = "https://www.infoedge.in/pdfs/News_Events_pdfs/Naukri-Jobspeak-November-2026.pdf"
REVIEWED_ON = date(2026, 12, 22)
COMPARISON = "October-November 2026 compared with October-November 2025"
SOURCE_NOTE = (
    "Hiring activity on Naukri.com, not a count of all jobs. City figures cover all kinds of work in "
    "the city; category figures cover India. GLIDE links each career to the closest category."
)
MONTHS = (
    "2025-12",
    "2026-01",
    "2026-02",
    "2026-03",
    "2026-04",
    "2026-05",
    "2026-06",
    "2026-07",
    "2026-08",
    "2026-09",
    "2026-10",
    "2026-11",
)


@dataclass(frozen=True)
class CityHiring:
    name: str
    change_percent: float
    index: tuple[int, ...]
    # The same months a year earlier, December to September.
    previous_index: tuple[int, ...]
    # Published together because Diwali moved between them: last year, this year.
    october_november: tuple[int, int]

    @property
    def series(self) -> list[tuple[str, int]]:
        return list(zip(MONTHS, self.index, strict=True))


@dataclass(frozen=True)
class HiringCategory:
    name: str
    change_percent: float
    careers: tuple[str, ...]


INDIA_CHANGE_PERCENT = 2.0
_EARLIER = {
    "Bengaluru": ((2674, 2528, 3067, 2781, 3037, 2904, 3016, 3234, 2790, 3139), (2889, 2960)),
    "Mumbai": ((2125, 2071, 2259, 2010, 2312, 2161, 2189, 2341, 2011, 2282), (2029, 1978)),
    "Delhi": ((2768, 2689, 2890, 2586, 2934, 2922, 2888, 3130, 2683, 3092), (2699, 2609)),
    "Hyderabad": ((3189, 3022, 3730, 3420, 3698, 3634, 3743, 4016, 3401, 3889), (3698, 3902)),
    "Chennai": ((1999, 1885, 2331, 2124, 2195, 2198, 2216, 2428, 2064, 2330), (2218, 2224)),
    "Pune": ((3578, 3408, 4004, 3640, 4120, 3928, 4021, 4335, 3684, 4161), (3825, 3801)),
    "Kolkata": ((3366, 3189, 3597, 3231, 3720, 3644, 3493, 3587, 3081, 3446), (3311, 3013)),
}
_CITIES = {
    "Bengaluru": (2, (3083, 2645, 3427, 3033, 3237, 2965, 3224, 3507, 3192, 3267, 2977, 2943)),
    "Mumbai": (-3, (2282, 1999, 2402, 2087, 2249, 2040, 2191, 2307, 2157, 2140, 2043, 1912)),
    "Delhi": (-3, (2994, 2664, 3163, 2805, 3009, 2862, 2913, 3081, 2952, 2896, 2712, 2505)),
    "Hyderabad": (6, (3946, 3311, 4372, 3758, 4126, 3854, 4155, 4645, 4181, 4237, 3891, 3912)),
    "Chennai": (0.3, (2354, 1968, 2550, 2353, 2329, 2194, 2444, 2693, 2477, 2459, 2244, 2204)),
    "Pune": (-1, (4150, 3654, 4513, 4039, 4305, 3879, 4189, 4530, 4207, 4167, 3950, 3652)),
    "Kolkata": (-9, (3816, 3216, 4039, 3444, 3745, 3448, 3927, 4191, 3769, 3575, 2853, 3173)),
}
CITIES = {
    name: CityHiring(name, float(change), index, *_EARLIER[name]) for name, (change, index) in _CITIES.items()
}

# The report gives artificial intelligence and machine learning roles their own figure.
_CATEGORIES = {
    "AI and machine learning roles": (
        20,
        "ai-ml-engineer machine-learning-engineer deep-learning-engineer data-scientist generative-ai-engineer"
        " nlp-engineer computer-vision-engineer ai-automation-engineer",
    ),
    "IT software and services": (
        -5,
        "software-developer backend-developer full-stack-developer cloud-engineer devops-engineer"
        " mobile-app-developer software-test-engineer cybersecurity-analyst business-analyst product-manager"
        " ux-designer",
    ),
    "Research and analytics firms": (-10, "data-analyst market-research-analyst economist"),
    "IT hardware and networking": (-16, "network-engineer"),
    "Semiconductors and electronics": (-2, "vlsi-engineer embedded-systems-engineer"),
    "Construction and engineering": (
        2,
        "civil-engineer structural-engineer civil-design-engineer site-engineer quantity-surveyor"
        " geotechnical-engineer transportation-engineer",
    ),
    "Auto and auto parts": (16, "automotive-engineer mechanical-design-engineer"),
    "Industrial products and heavy machinery": (
        12,
        "mechanical-engineer manufacturing-engineer industrial-engineer quality-engineer",
    ),
    "Office equipment and automation": (12, "robotics-engineer"),
    "Electricals and switchgear": (3, "electrical-engineer"),
    "Oil, gas, power and energy": (-6, "power-systems-engineer renewable-energy-engineer"),
    "Aviation and aerospace": (-11, "aerospace-engineer aeronautical-design-engineer"),
    "Chemicals and plastics": (2, "chemical-engineer chemist"),
    "Water treatment and waste": (4, "environmental-engineer environmental-consultant"),
    "Medical devices": (-6, "biomedical-engineer"),
    "Accounting and finance": (-4, "accountant auditor tax-consultant cost-accountant"),
    "Banking and financial services": (4, "financial-analyst investment-analyst banking-associate"),
    "Advertising, PR and events": (
        -18,
        "marketing-specialist brand-manager public-relations-specialist event-manager",
    ),
    "Retail": (3, "sales-operations-analyst business-development-executive"),
    "Recruitment firms": (53, "hr-specialist talent-acquisition-specialist"),
    "Education and training": (
        -27,
        "teacher lecturer instructional-designer learning-and-development-specialist",
    ),
    "Management consulting": (0, "management-consultant project-manager"),
    "Transport and logistics": (4, "supply-chain-analyst procurement-specialist operations-coordinator"),
    "Architecture and interiors": (-16, "architect interior-designer"),
    "Textiles and garments": (-7, "fashion-designer"),
    "Media and entertainment": (
        -11,
        "graphic-designer animator video-editor journalist ai-content-creator",
    ),
    "Publishing": (-15, "content-writer"),
    "Hospitals and healthcare": (
        -1,
        "registered-nurse physiotherapist medical-laboratory-technologist dietitian hospital-administrator"
        " counselling-psychologist public-health-specialist",
    ),
    "Pharma, biotech and clinical research": (
        -7,
        "pharmacist clinical-research-associate biotechnologist microbiologist research-assistant",
    ),
    "NGOs and social services": (-5, "social-worker"),
    "Government and defence": (7, "policy-analyst"),
    "Legal": (-25, "legal-associate compliance-officer"),
    "Hotels, airlines and travel": (-15, "hotel-operations-executive travel-consultant"),
    "Agriculture and dairy": (-16, "agronomist"),
    "Food processing": (-1.1, "food-technologist"),
}
CATEGORIES = tuple(
    HiringCategory(name, float(change), tuple(careers.split()))
    for name, (change, careers) in _CATEGORIES.items()
)
_BY_CAREER = {slug: category for category in CATEGORIES for slug in category.careers}


def category_for(career_slug: str) -> HiringCategory | None:
    return _BY_CAREER.get(career_slug)


def city_hiring(location_name: str | None) -> CityHiring | None:
    return CITIES.get(location_name or "")
