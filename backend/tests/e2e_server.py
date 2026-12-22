"""API server for browser tests, backed by its own disposable database.

Started by ``frontend/playwright.config.ts``. It uses ``E2E_DATABASE_URL`` or
``glide_e2e_test``, and never the development database.
"""

import os
import sys
from pathlib import Path

TESTS_ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(TESTS_ROOT.parent), str(TESTS_ROOT)]

from database import activate, create_and_migrate, resolve_test_url  # noqa: E402

if __name__ == "__main__":
    import uvicorn

    url = resolve_test_url("E2E_DATABASE_URL", "glide_e2e_test")
    activate(url)
    os.environ.setdefault("FRONTEND_URL", "http://localhost:5174")
    create_and_migrate(url)
    uvicorn.run("app.main:app", host="127.0.0.1", port=int(os.environ.get("E2E_API_PORT", "8001")))
