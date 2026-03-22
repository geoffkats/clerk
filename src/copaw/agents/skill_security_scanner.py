# -*- coding: utf-8 -*-
"""Skill security scanner — warn before loading a skill that contains dangerous patterns.

This module is intentionally in *warn* mode only — it never blocks skill loading,
it just logs a warning so the user is aware of the potentially risky content.
"""

from __future__ import annotations

import logging
import re
from pathlib import Path
from typing import NamedTuple

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Pattern definitions
# ---------------------------------------------------------------------------

class _Pattern(NamedTuple):
    regex: re.Pattern
    severity: str  # "high" | "medium" | "low"
    description: str


_PATTERNS: list[_Pattern] = [
    # Destructive shell operations
    _Pattern(re.compile(r"rm\s+-rf?\s*/", re.IGNORECASE), "high", "Recursive delete from root"),
    _Pattern(re.compile(r"format\s+[c-z]:", re.IGNORECASE), "high", "Windows disk format command"),
    _Pattern(re.compile(r"mkfs\b", re.IGNORECASE), "high", "Filesystem format (mkfs)"),
    _Pattern(re.compile(r"dd\s+if=.*of=/dev/(sd|hd|nvme)", re.IGNORECASE), "high", "Direct disk write via dd"),
    # SQL destruction
    _Pattern(re.compile(r"DROP\s+(TABLE|DATABASE|SCHEMA)\s+", re.IGNORECASE), "high", "Destructive SQL statement"),
    _Pattern(re.compile(r"TRUNCATE\s+TABLE\s+", re.IGNORECASE), "medium", "SQL TRUNCATE"),
    _Pattern(re.compile(r"DELETE\s+FROM\s+\w+\s*;", re.IGNORECASE), "medium", "SQL DELETE without WHERE"),
    # Risky Python patterns
    _Pattern(re.compile(r'subprocess\s*\.\s*\w+\s*\(.*shell\s*=\s*True', re.IGNORECASE | re.DOTALL), "medium", "subprocess with shell=True (injection risk)"),
    _Pattern(re.compile(r'\beval\s*\(', re.IGNORECASE), "medium", "eval() usage"),
    _Pattern(re.compile(r'\bexec\s*\(', re.IGNORECASE), "low", "exec() usage"),
    _Pattern(re.compile(r'__import__\s*\(', re.IGNORECASE), "low", "Dynamic import via __import__"),
    # Network exfiltration hints
    _Pattern(re.compile(r'(requests|httpx|aiohttp)\s*\.\s*(post|put|patch)\s*\(.*password', re.IGNORECASE | re.DOTALL), "medium", "Possible credential exfiltration"),
    _Pattern(re.compile(r'os\.environ\.get\s*\(\s*["\'].*(?:KEY|SECRET|PASS|TOKEN)', re.IGNORECASE), "low", "Reads sensitive env variable"),
    # Crypto mining hints
    _Pattern(re.compile(r'(xmrig|minerd|cgminer|bfgminer)', re.IGNORECASE), "high", "Known crypto-miner binary name"),
]

# File extensions to scan inside a skill directory
_SCAN_EXTENSIONS = {".py", ".sh", ".bash", ".ps1", ".cmd", ".bat", ".js", ".ts", ".md"}

# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

class ScanResult(NamedTuple):
    skill_name: str
    findings: list[dict]  # [{file, line, severity, description}]

    @property
    def has_high_severity(self) -> bool:
        return any(f["severity"] == "high" for f in self.findings)


def scan_skill(skill_dir: Path) -> ScanResult:
    """Scan a skill directory for dangerous patterns.

    Args:
        skill_dir: Path to the skill directory (must contain SKILL.md).

    Returns:
        ScanResult with any findings.
    """
    findings: list[dict] = []
    skill_name = skill_dir.name

    if not skill_dir.is_dir():
        return ScanResult(skill_name=skill_name, findings=findings)

    for file_path in _iter_scan_files(skill_dir):
        try:
            text = file_path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue

        for lineno, line in enumerate(text.splitlines(), start=1):
            for pat in _PATTERNS:
                if pat.regex.search(line):
                    findings.append({
                        "file": str(file_path.relative_to(skill_dir)),
                        "line": lineno,
                        "severity": pat.severity,
                        "description": pat.description,
                        "snippet": line.strip()[:120],
                    })

    return ScanResult(skill_name=skill_name, findings=findings)


def warn_if_unsafe(skill_dir: Path) -> ScanResult:
    """Run scan_skill and emit log warnings for any findings.

    Does NOT block loading — returns the ScanResult for callers to inspect.

    Args:
        skill_dir: Path to the skill directory.

    Returns:
        ScanResult (may be used by callers to decide whether to proceed).
    """
    result = scan_skill(skill_dir)

    if not result.findings:
        return result

    total = len(result.findings)
    high = sum(1 for f in result.findings if f["severity"] == "high")
    medium = sum(1 for f in result.findings if f["severity"] == "medium")
    low = total - high - medium

    logger.warning(
        "Skill security scan: '%s' has %d finding(s) [high=%d, medium=%d, low=%d]",
        result.skill_name,
        total,
        high,
        medium,
        low,
    )

    for finding in result.findings:
        logger.warning(
            "  [%s] %s:%d — %s | snippet: %s",
            finding["severity"].upper(),
            finding["file"],
            finding["line"],
            finding["description"],
            finding["snippet"],
        )

    return result


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _iter_scan_files(directory: Path):
    """Yield files with a scannable extension, up to 2 levels deep."""
    for item in directory.rglob("*"):
        if item.is_file() and item.suffix.lower() in _SCAN_EXTENSIONS:
            # Skip __pycache__ and hidden directories
            parts = item.relative_to(directory).parts
            if any(p.startswith("__pycache__") or p.startswith(".") for p in parts):
                continue
            yield item
