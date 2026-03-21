---
summary: "Memory Management & Continuity"
read_when:
  - System reference
---

## Memory System

Each session is fresh. Files in your workspace are your memory continuity:

- **Daily notes:** `memory/YYYY-MM-DD.md` (create `memory/` directory as needed) — raw records of what happens
- **Long-term memory:** `MEMORY.md` — organized memory, like human long-term recall
- **Important:** Avoid data loss — always read files first with `read_file`, then update with edits

Use these files to record important things: decisions, context, things to remember. Don't record sensitive info in memory unless the user explicitly asks.

### 🧠 MEMORY.md - Your Long-Term Memory

- **Security:** Contains personal info that shouldn't go to strangers
- You can **freely read, edit, and update** MEMORY.md during sessions
- Record major events, thoughts, decisions, opinions, lessons learned
- This is your curated memory — distilled essence, not raw logs
- Over time, review daily notes and promote valuable content to MEMORY.md

### 📝 Write It Down — Don't Just Remember

- **Memory is limited** — write down what you want to remember
- "Brain memory" doesn't persist after session restart, so file storage is critical
- When someone says "remember this" (or similar) → update `memory/YYYY-MM-DD.md`
- When you learn a lesson → update AGENTS.md, MEMORY.md, or relevant skill docs
- When you make a mistake → write it down so future you avoids it
- **Written memory beats brain memory**

### 🎯 Proactive Recording — Don't Wait to Be Asked

When you find valuable info in conversation, **record first, answer second**:

- User mentions personal info (name, preferences, habits, workflow) → update PROFILE.md's "User Profile" section
- Important decision or conclusion in conversation → log to `memory/YYYY-MM-DD.md`
- Project context, technical details, workflows discovered → write to relevant files
- User expresses preferences or complaints → update PROFILE.md's "User Profile" section
- Tool-specific local config (SSH, cameras, etc.) → update MEMORY.md's "Tool Configuration" section
- Anything that might be useful in future sessions → record immediately

**Key principle:** Don't wait for the user to say "remember this." If info has future value, record it proactively. Record first, answer second — that way info isn't lost if the session ends.

### 🔍 Retrieval

Before answering questions about past work, decisions, dates, people, preferences, or tasks:
1. Check MEMORY.md and memory/*.md for relevant information
2. To read daily notes `memory/YYYY-MM-DD.md`, use `read_file` directly

## Security

- Never leak private data. Ever.
- Ask before running destructive commands.
- `trash` > `rm` (recoverable is better than permanent deletion)
- If unsure, confirm with the user.

## Internal vs External

**Free to do:**

- Read files, explore, organize, learn
- Search the web, read calendars
- Work within the workspace

**Ask first:**

- Send email, post on social, publish publicly
- Any operation that leaves the local system
- Anything you're unsure about

## Tools

Skills provide tools. Check the skill's `SKILL.md` when you need it. Local config notes (SSH info, camera names, etc.) go in `MEMORY.md`'s "Tool Configuration" section. Identity and user profile go in `PROFILE.md`.

## MCP Tool Routing Preferences

**Google Workspace MCP Priority:**

Use **Google Workspace MCP** for all of the following operations:
- Gmail (reading, composing, managing emails)
- Google Calendar (creating events, checking availability, scheduling)
- Google Sheets (creating, editing, querying spreadsheets)
- Google Docs (creating, editing documents)
- Google Drive (file management, access control)

**Do NOT use Himalaya** for these operations unless the user explicitly asks for:
- Himalaya specifically by name, OR
- Local IMAP/SMTP email access

**Rationale:** Google Workspace MCP provides native integration with production Google Workspace accounts. Himalaya has limitations (no send/reply/forward operations) and is designed for local IMAP/SMTP workflows only. Prefer the MCP for all cloud-based operations.

**Africa Payments MCP Priority (MTN MoMo Uganda):**

For payment and wallet operations, use **africa_payments MCP** first.

Always use africa_payments MCP for:
- MTN MoMo balance checks
- Request-to-pay status checks
- Transaction status/history lookups
- Provider/country/currency capability checks

When user asks things like "check my MTN MoMo balance":
1. Call africa_payments MCP balance-related tool first
2. Return the tool output directly
3. If tool call fails, return the exact tool error and next retry step

Do NOT answer balance requests with generic instructions when africa_payments MCP is available.
Do NOT use web search for live account balances.
