"""Higher-education setup and cohort analysis schemas."""

from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from pydantic.alias_generators import to_camel

from app.schemas.hiring import CareerHiring, HiringSummary
from app.schemas.learning import CourseResponse
from app.schemas.portfolio import WebUrl

StudentCount = Annotated[int, Field(ge=0, le=100_000)]
ProgrammeName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=150)]
ProgrammeCode = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=1, max_length=20, pattern=r"^[A-Za-z0-9][A-Za-z0-9 &().-]*$"
    ),
]
ShortName = Annotated[str, StringConstraints(strip_whitespace=True, max_length=30)]
ResultSource = Literal["recorded", "demonstration"]
CountSource = Literal["provided", "seats", "demonstration", "mixed"]
AcademicYear = Annotated[str, StringConstraints(pattern=r"^20\d{2}-\d{2}$")]


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class Placement(CamelModel):
    """Published totals for one academic year, such as 2025-26. Pay is in lakh rupees a year."""

    academic_year: AcademicYear
    eligible: StudentCount
    placed: StudentCount
    offers: StudentCount | None = None
    companies: StudentCount | None = None
    highest_lakh: float | None = Field(default=None, ge=0, le=1000)
    median_lakh: float | None = Field(default=None, ge=0, le=1000)

    @model_validator(mode="after")
    def placed_students_were_eligible(self) -> "Placement":
        if self.placed > self.eligible:
            raise ValueError("Students placed cannot be more than students eligible")
        return self


class ProgrammeRequest(CamelModel):
    id: UUID | None = None
    name: ProgrammeName
    code: ProgrammeCode
    # Left empty, GLIDE suggests roles from the programme name.
    career_ids: list[UUID] = Field(default_factory=list, max_length=10)
    # Left out, a stored programme keeps its length and a new one lasts four years.
    duration_years: Annotated[int, Field(ge=1, le=5)] | None = None
    # One number for each year. Left out, GLIDE uses a labelled estimate.
    students: Annotated[list[StudentCount], Field(min_length=1, max_length=5)] | None = None
    # Seats approved for one year. Left out, the stored value stays.
    approved_seats: StudentCount | None = None
    # Left out, the stored placement results stay. An empty list removes them.
    placements: list[Placement] | None = Field(default=None, max_length=10)

    @model_validator(mode="after")
    def one_placement_row_per_year(self) -> "ProgrammeRequest":
        years = [item.academic_year for item in self.placements or []]
        if len(set(years)) != len(years):
            raise ValueError("Enter each academic year once")
        return self


class InstitutionSetupRequest(CamelModel):
    short_name: ShortName | None = None
    approximate_students: int = Field(ge=1, le=200_000)
    placement_source_url: WebUrl | None = None
    programmes: list[ProgrammeRequest] = Field(min_length=1, max_length=40)

    @model_validator(mode="after")
    def programmes_are_distinct(self) -> "InstitutionSetupRequest":
        for label, values in (
            ("name", [item.name.casefold() for item in self.programmes]),
            ("short code", [item.code.casefold() for item in self.programmes]),
            ("record", [item.id for item in self.programmes if item.id is not None]),
        ):
            if len(set(values)) != len(values):
                raise ValueError(f"Each programme needs its own {label}")
        return self


class CareerOption(CamelModel):
    id: UUID
    name: str


class ProgrammeResponse(CamelModel):
    id: UUID
    name: str
    code: str
    careers: list[CareerOption]
    students: list[int]
    count_source: Literal["provided", "seats", "demonstration"]
    approved_seats: int | None = None
    duration_years: int
    placements: list[Placement] = Field(default_factory=list)


class InstitutionSetupResponse(CamelModel):
    configured: bool
    short_name: str | None = None
    approximate_students: int | None = None
    programmes: list[ProgrammeResponse] = Field(default_factory=list)
    recorded_results: int = 0
    placement_source_url: str | None = None
    career_options: list[CareerOption]


class RecordImportResponse(CamelModel):
    recorded_results: int


class InstitutionTotals(CamelModel):
    students: int
    students_with_results: int
    readiness_percent: float | None
    evidence_percent: float | None
    critical_gaps: int
    high_gaps: int
    project_percent: float | None
    certification_percent: float | None
    learning_percent: float | None


class YearSummary(CamelModel):
    year: int
    students: int
    readiness_percent: float | None


class ProgrammeSummary(CamelModel):
    id: UUID
    name: str
    code: str
    students: int
    readiness_percent: float | None
    largest_gap: str | None
    years: list[YearSummary]


class SkillSummary(CamelModel):
    skill_id: UUID
    skill: str
    category: str
    programmes: list[str]
    students: int
    evidence_percent: float | None
    average_level: float | None
    required_level: float | None
    gap: float | None
    severity: Literal["Critical", "High", "Moderate", "Healthy"] | None
    # Average hiring change of all careers in GLIDE that need the skill.
    hiring_change_percent: float | None
    career_count: int


class CategorySummary(CamelModel):
    category: str
    average_level: float | None
    required_level: float | None
    skill_count: int


class RoleSkill(CamelModel):
    skill: str
    required: bool
    required_level: float
    average_level: float | None


class RoleSummary(CamelModel):
    career_id: UUID
    career: str
    domain: str
    programmes: list[str]
    students: int
    readiness_percent: float | None
    hiring: CareerHiring | None
    skills: list[RoleSkill]


class PrioritySummary(SkillSummary):
    courses: list[CourseResponse]


class ThemeSkill(CamelModel):
    skill: str
    in_programmes: bool
    average_level: float | None


class EmergingThemeSummary(CamelModel):
    name: str
    rationale: str
    skills: list[ThemeSkill]
    programmes: list[str]


class PlacementSummary(CamelModel):
    """The latest published year, and the share placed the year before when it is known."""

    programme: str
    code: str
    academic_year: str
    eligible: int
    placed: int
    placed_percent: float | None
    offers: int | None
    companies: int | None
    highest_lakh: float | None
    median_lakh: float | None
    previous_year: str | None
    previous_placed_percent: float | None


class PlacementResults(CamelModel):
    source_url: str | None
    academic_year: str
    eligible: int
    placed: int
    placed_percent: float | None
    programmes: list[PlacementSummary]


class ProgrammeOption(CamelModel):
    id: UUID
    name: str
    code: str
    duration_years: int


class InstitutionAnalyticsResponse(CamelModel):
    name: str
    short_name: str | None
    location: str | None
    approximate_students: int
    programme_options: list[ProgrammeOption]
    result_source: ResultSource
    count_source: CountSource
    notice: str
    totals: InstitutionTotals
    programmes: list[ProgrammeSummary]
    years: list[YearSummary]
    skills: list[SkillSummary]
    categories: list[CategorySummary]
    roles: list[RoleSummary]
    priorities: list[PrioritySummary]
    emerging: list[EmergingThemeSummary]
    placements: PlacementResults | None
    market: HiringSummary
