# -*- coding: utf-8 -*-
from pathlib import Path

from copaw.envs import store


def test_get_envs_json_path_respects_override(monkeypatch, tmp_path: Path) -> None:
    custom_path = tmp_path / "custom-envs.json"
    monkeypatch.setenv("COPAW_ENVS_FILE", str(custom_path))

    assert store.get_envs_json_path() == custom_path.resolve()


def test_load_envs_falls_back_to_legacy_store(
    monkeypatch,
    tmp_path: Path,
) -> None:
    preferred_path = tmp_path / "working" / "envs.json"
    legacy_path = tmp_path / "legacy-envs.json"
    legacy_path.write_text('{"OPENAI_API_KEY": "test-key"}', encoding="utf-8")

    monkeypatch.setenv("COPAW_ENVS_FILE", str(preferred_path))
    monkeypatch.setattr(store, "_LEGACY_ENVS_JSON", legacy_path)

    assert store.load_envs() == {"OPENAI_API_KEY": "test-key"}


def test_save_envs_writes_to_working_path(monkeypatch, tmp_path: Path) -> None:
    target_path = tmp_path / "working" / "envs.json"
    monkeypatch.setenv("COPAW_ENVS_FILE", str(target_path))

    store.save_envs({"GROQ_API_KEY": "abc123"})

    assert target_path.is_file()
    assert store.load_envs(target_path) == {"GROQ_API_KEY": "abc123"}