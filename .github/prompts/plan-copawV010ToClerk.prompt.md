# Plan: Port CoPaw v0.1.0 Features into Clerk

## Context
- Clerk is forked from CoPaw v0.0.4b2
- CoPaw v0.1.0 released 2026-03-18 with many new features
- `origin` remote = `https://github.com/agentscope-ai/CoPaw.git`
- `mine` remote = `https://github.com/geoffkats/My_employee.git`
- Clerk has significant custom code that must not be overwritten:
  - `src/copaw/app/routers/mcp_auth.py` (Google OAuth, PKCE)
  - `src/copaw/app/routers/mcp.py` (compat aliases)
  - `console/src/pages/Settings/MCP/index.tsx`
  - `console/src/pages/Settings/About/index.tsx`
  - `console/src/layouts/Sidebar.tsx` (About nav entry)
  - `console/src/layouts/MainLayout/index.tsx`

## Git Strategy
- DO NOT `git merge origin/main` — too many conflicts
- Use `git fetch origin` then cherry-pick or manually port specific files/functions
- For each feature: fetch upstream file → apply relevant diff to Clerk version → test

## Phase 1 — Low Risk, High Value (additive, no conflicts)
These are purely additive and touch no Clerk-modified files.

1. **view_image tool** — `src/copaw/agents/tools/` — new tool file + export in __init__.py
2. **Skill security scanner** — new file in `src/copaw/agents/` — scan before skill load
3. **Gemini provider** — add to `src/copaw/providers/registry.py` 
4. **OpenAI first-class provider** — same file
5. **Bytecode pre-compilation** — electron startup script improvement
6. **Timezone selector** — verify it's wired correctly (may already be partial)
7. **Voice transcription (Whisper)** — new skill file, additive
8. **Zip/LobeHub/ModelScope skill import** — new skill import sources in skills_manager.py

## Phase 2 — Moderate Risk (test carefully against Clerk's custom routes)
9. **Optional web authentication** — add auth middleware to `_app.py` — ensure Google OAuth routes still work unauthenticated
10. **Dark mode toggle** — console UI, add theme context
11. **Multimodal chat (image upload)** — console chat page + backend support
12. **SSE reconnect** — console chat SSE client improvement
❌ DingTalk AI Card replies — excluded (China-specific)
14. **Dynamic per-agent token counting** — runner improvement

## Phase 3 — Target Selectively (coordinate with Clerk roadmap)
15. **Graceful zero-downtime agent reload** — runner architecture change
❌ WeCom, XiaoYi, DingTalk AI Cards — excluded (China-specific, not relevant to Clerk target users)
❌ Multi-workspace architecture — RISKY, skip for now

## Bug Fixes (safe to cherry-pick individually)
- Ollama/LM Studio context length fix
- Windows cross-disk move fix
- GBK encoding fix
- Cron jobs in correct workspace fix
- Telegram/Discord/Feishu fixes (if those channels used)

## Files NOT to touch (Clerk-original, no upstream equivalent)
- `src/copaw/app/routers/mcp_auth.py`
- `src/copaw/app/routers/payments.py`
- `google-workspace-mcp-server/`
- `mcp_servers/africa-payments-mcp/`
- `console/src/pages/Settings/MCP/` (entire directory)
- `console/src/pages/Settings/About/`
- `working/active_skills/professional-writing/`

## Decisions
- Port features manually/cherry-pick — NOT full merge
- Phase 1 can run in parallel (no inter-dependencies)
- Phase 2 requires Phase 1 complete first (need stable base)
- Multi-workspace skipped — too architectural, Clerk uses single-agent model
