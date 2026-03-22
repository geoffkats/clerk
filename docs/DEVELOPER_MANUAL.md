# Clerk — Developer Manual

**Version:** 1.0.0  
**Author:** Kato Geoffrey Muwanguzi · Synthilogic Enterprise  
**Contact:** katogeoffreyg@gmail.com

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Project Layout](#project-layout)
3. [Backend — FastAPI Server](#backend--fastapi-server)
4. [Frontend — React Console](#frontend--react-console)
5. [Desktop — Electron Shell](#desktop--electron-shell)
6. [API Routes Reference](#api-routes-reference)
7. [Google Workspace OAuth Flow](#google-workspace-oauth-flow)
8. [Skills System](#skills-system)
9. [MCP Servers](#mcp-servers)
10. [Dev Workflow](#dev-workflow)
11. [Testing](#testing)
12. [Release Process](#release-process)
13. [Environment Variables](#environment-variables)

---

## Architecture Overview

```
┌────────────────────────────────────────────────────────┐
│                  Clerk Desktop (Electron)               │
│  ┌──────────────────────┐  ┌────────────────────────┐  │
│  │   React Console UI   │  │   Electron Main Process │  │
│  │   (Vite :5173)       │◄─►  (electron/src/main.js) │  │
│  └──────────┬───────────┘  └────────────────────────┘  │
└─────────────┼──────────────────────────────────────────┘
              │ HTTP  /api/*
              ▼
┌─────────────────────────────────┐
│   FastAPI Backend (:8088)       │
│   src/copaw/app/_app.py         │
│                                 │
│  Routers:                       │
│  /api/chats       (runner)      │
│  /api/mcp         (mcp.py)      │
│  /api/mcp-auth    (mcp_auth.py) │
│  /api/skills      (skills.py)   │
│  /api/config      (config.py)   │
│  /api/providers   (providers.py)│
│  /api/envs        (envs.py)     │
│  /api/payments    (payments.py) │
│  /api/agent       (agent.py)    │
└───────────┬─────────────────────┘
            │
     ┌──────┴──────────────────────────────┐
     │  Skills   │  MCP Servers  │  LLM    │
     │  (Python) │  (stdio/SSE)  │  APIs   │
     └───────────┴───────────────┴─────────┘
```

- **Python package name**: `copaw` (intentional — CLI and import compatibility with upstream CoPaw)
- **CLI entrypoint**: `copaw app` starts the backend on port `8088`
- **Working directory**: `~/.copaw/` (config, memory, skills, logs stored here)

---

## Project Layout

```
clerk/
├── src/copaw/              # Python package (backend + CLI)
│   ├── __version__.py      # Version string — 1.0.0
│   ├── app/
│   │   ├── _app.py         # FastAPI app factory, router includes
│   │   ├── runner/         # Chat session management + /api/chats router
│   │   └── routers/        # Feature-specific API routers
│   │       ├── mcp.py          # MCP client management
│   │       ├── mcp_auth.py     # Google Workspace OAuth (PKCE)
│   │       ├── skills.py       # Skill discovery and management
│   │       ├── config.py       # Agent settings
│   │       ├── providers.py    # LLM provider management
│   │       ├── envs.py         # Environment variable store
│   │       ├── payments.py     # Africa Payments (MTN MoMo)
│   │       ├── agent.py        # Agent control
│   │       ├── workspace.py    # File workspace
│   │       └── ...
│   └── agents/
│       └── skills/         # Built-in skill implementations
├── console/                # Frontend (React + TypeScript + Vite)
│   ├── src/
│   │   ├── api/modules/    # Typed API clients
│   │   ├── pages/          # Feature pages (Settings, Chat, etc.)
│   │   └── components/     # Shared UI components
│   └── vite.config.ts      # Proxies /api → :8088 in dev
├── electron/               # Desktop app shell (Electron 28)
│   ├── src/main.js         # Main process — window management
│   ├── dev-start.ps1       # Development launcher script
│   ├── build-desktop.ps1   # Windows installer build script
│   └── package.json        # electron-builder config (NSIS)
├── google-workspace-mcp-server/  # Bundled Google Workspace MCP
├── mcp_servers/            # Additional MCP servers (Africa Payments)
├── working/                # Runtime data (gitignored)
│   ├── customized_skills/  # User-added skills
│   └── active_skills/      # Enabled skills
├── docs/                   # Documentation
├── scripts/                # Install and build scripts
└── tests/                  # Python tests
```

---

## Backend — FastAPI Server

**Entry:** `src/copaw/app/_app.py`  
**Start:** `copaw app` (runs `uvicorn` on `127.0.0.1:8088` by default)

Key patterns:
- All routers are mounted under `/api`
- Agents run in a background `asyncio` task managed by the runner
- Config is loaded from `~/.copaw/config.json`
- Environment variables are persisted to `~/.copaw/.env`

**Adding a new router:**

1. Create `src/copaw/app/routers/my_feature.py`:
   ```python
   from fastapi import APIRouter
   router = APIRouter(prefix="/my-feature", tags=["my-feature"])
   
   @router.get("/status")
   async def status():
       return {"ok": True}
   ```

2. Register in `src/copaw/app/routers/__init__.py`:
   ```python
   from .my_feature import router as my_feature_router
   router.include_router(my_feature_router)
   ```

---

## Frontend — React Console

**Entry:** `console/src/main.tsx`  
**Dev:** Vite on `:5173`, proxies `/api/*` to `:8088`  
**Build:** `cd console && npm run build` → outputs to `console/dist/`

Key directories:
- `console/src/api/modules/` — one file per backend router (typed fetch wrappers)
- `console/src/pages/Settings/MCP/` — Google Workspace OAuth UI
- `console/src/pages/Settings/` — all settings pages

**API client pattern:**
```typescript
// console/src/api/modules/mcp.ts
import { getApiUrl } from '../request'

export const getAuthStatus = () =>
  request.get(getApiUrl('mcp-auth/auth-status'))
```

`getApiUrl(path)` prepends `/api/` — do NOT manually include `/api` in paths.

---

## Desktop — Electron Shell

**Entry:** `electron/src/main.js`  
**Build target:** Windows (NSIS installer via electron-builder)

The Electron window loads the Clerk Console. In production, it serves the pre-built
`console/dist/` via a local file server. In development it points to the Vite dev server.

**Environment variables read by main.js:**
- `CLERK_UI_URL` — override the UI URL (dev: `http://localhost:5173`)

**Dev start sequence (dev-start.ps1):**
1. Start FastAPI backend (`copaw app`) in background
2. Start Vite dev server (`npm run dev`) in background
3. Wait for both to be ready
4. Launch Electron with `CLERK_UI_URL=http://localhost:5173`

---

## API Routes Reference

All routes are prefixed with `/api`.

### Chat — `/api/chats`

| Method | Path | Description |
|---|---|---|
| GET | `/chats` | List all chat sessions |
| POST | `/chats` | Create a new chat session |
| GET | `/chats/{id}` | Get chat history |
| PUT | `/chats/{id}` | Update chat settings |
| POST | `/chats/batch-delete` | Delete multiple chats |

### MCP Clients — `/api/mcp`

| Method | Path | Description |
|---|---|---|
| GET | `/mcp` | List all configured MCP clients |
| POST | `/mcp` | Add a new MCP client |
| DELETE | `/mcp/{client_key}` | Remove an MCP client |

### Google OAuth — `/api/mcp-auth`

| Method | Path | Description |
|---|---|---|
| GET | `/mcp-auth/auth-status` | Check current auth state |
| POST | `/mcp-auth/authenticate-google` | Start OAuth flow (returns auth URL) |
| POST | `/mcp-auth/complete-google-auth` | Exchange callback URL for tokens |
| GET | `/mcp-auth/google-workspace-status` | Check if Google Workspace MCP is running |

### Skills — `/api/skills`

| Method | Path | Description |
|---|---|---|
| GET | `/skills` | List all discovered skills |
| POST | `/skills/{name}/enable` | Enable a skill |
| POST | `/skills/{name}/disable` | Disable a skill |

### Config — `/api/config`

| Method | Path | Description |
|---|---|---|
| GET | `/config` | Get agent configuration |
| PUT | `/config` | Update agent configuration |

### Environment Variables — `/api/envs`

| Method | Path | Description |
|---|---|---|
| GET | `/envs` | List environment variable keys (values masked) |
| POST | `/envs` | Set environment variable(s) |
| DELETE | `/envs/{key}` | Delete an environment variable |

### Payments — `/api/payments`

| Method | Path | Description |
|---|---|---|
| POST | `/payments/mtn/token` | Get MTN MoMo access token |
| POST | `/payments/mtn/request` | Request a MoMo payment |

---

## Google Workspace OAuth Flow

Clerk uses the **OAuth 2.0 for Installed Applications** flow with **PKCE (S256)**.

```
Frontend                   Backend                    Google
   │                          │                          │
   │ POST /authenticate-google│                          │
   │─────────────────────────►│                          │
   │                          │ generate code_verifier   │
   │                          │ save to oauth_state.json │
   │                          │ build auth URL (PKCE)    │
   │◄─────────────────────────│                          │
   │ auth_url                 │                          │
   │                          │                          │
   │ [User opens auth_url in browser]                    │
   │                         ───────────────────────────►│
   │                                                      │ display consent
   │                         ◄───────────────────────────│
   │                                                      │ redirect to localhost/?code=...
   │ [User pastes full callback URL into Clerk modal]     │
   │                          │                          │
   │ POST /complete-google-auth│                         │
   │ body: { callback_url }   │                          │
   │─────────────────────────►│                          │
   │                          │ extract code from URL    │
   │                          │ load code_verifier       │
   │                          │ Flow.fetch_token(PKCE)  ─►│
   │                         ◄──────────────────────────│
   │                          │ access_token             │
   │                          │ call userinfo endpoint   │
   │                          │ save token + email to    │
   │                          │ token.json               │
   │◄─────────────────────────│                          │
   │ { authenticated: true,   │                          │
   │   email: user@gmail.com }│                          │
```

**Key files:**
- `src/copaw/app/routers/mcp_auth.py` — complete OAuth implementation
- `google-workspace-mcp-server/token.json` — stored tokens (auto-created)
- `google-workspace-mcp-server/credentials.json` — OAuth client credentials (you provide)

---

## Skills System

Skills are Python modules that Clerk auto-discovers from two directories:
- `src/copaw/agents/skills/` — built-in skills shipped with Clerk
- `working/customized_skills/` or `working/active_skills/` — user skills

**Creating a custom skill:**

```
working/customized_skills/
└── my-skill/
    ├── SKILL.md        # Description and usage instructions for the agent
    └── __init__.py     # (optional) Python implementation
```

`SKILL.md` is read by the agent to understand the skill's API. Restart Clerk to load new skills.

**Built-in skills:** `browser_visible`, `cron`, `dingtalk_channel`, `docx`, `file_reader`,
`himalaya`, `news`, `pdf`, `pptx`, `xlsx`

---

## MCP Servers

MCP (Model Context Protocol) servers expose tools to Clerk via stdio or SSE transport.

**Bundled servers:**
- `google-workspace-mcp-server/` — Gmail, Calendar, Drive, Docs, Sheets
- `mcp_servers/africa-payments-mcp/` — MTN MoMo, African payment APIs

**Adding a new MCP server:**

1. Add the MCP server configuration in the Console → Settings → MCP Servers
2. Or add directly to `~/.copaw/config.json` under the `mcp_servers` key:
   ```json
   {
     "mcp_servers": {
       "my-server": {
         "command": "python",
         "args": ["-m", "my_mcp_server"],
         "transport": "stdio"
       }
     }
   }
   ```

---

## Dev Workflow

### Start dev environment (Windows)

```powershell
cd electron
.\dev-start.ps1
```

This launches:
- FastAPI backend on `http://127.0.0.1:8088`
- Vite dev server on `http://localhost:5173`
- Electron window pointing at Vite

**Backend only:**
```bash
copaw app
# or with auto-reload:
uvicorn copaw.app._app:create_app --factory --reload --port 8088
```

**Frontend only:**
```bash
cd console
npm run dev
```

### Prerequisites

- Python 3.10–3.13
- Node.js 18+
- `pip install -e ".[dev]"` from project root
- `cd console && npm ci`
- `cd electron && npm ci`

---

## Testing

```bash
# Run all Python tests
pytest tests/

# Run a specific test file
pytest tests/test_env_store.py -v
```

Tests live in `tests/`. The test suite covers env store, agent tool choice, and integration
scenarios.

---

## Release Process

1. **Bump version**  
   Edit `src/copaw/__version__.py` — change the version string.

2. **Update CHANGELOG.md**  
   Add a new section with the release date and summary.

3. **Build Python wheel**
   ```bash
   pip install build
   python -m build
   # output: dist/copaw-1.0.0-py3-none-any.whl
   ```

4. **Build Windows installer**
   ```powershell
   cd electron
   .\build-desktop.ps1
   # output: electron/dist/Clerk-Setup-1.0.0.exe
   ```

5. **Git tag and push**
   ```bash
   git add .
   git commit -m "feat: Clerk v1.0.0 release"
   git tag v1.0.0
   git push origin main --tags
   ```

6. **GitHub release**  
   Create a new release on GitHub at `https://github.com/geoffkats/clerk/releases/new`  
   Attach: `Clerk-Setup-1.0.0.exe` + `copaw-1.0.0-py3-none-any.whl`  
   Use [CHANGELOG.md](../CHANGELOG.md) for the release notes body.

---

## Environment Variables

| Variable | Purpose | Where to set |
|---|---|---|
| `OPENAI_API_KEY` | OpenAI API key | Settings → Envs |
| `DASHSCOPE_API_KEY` | Alibaba DashScope key | Settings → Envs |
| `TAVILY_API_KEY` | Tavily web search key | Settings → Envs |
| `OAUTHLIB_INSECURE_TRANSPORT` | Allow HTTP OAuth (dev only) | Auto-set by mcp_auth.py |
| `CLERK_UI_URL` | Override Electron UI URL | `electron/dev-start.ps1` |
| `MTN_SUBSCRIPTION_KEY` | MTN MoMo API key | Settings → Envs |

All env vars set via the Console are persisted to `~/.copaw/.env` and loaded on startup.

---

*For issues and PRs: https://github.com/geoffkats/clerk/issues*
