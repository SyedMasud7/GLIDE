"""Authenticated Individual market-intelligence endpoints."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_individual
from app.db.dependencies import get_db
from app.models.individual import IndividualAccount, Skill
from app.models.market import MarketSignal
from app.schemas.market import (
    DemandForecastItem,
    DemandForecastResponse,
    ForecastPointResponse,
    FutureSkillResponse,
    FutureSkillSignalItem,
    MarketLocationResponse,
    MarketPulseResponse,
    MarketSourceMetadata,
    RoleDemandItem,
    RoleDemandResponse,
    SkillDemandItem,
    SkillDemandResponse,
)
from app.models.career import Career
from app.schemas.hiring import MarketHiringResponse
from app.services.market.hiring_service import (
    career_hiring,
    city_summary,
    load_careers_with_skills,
    skill_hiring,
)
from app.services.market.data_sources import ReferenceMarketDataProvider
from app.services.market.providers import get_external_market_provider
from app.services.market.demand_service import get_role_demand
from app.services.market.future_skill_service import get_future_skill_signals
from app.services.market.market_service import MarketContext, build_market_context
from app.services.market.skill_demand_service import get_skill_demand
from app.services.forecasting.forecast_service import forecast_role_demand, forecast_skill_demand
from app.services.nlp.normalizer import normalized_key

router = APIRouter(prefix="/market", tags=["market"])

REFERENCE_DATA_NOTICE = (
    "Reference/simulation data for development only. Demand indexes are abstract "
    "signals, not live vacancy counts, salary claims, or verified labour-market statistics."
)
NO_REFERENCE_DATA_NOTICE = (
    "No controlled reference signals are available for this location yet. "
    "The API does not substitute another city or imply live market coverage."
)
FORECAST_REFERENCE_NOTICE = (
    "Forecast estimate based on controlled reference/simulation signals. It is an "
    "uncertain development estimate, not a guaranteed prediction or official labour-market forecast."
)
NO_FORECAST_DATA_NOTICE = (
    "No sufficient contiguous historical reference signals are available for this forecast target. "
    "The API does not invent missing periods or substitute another location."
)
SUPPORTED_FORECAST_HORIZONS = (3, 6, 12, 24)


def _context_or_error(
    db: Session,
    account: IndividualAccount,
    *,
    location: str | None,
    domain: str | None,
    career: str | None,
    experience_level: str | None,
    skills: list[str] | None,
    period_start: date | None,
    period_end: date | None,
) -> MarketContext:
    if period_start and period_end and period_start > period_end:
        raise HTTPException(status_code=422, detail="period_start must not be after period_end")
    context = build_market_context(
        db,
        account.id,
        requested_location=location,
        domain=domain,
        career=career,
        experience_level=experience_level,
        selected_skills=skills,
        period_start=period_start,
        period_end=period_end,
    )
    if context is None:
        raise HTTPException(status_code=404, detail="Market career, domain, or individual profile not found")
    if context.location.name is None:
        raise HTTPException(
            status_code=400,
            detail="A location query parameter or profile location is required for market intelligence",
        )
    return context


def _location(context: MarketContext) -> MarketLocationResponse:
    return MarketLocationResponse(
        name=context.location.name,
        region=context.location.region,
        countryCode=context.location.country_code,
    )


def _forecast_item(result) -> DemandForecastItem:
    return DemandForecastItem(
        target=result.target,
        targetType=result.target_type,
        location=MarketLocationResponse(
            name=result.location.name,
            region=result.location.region,
            countryCode=result.location.country_code,
        ),
        domain=result.domain,
        careerId=result.career_id,
        skillId=result.skill_id,
        horizonMonths=result.horizon_months,
        forecast=[
            ForecastPointResponse(
                periodStart=point.period_start,
                demandIndex=point.demand_index,
                lowerBound=point.lower_bound,
                upperBound=point.upper_bound,
            )
            for point in result.forecast
        ],
        trend=result.trend,
        method=result.method,
        confidence=result.confidence,
        dataQuality=result.data_quality,
        historicalPeriodStart=result.historical_period_start,
        historicalPeriodEnd=result.historical_period_end,
        source=result.source,
        sourceType=result.source_type,
        sourceConfidence=result.source_confidence,
        sourceUpdatedAt=result.source_updated_at,
        sourceFreshness=result.source_freshness,
        providerStatus=result.provider_status,
        isSimulation=result.is_simulation,
        isReferenceData=result.is_reference_data,
        explanation=result.explanation,
        limitations=list(result.limitations),
    )


def _forecast_notice(context: MarketContext, results: list) -> str:
    if any(result.forecast for result in results) and context.location.reference_supported:
        return FORECAST_REFERENCE_NOTICE
    if context.location.reference_supported:
        return NO_FORECAST_DATA_NOTICE
    return NO_REFERENCE_DATA_NOTICE


def _validate_horizon(horizon_months: int) -> None:
    if horizon_months not in SUPPORTED_FORECAST_HORIZONS:
        supported = ", ".join(str(value) for value in SUPPORTED_FORECAST_HORIZONS)
        raise HTTPException(
            status_code=422,
            detail=f"horizon_months must be one of: {supported}",
        )


def _find_skill(db: Session, value: str) -> Skill | None:
    key = normalized_key(value)
    slug = value.strip().casefold()
    return db.scalar(select(Skill).where((Skill.name.ilike(key)) | (Skill.slug.ilike(slug))))


def _metadata(signal: MarketSignal, *, provider_status: str | None = None) -> MarketSourceMetadata:
    return MarketSourceMetadata(
        source=signal.source or "GLIDE market reference catalog",
        sourceType=signal.source_type,
        confidence=signal.confidence,
        updatedAt=signal.updated_at,
        periodStart=signal.period_start,
        periodEnd=signal.period_end,
        horizon=signal.horizon,
        isSimulation=signal.is_simulation,
        isReferenceData=signal.source_type == "reference" or signal.is_simulation,
        sourceUrl=signal.source_url,
        retrievedAt=signal.retrieved_at,
        freshness=signal.freshness,
        providerStatus=provider_status
        or (
            "verified_live"
            if signal.source_type == "verified" and not signal.is_simulation
            else "reference_fallback"
        ),
        verificationNote=(
            "Verified provider observation; source freshness is reported separately."
            if signal.source_type == "verified"
            else "Controlled reference/simulation signal; not a verified labour-market observation."
        ),
    )


def _demand_level(value: float) -> str:
    if value >= 75:
        return "high"
    if value >= 55:
        return "moderate"
    return "low"


def _role_item(signal: MarketSignal) -> RoleDemandItem:
    if signal.career is None or signal.career.domain is None:
        raise HTTPException(status_code=500, detail="Market role signal is missing career metadata")
    related_skills = [
        requirement.skill.name
        for requirement in signal.career.skill_requirements
        if requirement.skill is not None
    ]
    value = float(signal.numeric_value)
    return RoleDemandItem(
        careerId=signal.career.id,
        career=signal.career.name,
        domain=signal.career.domain.name,
        demandIndex=value,
        demandLevel=_demand_level(value),
        trend=signal.trend_direction or "flat",
        openingsCount=signal.openings_count,
        relevantSkills=related_skills,
        metadata=_metadata(signal),
    )


def _skill_item(signal: MarketSignal) -> SkillDemandItem:
    if signal.skill is None:
        raise HTTPException(status_code=500, detail="Market skill signal is missing skill metadata")
    related_careers = sorted(
        {
            requirement.career.name
            for requirement in signal.skill.career_requirements
            if requirement.career is not None
        }
    )
    value = float(signal.numeric_value)
    return SkillDemandItem(
        skillId=signal.skill.id,
        skill=signal.skill.name,
        category=signal.skill.category,
        demandIndex=value,
        demandLevel=_demand_level(value),
        trend=signal.trend_direction or "flat",
        openingsCount=signal.openings_count,
        relatedCareers=related_careers,
        metadata=_metadata(signal),
    )


def _future_item(signal: MarketSignal) -> FutureSkillSignalItem:
    if signal.skill is None:
        raise HTTPException(status_code=500, detail="Future-skill signal is missing skill metadata")
    provenance = signal.provenance or {}
    related_careers = list(provenance.get("related_career_names", []))
    if not related_careers and signal.career is not None:
        related_careers = [signal.career.name]
    domain = provenance.get("domain_name") or (
        signal.career.domain.name if signal.career and signal.career.domain else ""
    )
    value = float(signal.numeric_value)
    return FutureSkillSignalItem(
        skillId=signal.skill.id,
        skill=signal.skill.name,
        domain=domain,
        relatedCareers=related_careers,
        trend=signal.trend_direction or "up",
        horizon=signal.horizon,
        demandIndex=value,
        confidence=signal.confidence,
        rationale=provenance.get("rationale", "Potential future relevance signal; not a certainty."),
        metadata=_metadata(signal),
    )


def _notice(
    context: MarketContext, signals: list[MarketSignal], *, provider_status: str | None = None
) -> str:
    if provider_status == "not_configured":
        if context.location.reference_supported and signals:
            return "Market data provider not configured; showing controlled reference/simulation data, not live market data."
        return f"{NO_REFERENCE_DATA_NOTICE} Market data provider not configured; no live provider result was requested."
    if provider_status == "provider_auth_failed":
        return "Market data provider authentication failed; showing controlled reference/simulation data. Check provider credentials without changing your GLIDE login."
    if provider_status == "temporarily_unavailable":
        return (
            "Market data provider is temporarily unavailable; showing controlled reference/simulation data."
        )
    has_verified = any(signal.source_type == "verified" and not signal.is_simulation for signal in signals)
    has_reference = any(signal.source_type != "verified" or signal.is_simulation for signal in signals)
    if has_verified and has_reference:
        return "Verified provider observations are shown alongside controlled reference signals. Each item includes its own source and freshness; provider counts are not guarantees of employment."
    if has_verified:
        return "Verified provider observations are shown with source and retrieval freshness. Job counts are provider results, not guarantees of employment."
    return (
        REFERENCE_DATA_NOTICE
        if context.location.reference_supported and signals
        else NO_REFERENCE_DATA_NOTICE
    )


def _role_signals(
    db: Session, context: MarketContext, *, limit: int, external_provider=None
) -> list[MarketSignal]:
    provider = external_provider or get_external_market_provider()
    external = provider.get_role_demand(db, context, limit=limit)
    if external:
        return external
    return get_role_demand(ReferenceMarketDataProvider(db), context, limit=limit)


def _market_context(
    db: Session,
    account: IndividualAccount,
    location: str | None,
    domain: str | None,
    career: str | None,
    experience_level: str | None,
    skills: list[str] | None,
    period_start: date | None,
    period_end: date | None,
) -> MarketContext:
    return _context_or_error(
        db,
        account,
        location=location,
        domain=domain,
        career=career,
        experience_level=experience_level,
        skills=skills,
        period_start=period_start,
        period_end=period_end,
    )


@router.get("/roles", response_model=RoleDemandResponse)
def role_demand(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    domain: str | None = Query(default=None, min_length=2, max_length=180),
    career: str | None = Query(default=None, min_length=2, max_length=280),
    experience_level: str | None = Query(default=None, alias="experience_level", max_length=50),
    skills: list[str] | None = Query(default=None),
    period_start: date | None = Query(default=None, alias="period_start"),
    period_end: date | None = Query(default=None, alias="period_end"),
    limit: int = Query(default=10, ge=1, le=50),
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> RoleDemandResponse:
    context = _market_context(
        db, account, location, domain, career, experience_level, skills, period_start, period_end
    )
    external_provider = get_external_market_provider()
    signals = _role_signals(db, context, limit=limit, external_provider=external_provider)
    return RoleDemandResponse(
        location=_location(context),
        domain=context.domain,
        career=context.career,
        roles=[_role_item(signal) for signal in signals],
        referenceDataNotice=_notice(context, signals, provider_status=external_provider.status),
    )


@router.get("/skills", response_model=SkillDemandResponse)
def skill_demand(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    domain: str | None = Query(default=None, min_length=2, max_length=180),
    career: str | None = Query(default=None, min_length=2, max_length=280),
    experience_level: str | None = Query(default=None, alias="experience_level", max_length=50),
    skills: list[str] | None = Query(default=None),
    period_start: date | None = Query(default=None, alias="period_start"),
    period_end: date | None = Query(default=None, alias="period_end"),
    limit: int = Query(default=10, ge=1, le=50),
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> SkillDemandResponse:
    context = _market_context(
        db, account, location, domain, career, experience_level, skills, period_start, period_end
    )
    signals = get_skill_demand(ReferenceMarketDataProvider(db), context, limit=limit)
    return SkillDemandResponse(
        location=_location(context),
        domain=context.domain,
        career=context.career,
        skills=[_skill_item(signal) for signal in signals],
        referenceDataNotice=_notice(context, signals),
    )


@router.get("/future-skills", response_model=FutureSkillResponse)
def future_skills(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    domain: str | None = Query(default=None, min_length=2, max_length=180),
    career: str | None = Query(default=None, min_length=2, max_length=280),
    experience_level: str | None = Query(default=None, alias="experience_level", max_length=50),
    skills: list[str] | None = Query(default=None),
    period_start: date | None = Query(default=None, alias="period_start"),
    period_end: date | None = Query(default=None, alias="period_end"),
    limit: int = Query(default=10, ge=1, le=50),
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> FutureSkillResponse:
    context = _market_context(
        db, account, location, domain, career, experience_level, skills, period_start, period_end
    )
    signals = get_future_skill_signals(ReferenceMarketDataProvider(db), context, limit=limit)
    return FutureSkillResponse(
        location=_location(context),
        domain=context.domain,
        career=context.career,
        signals=[_future_item(signal) for signal in signals],
        referenceDataNotice=_notice(context, signals),
    )


@router.get("/forecast/roles", response_model=DemandForecastResponse)
def role_forecast(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    domain: str | None = Query(default=None, min_length=2, max_length=180),
    career: str | None = Query(default=None, min_length=2, max_length=280),
    horizon_months: int = Query(default=12, ge=1, le=24),
    period_start: date | None = Query(default=None, alias="period_start"),
    period_end: date | None = Query(default=None, alias="period_end"),
    limit: int = Query(default=10, ge=1, le=20),
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> DemandForecastResponse:
    _validate_horizon(horizon_months)
    context = _market_context(
        db,
        account,
        location,
        domain,
        career,
        None,
        None,
        period_start,
        period_end,
    )
    results = forecast_role_demand(
        ReferenceMarketDataProvider(db),
        context,
        horizon_months=horizon_months,
        limit=limit,
    )
    return DemandForecastResponse(
        location=_location(context),
        forecasts=[_forecast_item(result) for result in results],
        referenceDataNotice=_forecast_notice(context, results),
    )


@router.get("/forecast/skills", response_model=DemandForecastResponse)
def skill_forecast(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    domain: str | None = Query(default=None, min_length=2, max_length=180),
    career: str | None = Query(default=None, min_length=2, max_length=280),
    skill: str | None = Query(default=None, min_length=2, max_length=180),
    horizon_months: int = Query(default=12, ge=1, le=24),
    period_start: date | None = Query(default=None, alias="period_start"),
    period_end: date | None = Query(default=None, alias="period_end"),
    limit: int = Query(default=10, ge=1, le=20),
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> DemandForecastResponse:
    _validate_horizon(horizon_months)
    if skill is not None:
        selected_skill = _find_skill(db, skill)
        if selected_skill is None:
            raise HTTPException(status_code=404, detail="Forecast skill not found")
        selected_skills = [selected_skill.name]
    else:
        selected_skills = None
    context = _market_context(
        db,
        account,
        location,
        domain,
        career,
        None,
        selected_skills,
        period_start,
        period_end,
    )
    results = forecast_skill_demand(
        ReferenceMarketDataProvider(db),
        context,
        horizon_months=horizon_months,
        limit=limit,
    )
    return DemandForecastResponse(
        location=_location(context),
        forecasts=[_forecast_item(result) for result in results],
        referenceDataNotice=_forecast_notice(context, results),
    )


def _career_hiring_item(career: Career) -> dict:
    return {"career_id": career.id, "career": career.name, **(career_hiring(career) or {})}


@router.get("/hiring", response_model=MarketHiringResponse)
def published_hiring(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    career: str | None = Query(default=None, min_length=2, max_length=280),
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> MarketHiringResponse:
    """Published Indian hiring figures for the person's city, career and its skills."""

    context = build_market_context(db, account.id, requested_location=location, career=career)
    if context is None:
        raise HTTPException(status_code=404, detail="Market career or individual profile not found")
    careers = load_careers_with_skills(db)
    target = next((item for item in careers if item.id == context.career_id), None)
    related = [
        _career_hiring_item(item)
        for item in careers
        if target is not None
        and item.id != target.id
        and item.career_domain_id == target.career_domain_id
        and career_hiring(item)
    ]
    skills = skill_hiring(careers)
    wanted = {item.skill_id for item in target.skill_requirements} if target else set()
    return MarketHiringResponse.model_validate(
        {
            **city_summary(context.location.name),
            "career": _career_hiring_item(target) if target and career_hiring(target) else None,
            "related": sorted(related, key=lambda item: (-item["change_percent"], item["career"]))[:8],
            "skills": sorted(
                (skills[skill_id] for skill_id in wanted if skill_id in skills),
                key=lambda item: (-item.career_count, item.skill),
            ),
        }
    )


@router.get("/pulse", response_model=MarketPulseResponse)
def market_pulse(
    location: str | None = Query(default=None, min_length=2, max_length=255),
    domain: str | None = Query(default=None, min_length=2, max_length=180),
    career: str | None = Query(default=None, min_length=2, max_length=280),
    experience_level: str | None = Query(default=None, alias="experience_level", max_length=50),
    skills: list[str] | None = Query(default=None),
    period_start: date | None = Query(default=None, alias="period_start"),
    period_end: date | None = Query(default=None, alias="period_end"),
    limit: int = Query(default=10, ge=1, le=50),
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> MarketPulseResponse:
    context = _market_context(
        db, account, location, domain, career, experience_level, skills, period_start, period_end
    )
    provider = ReferenceMarketDataProvider(db)
    external_provider = get_external_market_provider()
    role_signals = _role_signals(db, context, limit=limit, external_provider=external_provider)
    skill_signals = get_skill_demand(provider, context, limit=limit)
    future_signals = get_future_skill_signals(provider, context, limit=limit)
    role_items = [_role_item(signal) for signal in role_signals]
    skill_items = [_skill_item(signal) for signal in skill_signals]
    future_items = [_future_item(signal) for signal in future_signals]
    primary = role_items[0] if role_items else None
    metadata_signal = (
        role_signals[0]
        if role_signals
        else (skill_signals[0] if skill_signals else (future_signals[0] if future_signals else None))
    )
    response = MarketPulseResponse(
        location=_location(context),
        career=context.career,
        domain=context.domain,
        demandIndex=primary.demand_index if primary else None,
        demandLevel=primary.demand_level if primary else None,
        trend=primary.trend if primary else None,
        topRoles=role_items,
        topSkills=skill_items,
        emergingSkills=future_items,
        metadata=_metadata(metadata_signal, provider_status=external_provider.status)
        if metadata_signal
        else None,
        referenceDataNotice=_notice(
            context,
            [*role_signals, *skill_signals, *future_signals],
            provider_status=external_provider.status,
        ),
    )
    if response.metadata is not None:
        all_signals = [*role_signals, *skill_signals, *future_signals]
        has_verified = any(
            signal.source_type == "verified" and not signal.is_simulation for signal in all_signals
        )
        has_reference = any(
            signal.source_type != "verified" or signal.is_simulation for signal in all_signals
        )
        if external_provider.status == "verified_live" and has_verified and has_reference:
            response.metadata.provider_status = "mixed"
        elif not all_signals:
            response.metadata.provider_status = "no_data"
    return response
