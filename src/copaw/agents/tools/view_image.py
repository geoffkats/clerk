# -*- coding: utf-8 -*-
"""view_image tool — return an image file as a base64-encoded multimodal block."""

import base64
import mimetypes
from pathlib import Path

from agentscope.tool import ToolResponse

from ...constant import WORKING_DIR

_SUPPORTED_MIME_PREFIXES = ("image/png", "image/jpeg", "image/gif", "image/webp", "image/")


def _resolve_file_path(file_path: str) -> Path:
    p = Path(file_path)
    if p.is_absolute():
        return p
    return WORKING_DIR / file_path


async def view_image(file_path: str) -> ToolResponse:
    """View an image file. Returns the image encoded as base64.

    Relative paths resolve from WORKING_DIR.

    Args:
        file_path: Path to the image file (.png, .jpg, .gif, .webp …).

    Returns:
        ToolResponse containing a base64 data-URI of the image.
    """
    path = _resolve_file_path(file_path)

    if not path.exists():
        return ToolResponse(
            content=[{"type": "text", "text": f"File not found: {file_path}"}],
            is_error=True,
        )

    if not path.is_file():
        return ToolResponse(
            content=[{"type": "text", "text": f"Not a file: {file_path}"}],
            is_error=True,
        )

    mime_type, _ = mimetypes.guess_type(str(path))
    if not mime_type or not mime_type.startswith("image/"):
        return ToolResponse(
            content=[
                {
                    "type": "text",
                    "text": (
                        f"Unsupported file type: {mime_type or 'unknown'}. "
                        "Only image files are supported."
                    ),
                }
            ],
            is_error=True,
        )

    try:
        raw = path.read_bytes()
    except OSError as exc:
        return ToolResponse(
            content=[{"type": "text", "text": f"Failed to read file: {exc}"}],
            is_error=True,
        )

    encoded = base64.b64encode(raw).decode("ascii")
    data_uri = f"data:{mime_type};base64,{encoded}"

    return ToolResponse(
        content=[
            {
                "type": "image",
                "source": {
                    "type": "base64",
                    "media_type": mime_type,
                    "data": encoded,
                },
            },
            {
                "type": "text",
                "text": f"Image loaded: {path.name} ({mime_type}, {len(raw)} bytes)\n{data_uri[:80]}…",
            },
        ],
    )
