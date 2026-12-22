"""How relevant a person's work is to a career, and for how long they did it."""

from __future__ import annotations

import re
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.career import Career, CareerSkillRequirement
from app.models.individual import Experience
from app.services.career.career_name_resolver import CAREER_NAME_ALIASES
from app.services.nlp.experience_extractor import months_in_range
from app.services.nlp.normalizer import normalized_key, skill_key
from app.services.nlp.pipeline import EXTRACTED_RECORD_NOTE
from app.services.nlp.skill_extractor import extract_skills

# Months of fully relevant work that earn full credit.
FULL_CREDIT_MONTHS = {"entry": 12, "mid": 36, "senior": 60}
DEFAULT_FULL_CREDIT_MONTHS = 36
# Credit without any relevant work.
ENTRY_BASE_SCORE = 0.25
BASE_SCORE = 0.10
# Work without dates counts as half of the time needed, however many entries there are.
UNKNOWN_LENGTH_SCORE = 0.5
SAME_OCCUPATION_SCORE = 0.5
# Needed in almost every job, so they do not show that two jobs are related.
GENERAL_SKILLS = frozenset(skill_key(name) for name in ("Communication", "Problem Solving"))

_SENIORITY_RE = re.compile(
    r"\b(?:senior|sr|junior|jr|lead|principal|staff|associate|trainee|intern(?:ship)?|graduate)\b\.?",
    re.IGNORECASE,
)
# Final words shared by unrelated occupations.
_GENERIC_ROLES = {
    "analyst",
    "assistant",
    "coordinator",
    "designer",
    "developer",
    "engineer",
    "manager",
    "specialist",
}


@dataclass(frozen=True)
class JobEvidence:
    title_words: frozenset[str]
    career_id: UUID | None
    skills: frozenset[str]
    # ``None`` when the length is not known.
    months: int | None


def _words(value: str) -> list[str]:
    return re.findall(r"[a-z0-9+#]+", value.casefold())


def _career_skills(career: Career) -> frozenset[str]:
    return (
        frozenset(skill_key(item.skill.name) for item in career.skill_requirements if item.skill)
        - GENERAL_SKILLS
    )


def _match_career(title: str, careers: Iterable[Career]) -> Career | None:
    """Find the catalogue career named by a job title, ignoring seniority."""

    cleaned = " ".join(_SENIORITY_RE.sub(" ", title).split()).strip(" -,/")
    slug = CAREER_NAME_ALIASES.get(cleaned.casefold())
    words = set(_words(cleaned))
    named = [
        career for career in careers if career.slug == slug or (words and set(_words(career.name)) <= words)
    ]
    # The longest name is the most specific one.
    return max(named, key=lambda career: (career.slug == slug, len(career.name)), default=None)


def _months(job: Experience, today: date) -> int | None:
    if job.start_date is None:
        return None
    end = today if job.is_current else job.end_date
    if end is None:
        return None
    end = min(end, today)
    return max(0, (end.year - job.start_date.year) * 12 + end.month - job.start_date.month + 1)


def load_jobs(
    db: Session, experience: Iterable[Experience], analysed: Iterable[dict], today: date
) -> tuple[JobEvidence, ...]:
    """Combine profile jobs with the dates and duties read from the latest resume."""

    entries = list(experience)
    if not entries:
        return ()
    careers = db.scalars(
        select(Career).options(
            selectinload(Career.skill_requirements).selectinload(CareerSkillRequirement.skill)
        )
    ).all()
    from_resume = {
        (normalized_key(item.get("title") or ""), normalized_key(item.get("organisation") or "")): item
        for item in analysed
    }
    jobs = []
    for entry in entries:
        months, duties = _months(entry, today), entry.description or ""
        if entry.description == EXTRACTED_RECORD_NOTE:
            found = from_resume.get((normalized_key(entry.title), normalized_key(entry.company_name)), {})
            duties = "\n".join(found.get("responsibilities") or [])
            months = months_in_range(found.get("date_range") or "", today) if months is None else months
        career = _match_career(entry.title, careers)
        skills = {skill_key(item.canonical) for item in extract_skills(f"{entry.title}\n{duties}")}
        if career is not None:
            skills |= _career_skills(career)
        jobs.append(
            JobEvidence(
                title_words=frozenset(_words(entry.title)),
                career_id=career.id if career else None,
                skills=frozenset(skills),
                months=months,
            )
        )
    return tuple(jobs)


def _relevance(job: JobEvidence, career: Career) -> float:
    if job.career_id == career.id:
        return 1.0
    needed = _career_skills(career)
    shared = len(needed & job.skills) / len(needed) if needed else 0.0
    occupation = _words(career.name)[-1]
    if occupation not in _GENERIC_ROLES and occupation in job.title_words:
        return max(shared, SAME_OCCUPATION_SCORE)
    return shared


def experience_score(jobs: Iterable[JobEvidence], career: Career) -> float:
    """Score from 0 to 1.

    Unrelated work never scores below no work at all, and partly related work never
    earns more than its relevance, however long it lasted.
    """

    level = career.typical_experience_level or ""
    base = ENTRY_BASE_SCORE if level == "entry" else BASE_SCORE
    needed_months = FULL_CREDIT_MONTHS.get(level, DEFAULT_FULL_CREDIT_MONTHS)
    best = dated = undated = 0.0
    for job in jobs:
        relevance = _relevance(job, career)
        best = max(best, relevance)
        if job.months is None:
            undated = max(undated, relevance * UNKNOWN_LENGTH_SCORE)
        else:
            dated += relevance * job.months / needed_months
    return base + (1 - base) * min(best, dated + undated)
