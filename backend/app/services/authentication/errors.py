"""Authentication service errors translated by the API layer."""


class AccountAlreadyExistsError(Exception):
    """Raised when an account email already exists in its account table."""


class InvalidCredentialsError(Exception):
    """Raised for any invalid login credential combination."""
