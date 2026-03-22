# Clerk — Release Notes

All notable changes to Clerk are documented here.  
Clerk is a transformative derivative product built upon CoPaw (Apache 2.0).

---

## [1.0.0] — 2026-03-22 — Clerk V.5 Initial Release

### Overview

This release marks the formal launch of **Clerk V.5** by Synthilogic Enterprise.
Clerk began as a fork of CoPaw (v0.0.4), an open-source personal AI assistant
by the AgentScope team. Over the development cycle documented in this changelog,
Clerk has been extended into a fully branded, enterprise-capable autonomous agent
with capabilities well beyond the original CoPaw baseline.

---

### Added — Clerk-Original Features

#### Google Workspace Integration
- Full OAuth 2.0 desktop flow with PKCE (S256) — no localhost server required
- Token exchange with real email resolution via Google userinfo API
- Scopes: Gmail (modify + send), Calendar, Sheets, Docs, Drive, Contacts, openid, userinfo.email
- Token persistence to `~/.copaw/token.json` with email field
- OAuth state persistence to `~/.copaw/oauth_state.json` (deleted after use)
- UI: Settings → MCP & OAuth page with step-by-step onboarding flow
- Replaced `window.prompt()` with Ant Design Modal (Electron-compatible)

#### MCP Auth Architecture
- New `/api/mcp-auth/*` router with distinct prefix to prevent wildcard collision
- Backward-compatible aliases on `/api/mcp/*` for bundled UI compatibility
- `OAUTHLIB_INSECURE_TRANSPORT=1` set at runtime for localhost OAuth callbacks
- Full callback URL parsing — user can paste `http://localhost/?code=...&state=...`

#### Clerk Desktop Application
- Electron 28 shell wrapping the FastAPI backend + React console
- Windows installer via electron-builder (NSIS): `Clerk V.5-Setup-1.0.0.exe`
- `electron/dev-start.ps1` — fast dev launcher: Vite HMR + backend + Electron  
  (no 500MB installer rebuild per code change)
- `electron/build-desktop.ps1` — full production build with PyInstaller + hiddenimports
- `electron/src/main.js` — `CLERK_UI_URL` env var support for dev mode
- `console/vite.config.ts` — `/api` proxy to `:8088` for dev workflow

#### Africa Payments MCP
- `mcp_servers/africa-payments-mcp/` — MCP server for African payment APIs
- MTN Mobile Money token management (`scripts/mtn-token.ps1`)

#### Professional Writing Skill
- `working/customized_skills/professional-writing/` and `active_skills/` — runtime-installed
- `.github/skills/professional-writing/` — VS Code chat skill discovery
- Document structure: Objective → Context → Key Points → Actions → Next Steps
- Email structure: Subject → Context → Message → Action request → Professional close
- Three tone modes: Executive, Client-facing, Internal team

#### UI & Branding
- Clerk branding applied across console and desktop application
- "CoPaw" references in UI text replaced with "Clerk"
- Settings → MCP & OAuth added to sidebar navigation

---

### Changed

- `src/copaw/app/routers/mcp.py` — alias endpoints added before `/{client_key}` wildcard
- `src/copaw/app/routers/mcp_auth.py` — complete rewrite from scratch (Clerk original)
- `console/src/api/modules/mcp.ts` — auth endpoints corrected (removed duplicate `/api` prefix)
- `pyproject.toml` — added `google-auth-oauthlib`, `google-auth-httplib2`, `google-api-python-client`
- `electron/dev-start.ps1` — complete rewrite for Windows `npm.cmd` fix and auto-preflight

---

### Fixed

- `window.prompt()` crash in Electron (replaced with Ant Design Modal)
- Double `/api/api/` prefix in auth API calls
- `Missing code verifier` on OAuth token exchange (PKCE verifier now persisted and passed to `fetch_token`)
- `authenticated@example.com` shown instead of real email (userinfo endpoint now called post-exchange)
- `405 Method Not Allowed` on `POST /api/mcp/authenticate-google` (wildcard route collision)
- `500 insecure_transport` OAuth error (env var set at router level, not shell)

---

### Base: CoPaw v0.0.4b2

Clerk inherits the following from upstream CoPaw:

- Multi-channel agent runtime (DingTalk, Feishu, QQ, Discord, iMessage)
- Skill framework (cron, PDF, DOCX, PPTX, XLSX, file reader, news digest, browser automation)
- FastAPI backend on port 8088
- React + Ant Design / agentscope-ai console UI
- Memory and context management
- MCP client management
- Docker deployment support

See [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md) for full attribution.

---

## Roadmap — Upcoming Releases

| Feature | Status |
|---|---|
| Auto-update via GitHub Releases | In Progress |
| Google Calendar reminders integration | Planned |
| Africa Payments agent skill | Planned |
| Clerk Skills Hub (community skills) | Planned |
| Voice command support | Planned |
| Multi-agent orchestration | Planned |
