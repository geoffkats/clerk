---
name: whisper_transcription
description: >
  Use this skill whenever the user wants to transcribe audio or video files to text,
  convert speech to text, generate subtitles/captions from media, or transcribe
  voice recordings. Supports MP3, MP4, WAV, M4A, OGG, FLAC, WebM and more.
  Requires an OpenAI API key set as OPENAI_API_KEY in environment.
license: MIT
---

# Whisper Transcription Skill

Transcribes audio and video files to text using OpenAI Whisper API.

## Requirements

- OpenAI API key (`OPENAI_API_KEY` environment variable)
- `openai` Python package

## Quick Start

```python
import asyncio
from whisper_transcription import transcribe_file

result = asyncio.run(transcribe_file("recording.mp3"))
print(result["text"])
```

## Supported Formats

MP3, MP4, MPEG, MPGA, M4A, WAV, WebM, OGG, FLAC (max 25 MB per OpenAI limit).

## Functions

### `transcribe_file(file_path, language=None, response_format="verbose_json")`

Transcribe an audio/video file.

**Parameters:**
- `file_path` – Path to the audio/video file (relative paths from WORKING_DIR).
- `language` – Optional BCP-47 language code (e.g., `"en"`, `"sw"`, `"fr"`). Auto-detected if None.
- `response_format` – `"text"` | `"json"` | `"verbose_json"` | `"srt"` | `"vtt"`.

**Returns:** Dict with keys `text`, `language`, `duration`, `segments` (verbose only).

### `transcribe_url(url, language=None)`

Download and transcribe audio from a URL.

## Examples

### Basic transcription
```python
import asyncio
from whisper_transcription import transcribe_file

result = asyncio.run(transcribe_file("meeting.mp3", language="en"))
print(result["text"])
```

### Swahili transcription
```python
import asyncio
from whisper_transcription import transcribe_file

result = asyncio.run(transcribe_file("voice_note.ogg", language="sw"))
print(result["text"])
```

### Generate SRT subtitles
```python
import asyncio
from whisper_transcription import transcribe_file

srt = asyncio.run(transcribe_file("video.mp4", response_format="srt"))
# srt["text"] contains the SRT content
with open("video.srt", "w", encoding="utf-8") as f:
    f.write(srt["text"])
```

### Transcribe from URL
```python
import asyncio
from whisper_transcription import transcribe_url

result = asyncio.run(transcribe_url("https://example.com/audio.mp3"))
print(result["text"])
```
