"""Cohort analysis for one institution.

Every screen reads the result of :func:`analyse`, so the same figure appears
everywhere. Skill results come from one source at a time: the institution's own
group totals when it has uploaded any, otherwise a repeatable demonstration. The
two are never combined.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field
from hashlib import sha256
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.career import Career, CareerSkillRequirement
from app.models.institution import Institution, InstitutionCohort, InstitutionProgramme
from app.services.career.engine import LEVEL_SCORES
from app.services.institution.emerging_skills import EMERGING_THEMES
from app.services.learning.course_catalog import Course, courses_for
from app.services.nlp.normalizer import normalized_key
from app.services.market.hiring_service import (
    SkillHiring,
    career_hiring,
    city_summary,
    load_careers_with_skills,
    skill_hiring,
)
from app.services.organisation.service import OrganisationContext, gap_severity

RECORDED = "recorded"
DEMONSTRATION = "demonstration"
PROGRESS_MEASURES = ("project", "certification", "learning")
SEVERITY_ORDER = {"Critical": 0, "High": 1, "Moderate": 2, "Healthy": 3}
MAX_PRIORITIES = 6


@dataclass(frozen=True)
class SkillResult:
    """How one cohort is doing in one skill, out of 100."""

    level: float
    evidence_percent: float


@dataclass
class WeightedMean:
    total: float = 0.0
    weight: float = 0.0

    def add(self, value: float | None, weight: float) -> None:
        if value is not None and weight > 0:
            self.total += value * weight
            self.weight += weight

    @property
    def value(self) -> float | None:
        return round(self.total / self.weight, 1) if self.weight else None


@dataclass
class CohortView:
    programme: InstitutionProgramme
    cohort: InstitutionCohort
    results: dict[UUID, SkillResult]
    progress: dict[str, float]
    readiness: float | None


@dataclass
class _SkillTotals:
    requirement: CareerSkillRequirement
    level: WeightedMean = field(default_factory=WeightedMean)
    evidence: WeightedMean = field(default_factory=WeightedMean)
    required: WeightedMean = field(default_factory=WeightedMean)
    students: int = 0
    programmes: list[str] = field(default_factory=list)


def _fraction(*parts: object) -> float:
    return sha256(":".join(map(str, parts)).encode()).digest()[0] / 255


def _required_level(requirement: CareerSkillRequirement) -> float:
    level = LEVEL_SCORES.get(normalized_key(requirement.target_level or "proficient"), 0.75)
    return level * 100


def _requirement_weight(requirement: CareerSkillRequirement) -> float:
    return 2.0 if requirement.requirement_type == "required" else 1.0


def _requirements(programme: InstitutionProgramme) -> dict[UUID, CareerSkillRequirement]:
    """The skills a programme's target roles need, at the highest level any of them asks for."""

    found: dict[UUID, CareerSkillRequirement] = {}
    for career in programme.careers:
        for requirement in career.skill_requirements:
            known = found.get(requirement.skill_id)
            if known is None or _required_level(requirement) > _required_level(known):
                found[requirement.skill_id] = requirement
    return found


def _demonstration_skill(programme: InstitutionProgramme, year: int, skill: str) -> SkillResult:
    # Shorter programmes start and end at the same stage as a four-year one.
    stage = 4 * year / programme.duration_years
    strength = _fraction("strength", programme.code, skill)
    variation = _fraction("variation", programme.code, skill, year)
    level = 14 + 12 * (stage - 1) + 26 * strength + 6 * variation
    evidence = level * (0.75 + 0.3 * _fraction("evidence", programme.code, skill, year))
    return SkillResult(round(level, 1), round(min(100.0, evidence), 1))


def _demonstration_progress(programme: InstitutionProgramme, year: int, measure: str) -> float:
    start, growth = {"project": (8, 21), "certification": (2, 9), "learning": (22, 8)}[measure]
    stage = 4 * year / programme.duration_years
    return round(start + growth * (stage - 1) + 10 * _fraction(measure, programme.code, year), 1)


def _role_readiness(career: Career, results: dict[UUID, SkillResult]) -> float | None:
    """Share of a role's required levels reached. Skills without a result are left out."""

    readiness = WeightedMean()
    for requirement in career.skill_requirements:
        result = results.get(requirement.skill_id)
        if result is not None:
            reached = min(1.0, result.level / _required_level(requirement))
            readiness.add(reached * 100, _requirement_weight(requirement))
    return readiness.value


def _mean(values: Iterable[float | None]) -> float | None:
    mean = WeightedMean()
    for value in values:
        mean.add(value, 1)
    return mean.value


def has_records(institution: Institution) -> bool:
    return any(
        record.measure == "skill"
        for programme in institution.programmes
        for cohort in programme.cohorts
        for record in cohort.records
    )


def _view(programme: InstitutionProgramme, cohort: InstitutionCohort, recorded: bool) -> CohortView:
    results: dict[UUID, SkillResult] = {}
    progress: dict[str, float] = {}
    if recorded:
        for record in cohort.records:
            share = round(record.students_meeting / record.students_assessed * 100, 1)
            if record.measure != "skill":
                progress[record.measure] = share
            elif record.skill_id is not None and record.average_level is not None:
                results[record.skill_id] = SkillResult(record.average_level, share)
    else:
        for skill_id, requirement in _requirements(programme).items():
            results[skill_id] = _demonstration_skill(programme, cohort.year, requirement.skill.name)
        progress = {
            measure: _demonstration_progress(programme, cohort.year, measure) for measure in PROGRESS_MEASURES
        }
    readiness = _mean(_role_readiness(career, results) for career in programme.careers)
    return CohortView(programme, cohort, results, progress, readiness)


def _readiness(views: Iterable[CohortView]) -> float | None:
    mean = WeightedMean()
    for view in views:
        mean.add(view.readiness, view.cohort.student_count)
    return mean.value


def _students(views: Iterable[CohortView]) -> int:
    return sum(view.cohort.student_count for view in views)


def _skill_rows(views: list[CohortView], hiring: dict[UUID, SkillHiring]) -> list[dict]:
    totals: dict[UUID, _SkillTotals] = {}
    for view in views:
        students = view.cohort.student_count
        for skill_id, requirement in _requirements(view.programme).items():
            item = totals.setdefault(skill_id, _SkillTotals(requirement))
            if view.programme.code not in item.programmes:
                item.programmes.append(view.programme.code)
            result = view.results.get(skill_id)
            if result is None:
                continue
            item.students += students
            item.level.add(result.level, students)
            item.evidence.add(result.evidence_percent, students)
            item.required.add(_required_level(requirement), students)
    rows = []
    for skill_id, item in totals.items():
        level, required = item.level.value, item.required.value
        gap = round(max(0.0, required - level), 1) if level is not None and required is not None else None
        rows.append(
            {
                "skill_id": skill_id,
                "skill": item.requirement.skill.name,
                "category": item.requirement.skill.category,
                "programmes": item.programmes,
                "students": item.students,
                "evidence_percent": item.evidence.value,
                "average_level": level,
                "required_level": required,
                "gap": gap,
                "severity": gap_severity(gap)[0] if gap is not None else None,
                "hiring_change_percent": hiring[skill_id].change_percent if skill_id in hiring else None,
                "career_count": hiring[skill_id].career_count if skill_id in hiring else 0,
            }
        )
    return sorted(
        rows,
        key=lambda row: (
            SEVERITY_ORDER.get(row["severity"], len(SEVERITY_ORDER)),
            -(row["gap"] or 0),
            row["skill"],
        ),
    )


def _category_rows(skills: list[dict]) -> list[dict]:
    categories: dict[str, list[dict]] = {}
    for row in skills:
        if row["average_level"] is not None:
            categories.setdefault(row["category"], []).append(row)
    return [
        {
            "category": category,
            "average_level": _mean(row["average_level"] for row in rows),
            "required_level": _mean(row["required_level"] for row in rows),
            "skill_count": len(rows),
        }
        for category, rows in sorted(categories.items())
    ]


def _role_rows(views: list[CohortView]) -> list[dict]:
    careers = {career.id: career for view in views for career in view.programme.careers}
    rows = []
    for career in careers.values():
        involved = [view for view in views if career in view.programme.careers]
        readiness = WeightedMean()
        levels: dict[UUID, WeightedMean] = {}
        for view in involved:
            students = view.cohort.student_count
            readiness.add(_role_readiness(career, view.results), students)
            for skill_id, result in view.results.items():
                levels.setdefault(skill_id, WeightedMean()).add(result.level, students)
        rows.append(
            {
                "career_id": career.id,
                "career": career.name,
                "domain": career.domain.name,
                "programmes": list(dict.fromkeys(view.programme.code for view in involved)),
                "students": _students(involved),
                "readiness_percent": readiness.value,
                "hiring": career_hiring(career),
                "skills": [
                    {
                        "skill": requirement.skill.name,
                        "required": requirement.requirement_type == "required",
                        "required_level": _required_level(requirement),
                        "average_level": levels.get(requirement.skill_id, WeightedMean()).value,
                    }
                    for requirement in sorted(
                        career.skill_requirements, key=lambda item: (item.priority or 99, item.skill.name)
                    )
                ],
            }
        )
    return sorted(rows, key=lambda row: row["career"])


def _priority_rows(skills: list[dict]) -> list[dict]:
    """The largest gaps, counting how many students each one affects."""

    open_gaps = [row for row in skills if row["gap"] is not None and row["severity"] != "Healthy"]
    ranked = sorted(open_gaps, key=lambda row: (-row["gap"] * row["students"], row["skill"]))
    rows = []
    for row in ranked[:MAX_PRIORITIES]:
        courses: list[Course] = courses_for(row["skill"])
        rows.append({**row, "courses": courses})
    return rows


def _theme_rows(skills: list[dict]) -> list[dict]:
    by_name = {row["skill"]: row for row in skills}
    rows = []
    for theme in EMERGING_THEMES:
        covered = [by_name[name] for name in theme.skills if name in by_name]
        rows.append(
            {
                "name": theme.name,
                "rationale": theme.rationale,
                "skills": [
                    {
                        "skill": name,
                        "in_programmes": name in by_name,
                        "average_level": by_name[name]["average_level"] if name in by_name else None,
                    }
                    for name in theme.skills
                ],
                "programmes": list(dict.fromkeys(code for row in covered for code in row["programmes"])),
            }
        )
    return sorted(rows, key=lambda row: not row["programmes"])


def _percent(part: int, whole: int) -> float | None:
    return round(part / whole * 100, 1) if whole else None


def placement_results(institution: Institution, programme_id: UUID | None = None) -> dict | None:
    """The newest academic year the institution has published, for each programme."""

    programmes = [item for item in institution.programmes if programme_id in (None, item.id)]
    years = {row.academic_year for item in programmes for row in item.placements}
    if not years:
        return None
    latest = max(years)
    rows = []
    for programme in programmes:
        by_year = {row.academic_year: row for row in programme.placements}
        row = by_year.get(latest)
        if row is None:
            continue
        previous = max((year for year in by_year if year < latest), default=None)
        rows.append(
            {
                "programme": programme.name,
                "code": programme.code,
                "academic_year": latest,
                "eligible": row.eligible,
                "placed": row.placed,
                "placed_percent": _percent(row.placed, row.eligible),
                "offers": row.offers,
                "companies": row.companies,
                "highest_lakh": row.highest_lakh,
                "median_lakh": row.median_lakh,
                "previous_year": previous,
                "previous_placed_percent": _percent(by_year[previous].placed, by_year[previous].eligible)
                if previous
                else None,
            }
        )
    eligible, placed = sum(row["eligible"] for row in rows), sum(row["placed"] for row in rows)
    return {
        "source_url": institution.placement_source_url,
        "academic_year": latest,
        "eligible": eligible,
        "placed": placed,
        "placed_percent": _percent(placed, eligible),
        "programmes": rows,
    }


def analyse(
    db: Session,
    context: OrganisationContext,
    institution: Institution,
    *,
    programme_id: UUID | None = None,
    year: int | None = None,
) -> dict:
    recorded = has_records(institution)
    views = [
        _view(programme, cohort, recorded)
        for programme in institution.programmes
        for cohort in programme.cohorts
        if programme_id in (None, programme.id) and year in (None, cohort.year)
    ]
    hiring = skill_hiring(load_careers_with_skills(db))
    skills = _skill_rows(views, hiring)
    progress = {measure: WeightedMean() for measure in PROGRESS_MEASURES}
    for view in views:
        for measure, share in view.progress.items():
            progress[measure].add(share, view.cohort.student_count)
    evidence = WeightedMean()
    for row in skills:
        evidence.add(row["evidence_percent"], row["students"])
    programmes = [
        (programme, [view for view in views if view.programme is programme])
        for programme in institution.programmes
        if programme_id in (None, programme.id)
    ]
    years = sorted({view.cohort.year for view in views})
    count_sources = {view.cohort.count_source for view in views}
    return {
        "result_source": RECORDED if recorded else DEMONSTRATION,
        "count_source": count_sources.pop() if len(count_sources) == 1 else "mixed",
        "totals": {
            "students": _students(views),
            "students_with_results": _students(view for view in views if view.results),
            "readiness_percent": _readiness(views),
            "evidence_percent": evidence.value,
            "critical_gaps": sum(row["severity"] == "Critical" for row in skills),
            "high_gaps": sum(row["severity"] == "High" for row in skills),
            "project_percent": progress["project"].value,
            "certification_percent": progress["certification"].value,
            "learning_percent": progress["learning"].value,
        },
        "programmes": [
            {
                "id": programme.id,
                "name": programme.name,
                "code": programme.code,
                "students": _students(own),
                "readiness_percent": _readiness(own),
                "largest_gap": next((row["skill"] for row in _skill_rows(own, hiring) if row["gap"]), None),
                "years": [
                    {
                        "year": view.cohort.year,
                        "students": view.cohort.student_count,
                        "readiness_percent": view.readiness,
                    }
                    for view in own
                ],
            }
            for programme, own in programmes
        ],
        "years": [
            {
                "year": number,
                "students": _students(view for view in views if view.cohort.year == number),
                "readiness_percent": _readiness(view for view in views if view.cohort.year == number),
            }
            for number in years
        ],
        "skills": skills,
        "categories": _category_rows(skills),
        "roles": _role_rows(views),
        "priorities": _priority_rows(skills),
        "emerging": _theme_rows(skills),
        "placements": placement_results(institution, programme_id),
        "market": city_summary(context.location.name),
    }
