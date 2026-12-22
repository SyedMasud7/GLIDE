"""PostgreSQL-backed model and ownership tests."""

from uuid import uuid4

import pytest
from alembic.script import ScriptDirectory
from database import BACKEND_ROOT
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.session import SessionLocal
from app.models import (
    Career,
    CareerDomain,
    CareerSkillRequirement,
    CareerTarget,
    IndividualAccount,
    IndividualProfile,
    OrganisationAccount,
    OrganisationProfile,
    Skill,
)


@pytest.fixture
def db_session() -> Session:
    """Use the configured PostgreSQL database and roll back every test."""

    with SessionLocal() as session:
        yield session
        session.rollback()


def test_all_domain_models_are_registered() -> None:
    expected = {
        "individual_accounts",
        "individual_profiles",
        "educations",
        "experiences",
        "skills",
        "individual_skills",
        "certifications",
        "individual_certifications",
        "career_targets",
        "organisation_accounts",
        "organisation_profiles",
        "career_domains",
        "careers",
        "career_skill_requirements",
        "skill_gaps",
        "portfolio_projects",
        "portfolios",
        "learning_items",
        "recommendations",
        "locations",
        "market_signals",
        "resumes",
        "resume_analyses",
        "career_readiness_snapshots",
    }

    assert expected <= set(Base.metadata.tables)


def test_individual_relationships_persist(db_session: Session) -> None:
    suffix = uuid4().hex
    domain = CareerDomain(name=f"Test Domain {suffix}", slug=f"test-domain-{suffix}")
    career = Career(
        name=f"Test Career {suffix}",
        slug=f"test-career-{suffix}",
        domain=domain,
    )
    skill = Skill(name=f"Test Skill {suffix}", slug=f"test-skill-{suffix}")
    requirement = CareerSkillRequirement(career=career, skill=skill, importance="high")
    account = IndividualAccount(email=f"individual-{suffix}@example.test")
    profile = IndividualProfile(
        first_name="Test",
        last_name="Individual",
        career_domain=domain,
        account=account,
        career_targets=[CareerTarget(career=career)],
    )
    db_session.add_all([profile, requirement])
    db_session.flush()

    loaded_profile = db_session.scalar(select(IndividualProfile).where(IndividualProfile.id == profile.id))

    assert loaded_profile is not None
    assert loaded_profile.account.id == account.id
    assert loaded_profile.career_domain.id == domain.id
    assert loaded_profile.career_targets[0].career.id == career.id
    assert requirement.skill.id == skill.id


def test_individual_and_organisation_ownership_are_separate(db_session: Session) -> None:
    suffix = uuid4().hex
    individual_account = IndividualAccount(email=f"person-{suffix}@example.test")
    organisation_account = OrganisationAccount(email=f"company-{suffix}@example.test")
    individual_profile = IndividualProfile(
        first_name="Individual",
        last_name="Owner",
        account=individual_account,
    )
    organisation_profile = OrganisationProfile(
        company_name=f"Organisation {suffix}",
        account=organisation_account,
    )
    db_session.add_all([individual_profile, organisation_profile])
    db_session.flush()

    assert individual_profile.account_id != organisation_profile.account_id
    assert (
        db_session.scalar(
            select(IndividualProfile).where(IndividualProfile.account_id == organisation_account.id)
        )
        is None
    )
    assert (
        db_session.scalar(
            select(OrganisationProfile).where(OrganisationProfile.account_id == individual_account.id)
        )
        is None
    )


def test_account_email_unique_constraint_is_enforced(db_session: Session) -> None:
    email = f"duplicate-{uuid4().hex}@example.test"
    db_session.add_all(
        [
            IndividualAccount(email=email),
            IndividualAccount(email=email),
        ]
    )

    with pytest.raises(IntegrityError):
        db_session.flush()

    db_session.rollback()


def test_database_is_at_expected_migration_revision(db_session: Session) -> None:
    revision = db_session.scalar(text("SELECT version_num FROM alembic_version"))

    assert revision == ScriptDirectory(str(BACKEND_ROOT / "migrations")).get_current_head()
