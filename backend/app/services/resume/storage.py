"""Safe local storage for uploaded resume files."""

from __future__ import annotations

import hashlib
import shutil
import tempfile
import uuid
import zipfile
from dataclasses import dataclass
from pathlib import Path

from fastapi import UploadFile

from app.core.config import Settings, get_settings


class ResumeUploadError(ValueError):
    """A user-correctable upload validation failure."""

    def __init__(self, message: str, status_code: int) -> None:
        super().__init__(message)
        self.status_code = status_code


@dataclass(frozen=True)
class StoredUpload:
    path: Path
    storage_key: str
    file_name: str
    content_type: str | None
    size: int
    content_hash: str
    extension: str


class LocalResumeStorage:
    """Store generated keys below a configured directory, never user paths."""

    allowed_extensions = {".pdf", ".docx"}
    allowed_content_types = {
        ".pdf": "application/pdf",
        ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self.root = Path(self.settings.resume_storage_dir).expanduser().resolve()
        self.temp_root = self.root / ".tmp"

    def store(self, upload: UploadFile, profile_id: uuid.UUID) -> StoredUpload:
        file_name = Path(upload.filename or "").name
        extension = Path(file_name).suffix.lower()
        if extension not in self.allowed_extensions:
            raise ResumeUploadError("Only PDF and DOCX resumes are supported", 415)
        expected_type = self.allowed_content_types[extension]
        if upload.content_type and upload.content_type != expected_type:
            raise ResumeUploadError("The uploaded content type does not match the file extension", 415)

        self.temp_root.mkdir(parents=True, exist_ok=True)
        final_directory = self.root / str(profile_id)
        temp_path: Path | None = None
        digest = hashlib.sha256()
        size = 0
        first_chunk = b""
        try:
            with tempfile.NamedTemporaryFile(dir=self.temp_root, prefix="resume-", delete=False) as temporary:
                temp_path = Path(temporary.name)
                while True:
                    chunk = upload.file.read(1024 * 1024)
                    if not chunk:
                        break
                    if not first_chunk:
                        first_chunk = chunk[:512]
                    size += len(chunk)
                    if size > self.settings.resume_max_size_bytes:
                        raise ResumeUploadError("The resume exceeds the maximum allowed size", 413)
                    digest.update(chunk)
                    temporary.write(chunk)
            if size == 0:
                raise ResumeUploadError("The uploaded resume is empty", 400)
            self._validate_signature(extension, first_chunk, temp_path)
            final_directory.mkdir(parents=True, exist_ok=True)
            storage_key = f"{profile_id}/{uuid.uuid4().hex}{extension}"
            final_path = self.root / storage_key
            shutil.move(str(temp_path), str(final_path))
            temp_path = None
            return StoredUpload(
                final_path,
                storage_key,
                file_name[:255],
                upload.content_type,
                size,
                digest.hexdigest(),
                extension,
            )
        finally:
            if temp_path is not None:
                temp_path.unlink(missing_ok=True)

    @staticmethod
    def _validate_signature(extension: str, first_chunk: bytes, path: Path) -> None:
        if extension == ".pdf" and not first_chunk.startswith(b"%PDF"):
            raise ResumeUploadError("The uploaded file is not a valid PDF", 400)
        if extension == ".docx" and (not first_chunk.startswith(b"PK") or not zipfile.is_zipfile(path)):
            raise ResumeUploadError("The uploaded file is not a valid DOCX", 400)

    def remove(self, storage_key: str) -> None:
        candidate = (self.root / storage_key).resolve()
        if self.root not in candidate.parents:
            return
        candidate.unlink(missing_ok=True)
