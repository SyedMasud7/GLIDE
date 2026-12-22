"""Individual and organisation authentication endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_individual, get_current_organisation
from app.core.rate_limit import check_login, failed_logins, limit_registrations, login_key
from app.core.security import create_access_token
from app.db.dependencies import get_db
from app.models.individual import IndividualAccount, IndividualProfile
from app.models.organisation import OrganisationAccount, OrganisationProfile
from app.schemas.accounts import (
    IndividualAuthResponse,
    IndividualLoginRequest,
    IndividualRegistrationRequest,
    IndividualSessionResponse,
    IndividualUserResponse,
    LogoutResponse,
    OrganisationAuthResponse,
    OrganisationLoginRequest,
    OrganisationRegistrationRequest,
    OrganisationSessionResponse,
    OrganisationUserResponse,
)
from app.schemas.accounts import IndividualProfileSummary, OrganisationProfileSummary
from app.services.authentication.errors import AccountAlreadyExistsError, InvalidCredentialsError
from app.services.authentication.service import (
    authenticate_individual,
    authenticate_organisation,
    logout_individual,
    logout_organisation,
    register_individual,
    register_organisation,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _individual_response(account: IndividualAccount) -> IndividualUserResponse:
    profile = account.profile
    return IndividualUserResponse(
        id=account.id,
        email=account.email,
        accountType=account.account_type,
        firstName=profile.first_name if profile else None,
        lastName=profile.last_name if profile else None,
        profile=profile,
    )


def _organisation_response(account: OrganisationAccount) -> OrganisationUserResponse:
    profile = account.profile
    return OrganisationUserResponse(
        id=account.id,
        email=account.email,
        organisationType=account.organisation_type,
        companyName=profile.company_name if profile else None,
        profile=profile,
    )


def _account_exists_response() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="An account with that email or organisation name already exists",
    )


def _invalid_credentials_response() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid email or password",
        headers={"WWW-Authenticate": "Bearer"},
    )


@router.post(
    "/individual/register",
    response_model=IndividualAuthResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(limit_registrations)],
)
def register_individual_account(
    request: IndividualRegistrationRequest,
    db: Session = Depends(get_db),
) -> IndividualAuthResponse:
    try:
        account = register_individual(db, request)
    except AccountAlreadyExistsError:
        raise _account_exists_response() from None

    token, expires_in = create_access_token(
        subject=account.id,
        account_type="individual",
        token_version=account.token_version,
    )
    return IndividualAuthResponse(
        token=token,
        expiresIn=expires_in,
        user=_individual_response(account),
    )


@router.post("/individual/login", response_model=IndividualAuthResponse)
def login_individual(
    request: IndividualLoginRequest,
    connection: Request,
    db: Session = Depends(get_db),
) -> IndividualAuthResponse:
    key = login_key(connection, "individual", str(request.email))
    check_login(key)
    try:
        account = authenticate_individual(db, request.email, request.password.get_secret_value())
    except InvalidCredentialsError:
        failed_logins.add(key)
        raise _invalid_credentials_response() from None
    failed_logins.clear(key)

    token, expires_in = create_access_token(
        subject=account.id,
        account_type="individual",
        token_version=account.token_version,
    )
    return IndividualAuthResponse(
        token=token,
        expiresIn=expires_in,
        user=_individual_response(account),
    )


@router.post("/individual/logout", response_model=LogoutResponse)
def logout_current_individual(
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> LogoutResponse:
    logout_individual(db, account)
    return LogoutResponse()


@router.get("/individual/me", response_model=IndividualSessionResponse)
@router.get("/individual/session", response_model=IndividualSessionResponse)
def current_individual(
    account: IndividualAccount = Depends(get_current_individual),
) -> IndividualSessionResponse:
    return IndividualSessionResponse(user=_individual_response(account))


@router.get("/individual/profile/{profile_id}", response_model=IndividualProfileSummary)
def get_individual_profile(
    profile_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> IndividualProfileSummary:
    profile = db.scalar(
        select(IndividualProfile).where(
            IndividualProfile.id == profile_id,
            IndividualProfile.account_id == account.id,
        )
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    return IndividualProfileSummary.model_validate(profile)


@router.post(
    "/organisation/register",
    response_model=OrganisationAuthResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(limit_registrations)],
)
def register_organisation_account(
    request: OrganisationRegistrationRequest,
    db: Session = Depends(get_db),
) -> OrganisationAuthResponse:
    try:
        account = register_organisation(db, request)
    except AccountAlreadyExistsError:
        raise _account_exists_response() from None

    token, expires_in = create_access_token(
        subject=account.id,
        account_type="organisation",
        token_version=account.token_version,
    )
    return OrganisationAuthResponse(
        token=token,
        expiresIn=expires_in,
        organisation=_organisation_response(account),
    )


@router.post("/organisation/login", response_model=OrganisationAuthResponse)
def login_organisation(
    request: OrganisationLoginRequest,
    connection: Request,
    db: Session = Depends(get_db),
) -> OrganisationAuthResponse:
    key = login_key(connection, "organisation", str(request.email))
    check_login(key)
    try:
        account = authenticate_organisation(db, request.email, request.password.get_secret_value())
    except InvalidCredentialsError:
        failed_logins.add(key)
        raise _invalid_credentials_response() from None
    failed_logins.clear(key)

    token, expires_in = create_access_token(
        subject=account.id,
        account_type="organisation",
        token_version=account.token_version,
    )
    return OrganisationAuthResponse(
        token=token,
        expiresIn=expires_in,
        organisation=_organisation_response(account),
    )


@router.post("/organisation/logout", response_model=LogoutResponse)
def logout_current_organisation(
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> LogoutResponse:
    logout_organisation(db, account)
    return LogoutResponse()


@router.get("/organisation/me", response_model=OrganisationSessionResponse)
@router.get("/organisation/session", response_model=OrganisationSessionResponse)
def current_organisation(
    account: OrganisationAccount = Depends(get_current_organisation),
) -> OrganisationSessionResponse:
    return OrganisationSessionResponse(organisation=_organisation_response(account))


@router.get("/organisation/profile/{profile_id}", response_model=OrganisationProfileSummary)
def get_organisation_profile(
    profile_id: UUID,
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> OrganisationProfileSummary:
    profile = db.scalar(
        select(OrganisationProfile).where(
            OrganisationProfile.id == profile_id,
            OrganisationProfile.account_id == account.id,
        )
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organisation profile not found")
    return OrganisationProfileSummary.model_validate(profile)
