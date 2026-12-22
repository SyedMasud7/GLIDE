"""Free-course response shared by both portals."""

from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class CourseResponse(BaseModel):
    title: str
    provider: str
    url: str
    level: str
    certificate: str
    free_to_study: bool = Field(default=True, alias="freeToStudy")
    reviewed_on: date = Field(alias="reviewedOn")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)
