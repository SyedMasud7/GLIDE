"""Authenticated career scenario simulation."""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, selectinload

from app.api.dependencies import get_current_individual
from app.db.dependencies import get_db
from uuid import UUID

from app.models.career import Career, CareerSkillRequirement
from app.models.individual import IndividualAccount, Skill
from app.models.simulator import SimulatorScenario
from app.schemas.simulator import (
    SimulatorOptionsResponse,
    SimulatorRequest,
    SimulatorResponse,
    SimulatorScenarioCreate,
    SimulatorScenarioResponse,
    SimulatorScenariosResponse,
    SimulatorSkillOption,
)
from app.services.career.career_name_resolver import resolve_career_by_name
from app.services.career.engine import load_profile_evidence
from app.services.nlp.normalizer import normalized_key, skill_key
from app.services.simulator import resolve_hypothetical_skills, run_simulation

router = APIRouter(prefix="/simulator", tags=["simulator"])


def _target_career(db: Session, account: IndividualAccount) -> tuple[object, Career] | None:
    evidence = load_profile_evidence(db, account.id)
    if evidence is None or not evidence.target_career_ids:
        return None
    career = db.scalar(
        select(Career)
        .options(
            selectinload(Career.domain),
            selectinload(Career.skill_requirements).selectinload(CareerSkillRequirement.skill),
        )
        .where(Career.id == evidence.target_career_ids[0])
    )
    return evidence, career


def _scenario_response(db: Session, scenario: SimulatorScenario) -> SimulatorScenarioResponse:
    skill_ids = [UUID(str(value)) for value in (scenario.hypothetical_skill_ids or [])]
    skills = db.scalars(select(Skill).where(Skill.id.in_(skill_ids))).all() if skill_ids else []
    return SimulatorScenarioResponse(
        id=scenario.id,
        name=scenario.name,
        targetCareer=scenario.target_career.name,
        targetCareerId=scenario.target_career_id,
        hypotheticalSkills=[skill.name for skill in skills],
        hypotheticalSkillLevels={
            str(name): str(level) for name, level in (scenario.hypothetical_skill_levels or {}).items()
        },
        horizonMonths=scenario.horizon_months,
        experienceMonths=scenario.experience_months,
        result=scenario.result,
        createdAt=scenario.created_at,
        updatedAt=scenario.updated_at,
    )


@router.get("/options", response_model=SimulatorOptionsResponse)
def simulator_options(
    target_career: str | None = Query(default=None, alias="targetCareer", min_length=2, max_length=255),
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> SimulatorOptionsResponse:
    target = _target_career(db, account)
    if target is None or target[1] is None:
        raise HTTPException(status_code=404, detail="A target career and individual profile are required")
    evidence, career = target
    if target_career is not None:
        career = resolve_career_by_name(db, target_career)
        if career is None:
            raise HTTPException(status_code=404, detail="Target career not found")
    target_skill_ids = {item.skill_id for item in career.skill_requirements if item.skill is not None}
    careers = db.scalars(select(Career.name).where(Career.skill_requirements.any()).order_by(Career.name))
    options = []
    for skill in db.scalars(select(Skill).order_by(Skill.category, Skill.name)).all():
        current = evidence.skills.get(skill_key(skill.name))
        options.append(
            SimulatorSkillOption(
                id=skill.id,
                name=skill.name,
                category=skill.category,
                evidencePresent=current is not None,
                currentLevel=current.current_level if current else None,
                targetRequirement=skill.id in target_skill_ids,
            )
        )
    return SimulatorOptionsResponse(
        targetCareer=career.name, targetCareerId=career.id, skills=options, careers=list(careers)
    )


@router.get("/scenarios", response_model=SimulatorScenariosResponse)
def list_scenarios(
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> SimulatorScenariosResponse:
    rows = db.scalars(
        select(SimulatorScenario)
        .where(SimulatorScenario.account_id == account.id)
        .options(selectinload(SimulatorScenario.target_career))
        .order_by(desc(SimulatorScenario.updated_at))
    ).all()
    return SimulatorScenariosResponse(scenarios=[_scenario_response(db, row) for row in rows])


@router.post("/scenarios", response_model=SimulatorScenarioResponse, status_code=status.HTTP_201_CREATED)
def save_scenario(
    request: SimulatorScenarioCreate,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> SimulatorScenarioResponse:
    career = resolve_career_by_name(db, request.target_career)
    if career is None:
        raise HTTPException(status_code=404, detail="Target career not found")
    valid, ignored = resolve_hypothetical_skills(db, request.hypothetical_skills)
    if ignored:
        raise HTTPException(status_code=422, detail=f"Unknown taxonomy skills: {', '.join(ignored)}")
    requested_levels = {
        normalized_key(name): level for name, level in request.hypothetical_skill_levels.items()
    }
    result = run_simulation(
        db,
        account.id,
        target_career=career.name,
        hypothetical_skills=request.hypothetical_skills,
        hypothetical_skill_levels=request.hypothetical_skill_levels,
        horizon_months=request.horizon_months,
        experience_months=request.experience_months,
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Individual profile not found")
    # Saving under a name that exists updates that scenario.
    name = request.name.strip()
    scenario = db.scalar(
        select(SimulatorScenario).where(
            SimulatorScenario.account_id == account.id, SimulatorScenario.name == name
        )
    )
    if scenario is None:
        scenario = SimulatorScenario(account_id=account.id, name=name)
        db.add(scenario)
    scenario.target_career_id = career.id
    scenario.horizon_months = request.horizon_months
    scenario.experience_months = request.experience_months
    scenario.hypothetical_skill_ids = [str(skill.id) for skill in valid]
    scenario.hypothetical_skill_levels = {
        skill.name: requested_levels[normalized_key(skill.name)]
        for skill in valid
        if normalized_key(skill.name) in requested_levels
    }
    scenario.result = SimulatorResponse(**result).model_dump(mode="json", by_alias=True)
    scenario.updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(scenario)
    scenario.target_career = career
    return _scenario_response(db, scenario)


@router.delete("/scenarios/{scenario_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scenario(
    scenario_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> None:
    scenario = db.scalar(
        select(SimulatorScenario).where(
            SimulatorScenario.id == scenario_id,
            SimulatorScenario.account_id == account.id,
        )
    )
    if scenario is None:
        raise HTTPException(status_code=404, detail="Scenario not found")
    db.delete(scenario)
    db.commit()


@router.post("/run", response_model=SimulatorResponse)
def simulate(
    request: SimulatorRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> SimulatorResponse:
    result = run_simulation(
        db,
        account.id,
        target_career=request.target_career,
        hypothetical_skills=request.hypothetical_skills,
        hypothetical_skill_levels=request.hypothetical_skill_levels,
        horizon_months=request.horizon_months,
        experience_months=request.experience_months,
        requested_location=request.location,
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Target career or individual profile not found")
    return SimulatorResponse(**result)
