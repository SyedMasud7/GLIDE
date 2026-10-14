"""Authentication workflows shared by the FastAPI auth router."""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models.individual import IndividualAccount, IndividualProfile
from app.models.organisation import OrganisationAccount, OrganisationProfile
from app.schemas.accounts import IndividualRegistrationRequest, OrganisationRegistrationRequest
from app.services.authentication.errors import AccountAlreadyExistsError, InvalidCredentialsError


def normalize_email(email: str) -> str:
    """Apply the canonical email normalization used by every auth workflow."""

    return email.strip().lower()


def register_individual(db: Session, request: IndividualRegistrationRequest) -> IndividualAccount:
    email = normalize_email(request.email)
    if db.scalar(select(IndividualAccount.id).where(IndividualAccount.email == email)) is not None:
        raise AccountAlreadyExistsError

    account = IndividualAccount(
        email=email,
        password_hash=hash_password(request.password.get_secret_value()),
        account_type=request.account_type.value,
        profile=IndividualProfile(
            first_name=request.first_name.strip(),
            last_name=request.last_name.strip(),
            headline=request.headline,
        ),
    )
    db.add(account)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AccountAlreadyExistsError from exc
    db.refresh(account)
    return account


def register_organisation(db: Session, request: OrganisationRegistrationRequest) -> OrganisationAccount:
    email = normalize_email(request.email)
    if db.scalar(select(OrganisationAccount.id).where(OrganisationAccount.email == email)) is not None:
        raise AccountAlreadyExistsError

    account = OrganisationAccount(
        email=email,
        password_hash=hash_password(request.password.get_secret_value()),
        organisation_type=request.organisation_type.value,
        profile=OrganisationProfile(
            company_name=request.company_name.strip(),
            industry=request.industry,
            size=request.size,
        ),
    )
    db.add(account)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AccountAlreadyExistsError from exc
    db.refresh(account)
    return account


def authenticate_individual(db: Session, email: str, password: str) -> IndividualAccount:
    account = db.scalar(
        select(IndividualAccount).where(IndividualAccount.email == normalize_email(email))
    )
    if account is None or not account.is_active or not verify_password(password, account.password_hash):
        raise InvalidCredentialsError
    return account


def authenticate_organisation(db: Session, email: str, password: str) -> OrganisationAccount:
    account = db.scalar(
        select(OrganisationAccount).where(OrganisationAccount.email == normalize_email(email))
    )
    if account is None or not account.is_active or not verify_password(password, account.password_hash):
        raise InvalidCredentialsError
    return account


def logout_individual(db: Session, account: IndividualAccount) -> None:
    account.token_version += 1
    account.last_logout_at = datetime.now(timezone.utc)
    db.commit()


def logout_organisation(db: Session, account: OrganisationAccount) -> None:
    account.token_version += 1
    account.last_logout_at = datetime.now(timezone.utc)
    db.commit()
