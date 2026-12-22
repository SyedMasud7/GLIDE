"""Suggested target roles for common college programmes.

These are starting points an institution can change. They say nothing about where
its students actually find work.
"""

from __future__ import annotations

# The first matching rule wins, so specific names come before general ones.
_RULES: tuple[tuple[tuple[str, ...], tuple[str, ...]], ...] = (
    (("computer science", "ai"), ("ai-ml-engineer", "machine-learning-engineer")),
    (
        ("data science",),
        ("data-scientist", "machine-learning-engineer", "ai-ml-engineer"),
    ),
    (("machine learning",), ("machine-learning-engineer", "deep-learning-engineer")),
    (("artificial intelligence",), ("ai-ml-engineer", "machine-learning-engineer")),
    (("information science",), ("data-analyst", "software-developer", "cloud-engineer")),
    (("information technology",), ("data-analyst", "software-developer", "cloud-engineer")),
    (("computer science",), ("software-developer", "backend-developer", "full-stack-developer")),
    (("electronics", "communication"), ("embedded-systems-engineer", "vlsi-engineer")),
    (("electrical",), ("electrical-engineer", "power-systems-engineer")),
    (("aeronautical",), ("aerospace-engineer", "aeronautical-design-engineer")),
    (("aerospace",), ("aerospace-engineer", "aeronautical-design-engineer")),
    (("mechanical",), ("mechanical-design-engineer", "manufacturing-engineer")),
    (("civil",), ("structural-engineer", "civil-design-engineer")),
    (("chemical",), ("chemical-engineer", "quality-engineer")),
    (("automobile",), ("automotive-engineer", "mechanical-design-engineer")),
    (("automotive",), ("automotive-engineer", "mechanical-design-engineer")),
    (("robotics",), ("robotics-engineer", "embedded-systems-engineer")),
    (("mechatronics",), ("robotics-engineer", "embedded-systems-engineer")),
    (("biomedical",), ("biomedical-engineer", "clinical-research-associate")),
    (("biotechnology",), ("biotechnologist", "microbiologist")),
    (("industrial",), ("industrial-engineer", "quality-engineer")),
    (("environmental",), ("environmental-engineer", "environmental-consultant")),
    (("computer applications",), ("software-developer", "full-stack-developer")),
    (("bca",), ("software-developer", "full-stack-developer")),
    (("mca",), ("software-developer", "full-stack-developer")),
    (("mba", "finance"), ("financial-analyst", "investment-analyst")),
    (("mba", "marketing"), ("marketing-specialist", "brand-manager")),
    (("mba", "human"), ("hr-specialist", "talent-acquisition-specialist")),
    (("hospital",), ("hospital-administrator",)),
    (("hotel",), ("hotel-operations-executive", "event-manager")),
    (("hospitality",), ("hotel-operations-executive", "event-manager")),
    (("tourism",), ("travel-consultant", "event-manager")),
    (("mba",), ("business-analyst", "management-consultant", "project-manager")),
    (("business administration",), ("business-analyst", "management-consultant", "project-manager")),
    (("bba",), ("business-analyst", "business-development-executive")),
    (("b.com",), ("accountant", "auditor", "tax-consultant")),
    (("commerce",), ("accountant", "auditor", "tax-consultant")),
    (("law",), ("legal-associate", "compliance-officer")),
    (("pharmacy",), ("pharmacist", "clinical-research-associate")),
    (("nursing",), ("registered-nurse",)),
    (("physiotherapy",), ("physiotherapist",)),
    (("architecture",), ("architect", "interior-designer")),
    (("fashion",), ("fashion-designer",)),
    (("design",), ("graphic-designer", "ux-designer")),
    (("journalism",), ("journalist", "public-relations-specialist")),
    (("mass communication",), ("journalist", "public-relations-specialist")),
    (("agriculture",), ("agronomist", "food-technologist")),
    (("food",), ("food-technologist", "dietitian")),
    (("social work",), ("social-worker", "counselling-psychologist")),
    (("psychology",), ("counselling-psychologist", "hr-specialist")),
    (("economics",), ("economist", "financial-analyst")),
    (("education",), ("teacher", "instructional-designer")),
    (("microbiology",), ("microbiologist", "medical-laboratory-technologist")),
    (("chemistry",), ("chemist", "quality-engineer")),
    (("statistics",), ("data-analyst", "data-scientist")),
    (("mathematics",), ("data-analyst", "data-scientist")),
)


def suggested_career_slugs(programme_name: str) -> tuple[str, ...]:
    words = programme_name.casefold().replace("(", " ").replace(")", " ").replace("&", " ").split()
    text = f" {' '.join(words)} "
    for phrases, slugs in _RULES:
        if all(f" {phrase} " in text for phrase in phrases):
            return slugs
    return ()
