"""Isolated PostgreSQL databases for automated tests.

Every helper refuses a database whose name does not end in ``_test``, so tests
cannot reach development or production data by mistake.
"""

import os
import tempfile
from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL, make_url

from app.core.config import Settings

BACKEND_ROOT = Path(__file__).resolve().parents[1]
TEST_SUFFIX = "_test"


def resolve_test_url(environment_variable: str, default_name: str | None = None) -> URL:
    """Return the configured test URL, or derive one from the development URL."""

    configured = os.environ.get(environment_variable)
    if configured:
        url = make_url(configured)
    else:
        development = make_url(Settings().database_url)
        url = development.set(database=default_name or f"{development.database or 'glide'}{TEST_SUFFIX}")
    if not (url.database or "").endswith(TEST_SUFFIX):
        raise RuntimeError(f"The test database name must end with '{TEST_SUFFIX}'.")
    return url


def activate(url: URL) -> None:
    """Point application settings at ``url`` and at temporary upload storage.

    Call this before importing the application: settings are read only once.
    """

    os.environ["DATABASE_URL"] = url.render_as_string(hide_password=False)
    # Tests create hundreds of accounts from one address; the limits have their own tests.
    os.environ["MAX_FAILED_LOGINS"] = os.environ["MAX_REGISTRATIONS_PER_HOUR"] = "100000"
    os.environ["RESUME_STORAGE_DIR"] = tempfile.mkdtemp(prefix="glide-test-resumes-")


def create_and_migrate(url: URL) -> None:
    """Create the database when it is missing and migrate it to head."""

    from alembic import command
    from alembic.config import Config

    engine = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    try:
        with engine.connect() as connection:
            query = text("SELECT 1 FROM pg_database WHERE datname = :name")
            if not connection.scalar(query, {"name": url.database}):
                quoted = engine.dialect.identifier_preparer.quote(url.database)
                connection.execute(text(f"CREATE DATABASE {quoted}"))
    finally:
        engine.dispose()

    config = Config(str(BACKEND_ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_ROOT / "migrations"))
    command.upgrade(config, "head")
