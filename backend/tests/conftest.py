"""Pytest setup: import path plus an isolated, migrated test database.

The suite uses ``TEST_DATABASE_URL`` or, by default, ``<development database>_test``
on the same server. It never uses the development database itself.
"""

import sys
from pathlib import Path

import pytest

TESTS_ROOT = Path(__file__).resolve().parent
for path in (TESTS_ROOT, TESTS_ROOT.parent):
    if str(path) not in sys.path:
        sys.path.insert(0, str(path))

from database import activate, create_and_migrate, resolve_test_url  # noqa: E402

TEST_URL = resolve_test_url("TEST_DATABASE_URL")
activate(TEST_URL)


def pytest_sessionstart(session: pytest.Session) -> None:
    create_and_migrate(TEST_URL)
