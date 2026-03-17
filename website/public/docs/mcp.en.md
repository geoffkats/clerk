# MCP

**MCP (Model Context Protocol)** allows CoPaw to connect to external MCP servers and use their tools. You can add MCP clients through the Console to extend CoPaw's capabilities.

> **Pre-built Workflows**: Check out [AutoResearch Workflow](/docs/auto-research-workflow.md) for a fully automated research → NotebookLM pipeline that uses Tavily search + Google Drive + NotebookLM together.

---

## Prerequisites

If using `npx` to run MCP servers, ensure you have:

- **Node.js** version 18 or higher ([download](https://nodejs.org/))

Check your Node.js version:

```bash
node --version
```

---

## Adding MCP clients in the Console

1. Open the Console and go to **Agent → MCP**
2. Click **+ Create** button
3. Paste your MCP client configuration in JSON format
4. Click **Create** to import

---

## Configuration formats

CoPaw supports three JSON formats for importing MCP clients:

### Format 1: Standard mcpServers format (Recommended)

```json
{
  "mcpServers": {
    "client-name": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem"],
      "env": {
        "API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### Format 2: Direct key-value format

```json
{
  "client-name": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-filesystem"],
    "env": {
      "API_KEY": "your-api-key-here"
    }
  }
}
```

### Format 3: Single client format

```json
{
  "key": "client-name",
  "name": "My MCP Client",
  "command": "npx",
  "args": ["-y", "@modelcontextprotocol/server-filesystem"],
  "env": {
    "API_KEY": "your-api-key-here"
  }
}
```

---

## Example: Filesystem MCP server

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/username/Documents"
      ]
    }
  }
}
```

> Replace `/Users/username/Documents` with the directory path you want the agent to access.

---

## Example: NotebookLM (Research with Zero Hallucinations)

NotebookLM MCP lets your agents research from Google's NotebookLM — a knowledge base powered by Gemini that only answers from your uploaded docs.

```json
{
  "mcpServers": {
    "notebooklm": {
      "command": "npx",
      "args": ["-y", "notebooklm-mcp@latest"]
    }
  }
}
```

**Setup:**
1. Create a notebook at [notebooklm.google.com](https://notebooklm.google.com)
2. Upload your docs (PDFs, websites, GitHub repos, YouTube videos)
3. Share the notebook → copy link
4. Add MCP client above ☝️
5. Tell Clerk: `"Log me in to NotebookLM"` (one-time Google login)
6. Start researching: `"Research [topic] using NotebookLM"`

**Benefits:**
- ✅ **Zero hallucinations** — Only answers from your docs
- ✅ **Smart research** — Auto-generates follow-up questions
- ✅ **Citations** — Sources included with every answer
- ✅ **Multi-source** — Connect info across 50+ documents

For detailed setup: [NotebookLM MCP Setup Guide](/docs/notebooklm-mcp-setup.md)

---

## Managing MCP clients

Once imported, you can:

- **View all clients** — See all MCP clients as cards on the MCP page
- **Enable / Disable** — Toggle clients on or off without deleting them
- **Edit configuration** — Click a card to view and edit the JSON configuration
- **Delete clients** — Remove MCP clients you no longer need
