"""Password hashing and signed access-token helpers."""

from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from app.core.config import get_settings

password_hasher = PasswordHasher()


class InvalidTokenError(Exception):
    """Raised when an access token is missing, invalid, or expired."""


def hash_password(password: str) -> str:
    """Hash a password with Argon2id using the library's secure defaults."""

    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    """Verify a password without exposing hash or verifier details."""

    if not password_hash:
        return False
    try:
        return password_hasher.verify(password_hash, password)
    except (InvalidHashError, VerificationError, VerifyMismatchError):
        return False


def _signing_key() -> str:
    settings = get_settings()
    if not settings.secret_key:
        raise RuntimeError("SECRET_KEY must be configured before authentication is used")
    if settings.environment.lower() in {"staging", "production"} and len(settings.secret_key) < 32:
        raise RuntimeError("SECRET_KEY must be at least 32 characters in staging or production")
    return settings.secret_key


def create_access_token(
    *,
    subject: UUID,
    account_type: str,
    token_version: int,
) -> tuple[str, int]:
    """Create a short-lived token tied to one account and token version."""

    settings = get_settings()
    issued_at = datetime.now(timezone.utc)
    expires_at = issued_at + timedelta(minutes=settings.access_token_expire_minutes)
    payload: dict[str, Any] = {
        "sub": str(subject),
        "account_type": account_type,
        "ver": token_version,
        "iat": issued_at,
        "exp": expires_at,
    }
    token = jwt.encode(payload, _signing_key(), algorithm=settings.jwt_algorithm)
    return token, settings.access_token_expire_minutes * 60


def decode_access_token(token: str) -> dict[str, Any]:
    """Decode and validate required access-token claims."""

    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            _signing_key(),
            algorithms=[settings.jwt_algorithm],
            options={"require": ["sub", "account_type", "ver", "iat", "exp"]},
        )
        UUID(str(payload["sub"]))
        if not isinstance(payload["account_type"], str) or not isinstance(payload["ver"], int):
            raise InvalidTokenError
        return payload
    except (jwt.PyJWTError, KeyError, ValueError, TypeError, RuntimeError) as exc:
        raise InvalidTokenError from exc
