# AutoResearch Workflow — Automated Research → NotebookLM Pipeline

**What it does:** One command to research a topic, compile results, upload to Google Drive, and create a zero-hallucination NotebookLM notebook.

**Workflow:**
1. 🔍 **Search** — Web search (Tavily MCP) finds relevant sources
2. 📝 **Compile** — Results formatted into structured markdown
3. 💾 **Save** — Stored locally in `~/.copaw/research/`
4. ☁️ **Upload** — Automatically pushed to Google Drive
5. 📚 **Notebook** — You create NotebookLM from the Drive file (2 clicks)
6. 🔬 **Query** — Clerk now has zero-hallucination answers

---

## Prerequisites

Ensure these MCP clients are enabled in Clerk:

1. **Tavily Search** (web search)
   - Already enabled by default if `TAVILY_API_KEY` is set
   - [Get free Tavily API key](https://www.tavily.com)

2. **Google Workspace MCP** (Drive upload)
   - Status: Already integrated in Clerk
   - Authentication: Set up via Console or environment

3. **NotebookLM MCP** (optional, for automated queries)
   - [Setup guide](./notebooklm-mcp-setup.md)

---

## Quick Start (3 steps)

### Step 1: Enable in Clerk

Tell Clerk to run AutoResearch:

```
User: "Auto-research topic: [your topic]"
```

**Or provide more control:**

```
User: "Run AutoResearch:
- Topic: AI agent frameworks
- Search results: 15
- Upload to Drive: yes
- Drive folder: [optional folder ID]"
```

### Step 2: Wait for compilation

Clerk will:
1. Search web (5-10 sec)
2. Compile markdown (2-3 sec)
3. Upload to Drive (5-10 sec)
4. Return download link + instructions

### Step 3: Create NotebookLM notebook

1. Go to [notebooklm.google.com](https://notebooklm.google.com)
2. Click **Create notebook**
3. Click **Add source** → paste the Drive link Clerk provided
4. Click **Share** → copy notebook URL
5. Tell Clerk: `"Analyze this using NotebookLM: [notebook URL]"`

---

## Real-World Examples

### Example 1: Product Research

```
User: "Auto-research: latest AI productivity tools
- Find 20 sources
- Upload to Drive: yes"

Clerk:
  1. Searches "latest AI productivity tools"
  2. Compiles 20 results into markdown
  3. Uploads to Drive: "AI_productivity_tools_20250317.md"
  4. Gives you Drive link

You:
  1. Create NotebookLM → add Drive file
  2. Tell Clerk: "Compare these tools and recommend 3 for small teams"
  3. Clerk queries NotebookLM → returns accurate comparison
```

### Example 2: API Documentation Research

```
User: "Research n8n webhook documentation
- Search 8 sources
- Topic: n8n webhooks security best practices"

Clerk:
  1. Finds official n8n docs + security articles
  2. Compiles comprehensive guide
  3. Uploads to Drive

You:
  1. Add to NotebookLM
  2. Tell Clerk: "Build secure n8n webhook handler using NotebookLM"
  3. Clerk implements from accurate docs (no hallucinations)
```

### Example 3: Competitive Analysis

```
User: "Auto-research competitors
- Topic: AI-powered project management tools
- Search 25 sources
- Upload to Drive folder: [folder ID]"

Clerk compiles all competitor info → NotebookLM → analyze strengths/weaknesses
```

---

## Configuration

### Local Research Storage

Files save to: `~/.copaw/research/`

Naming convention:
```
research_[topic]_20250317_120000.md
```

### Google Drive Upload

**Option A: Auto-detect**
- Set Drive folder ID via environment: `RESEARCH_DRIVE_FOLDER_ID=xyz123`
- All research automatically uploads there

**Option B: Specify per-task**
```
User: "Auto-research with Drive folder: [folder ID]"
```

**Option C: Manual (no auto-upload)**
```
User: "Auto-research (local only)"  # Saves locally, shows path to upload manually
```

---

## Output Format

### Compiled Markdown Structure

```markdown
# Research: [Topic]
*Compiled: 2025-03-17T12:00:00*

## Research Metadata
- Topic: [Topic]
- Source Count: N
- Compilation Date: 2025-03-17

## Contents
1. [Source Title 1](#1-source-title-1)
2. [Source Title 2](#2-source-title-2)
...

---

## Sources

### 1. Source Title 1
**URL**: [https://example.com](https://example.com)
Content from source...

---

### 2. Source Title 2
...
```

### Why This Format?

✅ Compatible with NotebookLM — Gemini reads markdown naturally  
✅ Preserves source URLs — Easy to verify facts  
✅ Indexed by date — Track research history  
✅ Self-contained — No dependencies or missing files  

---

## Advanced Usage

### Reuse Research Files

Not ready to create NotebookLM yet? Files stay in `~/.copaw/research/`:

```bash
# List all research files
ls ~/.copaw/research/

# Upload manually later
# Or share with team
```

### Combine Multiple Researches

Create one NotebookLM with multiple sources:

```
User: "Auto-research [topic 1]"
# Gets Drive link #1

User: "Auto-research [topic 2]"
# Gets Drive link #2

# Then in NotebookLM:
1. Create notebook
2. Add source 1
3. Add source 2
4. Add source 3 (your own docs)
# Now NotebookLM has multi-source knowledge
```

### Query Without AutoResearch

Already have sources? Skip search:

```
User: "Create NotebookLM from [these URLs] and analyze..."
```

---

## Troubleshooting

### "Search returned no results"
- Tavily API key missing: Set `TAVILY_API_KEY` environment variable
- Topic too specific: Try broader terms
- Tavily rate limited: Wait a few minutes

### "Drive upload failed"
- Google Workspace MCP not authenticated
- Run: `"Authenticate Google Workspace"`
- Then retry AutoResearch

### "Can't access Drive link"
- Folder permission: Make sure service account has editor access
- Alternative: Save locally, upload manually to NotebookLM

### "NotebookLM says source is empty"
- Wait 30 seconds after adding — NotebookLM is indexing
- Try refreshing the notebook page
- Verify Drive file has content (open in Google Docs)

---

## Cost Considerations

| Component | Cost | Notes |
| --- | --- | --- |
| Tavily API | Free/Paid | Free: 300 queries/month |
| Google Drive | Free/Paid | 15GB free storage per account |
| NotebookLM | Free | Google account required |
| Gemini (via NotebookLM) | Free | Included with NotebookLM |
| Clerk agent time | Included | Uses your MCP servers |

---

## See Also

- [NotebookLM Setup Guide](./notebooklm-mcp-setup.md)
- [Tavily Search MCP](https://www.tavily.com)
- [Google Workspace MCP](./mcp.en.md#example-google-workspace)
- [Research Compiler Reference](../utils/research_compiler.py)

---

## Tips & Best Practices

1. **Start small** — Run research on 10 results first, evaluate, then do 20+
2. **Label your notebooks** — Use NotebookLM descriptions: "AI Tools Q1 2025"
3. **Archive old research** — Keep `~/.copaw/research/` tidy (`Cleanup old research files`)
4. **Cross-verify** — Use multiple searches on same topic → combine in NotebookLM
5. **Share findings** — Export NotebookLM notebook as PDF for team
6. **Automate followups** — Once NotebookLM is ready, keep asking Clerk questions
