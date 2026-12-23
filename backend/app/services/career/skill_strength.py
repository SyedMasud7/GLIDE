"""How strong each recorded skill looks, from the person's own level and their evidence.

The level the person chose sets the starting value. Evidence can move a skill at most
halfway to the next level, so it never replaces the person's own judgement. This is a
display value: match and readiness scores keep using the chosen level.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from app.services.career.engine import LEVEL_SCORES, ProfileEvidence
from app.services.nlp.normalizer import SKILL_ALIASES, matching_text, normalized_key, skill_key

# The levels a person can choose, weakest first.
CHOICE_LEVELS = ("beginner", "intermediate", "advanced", "expert")
MAX_STEP_SHARE = 0.5
# Work that shows the skill counts most; a word in a resume counts least.
PROJECT_SHARE, MAX_PROJECTS = 0.25, 2
MENTION_SHARE, MAX_MENTIONS = 0.06, 5
EXPERIENCE_SHARE = 0.1
CERTIFICATE_SHARE = 0.1


@dataclass(frozen=True)
class SkillStrength:
    skill: str
    level: str | None
    percent: float | None
    evidence: list[str]


def _mentions(text: str, phrases: set[str]) -> int:
    """Count whole-word mentions; the longest phrase wins, so none is counted twice."""

    options = "|".join(re.escape(phrase) for phrase in sorted(phrases, key=len, reverse=True) if phrase)
    if not options or not text:
        return 0
    return len(re.findall(rf"(?<![a-z0-9+#])(?:{options})(?![a-z0-9+#])", matching_text(text)))


def _phrases(name: str, found_as: str | None) -> set[str]:
    key = skill_key(name)
    aliases = {alias for alias, canonical in SKILL_ALIASES.items() if canonical == key}
    return {matching_text(value).strip() for value in {name, found_as or "", *aliases}} - {""}


def _step(level: str) -> float:
    """Distance from this level to the next one a person can choose."""

    base = LEVEL_SCORES[level]
    higher = [LEVEL_SCORES[item] for item in CHOICE_LEVELS if LEVEL_SCORES[item] > base]
    return min(higher, default=base) - base


def skill_strengths(evidence: ProfileEvidence) -> list[SkillStrength]:
    """Strength of every skill on the profile, strongest first."""

    projects = [item for item in evidence.profile.portfolio_projects if item.is_public]
    results = []
    for association in evidence.profile.skills:
        if association.skill is None:
            continue
        name = association.skill.name
        phrases = _phrases(name, association.evidence)
        used_in = sum(
            any(skill_key(skill) == skill_key(name) for skill in item.skills or [])
            or _mentions(f"{item.title} {item.description or ''}", phrases) > 0
            for item in projects
        )
        mentions = _mentions(evidence.resume_text, phrases)
        at_work = _mentions(evidence.experience_text, phrases) > 0
        certified = _mentions(evidence.certification_text, phrases) > 0
        notes = []
        if used_in:
            notes.append(f"{used_in} project{'s' if used_in > 1 else ''}")
        if mentions:
            notes.append(f"{mentions} resume mention{'s' if mentions > 1 else ''}")
        if at_work:
            notes.append("Work experience")
        if certified:
            notes.append("Certificate")
        share = min(
            1.0,
            PROJECT_SHARE * min(used_in, MAX_PROJECTS)
            + MENTION_SHARE * min(mentions, MAX_MENTIONS)
            + EXPERIENCE_SHARE * at_work
            + CERTIFICATE_SHARE * certified,
        )
        level = normalized_key(association.proficiency_level or "")
        percent = None
        if level in LEVEL_SCORES:
            percent = round(100 * (LEVEL_SCORES[level] + _step(level) * MAX_STEP_SHARE * share), 1)
        results.append(SkillStrength(name, association.proficiency_level, percent, notes))
    return sorted(results, key=lambda item: (-(item.percent or 0), item.skill))
