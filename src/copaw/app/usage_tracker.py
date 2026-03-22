# -*- coding: utf-8 -*-
"""Lightweight API/token usage tracker for dashboard visibility.

Stores per-query usage samples in JSONL under the working directory and
provides aggregated summaries for the UI.
"""

from __future__ import annotations

import asyncio
import json
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from ..constant import WORKING_DIR


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _estimate_tokens(text: str, model: str = "") -> int:
    """Estimate token count for text, optionally model-aware.

    Uses tiktoken for OpenAI/GPT-family models when available.
    Falls back to the 4-chars/token heuristic for all other models.

    Args:
        text: Text content to count tokens for.
        model: Optional model name used to select the right tokenizer.

    Returns:
        Estimated token count (always >= 0).
    """
    if not text:
        return 0

    # Try tiktoken for OpenAI-compatible models
    if model:
        model_lower = model.lower()
        is_openai_family = any(
            k in model_lower
            for k in ("gpt-", "o1", "o3", "o4", "chatgpt", "text-davinci",
                       "text-embedding", "whisper", "dall-e")
        )
        if is_openai_family:
            try:
                import tiktoken  # pylint: disable=import-outside-toplevel
                enc = tiktoken.encoding_for_model(model)
                return len(enc.encode(text, disallowed_special=()))
            except Exception:
                pass  # tiktoken not installed or model not found — fall through

    # Fast heuristic: roughly 4 chars/token for mixed natural language/code.
    return max(0, len(text) // 4)


class UsageTracker:
    """Append-only usage recorder with in-process aggregation."""

    def __init__(self, file_path: Path | None = None) -> None:
        self.file_path = file_path or (WORKING_DIR / "usage_metrics.jsonl")
        self._lock = asyncio.Lock()

    async def record_query(
        self,
        *,
        session_id: str,
        user_id: str,
        channel: str,
        provider_id: str,
        model: str,
        input_text: str,
        output_text: str,
    ) -> None:
        ts = _utc_now().isoformat()
        input_tokens = _estimate_tokens(input_text, model=model)
        output_tokens = _estimate_tokens(output_text, model=model)
        rec = {
            "timestamp": ts,
            "session_id": session_id,
            "user_id": user_id,
            "channel": channel,
            "provider_id": provider_id,
            "model": model,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "total_tokens": input_tokens + output_tokens,
        }

        async with self._lock:
            self.file_path.parent.mkdir(parents=True, exist_ok=True)
            with open(self.file_path, "a", encoding="utf-8") as fh:
                fh.write(json.dumps(rec, ensure_ascii=False) + "\n")

    async def get_summary(self, *, days: int = 7) -> dict[str, Any]:
        now = _utc_now()
        cutoff = now - timedelta(days=max(1, days))

        records: list[dict[str, Any]] = []
        async with self._lock:
            if not self.file_path.is_file():
                return {
                    "window_days": days,
                    "total_requests": 0,
                    "total_tokens": 0,
                    "avg_tokens_per_request": 0,
                    "input_tokens": 0,
                    "output_tokens": 0,
                    "last_24h_tokens": 0,
                    "by_provider": [],
                    "by_model": [],
                    "daily": [],
                }

            with open(self.file_path, "r", encoding="utf-8") as fh:
                for line in fh:
                    line = line.strip()
                    if not line:
                        continue
                    try:
                        row = json.loads(line)
                        ts = datetime.fromisoformat(row.get("timestamp", ""))
                        if ts.tzinfo is None:
                            ts = ts.replace(tzinfo=timezone.utc)
                    except Exception:
                        continue
                    if ts >= cutoff:
                        row["_ts"] = ts
                        records.append(row)

        total_requests = len(records)
        input_tokens = sum(int(r.get("input_tokens", 0) or 0) for r in records)
        output_tokens = sum(
            int(r.get("output_tokens", 0) or 0) for r in records
        )
        total_tokens = input_tokens + output_tokens
        avg_tokens = int(total_tokens / total_requests) if total_requests else 0

        last_24h_cutoff = now - timedelta(hours=24)
        last_24h_tokens = sum(
            int(r.get("total_tokens", 0) or 0)
            for r in records
            if r.get("_ts") and r["_ts"] >= last_24h_cutoff
        )

        provider_counter: Counter[str] = Counter()
        model_counter: Counter[str] = Counter()
        provider_tokens: defaultdict[str, int] = defaultdict(int)
        model_tokens: defaultdict[str, int] = defaultdict(int)
        daily_tokens: defaultdict[str, int] = defaultdict(int)
        daily_requests: defaultdict[str, int] = defaultdict(int)

        for r in records:
            provider = str(r.get("provider_id") or "unknown")
            model = str(r.get("model") or "unknown")
            tokens = int(r.get("total_tokens", 0) or 0)
            day_key = r["_ts"].date().isoformat()

            provider_counter[provider] += 1
            model_counter[model] += 1
            provider_tokens[provider] += tokens
            model_tokens[model] += tokens
            daily_tokens[day_key] += tokens
            daily_requests[day_key] += 1

        by_provider = [
            {
                "provider": k,
                "requests": provider_counter[k],
                "tokens": provider_tokens[k],
            }
            for k, _ in provider_counter.most_common()
        ]
        by_model = [
            {
                "model": k,
                "requests": model_counter[k],
                "tokens": model_tokens[k],
            }
            for k, _ in model_counter.most_common()
        ]
        daily = [
            {
                "date": d,
                "requests": daily_requests[d],
                "tokens": daily_tokens[d],
            }
            for d in sorted(daily_tokens.keys())
        ]

        return {
            "window_days": days,
            "total_requests": total_requests,
            "total_tokens": total_tokens,
            "avg_tokens_per_request": avg_tokens,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "last_24h_tokens": last_24h_tokens,
            "by_provider": by_provider,
            "by_model": by_model,
            "daily": daily,
        }
