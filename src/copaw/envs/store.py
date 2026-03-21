# -*- coding: utf-8 -*-
"""Reading and writing environment variables.

Persistence strategy (two layers):

1. **envs.json** – canonical store, survives process restarts.
2. **os.environ** – injected into the current Python process so that
   ``os.getenv()`` and child subprocesses (``subprocess.run``, etc.)
   can read them immediately.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Optional

from ..constant import WORKING_DIR

_ENVS_DIR = Path(__file__).resolve().parent
_LEGACY_ENVS_JSON = _ENVS_DIR / "envs.json"


def _default_envs_json_path() -> Path:
    """Return the default env store path.

    Store envs under the working directory so Docker/bind-mounted setups keep
    runtime secrets across container rebuilds and restarts.
    """
    configured = os.environ.get("COPAW_ENVS_FILE", "").strip()
    if configured:
        return Path(configured).expanduser().resolve()
    return (WORKING_DIR / "envs.json").resolve()


def get_envs_json_path() -> Path:
    """Return the default envs.json path."""
    return _default_envs_json_path()


def _resolve_read_path(path: Optional[Path]) -> Path:
    """Choose the best path to read envs from.

    When migrating from older installs, fall back to the legacy package-local
    env store if the new working-dir path does not exist yet.
    """
    if path is not None:
        return path

    preferred = get_envs_json_path()
    if preferred.is_file():
        return preferred
    if _LEGACY_ENVS_JSON.is_file():
        return _LEGACY_ENVS_JSON
    return preferred


# ------------------------------------------------------------------
# os.environ helpers
# ------------------------------------------------------------------


def _apply_to_environ(envs: dict[str, str]) -> None:
    """Set every key/value into ``os.environ``."""
    for key, value in envs.items():
        os.environ[key] = value


def _remove_from_environ(key: str) -> None:
    """Remove *key* from ``os.environ`` if present."""
    os.environ.pop(key, None)


def _sync_environ(
    old: dict[str, str],
    new: dict[str, str],
) -> None:
    """Synchronise ``os.environ``: set *new*, remove stale *old*."""
    for key in old:
        if key not in new:
            _remove_from_environ(key)
    _apply_to_environ(new)


# ------------------------------------------------------------------
# JSON persistence
# ------------------------------------------------------------------


def load_envs(
    path: Optional[Path] = None,
) -> dict[str, str]:
    """Load env vars from envs.json."""
    path = _resolve_read_path(path)
    if not path.is_file():
        return {}
    try:
        with open(path, "r", encoding="utf-8") as fh:
            data = json.load(fh)
        if isinstance(data, dict):
            return {k: str(v) for k, v in data.items()}
    except (json.JSONDecodeError, ValueError):
        pass
    return {}


def save_envs(
    envs: dict[str, str],
    path: Optional[Path] = None,
) -> None:
    """Write env vars to envs.json and sync to ``os.environ``."""
    if path is None:
        path = get_envs_json_path()

    old = load_envs(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(envs, fh, indent=2, ensure_ascii=False)

    _sync_environ(old, envs)


def set_env_var(
    key: str,
    value: str,
) -> dict[str, str]:
    """Set a single env var. Returns updated dict."""
    envs = load_envs()
    envs[key] = value
    save_envs(envs)
    return envs


def delete_env_var(key: str) -> dict[str, str]:
    """Delete a single env var. Returns updated dict."""
    envs = load_envs()
    envs.pop(key, None)
    save_envs(envs)
    return envs


def load_envs_into_environ() -> dict[str, str]:
    """Load envs.json and apply all entries to ``os.environ``.

    Call this once at application startup so that environment
    variables persisted from a previous session are available
    immediately.
    """
    envs = load_envs()
    _apply_to_environ(envs)
    return envs
