"""Save a verified copy of the GLIDE database and the uploaded resumes.

Run it from the backend folder's Python environment:

    python scripts/backup_database.py [target folder]

The default target is ~/GLIDE_Backups. Each run writes a new, private folder and never
changes the database or an older backup. The copy is private data: do not upload it.
"""

from __future__ import annotations

import hashlib
import os
import shutil
import subprocess
import sys
import tarfile
from datetime import datetime
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1] / "backend"
POSTGRES_APP = "/Applications/Postgres.app/Contents/Versions/latest/bin"


def _tool(name: str) -> str:
    path = shutil.which(name) or shutil.which(name, path=POSTGRES_APP)
    if path is None:
        sys.exit(f"{name} was not found. Install the PostgreSQL client tools first.")
    return path


def main() -> None:
    # Settings read backend/.env relative to the working folder.
    os.chdir(BACKEND)
    sys.path.insert(0, str(BACKEND))
    from sqlalchemy.engine import make_url

    from app.core.config import get_settings

    settings = get_settings()
    url = make_url(settings.database_url)
    # The password goes through the environment, so it never appears in a process list.
    environment = {
        **os.environ,
        "PGHOST": url.host or "localhost",
        "PGPORT": str(url.port or 5432),
        "PGUSER": url.username or "",
        "PGPASSWORD": url.password or "",
        "PGDATABASE": url.database or "",
    }
    target = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else Path.home() / "GLIDE_Backups"
    folder = target / f"{datetime.now():%Y-%m-%d_%H%M%S}_backup"
    folder.mkdir(parents=True, mode=0o700)
    dump = folder / "glide.dump"
    subprocess.run([_tool("pg_dump"), "-Fc", "-f", str(dump)], env=environment, check=True)
    listing = subprocess.run(
        [_tool("pg_restore"), "--list", str(dump)], check=True, capture_output=True, text=True
    ).stdout
    if "TABLE DATA public alembic_version" not in listing:
        sys.exit(f"The copy in {folder} is incomplete. Do not rely on it.")

    files = [dump]
    resumes = Path(settings.resume_storage_dir)
    if resumes.is_dir():
        archive = folder / "resumes.tar.gz"
        with tarfile.open(archive, "w:gz") as output:
            output.add(resumes, arcname="resumes")
        files.append(archive)
    lines = [f"{hashlib.sha256(file.read_bytes()).hexdigest()}  {file.name}" for file in files]
    checksums = folder / "SHA256SUMS"
    checksums.write_text("\n".join(lines) + "\n")
    for file in (*files, checksums):
        file.chmod(0o600)
    print(f"Backup saved in {folder}")


if __name__ == "__main__":
    main()
