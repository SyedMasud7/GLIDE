"""Organisation-only intelligence endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_organisation
from app.db.dependencies import get_db
from app.models.organisation import OrganisationAccount, OrganisationProfile
from app.schemas.organisation import (
    OrganisationCommandCenterResponse,
    OrganisationContextResponse,
    OrganisationFutureSkillsResponse,
    OrganisationFutureSkillItem,
    OrganisationMetadataResponse,
    OrganisationProfileResponse,
    OrganisationProfileUpdateRequest,
    OrganisationRoleDemandItem,
    OrganisationRoleDemandResponse,
    OrganisationSkillDemandItem,
    OrganisationTalentGapItem,
    OrganisationTalentGapRadarResponse,
    OrganisationTalentIntelligenceResponse,
    OrganisationTrendPoint,
    OrganisationWorkforceInsightsResponse,
)
from app.services.organisation.command_center_service import get_command_center
from app.services.organisation.future_skill_service import get_future_skills
from app.services.organisation.role_demand_service import get_role_demand
from app.services.organisation.service import (
    OrganisationContext,
    OrganisationMetadata,
    TalentGap,
    build_organisation_context,
)
from app.services.organisation.talent_gap_service import get_talent_gap_radar
from app.services.organisation.talent_intelligence_service import get_talent_intelligence
from app.services.organisation.workforce_insights_service import get_workforce_insights
from app.services.market.location_service import find_or_create_location

router = APIRouter(prefix="/organisation", tags=["organisation"])

REFERENCE_DATA_NOTICE = (
    "Anonymized organisation reference/simulation data for development only. "
    "These capability and demand indicators are not actual employee counts, "
    "private individual data, verified workforce statistics, or hiring guarantees."
)


def _context_or_error(
    db: Session, account: OrganisationAccount, requested_location: str | None
) -> OrganisationContext:
    context = build_organisation_context(db, account, requested_location=requested_location)
    if context is None:
        raise HTTPException(status_code=404, detail="Organisation profile not found")
    return context


def _context_response(context: OrganisationContext) -> OrganisationContextResponse:
    return OrganisationContextResponse(
        organisationId=context.organisation_id,
        profileId=context.profile_id,
        organisationType=context.organisation_type,
        organisationName=context.organisation_name,
        industry=context.industry,
        size=context.size,
        location={
            "name": context.location.name,
            "region": context.location.region,
            "countryCode": context.location.country_code,
        },
    )


def _metadata_response(value: OrganisationMetadata) -> OrganisationMetadataResponse:
    return OrganisationMetadataResponse(
        source=value.source,
        sourceType=value.source_type,
        generatedAt=value.generated_at,
        isSimulation=value.is_simulation,
        isReferenceData=value.is_reference_data,
        dataQuality=value.data_quality,
    )


def _gap_response(value: TalentGap) -> OrganisationTalentGapItem:
    return OrganisationTalentGapItem(
        capability=value.capability,
        category=value.category,
        currentLevel=value.current_level,
        requiredLevel=value.required_level,
        gap=value.gap,
        severity=value.severity,
        relatedRoles=list(value.related_roles),
        recommendedActionCategory=value.recommended_action_category,
    )


def _role_response(
    value, metadata: OrganisationMetadata, hiring: dict | None = None
) -> OrganisationRoleDemandItem:
    return OrganisationRoleDemandItem(
        careerId=value.career_id,
        career=value.career,
        domain=value.domain,
        demandIndex=value.demand_index,
        trend=value.trend,
        relevantSkills=list(value.relevant_skills),
        hiring=hiring,
        metadata=_metadata_response(metadata),
    )


def _skill_response(value, metadata: OrganisationMetadata, hiring=None) -> OrganisationSkillDemandItem:
    importance = "high" if value.demand_index >= 75 else "moderate" if value.demand_index >= 55 else "low"
    return OrganisationSkillDemandItem(
        skillId=value.skill_id,
        skill=value.skill,
        category=value.category,
        demandIndex=value.demand_index,
        trend=value.trend,
        importance=importance,
        hiringChangePercent=hiring.change_percent if hiring else None,
        careerCount=hiring.career_count if hiring else 0,
        relatedRoles=list(value.related_roles),
        metadata=_metadata_response(metadata),
    )


def _future_response(value, metadata: OrganisationMetadata) -> OrganisationFutureSkillItem:
    return OrganisationFutureSkillItem(
        skillId=value.skill_id,
        skill=value.skill,
        domain=value.domain,
        relatedRoles=list(value.related_roles),
        trend=value.trend,
        horizon=value.horizon,
        rationale=value.rationale,
        confidence=value.confidence,
        history=[{"period": period, "demandIndex": index} for period, index in value.history],
        metadata=_metadata_response(metadata),
    )


def _notice(context: OrganisationContext) -> str:
    if context.location.reference_supported:
        return REFERENCE_DATA_NOTICE
    return (
        REFERENCE_DATA_NOTICE
        + " No location-specific controlled signal was available; the response uses an anonymized reference baseline."
    )


def _profile_response(
    account: OrganisationAccount, profile: OrganisationProfile
) -> OrganisationProfileResponse:
    return OrganisationProfileResponse(
        id=profile.id,
        organisationType=account.organisation_type,
        companyName=profile.company_name,
        industry=profile.industry,
        size=profile.size,
        locationId=profile.location_id,
        location=profile.location.name if profile.location else None,
        settings=profile.settings or {},
    )


@router.get("/profile", response_model=OrganisationProfileResponse)
def get_own_profile(
    account: OrganisationAccount = Depends(get_current_organisation),
) -> OrganisationProfileResponse:
    if account.profile is None:
        raise HTTPException(status_code=404, detail="Organisation profile not found")
    return _profile_response(account, account.profile)


@router.patch("/profile", response_model=OrganisationProfileResponse)
def update_own_profile(
    request: OrganisationProfileUpdateRequest,
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> OrganisationProfileResponse:
    profile = account.profile
    if profile is None:
        raise HTTPException(status_code=404, detail="Organisation profile not found")
    values = request.model_dump(exclude_unset=True)
    organisation_type = values.pop("organisation_type", None)
    if organisation_type is not None:
        if organisation_type not in {"business", "employer", "institution"}:
            raise HTTPException(status_code=422, detail="Invalid organisation type")
        account.organisation_type = organisation_type
    if "company_name" in values:
        duplicate = db.scalar(
            select(OrganisationProfile).where(
                OrganisationProfile.company_name == values["company_name"],
                OrganisationProfile.id != profile.id,
            )
        )
        if duplicate is not None:
            raise HTTPException(
                status_code=409, detail="An organisation with that company name already exists"
            )
        profile.company_name = values.pop("company_name")
    if "location" in values:
        location_name = (values.pop("location") or "").strip()
        if not location_name:
            raise HTTPException(status_code=422, detail="Enter a city")
        profile.location_id = find_or_create_location(db, location_name).id
    if "settings" in values:
        profile.settings = {**(profile.settings or {}), **(values.pop("settings") or {})}
    for field, value in values.items():
        setattr(profile, field, value)
    db.commit()
    db.refresh(profile)
    return _profile_response(account, profile)


@router.get("/command-center", response_model=OrganisationCommandCenterResponse)
def command_center(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    limit: int = Query(default=10, ge=1, le=25),
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> OrganisationCommandCenterResponse:
    context = _context_or_error(db, account, location)
    data = get_command_center(db, context, limit=limit)
    metadata = data["metadata"]
    return OrganisationCommandCenterResponse(
        context=_context_response(context),
        coveragePercent=data["coverage_percent"],
        criticalSkillGaps=[_gap_response(item) for item in data["critical_skill_gaps"]],
        highPriorityTalentNeeds=[
            _role_response(item, metadata) for item in data["high_priority_talent_needs"]
        ],
        roleDemandIndicators=[_role_response(item, metadata) for item in data["role_demand_indicators"]],
        emergingSkills=[_future_response(item, metadata) for item in data["emerging_skills"]],
        readinessTrend=[
            OrganisationTrendPoint(period=item["period"], coveragePercent=item["coverage_percent"])
            for item in data["readiness_trend"]
        ],
        metadata=_metadata_response(metadata),
        referenceDataNotice=_notice(context),
    )


@router.get("/talent-intelligence", response_model=OrganisationTalentIntelligenceResponse)
def talent_intelligence(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    limit: int = Query(default=15, ge=1, le=25),
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> OrganisationTalentIntelligenceResponse:
    context = _context_or_error(db, account, location)
    data = get_talent_intelligence(db, context, limit=limit)
    return OrganisationTalentIntelligenceResponse(
        context=_context_response(context),
        skills=data["skills"],
        capabilities=data["capabilities"],
        coveragePercent=data["coverage_percent"],
        priorityCapabilities=data["priority_capabilities"],
        metadata=_metadata_response(data["metadata"]),
        referenceDataNotice=_notice(context),
    )


@router.get("/role-demand", response_model=OrganisationRoleDemandResponse)
def role_demand(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    limit: int = Query(default=10, ge=1, le=25),
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> OrganisationRoleDemandResponse:
    context = _context_or_error(db, account, location)
    data = get_role_demand(db, context, limit=limit)
    return OrganisationRoleDemandResponse(
        context=_context_response(context),
        roles=[
            _role_response(item, data["metadata"], data["career_hiring"].get(item.career_id))
            for item in data["roles"]
        ],
        skills=[
            _skill_response(item, data["metadata"], data["skill_hiring"].get(item.skill_id))
            for item in data["skills"]
        ],
        market=data["market"],
        metadata=_metadata_response(data["metadata"]),
        referenceDataNotice=_notice(context),
    )


@router.get("/workforce-insights", response_model=OrganisationWorkforceInsightsResponse)
def workforce_insights(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    limit: int = Query(default=10, ge=1, le=25),
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> OrganisationWorkforceInsightsResponse:
    context = _context_or_error(db, account, location)
    data = get_workforce_insights(db, context, limit=limit)
    return OrganisationWorkforceInsightsResponse(
        context=_context_response(context),
        coveragePercent=data["coverage_percent"],
        readinessTrend=[
            OrganisationTrendPoint(period=item["period"], coveragePercent=item["coverage_percent"])
            for item in data["readiness_trend"]
        ],
        capabilityBreakdown=data["capability_breakdown"],
        indicators=data["indicators"],
        metadata=_metadata_response(data["metadata"]),
        referenceDataNotice=_notice(context),
    )


@router.get("/future-skills", response_model=OrganisationFutureSkillsResponse)
def future_skills(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    limit: int = Query(default=10, ge=1, le=25),
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> OrganisationFutureSkillsResponse:
    context = _context_or_error(db, account, location)
    data = get_future_skills(db, context, limit=limit)
    return OrganisationFutureSkillsResponse(
        context=_context_response(context),
        signals=[_future_response(item, data["metadata"]) for item in data["signals"]],
        metadata=_metadata_response(data["metadata"]),
        referenceDataNotice=_notice(context),
    )


@router.get("/talent-gap-radar", response_model=OrganisationTalentGapRadarResponse)
def talent_gap_radar(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    limit: int = Query(default=10, ge=1, le=25),
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> OrganisationTalentGapRadarResponse:
    context = _context_or_error(db, account, location)
    data = get_talent_gap_radar(db, context, limit=limit)
    return OrganisationTalentGapRadarResponse(
        context=_context_response(context),
        gaps=[_gap_response(item) for item in data["gaps"]],
        coveragePercent=data["coverage_percent"],
        metadata=_metadata_response(data["metadata"]),
        referenceDataNotice=_notice(context),
    )
