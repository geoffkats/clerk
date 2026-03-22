# -*- coding: utf-8 -*-
"""File upload endpoint for multimodal chat — stores files in WORKING_DIR/uploads/."""
from __future__ import annotations

import hashlib
import mimetypes
import os
import uuid
from pathlib import Path

from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import FileResponse

from ...constant import WORKING_DIR

router = APIRouter(prefix="/files", tags=["files"])

_UPLOADS_DIR = WORKING_DIR / "uploads"
_MAX_SIZE = 20 * 1024 * 1024  # 20 MB

_ALLOWED_MIME_PREFIXES = (
    "image/",
    "audio/",
    "video/",
    "text/plain",
    "application/pdf",
)


def _allowed_mime(mime: str) -> bool:
    return any(mime.startswith(p) for p in _ALLOWED_MIME_PREFIXES)


@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload a file (image, audio, PDF) to WORKING_DIR/uploads/.

    Returns a relative URL the frontend can embed in chat messages.
    """
    _UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

    content = await file.read()
    if len(content) > _MAX_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large (max {_MAX_SIZE // 1024 // 1024} MB).",
        )

    mime = file.content_type or "application/octet-stream"
    if not _allowed_mime(mime):
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported file type: {mime}. "
            "Allowed: image/*, audio/*, video/*, text/plain, application/pdf.",
        )

    # Deterministic filename based on content hash + original extension
    digest = hashlib.sha256(content).hexdigest()[:16]
    orig_suffix = Path(file.filename or "file").suffix or (
        mimetypes.guess_extension(mime) or ""
    )
    filename = f"{digest}{orig_suffix}"
    dest = _UPLOADS_DIR / filename

    if not dest.exists():
        dest.write_bytes(content)

    return {
        "url": f"/api/files/serve/{filename}",
        "filename": filename,
        "size": len(content),
        "content_type": mime,
    }


@router.get("/serve/{filename}")
async def serve_file(filename: str):
    """Serve a previously uploaded file by filename."""
    # Sanitize: no path traversal
    if "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid filename")

    path = _UPLOADS_DIR / filename
    if not path.exists() or not path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    mime, _ = mimetypes.guess_type(str(path))
    return FileResponse(str(path), media_type=mime or "application/octet-stream")
