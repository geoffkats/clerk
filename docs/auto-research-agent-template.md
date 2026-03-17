# AutoResearch Agent Template

This is a pre-configured agent workflow you can use in Clerk to automate research compilation.

## Setup Instructions

### Method 1: Via Console (Easiest)

1. Open Clerk Console → **Agents**
2. Click **Create Agent** or **Import**
3. Paste this config:

```json
{
  "name": "AutoResearch",
  "description": "Research a topic, compile results, upload to Drive, create NotebookLM",
  "system_prompt": "You are a research automation agent. When asked to research a topic:\n\n1. Use web search (ask Tavily MCP) to find relevant sources\n2. Compile results into structured markdown\n3. Upload to Google Drive if available\n4. Provide NotebookLM setup instructions\n\nAlways verify sources and include citations.",
  "model": "claude-3-5-sonnet",
  "tools": [
    "web_search",
    "drive_upload"
  ],
  "settings": {
    "temperature": 0.7,
    "max_tokens": 4000
  }
}
```

### Method 2: Via Configuration File

Create `~/.copaw/agents/auto_research.json`:

```json
{
  "name": "AutoResearch",
  "description": "Automated research compilation",
  "system_prompt": "You are...",
  "enabled": true
}
```

Then restart Clerk.

---

## Usage Examples

### Example 1: Basic Research

```
User: "AutoResearch: AI agents frameworks

Agent execution:
1. Searches web for "AI agents frameworks"
2. Compiles top 10 results into markdown
3. Saves to ~/.copaw/research/
4. Shows NotebookLM setup steps
```

### Example 2: With Drive Upload

```
User: "AutoResearch:
Topic: NextJS best practices
Results: 15
Upload to Drive folder: [folder_id]

Agent execution:
1. Searches web
2. Uploads compiled markdown to specified Drive folder
3. Returns Drive link
4. Provides NotebookLM instructions
```

### Example 3: Full Pipeline including NotebookLM

```
User: "Research machine learning operations:
1. Auto-research the topic (20 sources)
2. Upload to my Drive
3. Tell me how to create a NotebookLM from the results
4. Then help me figure out best ML Ops tools

Agent execution:
✓ Searches web (20 results)
✓ Compiles markdown
✓ Uploads to Drive
✓ Gives you Drive link
✓ Provides NotebookLM creation steps
✓ Waits for you to create notebook
✓ Once notebook is ready, helps analyze tools using NotebookLM
```

---

## Internally Used Tools

The agent automatically uses these MCP servers:

| Tool | MCP Server | Purpose |
| --- | --- | --- |
| `tavily_search` | Tavily MCP | Web search to find sources |
| `drive_upload` | Google Workspace MCP | Upload compiled markdown to Drive |
| `python_code_execution` | Built-in | Compile search results into markdown |

---

## Customization

### Modify Search Preferences

Edit system prompt to change default behavior:

```
"You prefer academic sources. Always search scholarly articles and whitepapers."
```

### Different Output Format

```
"Compile results as bullet points instead of narrative markdown."
```

### Auto-save Location

```
"Always upload to Drive folder xyz123 unless otherwise specified."
```

### Include Summaries

```
"Always generate 5 key findings summary at top of compiled research."
```

---

## Limitations to Know

1. **NotebookLM creation is manual** — Agents can't automate notebooks (browser-only), but can provide exact instructions
2. **Search results vary** — Different queries get different results; Tavily free tier has 300/month limit
3. **Drive permissions** — Make sure service account has access to target folder
4. **Large research** — 50+ sources = larger files (NotebookLM handles up to 50 sources per notebook)

---

## Advanced Workflow

### Multi-Topic Research

```
User: "Research these 3 topics and create separate NotebookLMs:
1. LLM fine-tuning best practices
2. Vector databases comparison  
3. RAG architecture patterns

Then: Compare them across all three notebooks"
```

Agent will:
1. Create 3 separate compiled research documents
2. Upload all to Drive
3. Provide instructions for 3 NotebookLM notebooks
4. Help you analyze across all three

### Continuous Research

```
User: "Set up weekly auto-research on AI safety trends"
```

Could be combined with Clerk's heartbeat feature for periodic research updates.

---

## Integration with Other Agents

Use AutoResearch output as input for other agents:

```
Team Research Agent:
1. Runs AutoResearch
2. Gets Drive link
3. Gets NotebookLM notebook link
4. Passes both to Analysis Agent
5. Analysis Agent queries NotebookLM
6. Generates report

Result: Fully automated research-to-report pipeline
```

---

## See Also

- [AutoResearch Workflow Guide](./auto-research-workflow.md)
- [NotebookLM Setup](./notebooklm-mcp-setup.md)
- [Tavily MCP Documentation](../../website/public/docs/mcp.en.md)
