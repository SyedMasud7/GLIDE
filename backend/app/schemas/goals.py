"""Career goal schemas."""

from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


class GoalMilestone(BaseModel):
    id: UUID
    title: Title
    completed: bool = False


class GoalRequest(BaseModel):
    title: Title
    description: str = Field(default="", max_length=2000)
    target_date: date = Field(alias="targetDate")
    status: Literal["active", "completed"] = "active"
    milestones: list[GoalMilestone] = Field(default_factory=list, max_length=50)

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class GoalResponse(GoalRequest):
    id: UUID
