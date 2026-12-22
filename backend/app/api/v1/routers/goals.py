"""Career goals owned by the signed-in Individual."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_individual
from app.api.v1.routers.profiles import _get_profile
from app.db.dependencies import get_db
from app.models.individual import IndividualAccount, IndividualGoal, IndividualProfile
from app.schemas.goals import GoalRequest, GoalResponse

router = APIRouter(prefix="/individual/goals", tags=["goals"])

MAX_GOALS = 100


def _current_profile(
    account: IndividualAccount = Depends(get_current_individual), db: Session = Depends(get_db)
) -> IndividualProfile:
    return _get_profile(db, account)


def _owned_goal(
    goal_id: UUID, profile: IndividualProfile = Depends(_current_profile), db: Session = Depends(get_db)
) -> IndividualGoal:
    goal = db.scalar(
        select(IndividualGoal).where(IndividualGoal.id == goal_id, IndividualGoal.profile_id == profile.id)
    )
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    return goal


@router.get("", response_model=list[GoalResponse])
def list_goals(
    profile: IndividualProfile = Depends(_current_profile), db: Session = Depends(get_db)
) -> list[IndividualGoal]:
    return list(
        db.scalars(
            select(IndividualGoal)
            .where(IndividualGoal.profile_id == profile.id)
            .order_by(IndividualGoal.target_date, IndividualGoal.created_at)
        )
    )


@router.post("", response_model=GoalResponse, status_code=status.HTTP_201_CREATED)
def create_goal(
    request: GoalRequest,
    profile: IndividualProfile = Depends(_current_profile),
    db: Session = Depends(get_db),
) -> IndividualGoal:
    count = db.scalar(select(func.count()).where(IndividualGoal.profile_id == profile.id)) or 0
    if count >= MAX_GOALS:
        raise HTTPException(status_code=409, detail=f"You can keep up to {MAX_GOALS} goals")
    goal = IndividualGoal(profile_id=profile.id, **request.model_dump(mode="json", exclude={"target_date"}))
    goal.target_date = request.target_date
    db.add(goal)
    db.commit()
    return goal


@router.put("/{goal_id}", response_model=GoalResponse)
def update_goal(
    request: GoalRequest, goal: IndividualGoal = Depends(_owned_goal), db: Session = Depends(get_db)
) -> IndividualGoal:
    for field, value in request.model_dump(mode="json", exclude={"target_date"}).items():
        setattr(goal, field, value)
    goal.target_date = request.target_date
    db.commit()
    return goal


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(goal: IndividualGoal = Depends(_owned_goal), db: Session = Depends(get_db)) -> None:
    db.delete(goal)
    db.commit()
