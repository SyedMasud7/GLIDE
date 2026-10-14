"""Authenticated career scenario simulation."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_individual
from app.db.dependencies import get_db
from app.models.individual import IndividualAccount
from app.schemas.simulator import SimulatorRequest, SimulatorResponse
from app.services.simulator import run_simulation

router = APIRouter(prefix="/simulator", tags=["simulator"])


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
        horizon_months=request.horizon_months,
        requested_location=request.location,
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Target career or individual profile not found")
    return SimulatorResponse(**result)
