"""
AutoResearch workflow - automated research compilation and upload to Google Drive.

This tool orchestrates the full pipeline:
1. Web search (Tavily MCP)
2. Compile to markdown
3. Save locally
4. Upload to Google Drive
5. Create NotebookLM notebook (manual final step)
"""

import logging
from typing import List, Dict, Any, Optional
from pathlib import Path

logger = logging.getLogger(__name__)


class AutoResearchWorkflow:
    """
    Orchestrates automated research workflow.

    Usage:
        workflow = AutoResearchWorkflow()
        result = workflow.run(
            topic="AI agents framework",
            num_results=10,
            drive_folder_id="xyz123"  # optional
        )
    """

    def __init__(self, search_mcp_tool: Any = None, drive_mcp_tool: Any = None):
        """
        Initialize workflow with MCP tools.

        Args:
            search_mcp_tool: Tavily search tool (tavily_search MCP)
            drive_mcp_tool: Google Drive upload tool (drive_upload from google-workspace MCP)
        """
        self.search_tool = search_mcp_tool
        self.drive_tool = drive_mcp_tool

    def run(
        self,
        topic: str,
        num_results: int = 10,
        drive_folder_id: Optional[str] = None,
        include_summary: bool = True,
    ) -> Dict[str, Any]:
        """
        Run full automated research workflow.

        Returns:
            {
                "success": bool,
                "markdown_file": str,
                "drive_link": str (if uploaded),
                "notebooklm_instructions": str,
                "results_count": int
            }
        """
        logger.info(f"Starting AutoResearch workflow for: {topic}")

        # Step 1: Search
        logger.info(f"Step 1: Searching web for '{topic}'...")
        search_results = self._search_topic(topic, num_results)

        if not search_results:
            return {
                "success": False,
                "error": f"No search results found for '{topic}'",
            }

        logger.info(f"Step 2: Compiling {len(search_results)} results...")

        # Step 2: Compile locally
        from ...utils.research_compiler import compile_research

        compile_result = compile_research(topic, search_results)
        markdown_file = compile_result["markdown"]

        # Step 3: Upload to Drive (optional)
        drive_link = None
        if self.drive_tool and drive_folder_id:
            logger.info(f"Step 3: Uploading to Google Drive...")
            try:
                upload_result = self._upload_to_drive(
                    markdown_file, topic, drive_folder_id
                )
                drive_link = upload_result.get("web_link", "")
                logger.info(f"Uploaded to Drive: {drive_link}")
            except Exception as e:
                logger.warning(f"Drive upload failed: {e} (continuing)")

        # Step 4: Generate NotebookLM instructions
        instructions = self._generate_notebooklm_instructions(
            topic, markdown_file, drive_link
        )

        return {
            "success": True,
            "markdown_file": markdown_file,
            "drive_link": drive_link,
            "notebooklm_instructions": instructions,
            "results_count": len(search_results),
            "next_step": "Create NotebookLM notebook and add markdown file URL",
        }

    def _search_topic(self, topic: str, num_results: int) -> List[Dict[str, Any]]:
        """Search using Tavily MCP tool."""
        if not self.search_tool:
            logger.error("Search tool (Tavily MCP) not configured")
            return []

        try:
            # Call Tavily search (assuming it returns results dict or list)
            # Adjust based on actual Tavily MCP tool signature
            results = self.search_tool(
                query=topic,
                max_results=num_results,
                include_answer=False,
            )

            # Normalize results to standard format
            if isinstance(results, dict) and "results" in results:
                results = results["results"]

            normalized = []
            for r in results:
                normalized.append(
                    {
                        "title": r.get("title", ""),
                        "url": r.get("url", ""),
                        "content": r.get("content", "") or r.get("snippet", ""),
                    }
                )
            return normalized

        except Exception as e:
            logger.error(f"Search failed: {e}")
            return []

    def _upload_to_drive(
        self, filepath: str, topic: str, folder_id: str
    ) -> Dict[str, Any]:
        """Upload compiled markdown to Google Drive."""
        if not self.drive_tool:
            raise ValueError("Drive tool not configured")

        filename = f"{topic.replace(' ', '_')}_research.md"
        return self.drive_tool(
            file_path=filepath,
            name=filename,
            parent_folder_id=folder_id,
            mime_type="text/markdown",
        )

    def _generate_notebooklm_instructions(
        self, topic: str, markdown_file: str, drive_link: Optional[str] = None
    ) -> str:
        """Generate user-friendly NotebookLM setup instructions."""
        local_file = Path(markdown_file).name

        if drive_link:
            return f"""
## Next Steps: Create NotebookLM Notebook

1. **Open NotebookLM**: Go to https://notebooklm.google.com
2. **Create Notebook**: Click "Create notebook"
3. **Add Research**: 
   - Click "Add source"
   - Paste this file's Drive link: {drive_link}
   - NotebookLM will index the research
4. **Share**: Click Share → Anyone with link
5. **Tell Clerk**: "Research this topic using NotebookLM: [notebook URL]"

Local file saved: {local_file}
Drive link: {drive_link}
"""
        else:
            return f"""
## Next Steps: Create NotebookLM Notebook

1. **Prepare file**: Local file saved at {markdown_file}
2. **Open NotebookLM**: Go to https://notebooklm.google.com
3. **Create Notebook**: Click "Create notebook"
4. **Add Research**: 
   - Click "Add source" → Select "Upload files"
   - Upload: {local_file}
   - NotebookLM will index the research
5. **Share**: Click Share → Anyone with link
6. **Tell Clerk**: "Research this topic using NotebookLM: [notebook URL]"

Note: These results were compiled from web search and saved locally.
Next time, use with Google Drive upload to skip manual upload steps.
"""

    def cleanup_local_research(self, older_than_days: int = 30) -> int:
        """Clean up old research files. Returns count deleted."""
        from datetime import timedelta
        from time import time

        research_dir = Path("~/.copaw/research").expanduser()
        if not research_dir.exists():
            return 0

        cutoff_time = time() - (older_than_days * 86400)
        deleted = 0

        for file in research_dir.glob("research_*.md"):
            if file.stat().st_mtime < cutoff_time:
                file.unlink()
                deleted += 1

        logger.info(f"Cleaned up {deleted} old research files")
        return deleted
