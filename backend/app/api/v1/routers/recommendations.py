"""Authenticated Individual recommendation endpoints."""

from __future__ import annotations

from dataclasses import asdict, replace
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_individual
from app.db.dependencies import get_db
from app.models.individual import IndividualAccount
from app.models.learning import Recommendation
from app.schemas.recommendations import (
    CareerPathwayResponse,
    NextBestMoveResponse,
    PathwayStageResponse,
    RecommendationListResponse,
    RecommendationResponse,
    RecommendationStatusUpdateRequest,
)
from app.services.recommendations.next_best_move_service import build_next_best_moves
from app.services.recommendations.pathway_service import build_pathway
from app.services.recommendations.recommendation_engine import (
    RECOMMENDATION_STATUSES,
    build_recommendation_context,
    generate_recommendation_set,
    owned_recommendation,
    persist_recommendations,
    recommendation_status,
)

router = APIRouter(prefix="/recommendations", tags=["recommendations"])

METHODOLOGY = (
    "Deterministic profile-based recommendations ranked by gap severity, career importance, "
    "readiness blockers, prerequisite order, and current proficiency. This is a product heuristic, "
    "not a scientifically validated optimal strategy."
)


def _context_or_404(
    db: Session,
    account: IndividualAccount,
    target_career: str | None,
    career_id: UUID | None,
):
    context = build_recommendation_context(
        db,
        account.id,
        target_career=target_career,
        career_id=career_id,
    )
    if context is None:
        raise HTTPException(status_code=404, detail="A target career and individual profile are required")
    return context


def _response(candidate, row: Recommendation) -> RecommendationResponse:
    status = recommendation_status(row)
    if status not in RECOMMENDATION_STATUSES:
        status = "recommended"
    return RecommendationResponse(
        id=row.id,
        type=candidate.recommendation_type,
        title=candidate.title,
        description=candidate.description,
        priority=candidate.priority,
        status=status,
        targetCareer=candidate.target_career,
        targetCareerId=candidate.target_career_id,
        domain=candidate.domain,
        relatedSkills=list(candidate.related_skills),
        reason=candidate.reason,
        impact=candidate.impact,
        isSimulation=False,
        isReferenceData=candidate.is_reference_data,
        stage=candidate.stage,
        estimatedHours=candidate.estimated_hours,
        difficulty=candidate.difficulty,
        provider=candidate.provider,
        sourceUrl=candidate.source_url,
        source=candidate.source,
        retrievedAt=candidate.retrieved_at.isoformat() if candidate.retrieved_at else None,
        freshness=candidate.freshness,
        verified=candidate.verified,
        price=candidate.price,
        currency=candidate.currency,
        prerequisites=list(candidate.prerequisites),
        examStatus=candidate.exam_status,
        level=candidate.level,
        matchScore=candidate.match_score,
        category=candidate.category,
        expectedOutcome=candidate.expected_outcome,
        courses=list(candidate.courses),
    )


def _list_response(db: Session, context, candidates) -> RecommendationListResponse:
    rows = {
        row.id: row
        for row in db.scalars(
            select(Recommendation).where(Recommendation.id.in_([candidate.id for candidate in candidates]))
        ).all()
    }
    return RecommendationListResponse(
        recommendations=[_response(candidate, rows[candidate.id]) for candidate in candidates],
        targetCareer=context.career.name,
        targetCareerId=context.career.id,
        readinessScore=context.readiness_score,
        methodology=METHODOLOGY,
    )


def _persist_category(db: Session, context, candidates):
    return persist_recommendations(db, context, candidates)


@router.get("/learning", response_model=RecommendationListResponse)
def learning_recommendations(
    targetCareer: str | None = None,
    careerId: UUID | None = None,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> RecommendationListResponse:
    context = _context_or_404(db, account, targetCareer, careerId)
    candidates = generate_recommendation_set(context).learning
    return _list_response(db, context, _persist_category(db, context, candidates))


@router.get("/certifications", response_model=RecommendationListResponse)
def certification_recommendations(
    targetCareer: str | None = None,
    careerId: UUID | None = None,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> RecommendationListResponse:
    context = _context_or_404(db, account, targetCareer, careerId)
    candidates = generate_recommendation_set(context).certifications
    return _list_response(db, context, _persist_category(db, context, candidates))


@router.get("/projects", response_model=RecommendationListResponse)
def project_recommendations(
    targetCareer: str | None = None,
    careerId: UUID | None = None,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> RecommendationListResponse:
    context = _context_or_404(db, account, targetCareer, careerId)
    candidates = generate_recommendation_set(context).projects
    return _list_response(db, context, _persist_category(db, context, candidates))


@router.get("/pathway", response_model=CareerPathwayResponse)
def career_pathway(
    targetCareer: str | None = None,
    careerId: UUID | None = None,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> CareerPathwayResponse:
    context = _context_or_404(db, account, targetCareer, careerId)
    return CareerPathwayResponse(
        targetCareer=context.career.name,
        targetCareerId=context.career.id,
        domain=context.career.domain.name,
        currentReadiness=context.readiness_score,
        stages=[PathwayStageResponse.model_validate(asdict(stage)) for stage in build_pathway(context)],
        methodology=METHODOLOGY,
    )


@router.get("/next-best-move", response_model=NextBestMoveResponse)
def next_best_move(
    targetCareer: str | None = None,
    careerId: UUID | None = None,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> NextBestMoveResponse:
    context = _context_or_404(db, account, targetCareer, careerId)
    candidates = _persist_category(db, context, build_next_best_moves(context))
    rows = {
        row.id: row
        for row in db.scalars(
            select(Recommendation).where(Recommendation.id.in_([candidate.id for candidate in candidates]))
        ).all()
    }
    return NextBestMoveResponse(
        moves=[_response(candidate, rows[candidate.id]) for candidate in candidates],
        targetCareer=context.career.name,
        targetCareerId=context.career.id,
        readinessScore=context.readiness_score,
        methodology=METHODOLOGY,
    )


def _update_status(
    db: Session,
    account: IndividualAccount,
    recommendation_id: UUID,
    request: RecommendationStatusUpdateRequest,
    allowed_types: set[str],
) -> RecommendationResponse:
    row = owned_recommendation(db, account.id, recommendation_id, allowed_types)
    if row is None:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    row.status = request.status
    db.commit()
    context = _context_or_404(db, account, None, row.career_id)
    generated = generate_recommendation_set(context)
    candidates = [
        *generated.learning,
        *generated.certifications,
        *generated.projects,
        *generated.next_best_moves,
    ]
    candidate = next(
        (
            item
            for item in candidates
            if item.recommendation_type == row.recommendation_type
            and item.title == row.title
            and item.target_skill_id == row.target_skill_id
        ),
        None,
    )
    if candidate is None:
        return RecommendationResponse(
            id=row.id,
            type=row.recommendation_type,
            title=row.title,
            description=row.rationale or "",
            priority="medium",
            status=request.status,
            targetCareer=context.career.name,
            targetCareerId=context.career.id,
            domain=context.career.domain.name,
            reason=row.rationale or "",
            impact="",
        )
    return _response(replace(candidate, id=row.id), row)


@router.patch("/learning/{recommendation_id}", response_model=RecommendationResponse)
def update_learning_status(
    recommendation_id: UUID,
    request: RecommendationStatusUpdateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> RecommendationResponse:
    return _update_status(db, account, recommendation_id, request, {"learning"})


@router.patch("/certifications/{recommendation_id}", response_model=RecommendationResponse)
def update_certification_status(
    recommendation_id: UUID,
    request: RecommendationStatusUpdateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> RecommendationResponse:
    return _update_status(db, account, recommendation_id, request, {"certification"})


@router.patch("/projects/{recommendation_id}", response_model=RecommendationResponse)
def update_project_status(
    recommendation_id: UUID,
    request: RecommendationStatusUpdateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> RecommendationResponse:
    return _update_status(db, account, recommendation_id, request, {"project"})


@router.patch("/next-best-move/{recommendation_id}", response_model=RecommendationResponse)
def update_next_best_move_status(
    recommendation_id: UUID,
    request: RecommendationStatusUpdateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> RecommendationResponse:
    return _update_status(db, account, recommendation_id, request, {"next_best_move"})
