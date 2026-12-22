"""Centralized career-name → career-record resolver.

All backend code that needs to map a user-supplied string to a canonical
Career row must call ``resolve_career_by_name`` from this module.  Never
duplicate the lookup logic inline.
"""

from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.career import Career, CareerSkillRequirement

# ---------------------------------------------------------------------------
# Known legacy / abbreviated names that do not match a canonical career name
# exactly.  Keys are the lowercased / stripped input; values are the canonical
# career slug stored in the ``careers`` table.
# ---------------------------------------------------------------------------
CAREER_NAME_ALIASES: dict[str, str] = {
    "ai/ml": "ai-ml-engineer",
    "ai / ml": "ai-ml-engineer",
    "ai ml": "ai-ml-engineer",
    "ml": "machine-learning-engineer",
    "ml engineer": "machine-learning-engineer",
    "machine learning": "machine-learning-engineer",
    "machine learning engineer": "machine-learning-engineer",
    "data science": "data-scientist",
    "data sciences": "data-scientist",
    "software engineer": "software-developer",
    "software engineering": "software-developer",
    "software dev": "software-developer",
    "swe": "software-developer",
    "ux": "ux-designer",
    "ui/ux": "ux-designer",
    "ui ux": "ux-designer",
    "ux/ui": "ux-designer",
    "user experience": "ux-designer",
    "project management": "project-manager",
    "product management": "product-manager",
    "hr": "hr-specialist",
    "human resources": "hr-specialist",
    "nlp": "nlp-engineer",
    "natural language processing": "nlp-engineer",
    "devops": "devops-engineer",
    "dev ops": "devops-engineer",
    "cyber security": "cybersecurity-analyst",
    "cybersecurity": "cybersecurity-analyst",
    "information security": "cybersecurity-analyst",
    "infosec": "cybersecurity-analyst",
    "ai engineer": "ai-ml-engineer",
    "backend engineer": "backend-developer",
    "full stack developer": "full-stack-developer",
    "fullstack developer": "full-stack-developer",
    "full stack engineer": "full-stack-developer",
    "embedded engineer": "embedded-systems-engineer",
    "vlsi design engineer": "vlsi-engineer",
    "aeronautical engineer": "aerospace-engineer",
}


def _slugify(value: str) -> str:
    """Return a lowercase hyphen-separated slug for *value*."""
    import re

    return re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")


def resolve_career_by_name(db: Session, name: str) -> Career | None:
    """Resolve a user-supplied career name string to a canonical Career row.

    Tries in order:

    1. Known alias lookup (handles abbreviations like ``"AI/ML"``).
    2. Exact case-insensitive name match.
    3. Exact slug match (``_slugify(name)``).
    4. Prefix match: a canonical career whose name starts with the input
       followed by a space, slash, or hyphen
       (e.g. ``"AI/ML"`` → ``"AI/ML Engineer"``).
    5. Reverse-prefix: a canonical career whose name is a prefix of the
       input (handles over-specified inputs like ``"AI/ML Engineer Specialist"``).

    Returns ``None`` only when no match is found through any strategy —
    never invents a new career record.
    """
    stripped = name.strip()
    name_lower = stripped.casefold()
    name_slug = _slugify(stripped)

    opts = (
        selectinload(Career.domain),
        selectinload(Career.skill_requirements).selectinload(CareerSkillRequirement.skill),
    )

    # 1. Known alias
    alias_slug = CAREER_NAME_ALIASES.get(name_lower)
    if alias_slug:
        career = db.scalar(select(Career).options(*opts).where(Career.slug == alias_slug))
        if career is not None:
            return career

    # 2. Exact case-insensitive name match
    career = db.scalar(select(Career).options(*opts).where(func.lower(Career.name) == name_lower))
    if career is not None:
        return career

    # 3. Exact slug match
    if name_slug:
        career = db.scalar(select(Career).options(*opts).where(Career.slug == name_slug))
        if career is not None:
            return career

    # 4. Prefix: canonical name starts with input followed by a separator
    #    (e.g. input "AI/ML" → canonical "AI/ML Engineer")
    career = db.scalar(
        select(Career)
        .options(*opts)
        .where(
            func.lower(Career.name).like(name_lower + " %") | func.lower(Career.name).like(name_lower + "/-%")
        )
        .order_by(Career.name)
        .limit(1)
    )
    if career is not None:
        return career

    # 5. Reverse-prefix: canonical name is a proper prefix of input.
    #    Only attempt when input is long enough to avoid false positives.
    if len(name_lower) >= 8:
        candidates = db.scalars(select(Career).options(*opts)).all()
        for c in sorted(candidates, key=lambda x: -len(x.name)):
            if name_lower.startswith(c.name.casefold()):
                return c

    return None
