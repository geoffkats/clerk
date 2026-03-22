# -*- coding: utf-8 -*-
"""Whisper transcription skill — OpenAI Whisper API wrapper.

Usage:
    import asyncio
    from whisper_transcription import transcribe_file, transcribe_url
    result = asyncio.run(transcribe_file("recording.mp3"))
    print(result["text"])
"""
from __future__ import annotations

import os
import tempfile
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse

_SUPPORTED_EXTENSIONS = {
    ".mp3", ".mp4", ".mpeg", ".mpga", ".m4a", ".wav",
    ".webm", ".ogg", ".flac",
}

_MAX_FILE_SIZE = 25 * 1024 * 1024  # 25 MB (OpenAI limit)


def _get_client():
    """Return an OpenAI client, raising clearly if openai not installed."""
    try:
        from openai import AsyncOpenAI  # pylint: disable=import-outside-toplevel
    except ImportError as exc:
        raise ImportError(
            "The 'openai' package is required for whisper_transcription. "
            "Install it: pip install openai"
        ) from exc
    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        raise EnvironmentError(
            "OPENAI_API_KEY environment variable is not set. "
            "Add it to your .env or set it in Settings > Environments."
        )
    return AsyncOpenAI(api_key=api_key)


async def transcribe_file(
    file_path: str,
    language: Optional[str] = None,
    response_format: str = "verbose_json",
) -> dict:
    """Transcribe an audio/video file using OpenAI Whisper.

    Args:
        file_path: Path to audio/video file. Relative paths resolve from WORKING_DIR.
        language: Optional BCP-47 language code (e.g. "en", "sw", "fr").
                  Auto-detected when None.
        response_format: "text" | "json" | "verbose_json" | "srt" | "vtt".

    Returns:
        Dict with at minimum:
            - text (str): Full transcription
            - language (str, when verbose): Detected or supplied language
            - duration (float, when verbose): Audio duration in seconds
            - segments (list, when verbose): Timestamped segments
    """
    # Resolve path
    try:
        from copaw.constant import WORKING_DIR  # pylint: disable=import-outside-toplevel
        base_dir = WORKING_DIR
    except ImportError:
        base_dir = Path.cwd()

    path = Path(file_path)
    if not path.is_absolute():
        path = base_dir / path

    if not path.exists():
        raise FileNotFoundError(f"Audio file not found: {file_path}")

    ext = path.suffix.lower()
    if ext not in _SUPPORTED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file extension: {ext}. "
            f"Supported: {', '.join(sorted(_SUPPORTED_EXTENSIONS))}"
        )

    size = path.stat().st_size
    if size > _MAX_FILE_SIZE:
        raise ValueError(
            f"File size {size / 1024 / 1024:.1f} MB exceeds 25 MB OpenAI limit. "
            "Split the audio into smaller segments first."
        )

    client = _get_client()

    kwargs: dict = {
        "model": "whisper-1",
        "response_format": response_format,
    }
    if language:
        kwargs["language"] = language

    with open(path, "rb") as audio_file:
        response = await client.audio.transcriptions.create(
            file=(path.name, audio_file, _mime_for_ext(ext)),
            **kwargs,
        )

    if response_format in ("text", "srt", "vtt"):
        return {"text": response}

    # json / verbose_json — response is a Pydantic model
    data = response.model_dump() if hasattr(response, "model_dump") else dict(response)
    return data


async def transcribe_url(
    url: str,
    language: Optional[str] = None,
    response_format: str = "verbose_json",
) -> dict:
    """Download audio from a URL and transcribe it.

    Args:
        url: Direct URL to an audio file.
        language: Optional BCP-47 language code.
        response_format: Output format — same options as transcribe_file.

    Returns:
        Same dict structure as transcribe_file.
    """
    try:
        import httpx  # pylint: disable=import-outside-toplevel
    except ImportError as exc:
        raise ImportError(
            "The 'httpx' package is required for transcribe_url. "
            "Install it: pip install httpx"
        ) from exc

    parsed = urlparse(url)
    if not parsed.scheme or not parsed.netloc:
        raise ValueError(f"Invalid URL: {url}")

    ext = Path(parsed.path).suffix.lower() or ".mp3"

    async with httpx.AsyncClient(follow_redirects=True, timeout=60) as client:
        response = await client.get(url)
        response.raise_for_status()
        audio_bytes = response.content

    if len(audio_bytes) > _MAX_FILE_SIZE:
        raise ValueError(
            f"Downloaded file {len(audio_bytes) / 1024 / 1024:.1f} MB exceeds 25 MB limit."
        )

    with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = tmp.name

    try:
        return await transcribe_file(tmp_path, language=language, response_format=response_format)
    finally:
        Path(tmp_path).unlink(missing_ok=True)


def _mime_for_ext(ext: str) -> str:
    _map = {
        ".mp3": "audio/mpeg",
        ".mp4": "video/mp4",
        ".mpeg": "audio/mpeg",
        ".mpga": "audio/mpeg",
        ".m4a": "audio/mp4",
        ".wav": "audio/wav",
        ".webm": "audio/webm",
        ".ogg": "audio/ogg",
        ".flac": "audio/flac",
    }
    return _map.get(ext, "application/octet-stream")
