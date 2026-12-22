"""Individual account and career evidence models."""

from __future__ import annotations

from datetime import date, datetime
from uuid import UUID
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    false,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import ModelBase
from app.models.simulator import SimulatorScenario

if TYPE_CHECKING:
    from app.models.analytics import CareerReadinessSnapshot
    from app.models.career import Career, CareerDomain, CareerSkillRequirement
    from app.models.learning import Recommendation
    from app.models.market import Location, MarketSignal
    from app.models.resume import Resume


class IndividualAccount(ModelBase):
    __tablename__ = "individual_accounts"

    email: Mapped[str] = mapped_column(String(320), unique=True, nullable=False)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    account_type: Mapped[str] = mapped_column(
        String(30),
        default="student",
        server_default="student",
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    token_version: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default="0",
        nullable=False,
    )
    last_logout_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    profile: Mapped[IndividualProfile | None] = relationship(
        back_populates="account",
        uselist=False,
        cascade="all, delete-orphan",
    )
    simulator_scenarios: Mapped[list[SimulatorScenario]] = relationship(
        back_populates="account",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class IndividualProfile(ModelBase):
    __tablename__ = "individual_profiles"

    account_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_accounts.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    headline: Mapped[str | None] = mapped_column(String(255), nullable=True)
    interests: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
    career_domain_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("career_domains.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    location_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("locations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    account: Mapped[IndividualAccount] = relationship(back_populates="profile")
    career_domain: Mapped[CareerDomain | None] = relationship(back_populates="individual_profiles")
    location: Mapped[Location | None] = relationship(back_populates="individual_profiles")
    education: Mapped[list[Education]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    experience: Mapped[list[Experience]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    skills: Mapped[list[IndividualSkill]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    certifications: Mapped[list[IndividualCertification]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    career_targets: Mapped[list[CareerTarget]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    skill_gaps: Mapped[list[SkillGap]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    portfolio_projects: Mapped[list[PortfolioProject]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    portfolio: Mapped[Portfolio | None] = relationship(
        back_populates="profile",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    resumes: Mapped[list[Resume]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    recommendations: Mapped[list[Recommendation]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    readiness_snapshots: Mapped[list[CareerReadinessSnapshot]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class Education(ModelBase):
    __tablename__ = "educations"

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    institution: Mapped[str] = mapped_column(String(255), nullable=False)
    degree: Mapped[str | None] = mapped_column(String(150), nullable=True)
    field_of_study: Mapped[str | None] = mapped_column(String(150), nullable=True)
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    profile: Mapped[IndividualProfile] = relationship(back_populates="education")


class Experience(ModelBase):
    __tablename__ = "experiences"

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    company_name: Mapped[str] = mapped_column(String(255), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    location_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("locations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    profile: Mapped[IndividualProfile] = relationship(back_populates="experience")
    location: Mapped[Location | None] = relationship(back_populates="experiences")


class Skill(ModelBase):
    __tablename__ = "skills"

    name: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(180), unique=True, nullable=False)
    category: Mapped[str] = mapped_column(
        String(80),
        default="Other",
        server_default="Other",
        nullable=False,
        index=True,
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    individual_skills: Mapped[list[IndividualSkill]] = relationship(back_populates="skill")
    career_requirements: Mapped[list[CareerSkillRequirement]] = relationship(back_populates="skill")
    skill_gaps: Mapped[list[SkillGap]] = relationship(back_populates="skill")
    market_signals: Mapped[list[MarketSignal]] = relationship(back_populates="skill")


class IndividualSkill(ModelBase):
    __tablename__ = "individual_skills"
    __table_args__ = (UniqueConstraint("profile_id", "skill_id", name="uq_individual_skills_profile_skill"),)

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    skill_id: Mapped[UUID] = mapped_column(
        ForeignKey("skills.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    proficiency_level: Mapped[str | None] = mapped_column(String(50), nullable=True)
    years_experience: Mapped[int | None] = mapped_column(Integer, nullable=True)
    source: Mapped[str | None] = mapped_column(String(100), nullable=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    evidence: Mapped[str | None] = mapped_column(Text, nullable=True)

    profile: Mapped[IndividualProfile] = relationship(back_populates="skills")
    skill: Mapped[Skill] = relationship(back_populates="individual_skills")


class Certification(ModelBase):
    __tablename__ = "certifications"
    __table_args__ = (UniqueConstraint("name", "issuer", name="uq_certifications_name_issuer"),)

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    issuer: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    url: Mapped[str | None] = mapped_column(String(2048), nullable=True)

    individual_certifications: Mapped[list[IndividualCertification]] = relationship(
        back_populates="certification"
    )


class IndividualCertification(ModelBase):
    __tablename__ = "individual_certifications"
    __table_args__ = (
        UniqueConstraint(
            "profile_id", "certification_id", name="uq_individual_certifications_profile_certification"
        ),
    )

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    certification_id: Mapped[UUID] = mapped_column(
        ForeignKey("certifications.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    credential_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    issued_at: Mapped[date | None] = mapped_column(Date, nullable=True)
    expires_at: Mapped[date | None] = mapped_column(Date, nullable=True)

    profile: Mapped[IndividualProfile] = relationship(back_populates="certifications")
    certification: Mapped[Certification] = relationship(back_populates="individual_certifications")


class CareerTarget(ModelBase):
    __tablename__ = "career_targets"
    __table_args__ = (UniqueConstraint("profile_id", "career_id", name="uq_career_targets_profile_career"),)

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    career_id: Mapped[UUID] = mapped_column(
        ForeignKey("careers.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    priority: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="active", nullable=False)
    target_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    profile: Mapped[IndividualProfile] = relationship(back_populates="career_targets")
    career: Mapped[Career] = relationship(back_populates="career_targets")


class IndividualGoal(ModelBase):
    """A career goal the person set, with their own milestones."""

    __tablename__ = "individual_goals"

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", server_default="", nullable=False)
    target_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active", server_default="active", nullable=False)
    milestones: Mapped[list] = mapped_column(
        JSONB, default=list, server_default=text("'[]'::jsonb"), nullable=False
    )


class SkillGap(ModelBase):
    __tablename__ = "skill_gaps"
    __table_args__ = (
        UniqueConstraint("profile_id", "career_id", "skill_id", name="uq_skill_gaps_profile_career_skill"),
    )

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    career_id: Mapped[UUID] = mapped_column(
        ForeignKey("careers.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    skill_id: Mapped[UUID] = mapped_column(
        ForeignKey("skills.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    importance: Mapped[str | None] = mapped_column(String(50), nullable=True)
    current_level: Mapped[str | None] = mapped_column(String(50), nullable=True)
    target_level: Mapped[str | None] = mapped_column(String(50), nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="open", nullable=False)

    profile: Mapped[IndividualProfile] = relationship(back_populates="skill_gaps")
    career: Mapped[Career] = relationship(back_populates="skill_gaps")
    skill: Mapped[Skill] = relationship(back_populates="skill_gaps")


class PortfolioProject(ModelBase):
    __tablename__ = "portfolio_projects"

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    repository_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    started_at: Mapped[date | None] = mapped_column(Date, nullable=True)
    completed_at: Mapped[date | None] = mapped_column(Date, nullable=True)
    content: Mapped[str | None] = mapped_column(Text, nullable=True)
    outcomes: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str | None] = mapped_column(String(100), nullable=True)
    role: Mapped[str | None] = mapped_column(String(150), nullable=True)
    date_label: Mapped[str | None] = mapped_column(String(100), nullable=True)
    skills: Mapped[list[str]] = mapped_column(
        JSONB, default=list, server_default=text("'[]'::jsonb"), nullable=False
    )
    image_urls: Mapped[list[str]] = mapped_column(
        JSONB, default=list, server_default=text("'[]'::jsonb"), nullable=False
    )
    extra_sections: Mapped[list[dict[str, str]]] = mapped_column(
        JSONB, default=list, server_default=text("'[]'::jsonb"), nullable=False
    )
    # Drafts and project blueprints are private and never count as career evidence.
    is_public: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false(), nullable=False)

    profile: Mapped[IndividualProfile] = relationship(back_populates="portfolio_projects")


class Portfolio(ModelBase):
    """Public portfolio page settings; one per individual profile."""

    __tablename__ = "portfolios"
    __table_args__ = (
        UniqueConstraint("profile_id", name="uq_portfolios_profile_id"),
        UniqueConstraint("slug", name="uq_portfolios_slug"),
    )

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"), nullable=False
    )
    slug: Mapped[str] = mapped_column(String(60), nullable=False)
    headline: Mapped[str | None] = mapped_column(String(255), nullable=True)
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_published: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false(), nullable=False)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    profile: Mapped[IndividualProfile] = relationship(back_populates="portfolio")
