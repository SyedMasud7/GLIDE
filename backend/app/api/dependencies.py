"""Reusable authentication and account-isolation dependencies."""

from typing import Any
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.security import InvalidTokenError, decode_access_token
from app.db.dependencies import get_db
from app.models.individual import IndividualAccount
from app.models.organisation import OrganisationAccount

bearer_scheme = HTTPBearer(auto_error=False)


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid authentication credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )


def _forbidden_account_type() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Account type is not authorized for this resource",
    )


def _get_account(
    credentials: HTTPAuthorizationCredentials | None,
    db: Session,
    *,
    expected_type: str,
    model: Any,
) -> Any:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized()
    try:
        payload = decode_access_token(credentials.credentials)
        if payload["account_type"] != expected_type:
            raise _forbidden_account_type()
        account_id = UUID(str(payload["sub"]))
        account = db.get(model, account_id)
        if (
            account is None
            or not account.is_active
            or account.token_version != payload["ver"]
        ):
            raise _unauthorized()
        return account
    except HTTPException:
        raise
    except (InvalidTokenError, ValueError, TypeError, KeyError):
        raise _unauthorized()


def get_current_individual(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> IndividualAccount:
    """Require a valid active individual token."""

    return _get_account(
        credentials,
        db,
        expected_type="individual",
        model=IndividualAccount,
    )


def get_current_organisation(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> OrganisationAccount:
    """Require a valid active organisation token."""

    return _get_account(
        credentials,
        db,
        expected_type="organisation",
        model=OrganisationAccount,
    )
