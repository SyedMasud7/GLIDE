"""SQLAlchemy models registered with Alembic metadata."""

from app.db.base import Base
from app.models.analytics import CareerReadinessSnapshot
from app.models.career import Career, CareerDomain, CareerSkillRequirement
from app.models.individual import (
    CareerTarget,
    Certification,
    Education,
    Experience,
    IndividualAccount,
    IndividualCertification,
    IndividualGoal,
    IndividualProfile,
    IndividualSkill,
    Portfolio,
    PortfolioProject,
    Skill,
    SkillGap,
)
from app.models.institution import CohortRecord, Institution, InstitutionCohort, InstitutionProgramme
from app.models.learning import LearningItem, Recommendation
from app.models.market import Location, MarketSignal
from app.models.organisation import OrganisationAccount, OrganisationProfile
from app.models.resume import Resume, ResumeAnalysis
from app.models.simulator import SimulatorScenario

__all__ = [
    "Base",
    "Career",
    "CareerDomain",
    "CareerReadinessSnapshot",
    "CareerSkillRequirement",
    "CareerTarget",
    "Certification",
    "CohortRecord",
    "Education",
    "Experience",
    "IndividualAccount",
    "IndividualCertification",
    "IndividualGoal",
    "IndividualProfile",
    "IndividualSkill",
    "Institution",
    "InstitutionCohort",
    "InstitutionProgramme",
    "LearningItem",
    "Location",
    "MarketSignal",
    "OrganisationAccount",
    "OrganisationProfile",
    "Portfolio",
    "PortfolioProject",
    "Recommendation",
    "Resume",
    "ResumeAnalysis",
    "Skill",
    "SkillGap",
    "SimulatorScenario",
]
