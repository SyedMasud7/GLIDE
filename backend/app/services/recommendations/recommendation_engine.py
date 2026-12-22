"""Central deterministic recommendation orchestration for Pass 7."""

from __future__ import annotations

from dataclasses import dataclass, replace
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.career import Career
from app.models.individual import IndividualProfile
from app.models.learning import LearningItem, Recommendation
from app.services.career.engine import (
    CareerEvaluation,
    ProfileEvidence,
    SkillGapResult,
    calculate_readiness,
    calculate_skill_gaps,
    evaluate_career,
    get_career,
    load_careers,
    load_profile_evidence,
)
from app.services.career.experience import GENERAL_SKILLS
from app.services.learning.course_catalog import Course, courses_for
from app.services.nlp.normalizer import normalized_key, skill_key
from app.services.recommendations.reference_data import (
    CATEGORY_PROJECT_REFERENCES,
    DEFAULT_LEARNING_HOURS,
    LEARNING_REFERENCES,
    PROJECT_REFERENCES,
    LearningReference,
    ProjectReference,
)
from app.services.certifications.catalog import LEVELS
from app.services.certifications.provider import CertificationRecord, OfficialCertificationProvider

RECOMMENDATION_STATUSES = frozenset({"recommended", "saved", "started", "completed", "dismissed"})
RECOMMENDATION_TYPES = frozenset({"learning", "certification", "project", "next_best_move"})

# These weights are product heuristics, not a scientifically validated optimum.
RANKING_WEIGHTS = {
    "gap_severity": 0.35,
    "career_importance": 0.25,
    "readiness_blocker": 0.20,
    "prerequisite": 0.10,
    "current_proficiency": 0.10,
}
# Fit = (relevance to the career + skill gaps covered), reduced by up to half when the
# level is far above the person's present skills.
CERTIFICATION_WEIGHTS = {"relevance": 0.55, "gaps": 0.45}
CERTIFICATION_LEVEL_WEIGHT = 0.5
# Every listed certification was chosen for the career, even when no skill name matches.
CERTIFICATION_BASE_RELEVANCE = 0.3
MAX_CERTIFICATIONS = 9


@dataclass(frozen=True)
class RecommendationContext:
    evidence: ProfileEvidence
    career: Career
    evaluation: CareerEvaluation
    gaps: list[SkillGapResult]
    readiness_score: float
    readiness_components: dict[str, float]
    strengths: list[str]
    blockers: list[str]
    improvements: list[str]
    experience_level: str


@dataclass(frozen=True)
class GeneratedRecommendation:
    key: str
    recommendation_type: str
    title: str
    description: str
    priority: str
    priority_score: int
    reason: str
    impact: str
    related_skills: tuple[str, ...]
    target_career_id: UUID
    target_career: str
    domain: str
    target_skill_id: UUID | None = None
    stage: str | None = None
    estimated_hours: int | None = None
    difficulty: str | None = None
    provider: str | None = None
    source_url: str | None = None
    source: str | None = None
    retrieved_at: object | None = None
    freshness: str | None = None
    verified: bool = False
    price: float | None = None
    currency: str | None = None
    prerequisites: tuple[str, ...] = ()
    exam_status: str | None = None
    level: str | None = None
    match_score: float | None = None
    category: str | None = None
    expected_outcome: str | None = None
    courses: tuple[Course, ...] = ()
    is_reference_data: bool = True
    id: UUID | None = None
    learning_item_id: UUID | None = None


@dataclass(frozen=True)
class GeneratedRecommendationSet:
    learning: list[GeneratedRecommendation]
    certifications: list[GeneratedRecommendation]
    projects: list[GeneratedRecommendation]
    next_best_moves: list[GeneratedRecommendation]


def _priority_score(gap: SkillGapResult) -> int:
    requirement = gap.requirement
    severity = {"critical": 1.0, "high": 0.8, "moderate": 0.5, "low": 0.25}.get(gap.priority, 0.25)
    importance = {"high": 1.0, "medium": 0.65, "low": 0.35}.get(
        (requirement.importance or "medium").casefold(),
        0.5,
    )
    blocker = 1.0 if gap.priority in {"critical", "high"} else 0.4
    prerequisite = 1.0 / max(1, requirement.priority or 1)
    current_proficiency = 1.0 if gap.current_level is None else max(0.0, min(1.0, gap.gap or 0.0))
    score = (
        severity * RANKING_WEIGHTS["gap_severity"]
        + importance * RANKING_WEIGHTS["career_importance"]
        + blocker * RANKING_WEIGHTS["readiness_blocker"]
        + prerequisite * RANKING_WEIGHTS["prerequisite"]
        + current_proficiency * RANKING_WEIGHTS["current_proficiency"]
    )
    return max(1, min(100, round(score * 100)))


def _tokens(value: str) -> set[str]:
    return {token for token in normalized_key(value).replace("/", " ").split() if len(token) > 2}


def _contains_evidence(text: str, value: str) -> bool:
    value_tokens = _tokens(value)
    text_tokens = _tokens(text)
    return bool(value_tokens) and value_tokens.issubset(text_tokens)


def _career_target(
    db: Session, evidence: ProfileEvidence, target_career: str | None, career_id: UUID | None
) -> Career | None:
    if career_id is not None:
        return get_career(db, career_id)
    if target_career:
        matches = load_careers(db, target_career=target_career)
        return matches[0] if matches else None
    for target_id in evidence.target_career_ids:
        career = get_career(db, target_id)
        if career is not None:
            return career
    careers = load_careers(db)
    if not careers:
        return None
    return max(careers, key=lambda item: evaluate_career(evidence, item).overall_score)


def build_recommendation_context(
    db: Session,
    account_id: UUID,
    *,
    target_career: str | None = None,
    career_id: UUID | None = None,
) -> RecommendationContext | None:
    evidence = load_profile_evidence(db, account_id)
    if evidence is None:
        return None
    career = _career_target(db, evidence, target_career, career_id)
    if career is None:
        return None
    evaluation = evaluate_career(evidence, career, requested_target=target_career)
    gaps = calculate_skill_gaps(evidence, career)
    readiness_score, readiness_components, strengths, blockers, improvements = calculate_readiness(
        evidence, career
    )
    experience_level = "entry" if len(evidence.profile.experience) < 3 else "experienced"
    return RecommendationContext(
        evidence=evidence,
        career=career,
        evaluation=evaluation,
        gaps=gaps,
        readiness_score=readiness_score,
        readiness_components=readiness_components,
        strengths=strengths,
        blockers=blockers,
        improvements=improvements,
        experience_level=experience_level,
    )


def _gap_order(gap: SkillGapResult) -> tuple[int, bool, str]:
    """Largest gap first. At equal scores, skills of the field come before general ones."""

    name = gap.requirement.skill.name
    return -_priority_score(gap), skill_key(name) in GENERAL_SKILLS, name


def _learning_reference(skill_name: str) -> LearningReference:
    return LEARNING_REFERENCES.get(
        skill_name,
        LearningReference(
            title=f"{skill_name}: applied development plan",
            description=f"Build practical evidence for {skill_name} through a bounded, career-relevant learning plan.",
            stage="Core Skills",
            difficulty="intermediate",
            estimated_hours=DEFAULT_LEARNING_HOURS,
        ),
    )


def _project_reference(skill_name: str, category: str) -> ProjectReference:
    return PROJECT_REFERENCES.get(
        skill_name,
        CATEGORY_PROJECT_REFERENCES.get(
            category,
            ProjectReference(
                title=f"Build applied evidence for {skill_name}",
                description=f"Complete a bounded project demonstrating {skill_name} in the context of {category.lower()}.",
                expected_outcome=f"A documented portfolio artifact demonstrating {skill_name}.",
                difficulty="intermediate",
                skills=(skill_name,),
            ),
        ),
    )


def _learning_recommendations(context: RecommendationContext) -> list[GeneratedRecommendation]:
    results: list[GeneratedRecommendation] = []
    for gap in sorted(context.gaps, key=_gap_order)[:6]:
        skill = gap.requirement.skill
        reference = _learning_reference(skill.name)
        score = _priority_score(gap)
        if gap.current_level:
            current_note = f"Current evidence is {gap.current_level}, below the configured target."
        elif gap.evidence_present:
            current_note = "Profile evidence is present for this requirement; add proficiency detail and applied evidence."
        else:
            current_note = "No current profile evidence was found for this requirement."
        results.append(
            GeneratedRecommendation(
                key=f"learning:{context.career.id}:{skill.id}",
                recommendation_type="learning",
                title=reference.title,
                description=reference.description,
                priority=gap.priority,
                priority_score=score,
                reason=f"{skill.name} is a {gap.requirement.requirement_type} requirement for {context.career.name}. {current_note}",
                impact=f"Improves evidence for {skill.name} and addresses a {gap.priority} career-readiness gap.",
                related_skills=(skill.name,),
                target_career_id=context.career.id,
                target_career=context.career.name,
                domain=context.career.domain.name,
                target_skill_id=skill.id,
                stage=reference.stage,
                estimated_hours=reference.estimated_hours,
                difficulty=reference.difficulty,
                category="learning",
                courses=tuple(courses_for(skill.name)),
            )
        )
    return results


def _certification_score(context: RecommendationContext, reference: CertificationRecord) -> float:
    """How well one certification fits this person and career, from 0 to 100."""

    needed = {
        skill_key(item.skill.name) for item in context.career.skill_requirements if item.skill is not None
    }
    open_gaps = {skill_key(gap.requirement.skill.name): gap.evidence_present for gap in context.gaps}
    keys = [skill_key(skill) for skill in reference.skills]
    shared = [key for key in keys if key in needed]
    relevance = CERTIFICATION_BASE_RELEVANCE + (1 - CERTIFICATION_BASE_RELEVANCE) * len(shared) / len(keys)
    # A missing skill counts fully; one with an unknown or low level counts half.
    covered = sum((0.5 if open_gaps[key] else 1.0) for key in shared if key in open_gaps)
    gaps = covered / len(shared) if shared else 0.0
    held = [context.evidence.skills[key].proficiency_score for key in keys if key in context.evidence.skills]
    expected = LEVELS[reference.level]
    readiness = min(1.0, sum(held) / len(keys) / expected) if expected else 1.0
    value = relevance * CERTIFICATION_WEIGHTS["relevance"] + gaps * CERTIFICATION_WEIGHTS["gaps"]
    return round(100 * value * (1 - CERTIFICATION_LEVEL_WEIGHT * (1 - readiness)), 1)


def _certification_reason(context: RecommendationContext, reference: CertificationRecord) -> str:
    career = context.career.name
    missing = {gap.requirement.skill.name for gap in context.gaps if not gap.evidence_present}
    needed = {item.skill.name for item in context.career.skill_requirements if item.skill is not None}
    new = [skill for skill in reference.skills if skill in missing]
    known = [skill for skill in reference.skills if skill in needed and skill not in missing]
    if new:
        return f"It covers {', '.join(new)}, which {career} needs and your profile does not show yet."
    if known:
        return f"It can prove your {', '.join(known)}, which {career} needs."
    return f"It adds {', '.join(reference.skills)}, which can support work as {career}."


def _certification_recommendations(context: RecommendationContext) -> list[GeneratedRecommendation]:
    results: list[GeneratedRecommendation] = []
    for reference in OfficialCertificationProvider().list_current():
        if context.career.slug not in reference.career_slugs or _contains_evidence(
            context.evidence.certification_text, reference.name
        ):
            continue
        gap = next((item for item in context.gaps if item.requirement.skill.name in reference.skills), None)
        results.append(
            GeneratedRecommendation(
                key=f"certification:{context.career.id}:{normalized_key(reference.name)}",
                recommendation_type="certification",
                title=reference.name,
                description=(
                    f"{reference.provider} credential. Review the provider page for current availability, price, and eligibility before purchase."
                ),
                priority=gap.priority if gap else "low",
                priority_score=_priority_score(gap) if gap else 25,
                match_score=_certification_score(context, reference),
                reason=_certification_reason(context, reference),
                impact="Adds evidence alongside your skills and projects. It does not guarantee a job.",
                related_skills=reference.skills,
                target_career_id=context.career.id,
                target_career=context.career.name,
                domain=context.career.domain.name,
                target_skill_id=gap.requirement.skill.id if gap else None,
                estimated_hours=reference.estimated_hours,
                level=reference.level,
                provider=reference.provider,
                source_url=reference.official_url,
                source=reference.source,
                retrieved_at=reference.retrieved_at,
                freshness=reference.freshness,
                verified=reference.verified,
                price=reference.price,
                currency=reference.currency,
                prerequisites=reference.prerequisites,
                exam_status=reference.exam_status,
                category="certification",
            )
        )
    return sorted(results, key=lambda item: (-(item.match_score or 0), item.title))[:MAX_CERTIFICATIONS]


def _project_already_exists(context: RecommendationContext, reference: ProjectReference) -> bool:
    portfolio = context.evidence.portfolio_text
    return any(_contains_evidence(portfolio, skill) for skill in reference.skills)


def _project_recommendations(context: RecommendationContext) -> list[GeneratedRecommendation]:
    gaps = sorted(context.gaps, key=_gap_order)
    if not gaps and context.career.skill_requirements:
        requirement = context.career.skill_requirements[0]
        gaps = [
            SkillGapResult(
                requirement=requirement,
                current_level=None,
                gap=None,
                priority="moderate",
                rationale=f"A portfolio artifact would make {requirement.skill.name} evidence more visible.",
                evidence_present=False,
            )
        ]
    results: list[GeneratedRecommendation] = []
    used_titles: set[str] = set()
    for gap in gaps[:3]:
        skill = gap.requirement.skill
        reference = _project_reference(skill.name, skill.category)
        if reference.title in used_titles or _project_already_exists(context, reference):
            continue
        used_titles.add(reference.title)
        # Category-level references name no skill of their own; use the gap being addressed.
        project_skills = reference.skills or (skill.name,)
        score = _priority_score(gap)
        results.append(
            GeneratedRecommendation(
                key=f"project:{context.career.id}:{skill.id}",
                recommendation_type="project",
                title=reference.title,
                description=reference.description,
                priority=gap.priority,
                priority_score=score,
                reason=f"This project demonstrates {', '.join(project_skills)} for the {context.career.name} pathway and addresses an observed gap.",
                impact=reference.expected_outcome,
                related_skills=project_skills,
                target_career_id=context.career.id,
                target_career=context.career.name,
                domain=context.career.domain.name,
                target_skill_id=skill.id,
                difficulty=reference.difficulty,
                category=context.career.domain.name,
                expected_outcome=reference.expected_outcome,
            )
        )
    return results


def _next_best_moves(
    context: RecommendationContext,
    learning: list[GeneratedRecommendation],
    certifications: list[GeneratedRecommendation],
    projects: list[GeneratedRecommendation],
) -> list[GeneratedRecommendation]:
    # Equal scores keep the order learning, project, certification.
    source = sorted([*learning, *projects, *certifications], key=lambda item: -item.priority_score)
    results: list[GeneratedRecommendation] = []
    for item in source[:3]:
        results.append(
            replace(
                item,
                key=f"next_best_move:{context.career.id}:{item.key}",
                recommendation_type="next_best_move",
                title=f"Next: {item.title}",
                reason=f"Start here because {item.reason}",
                category=item.recommendation_type,
            )
        )
    return results


def generate_recommendation_set(context: RecommendationContext) -> GeneratedRecommendationSet:
    learning = _learning_recommendations(context)
    certifications = _certification_recommendations(context)
    projects = _project_recommendations(context)
    return GeneratedRecommendationSet(
        learning=learning,
        certifications=certifications,
        projects=projects,
        next_best_moves=_next_best_moves(context, learning, certifications, projects),
    )


def _learning_item_for(
    db: Session,
    context: RecommendationContext,
    candidate: GeneratedRecommendation,
) -> LearningItem:
    item_type = candidate.recommendation_type
    item = db.scalar(
        select(LearningItem).where(
            LearningItem.career_id == context.career.id,
            LearningItem.title == candidate.title,
            LearningItem.item_type == item_type,
        )
    )
    if item is None:
        item = LearningItem(
            career_id=context.career.id,
            skill_id=candidate.target_skill_id,
            title=candidate.title,
            provider=candidate.provider or "GLIDE reference catalog",
            item_type=item_type,
            description=candidate.description,
            difficulty=candidate.difficulty or candidate.level,
            estimated_hours=candidate.estimated_hours,
        )
        db.add(item)
        db.flush()
    return item


def _existing_recommendation(
    db: Session,
    context: RecommendationContext,
    candidate: GeneratedRecommendation,
) -> Recommendation | None:
    rows = db.scalars(
        select(Recommendation).where(
            Recommendation.profile_id == context.evidence.profile.id,
            Recommendation.career_id == context.career.id,
            Recommendation.recommendation_type == candidate.recommendation_type,
            Recommendation.title == candidate.title,
        )
    ).all()
    for row in rows:
        if row.target_skill_id == candidate.target_skill_id:
            return row
    return None


def persist_recommendations(
    db: Session,
    context: RecommendationContext,
    candidates: list[GeneratedRecommendation],
) -> list[GeneratedRecommendation]:
    persisted: list[GeneratedRecommendation] = []
    for candidate in candidates:
        learning_item = None
        if candidate.recommendation_type in {"learning", "certification"}:
            learning_item = _learning_item_for(db, context, candidate)
        row = _existing_recommendation(db, context, candidate)
        if row is None:
            row = Recommendation(
                profile_id=context.evidence.profile.id,
                career_id=context.career.id,
                learning_item_id=learning_item.id if learning_item else None,
                target_skill_id=candidate.target_skill_id,
                recommendation_type=candidate.recommendation_type,
                title=candidate.title,
                rationale=f"{candidate.reason} {candidate.impact}",
                status="recommended",
                priority=candidate.priority_score,
            )
            db.add(row)
        else:
            if row.status == "open":
                row.status = "recommended"
            row.rationale = f"{candidate.reason} {candidate.impact}"
            row.priority = candidate.priority_score
            if learning_item is not None:
                row.learning_item_id = learning_item.id
        db.flush()
        persisted.append(
            replace(
                candidate,
                id=row.id,
                learning_item_id=learning_item.id if learning_item else row.learning_item_id,
            )
        )
    db.commit()
    return persisted


def recommendation_status(row: Recommendation) -> str:
    return "recommended" if row.status == "open" else row.status


def owned_recommendation(
    db: Session,
    account_id: UUID,
    recommendation_id: UUID,
    allowed_types: set[str],
) -> Recommendation | None:
    return db.scalar(
        select(Recommendation)
        .join(IndividualProfile, IndividualProfile.id == Recommendation.profile_id)
        .where(
            Recommendation.id == recommendation_id,
            IndividualProfile.account_id == account_id,
            Recommendation.recommendation_type.in_(allowed_types),
        )
    )
