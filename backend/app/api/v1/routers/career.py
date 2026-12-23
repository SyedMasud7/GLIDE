"""Authenticated, profile-scoped career intelligence endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_individual
from app.db.dependencies import get_db
from app.models.individual import IndividualAccount
from app.schemas.career import (
    CareerMatchResponse,
    CareerRecommendationResponse,
    CareerRecommendationsResponse,
    CareerReadinessComponents,
    CareerReadinessResponse,
    ReadinessHistoryPoint,
    ReadinessHistoryResponse,
    CareerScoreComponents,
    CareerSkillGapResponse,
    CareerSkillGapsResponse,
    SkillStrengthItem,
    SkillStrengthResponse,
)
from app.services.career.history import readiness_history, record_readiness
from app.services.career.engine import (
    calculate_readiness,
    calculate_skill_gaps,
    evaluate_career,
    get_career,
    load_careers,
    load_profile_evidence,
)
from app.services.career.skill_strength import skill_strengths

router = APIRouter(prefix="/career", tags=["career"])


def _profile_or_404(db: Session, account: IndividualAccount):
    evidence = load_profile_evidence(db, account.id)
    if evidence is None:
        raise HTTPException(status_code=404, detail="Individual profile not found")
    return evidence


def _components(values: dict[str, float]) -> CareerScoreComponents:
    return CareerScoreComponents(
        skillMatch=values["skill"],
        educationAlignment=values["education"],
        experienceAlignment=values["experience"],
        interestAlignment=values["interest"],
        targetAlignment=values["target"],
    )


def _recommendation(evaluation, *, detailed: bool = False):
    data = dict(
        id=evaluation.career.id,
        role=evaluation.career.name,
        domain=evaluation.career.domain.name,
        subdomain=evaluation.career.subdomain,
        matchScore=evaluation.overall_score,
        components=_components(evaluation.components),
        matchedSkills=evaluation.matched_skills,
        missingSkills=evaluation.missing_skills,
        reasons=evaluation.reasons,
        explanation=evaluation.explanation,
        careerDescription=evaluation.career.description,
    )
    if detailed:
        data["typicalExperienceLevel"] = evaluation.career.typical_experience_level
        return CareerMatchResponse(**data)
    return CareerRecommendationResponse(**data)


@router.get("/recommendations", response_model=CareerRecommendationsResponse)
def career_recommendations(
    domain: str | None = None,
    targetCareer: str | None = None,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> CareerRecommendationsResponse:
    evidence = _profile_or_404(db, account)
    evaluations = [
        evaluate_career(evidence, career, requested_target=targetCareer)
        for career in load_careers(db, domain=domain)
    ]
    evaluations.sort(key=lambda item: (-item.overall_score, item.career.name))
    return CareerRecommendationsResponse(recommendations=[_recommendation(item) for item in evaluations])


@router.get("/readiness-history", response_model=ReadinessHistoryResponse)
def career_readiness_history(
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> ReadinessHistoryResponse:
    """Recorded scores for the person's main target career. Nothing is estimated or filled in."""

    points = readiness_history(db, _profile_or_404(db, account))
    return ReadinessHistoryResponse(
        career=points[0].career.name if points else None,
        points=[
            ReadinessHistoryPoint(
                capturedAt=point.captured_at, readiness=point.overall_score, skillLevel=point.skill_level
            )
            for point in points
        ],
    )


@router.get("/skill-strength", response_model=SkillStrengthResponse)
def career_skill_strength(
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> SkillStrengthResponse:
    """Each skill's own level, moved within that level by projects and resume evidence."""

    strengths = skill_strengths(_profile_or_404(db, account))
    return SkillStrengthResponse(skills=[SkillStrengthItem.model_validate(item) for item in strengths])


@router.get("/{career_id}/match", response_model=CareerMatchResponse)
def career_match(
    career_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> CareerMatchResponse:
    evidence = _profile_or_404(db, account)
    career = get_career(db, career_id)
    if career is None:
        raise HTTPException(status_code=404, detail="Career not found")
    return _recommendation(evaluate_career(evidence, career), detailed=True)


@router.get("/{career_id}/skill-gaps", response_model=CareerSkillGapsResponse)
def career_skill_gaps(
    career_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> CareerSkillGapsResponse:
    evidence = _profile_or_404(db, account)
    career = get_career(db, career_id)
    if career is None:
        raise HTTPException(status_code=404, detail="Career not found")
    gaps = calculate_skill_gaps(evidence, career)
    return CareerSkillGapsResponse(
        careerId=career.id,
        career=career.name,
        gaps=[
            CareerSkillGapResponse(
                skillId=item.requirement.skill.id,
                skill=item.requirement.skill.name,
                category=item.requirement.skill.category,
                importance=item.requirement.importance or "medium",
                requirementType=item.requirement.requirement_type,
                currentLevel=item.current_level,
                evidencePresent=item.evidence_present,
                targetLevel=item.requirement.target_level,
                gap=item.gap,
                priority=item.priority,
                rationale=item.rationale,
            )
            for item in gaps
        ],
    )


@router.get("/{career_id}/readiness", response_model=CareerReadinessResponse)
def career_readiness(
    career_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> CareerReadinessResponse:
    evidence = _profile_or_404(db, account)
    career = get_career(db, career_id)
    if career is None:
        raise HTTPException(status_code=404, detail="Career not found")
    score, values, strengths, blockers, improvements = calculate_readiness(evidence, career)
    record_readiness(db, evidence, career, score)
    return CareerReadinessResponse(
        careerId=career.id,
        career=career.name,
        overallScore=score,
        components=CareerReadinessComponents(**values),
        strengths=strengths,
        majorBlockers=blockers,
        improvementOpportunities=improvements,
    )
