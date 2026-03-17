# NotebookLM MCP Setup Guide

## What is NotebookLM MCP?

**NotebookLM MCP** enables Clerk agents to research directly from Google's **NotebookLM** — a zero-hallucination knowledge base powered by Gemini. Instead of searching the web (which can be unreliable), agents query your custom documentation and get accurate, citation-backed answers.

**Key Benefits:**
- ✅ **Zero hallucinations** — NotebookLM only answers from your uploaded docs
- ✅ **Smart research** — Agents automatically ask follow-up questions to build understanding
- ✅ **Multiple sources** — PDFs, websites, GitHub repos, YouTube videos, Google Docs
- ✅ **Citations** — Every answer includes source references

---

## Quick Start (2 minutes)

### Step 1: Create a NotebookLM (one-time)

1. Go to [notebooklm.google.com](https://notebooklm.google.com)
2. Click **Create notebook**
3. Upload your docs:
   - 📄 PDFs, markdown files
   - 🔗 Websites, GitHub repos
   - 🎥 YouTube videos
4. Click **Share** → **Anyone with link** → Copy the link

Keep this link handy — you'll give it to Clerk.

---

### Step 2: Enable NotebookLM in Clerk

**Option A: Via Console (UI)**

1. Open Clerk Console → **Agent → MCP**
2. Click **+ Create**
3. Paste this JSON:

```json
{
  "key": "notebooklm",
  "name": "NotebookLM",
  "command": "npx",
  "args": ["-y", "notebooklm-mcp@latest"],
  "enabled": true
}
```

4. Click **Create**

**Option B: Via environment variable**

Set environment variable to auto-enable:
```bash
export NOTEBOOKLM_ENABLED=1
```

Then restart Clerk.

---

### Step 3: Authenticate with Google

Tell Clerk to log in:

```
User: "Log me in to NotebookLM"
```

- A Chrome window opens
- Log in with your Google account
- Chrome closes automatically
- You're done! ✅

---

### Step 4: Use it

Tell Clerk to research:

```
User: "Research NotebookLM on this doc: [paste URL]"
```

Or save notebooks to Clerk's library:

```
User: "Add https://notebooklm.google.com/notebook/XXXXX to my library tagged 'documentation, API'"
```

Once saved, agents auto-select the right notebook for tasks.

---

## Example: API Documentation Research

**Scenario:** You're building with n8n but don't want Claude to hallucinate API calls.

**Setup:**
1. Download n8n docs → create NotebookLM
2. Share link: `https://notebooklm.google.com/notebook/ABC123`
3. Tell Clerk: `"Build a Gmail filter workflow. Use this notebook: https://notebooklm.google.com/notebook/ABC123"`

**What happens:**
```
Clerk asks NotebookLM: "How does Gmail integration work in n8n?"
NotebookLM: "Use Gmail Trigger with polling, or Gmail node with Get Many..."

Clerk asks: "How to decode base64 email body?"
NotebookLM: "Body is base64url encoded in payload.parts, use Function node..."

Clerk writes: ✅ Perfect workflow JSON (no hallucinations)
```

---

## Configuration Details

### Available Commands

| Command | Purpose |
| --- | --- |
| `"Log me in to NotebookLM"` | Opens Chrome for Google authentication |
| `"Add [URL] to library tagged 'tag1, tag2'"` | Save notebook to library |
| `"Show my notebooks"` | List saved notebooks |
| `"Use notebook: [URL]"` | Set active notebook for research |
| `"Research [topic]"` | Query active NotebookLM |
| `"Show me the browser"` | Watch live NotebookLM conversation |
| `"Repair NotebookLM auth"` | Re-authenticate if login fails |

---

## Troubleshooting

### Chrome doesn't open for login
- Make sure Chrome is installed
- Run: `"Repair NotebookLM authentication"`

### "NotebookLM refused to answer"
- This is expected! NotebookLM only answers from your docs
- If needed: rephrase question or add more source docs

### Rate limits hit
- Google limits free tier queries per day
- Solution: Use a second Google account
- Run: `"Switch NotebookLM account"`

---

## Best Practices

1. **Keep notebooks focused** — One notebook per topic (API docs, design guides, etc.)
2. **Add citations** — Always include source URLs in notebook descriptions
3. **Test first** — Verify NotebookLM has the info before agents use it
4. **Keep docs updated** — Delete old notebooks, re-upload new versions

---

## Security Note

NotebookLM MCP uses browser automation to interact with NotebookLM:
- Your Google credentials stay on your machine (never sent to Clerk)
- Use a dedicated Google account if concerned about automation
- Similar to web scraping — Google *probably* won't flag it, but no guarantees

---

## Need Help?

- 📖 [NotebookLM MCP GitHub](https://github.com/PleasePrompto/notebooklm-mcp)
- 🐛 [Report issues](https://github.com/agentscope-ai/CoPaw/issues)
- 💬 Ask Clerk: `"How do I use NotebookLM?"`
