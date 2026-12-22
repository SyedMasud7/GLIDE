"""Deterministic, explainable career matching primitives."""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date
from types import SimpleNamespace
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.career import Career, CareerDomain, CareerSkillRequirement
from app.models.individual import (
    CareerTarget,
    IndividualCertification,
    IndividualProfile,
    IndividualSkill,
)
from app.models.resume import Resume
from app.services.career.experience import JobEvidence, experience_score, load_jobs
from app.services.nlp.normalizer import normalized_key, skill_key, slugify

MATCH_WEIGHTS = {
    "skill": 0.50,
    "education": 0.15,
    "experience": 0.15,
    "interest": 0.10,
    "target": 0.10,
}
READINESS_WEIGHTS = {
    "coverage": 0.45,
    "proficiency": 0.20,
    "education": 0.15,
    "experience": 0.15,
    "evidence": 0.05,
}
LEVEL_SCORES = {
    "beginner": 0.25,
    "novice": 0.25,
    "basic": 0.35,
    "working": 0.50,
    "intermediate": 0.60,
    "proficient": 0.75,
    "advanced": 0.90,
    "expert": 1.0,
}
UNKNOWN_PROFICIENCY_SCORE = 0.5
# Covers very different degrees, so on its own it earns only part of the credit.
BROAD_EDUCATION_FIELD = "engineering"
BROAD_EDUCATION_SCORE = 0.5
# What a degree title says about the field when no field of study is given.
DEGREE_FIELDS = {
    "mba": "business administration management",
    "pgdm": "business administration management",
    "bba": "business administration management",
    "bms": "business administration management",
    "bcom": "commerce",
    "mcom": "commerce",
    "bca": "computer applications",
    "mca": "computer applications",
    "be": "engineering",
    "me": "engineering",
    "btech": "engineering",
    "mtech": "engineering",
    "bsc": "science",
    "msc": "science",
    "ba": "arts",
    "ma": "arts",
    "llb": "law",
    "llm": "law",
    "mbbs": "medicine",
    "bpharm": "pharmacy",
    "mpharm": "pharmacy",
    "dpharm": "pharmacy",
    "pharmd": "pharmacy",
    "barch": "architecture",
    "march": "architecture",
    "bdes": "design",
    "mdes": "design",
    "bed": "education teaching",
    "med": "education teaching",
    "bpt": "physiotherapy",
    "mpt": "physiotherapy",
    "bhm": "hotel management",
    "bsw": "social work",
    "msw": "social work",
    "bfa": "fine arts",
    "mfa": "fine arts",
    "bjmc": "journalism mass communication",
}
_DEGREE_TITLE_RE = re.compile(
    r"^\W*([a-z.]+(?:\s(?:com|tech|sc|pharm|arch|des|ed|d|e|a|b|m)\b)?)", re.IGNORECASE
)
# Tools that are one form of a wider skill.
RELATED_SKILLS = {
    "AWS": "Cloud Computing",
    "PostgreSQL": "SQL",
    "MySQL": "SQL",
    "AutoCAD": "CAD",
    "SolidWorks": "CAD",
    "PyTorch": "Deep Learning",
    "TensorFlow": "Deep Learning",
    "scikit-learn": "Machine Learning",
    "Pandas": "Python",
    "NumPy": "Python",
    "FastAPI": "Python",
}
RELATED_SKILL_LEVEL = "working"
GAP_PRIORITY_ORDER = {"critical": 0, "high": 1, "moderate": 2, "low": 3}


@dataclass(frozen=True)
class SkillEvidence:
    association: IndividualSkill

    @property
    def current_level(self) -> str | None:
        return self.association.proficiency_level

    @property
    def quality(self) -> float:
        """Evidence strength used when choosing among duplicate evidence rows."""

        level = self.association.proficiency_level
        if level:
            return LEVEL_SCORES.get(normalized_key(level), 0.5)
        if self.association.confidence is not None:
            return 0.75 + (0.25 * max(0.0, min(1.0, self.association.confidence)))
        return 0.75

    @property
    def proficiency_score(self) -> float:
        """Comparable mastery score; extraction confidence is not proficiency."""

        if self.current_level is None:
            return UNKNOWN_PROFICIENCY_SCORE
        return LEVEL_SCORES.get(normalized_key(self.current_level), UNKNOWN_PROFICIENCY_SCORE)


@dataclass(frozen=True)
class ProfileEvidence:
    profile: IndividualProfile
    skills: dict[str, SkillEvidence]
    # Degree and field of study of each qualification, without the college name.
    education_fields: tuple[str, ...]
    experience_text: str
    certification_text: str
    portfolio_text: str
    interests_text: str
    target_ids: set[UUID]
    target_career_ids: tuple[UUID, ...]
    resume_text: str
    resume_analysis_status: str | None
    location_name: str | None
    jobs: tuple[JobEvidence, ...] = ()


@dataclass(frozen=True)
class SkillGapResult:
    requirement: CareerSkillRequirement
    current_level: str | None
    evidence_present: bool
    gap: float | None
    priority: str
    rationale: str


@dataclass(frozen=True)
class CareerEvaluation:
    career: Career
    overall_score: float
    components: dict[str, float]
    matched_skills: list[str]
    missing_skills: list[str]
    reasons: list[str]
    explanation: str


def _related_evidence(tool: SkillEvidence) -> SkillEvidence:
    level = tool.current_level
    if level and tool.proficiency_score > LEVEL_SCORES[RELATED_SKILL_LEVEL]:
        level = RELATED_SKILL_LEVEL
    return SkillEvidence(SimpleNamespace(proficiency_level=level, confidence=None))  # type: ignore[arg-type]


def load_profile_evidence(db: Session, account_id: UUID) -> ProfileEvidence | None:
    profile = db.scalar(
        select(IndividualProfile)
        .where(IndividualProfile.account_id == account_id)
        .options(
            selectinload(IndividualProfile.skills).selectinload(IndividualSkill.skill),
            selectinload(IndividualProfile.education),
            selectinload(IndividualProfile.experience),
            selectinload(IndividualProfile.certifications).selectinload(
                IndividualCertification.certification
            ),
            selectinload(IndividualProfile.career_targets).selectinload(CareerTarget.career),
            selectinload(IndividualProfile.portfolio_projects),
            selectinload(IndividualProfile.resumes).selectinload(Resume.analysis),
            selectinload(IndividualProfile.location),
        )
    )
    if profile is None:
        return None
    skills: dict[str, SkillEvidence] = {}
    for item in profile.skills:
        if item.skill is None:
            continue
        key = skill_key(item.skill.name)
        candidate = SkillEvidence(item)
        existing = skills.get(key)
        if existing is None or candidate.quality > existing.quality:
            skills[key] = candidate
    for name, shown in RELATED_SKILLS.items():
        # Working with the tool shows some of the wider skill, but not its full level.
        if skill_key(name) in skills:
            skills.setdefault(skill_key(shown), _related_evidence(skills[skill_key(name)]))
    education_fields = tuple(
        f"{item.degree or ''} {_degree_field(item.degree)} {item.field_of_study or ''}".strip()
        for item in profile.education
    )
    experience_text = " ".join(
        f"{item.title} {item.company_name} {item.description or ''}" for item in profile.experience
    )
    certification_text = " ".join(
        f"{item.certification.name} {item.certification.issuer}"
        for item in profile.certifications
        if item.certification is not None
    )
    # Drafts and blueprints describe intended work, so they are not evidence yet.
    portfolio_text = " ".join(
        f"{item.title} {item.description or ''}" for item in profile.portfolio_projects if item.is_public
    )
    latest_resume = max(profile.resumes, key=lambda item: item.uploaded_at, default=None)
    resume_analysis = latest_resume.analysis if latest_resume is not None else None
    return ProfileEvidence(
        profile=profile,
        skills=skills,
        education_fields=education_fields,
        experience_text=experience_text,
        certification_text=certification_text,
        portfolio_text=portfolio_text,
        interests_text=" ".join(profile.interests or []),
        target_ids={target.career_id for target in profile.career_targets},
        target_career_ids=tuple(
            target.career_id
            for target in sorted(profile.career_targets, key=lambda item: (item.priority, str(item.id)))
        ),
        resume_text=resume_analysis.extracted_text
        if resume_analysis and resume_analysis.extracted_text
        else "",
        resume_analysis_status=resume_analysis.status if resume_analysis else None,
        location_name=profile.location.name if profile.location else None,
        jobs=load_jobs(
            db,
            profile.experience,
            ((resume_analysis.extracted_data or {}).get("experience") or []) if resume_analysis else [],
            date.today(),
        ),
    )


def load_careers(db: Session, domain: str | None = None, target_career: str | None = None) -> list[Career]:
    # A career without required skills cannot be compared with a profile.
    query = (
        select(Career)
        .where(Career.skill_requirements.any())
        .options(
            selectinload(Career.domain),
            selectinload(Career.skill_requirements).selectinload(CareerSkillRequirement.skill),
        )
    )
    if domain:
        domain_key = domain.casefold().strip()
        query = query.join(Career.domain).where(
            (func.lower(CareerDomain.name) == domain_key) | (func.lower(CareerDomain.slug) == domain_key)
        )
    if target_career:
        from app.services.career.career_name_resolver import resolve_career_by_name

        resolved = resolve_career_by_name(db, target_career)
        if resolved:
            query = query.where(Career.id == resolved.id)
        else:
            target_name = target_career.strip().casefold()
            target_slug = slugify(target_career)
            query = query.where(
                (func.lower(Career.name) == target_name) | (func.lower(Career.slug) == target_slug)
            )
    return list(db.scalars(query.order_by(Career.name)))


def get_career(db: Session, career_id: UUID) -> Career | None:
    return db.scalar(
        select(Career)
        .options(
            selectinload(Career.domain),
            selectinload(Career.skill_requirements).selectinload(CareerSkillRequirement.skill),
        )
        .where(Career.id == career_id)
    )


def _degree_field(degree: str | None) -> str:
    match = _DEGREE_TITLE_RE.match(degree or "")
    return DEGREE_FIELDS.get(re.sub(r"[^a-z]", "", match.group(1).casefold()), "") if match else ""


def _token_set(value: str) -> set[str]:
    return {token for token in re.findall(r"[a-z0-9+#]+", normalized_key(value)) if len(token) > 2}


def _alignment(text: str, signals: list[str], *, neutral: float = 0.5) -> float:
    if not signals:
        return neutral
    if not text.strip():
        return 0.0
    corpus = _token_set(text)
    signal_tokens = set().union(*(_token_set(signal) for signal in signals))
    if not signal_tokens:
        return neutral
    return min(1.0, len(corpus & signal_tokens) / max(1, len(signal_tokens)))


def _skill_score(evidence: ProfileEvidence, career: Career) -> tuple[float, list[str], list[str]]:
    requirements = career.skill_requirements
    if not requirements:
        return 0.5, [], []
    total_weight = 0.0
    earned = 0.0
    matched: list[str] = []
    missing: list[str] = []
    for requirement in requirements:
        if requirement.skill is None:
            continue
        weight = 2.0 if requirement.requirement_type == "required" else 1.0
        weight *= {"high": 1.2, "medium": 1.0, "low": 0.8}.get(
            (requirement.importance or "medium").casefold(), 1.0
        )
        total_weight += weight
        skill_evidence = evidence.skills.get(skill_key(requirement.skill.name))
        if skill_evidence is None:
            missing.append(requirement.skill.name)
            continue
        earned += weight * skill_evidence.proficiency_score
        matched.append(requirement.skill.name)
    return (earned / total_weight if total_weight else 0.0), matched, missing


def _education_score(evidence: ProfileEvidence, career: Career) -> float:
    """Score the qualification that fits best.

    A career's fields are alternatives: one matching field is enough.
    """

    signals = (career.education_signals or {}).get("fields", [])
    if not signals:
        return 0.5
    best = 0.0
    for studied in evidence.education_fields:
        words = _token_set(studied)
        matched = [signal for signal in signals if _token_set(signal) and _token_set(signal) <= words]
        if any(normalized_key(signal) != BROAD_EDUCATION_FIELD for signal in matched):
            return 1.0
        best = max(best, BROAD_EDUCATION_SCORE if matched else 0.0, _alignment(studied, signals))
    return best


def _interest_score(evidence: ProfileEvidence, career: Career) -> float:
    if not evidence.interests_text.strip():
        return 0.5
    return _alignment(
        evidence.interests_text, [career.name, career.domain.name, career.subdomain or ""], neutral=0.5
    )


def _target_score(evidence: ProfileEvidence, career: Career, requested_target: str | None = None) -> float:
    if requested_target:
        return (
            1.0
            if normalized_key(requested_target) in {normalized_key(career.name), normalized_key(career.slug)}
            else 0.25
        )
    if not evidence.target_ids:
        return 0.5
    return 1.0 if career.id in evidence.target_ids else 0.25


def evaluate_career(
    evidence: ProfileEvidence, career: Career, requested_target: str | None = None
) -> CareerEvaluation:
    skill, matched, missing = _skill_score(evidence, career)
    components = {
        "skill": round(skill * 100, 2),
        "education": round(_education_score(evidence, career) * 100, 2),
        "experience": round(experience_score(evidence.jobs, career) * 100, 2),
        "interest": round(_interest_score(evidence, career) * 100, 2),
        "target": round(_target_score(evidence, career, requested_target) * 100, 2),
    }
    overall = round(sum(components[key] * weight for key, weight in MATCH_WEIGHTS.items()), 2)
    reasons = [f"{len(matched)}/{len(career.skill_requirements)} configured skills matched"]
    if components["education"] >= 60:
        reasons.append("education or field signals align with this career")
    if components["experience"] >= 60:
        reasons.append("experience evidence overlaps with the career signals")
    if components["target"] >= 90:
        reasons.append("this career is an explicit profile target")
    explanation = "Strongest evidence: " + "; ".join(reasons) + "."
    if missing:
        explanation += " Main gaps: " + ", ".join(missing[:3]) + "."
    return CareerEvaluation(career, overall, components, matched, missing, reasons, explanation)


def _gap_priority(requirement: CareerSkillRequirement) -> str:
    if requirement.requirement_type == "required" and (requirement.priority or 1) <= 1:
        return "critical"
    if requirement.requirement_type == "required" or (requirement.importance or "").casefold() == "high":
        return "high"
    if (requirement.importance or "").casefold() == "medium":
        return "moderate"
    return "low"


def calculate_skill_gaps(evidence: ProfileEvidence, career: Career) -> list[SkillGapResult]:
    results: list[SkillGapResult] = []
    for requirement in sorted(
        career.skill_requirements,
        key=lambda item: (item.priority or 99, item.skill.name if item.skill else ""),
    ):
        if requirement.skill is None:
            continue
        current = evidence.skills.get(skill_key(requirement.skill.name))
        target = requirement.target_level or "proficient"
        target_score = LEVEL_SCORES.get(normalized_key(target), 0.75)
        if current is None:
            results.append(
                SkillGapResult(
                    requirement,
                    None,
                    False,
                    1.0,
                    _gap_priority(requirement),
                    f"{requirement.skill.name} is configured as {requirement.requirement_type} but no profile evidence was found.",
                )
            )
        elif current.current_level is None:
            results.append(
                SkillGapResult(
                    requirement,
                    None,
                    True,
                    None,
                    "moderate",
                    f"Evidence for {requirement.skill.name} exists, but proficiency is not reported.",
                )
            )
        else:
            current_score = LEVEL_SCORES.get(normalized_key(current.current_level), 0.5)
            if current_score < target_score:
                results.append(
                    SkillGapResult(
                        requirement,
                        current.current_level,
                        True,
                        round(target_score - current_score, 2),
                        _gap_priority(requirement),
                        f"Reported level is below the configured {target} target.",
                    )
                )
    # Most serious first, so that a missing skill comes before one with an unknown level.
    return sorted(results, key=lambda item: GAP_PRIORITY_ORDER[item.priority])


def calculate_readiness(
    evidence: ProfileEvidence, career: Career
) -> tuple[float, dict[str, float], list[str], list[str], list[str]]:
    requirements = [
        item
        for item in career.skill_requirements
        if item.skill is not None and item.requirement_type == "required"
    ]
    coverage = (
        sum(1 for item in requirements if skill_key(item.skill.name) in evidence.skills) / len(requirements)
        if requirements
        else 0.5
    )
    proficiency_values = []
    for item in requirements:
        current = evidence.skills.get(skill_key(item.skill.name))
        proficiency_values.append(
            UNKNOWN_PROFICIENCY_SCORE
            if current and current.current_level is None
            else (current.quality if current else 0.0)
        )
    proficiency = sum(proficiency_values) / len(proficiency_values) if proficiency_values else 0.5
    education = _education_score(evidence, career)
    experience = experience_score(evidence.jobs, career)
    career_terms = _token_set(career.name + " " + (career.subdomain or ""))
    evidence_text = _token_set(
        evidence.certification_text
        + " "
        + evidence.portfolio_text
        + " "
        + evidence.experience_text
        + " "
        + evidence.resume_text
    )
    evidence_score = 1.0 if career_terms & evidence_text else (0.5 if evidence_text else 0.0)
    components = {
        "requiredSkillCoverage": round(coverage * 100, 2),
        "proficiency": round(proficiency * 100, 2),
        "educationAlignment": round(education * 100, 2),
        "experienceAlignment": round(experience * 100, 2),
        "evidence": round(evidence_score * 100, 2),
    }
    overall = round(
        components["requiredSkillCoverage"] * READINESS_WEIGHTS["coverage"]
        + components["proficiency"] * READINESS_WEIGHTS["proficiency"]
        + components["educationAlignment"] * READINESS_WEIGHTS["education"]
        + components["experienceAlignment"] * READINESS_WEIGHTS["experience"]
        + components["evidence"] * READINESS_WEIGHTS["evidence"],
        2,
    )
    gaps = calculate_skill_gaps(evidence, career)
    strengths = []
    if coverage >= 0.7:
        strengths.append(
            f"{sum(1 for item in requirements if skill_key(item.skill.name) in evidence.skills)}/{len(requirements)} required skills have evidence"
        )
    if education >= 0.6:
        strengths.append("education or field signals align")
    if experience >= 0.6:
        strengths.append("experience evidence aligns")
    blockers = [gap.requirement.skill.name for gap in gaps if gap.priority in {"critical", "high"}][:5]
    improvements = [gap.requirement.skill.name for gap in gaps][:5]
    return overall, components, strengths, blockers, improvements
