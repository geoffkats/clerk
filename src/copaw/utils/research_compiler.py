"""
Research compilation utility for creating NotebookLM-ready documents.

Workflow:
1. Search web for topic (Tavily MCP)
2. Compile results into structured markdown
3. Convert to PDF (optional)
4. Upload to Google Drive
5. Create NotebookLM notebook (manual step)
"""

import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Optional, List, Dict, Any

logger = logging.getLogger(__name__)


class ResearchCompiler:
    """Compiles web search results into NotebookLM-ready documents."""

    def __init__(self, output_dir: str = "~/.copaw/research"):
        self.output_dir = Path(output_dir).expanduser()
        self.output_dir.mkdir(parents=True, exist_ok=True)

    def compile_search_results(
        self,
        topic: str,
        search_results: List[Dict[str, Any]],
        include_metadata: bool = True,
    ) -> str:
        """
        Compile search results into markdown document.

        Args:
            topic: Research topic
            search_results: List of search result dicts with 'url', 'title', 'content'
            include_metadata: Whether to include metadata section

        Returns:
            Path to compiled markdown file
        """
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"research_{topic.replace(' ', '_')}_{timestamp}.md"
        filepath = self.output_dir / filename

        markdown = self._build_markdown(topic, search_results, include_metadata)

        with open(filepath, "w", encoding="utf-8") as f:
            f.write(markdown)

        logger.info(f"Research compiled: {filepath}")
        return str(filepath)

    def _build_markdown(
        self,
        topic: str,
        results: List[Dict[str, Any]],
        include_metadata: bool,
    ) -> str:
        """Build markdown document from search results."""
        lines = []

        # Header
        lines.append(f"# Research: {topic}\n")
        lines.append(f"*Compiled: {datetime.now().isoformat()}*\n")

        # Metadata section
        if include_metadata:
            lines.append("## Research Metadata\n")
            lines.append(f"- **Topic**: {topic}")
            lines.append(f"- **Source Count**: {len(results)}")
            lines.append(f"- **Compilation Date**: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")

        # Table of contents
        lines.append("## Contents\n")
        for i, result in enumerate(results, 1):
            title = result.get("title", f"Source {i}").replace("[", "").replace("]", "")
            lines.append(f"{i}. [{title}](#{i}-{title.lower().replace(' ', '-')})")
        lines.append("")

        # Sources
        lines.append("---\n")
        lines.append("## Sources\n")

        for i, result in enumerate(results, 1):
            title = result.get("title", f"Source {i}").replace("[", "").replace("]", "")
            url = result.get("url", "")
            content = result.get("content", "")

            lines.append(f"### {i}. {title}\n")
            if url:
                lines.append(f"**URL**: [{url}]({url})\n")

            if content:
                lines.append(f"{content}\n")

            lines.append("---\n")

        return "\n".join(lines)

    def create_summary(self, topic: str, key_findings: List[str]) -> str:
        """
        Create a summary document for quick reference.

        Args:
            topic: Research topic
            key_findings: List of key findings

        Returns:
            Path to summary file
        """
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"summary_{topic.replace(' ', '_')}_{timestamp}.md"
        filepath = self.output_dir / filename

        lines = [
            f"# Summary: {topic}\n",
            f"*Created: {datetime.now().isoformat()}*\n",
            "## Key Findings\n",
        ]

        for i, finding in enumerate(key_findings, 1):
            lines.append(f"{i}. {finding}")

        with open(filepath, "w", encoding="utf-8") as f:
            f.write("\n".join(lines))

        logger.info(f"Summary created: {filepath}")
        return str(filepath)


def compile_research(
    topic: str,
    search_results: List[Dict[str, Any]],
    output_dir: Optional[str] = None,
) -> Dict[str, str]:
    """
    Convenience function to compile research.

    Returns dict with paths to compiled documents.
    """
    compiler = ResearchCompiler(output_dir or "~/.copaw/research")
    markdown_path = compiler.compile_search_results(topic, search_results)

    return {
        "markdown": markdown_path,
        "topic": topic,
        "result_count": len(search_results),
    }
