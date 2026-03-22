<div align="center">

# Clerk — Intelligent AI Agent

[![GitHub Repo](https://img.shields.io/badge/GitHub-geoffkats/clerk-black.svg?logo=github)](https://github.com/geoffkats/clerk)
[![Python Version](https://img.shields.io/badge/python-3.10%20~%20%3C3.14-blue.svg?logo=python&label=Python)](https://www.python.org/downloads/)
[![License](https://img.shields.io/badge/license-Apache%202.0-red.svg?logo=apache&label=License)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-green.svg?label=Version)](CHANGELOG.md)

**By [Synthilogic Enterprise](https://github.com/geoffkats) · Author: Kato Geoffrey Muwanguzi**

<p align="center"><b>Your autonomous AI agent for getting serious work done.</b></p>

</div>

Clerk is an autonomous AI agent that works for you — handling Gmail, Calendar, documents,
research, web automation, Africa payments, and more. Available as a native Windows desktop
application and as a self-hosted server.

Built on the open-source [CoPaw](https://github.com/agentscope-ai/CoPaw) foundation (Apache 2.0).
See [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md) for full attribution.

---

## What Clerk Can Do

| Capability | Details |
|---|---|
| **Gmail** | Read, compose, search, and send emails |
| **Google Calendar** | Create events, check schedule, set reminders |
| **Google Drive** | Upload, read, and organise files |
| **Google Docs & Sheets** | Create, edit, and analyse documents |
| **Web Automation** | Browse, scrape, fill forms, take screenshots |
| **Document Processing** | Read and create PDF, DOCX, PPTX, XLSX |
| **Scheduled Tasks** | Cron-based recurring automations |
| **Africa Payments** | MTN Mobile Money and African payment APIs |
| **Professional Writing** | Executive proposals, polished business emails |
| **Code & Shell** | Execute commands, manage files, system tasks |

---

## Table of Contents

- [Quick Start](#quick-start)
- [Google Workspace Setup](#google-workspace-setup)
- [API Key](#api-key)
- [Local Models](#local-models)
- [Skills](#skills)
- [Desktop App](#desktop-app)
- [Docker](#docker)
- [Building a Release](#building-a-release)
- [Contributing & Support](#contributing--support)
- [License](#license)

---

## Quick Start

**From pip:**

```bash
pip install copaw
copaw init --defaults
copaw app
```

Then open **http://127.0.0.1:8088/** in your browser.

**From source (recommended for full feature set):**

```bash
git clone https://github.com/geoffkats/clerk.git
cd clerk
pip install -e .
copaw init --defaults
copaw app
```

**Windows one-line installer:**

```powershell
.\scripts\install.ps1
```

This installs Clerk and all bundled MCP servers (including Google Workspace) in one pass.

---

## Google Workspace Setup

Clerk includes a built-in Google Workspace MCP server for Gmail, Calendar, Drive, Docs, and Sheets.

1. Open the Clerk Console → **Settings → MCP Servers**
2. Find **Google Workspace** and click **Authenticate**
3. Clerk opens Google's OAuth consent screen in your browser
4. Complete sign-in, then paste the full redirect URL back into Clerk
5. Your email address will appear — Clerk is now connected

On first use, Clerk requests these scopes: Gmail read/send, Calendar read/write, Drive, Docs, Sheets.

For detailed OAuth setup instructions (creating OAuth credentials in Google Cloud Console),
see **[docs/MCP_OAUTH_SETTINGS_IMPLEMENTATION.md](docs/MCP_OAUTH_SETTINGS_IMPLEMENTATION.md)**.

---

## API Key

Clerk works with any OpenAI-compatible provider (OpenAI, DashScope, Groq, Ollama, etc.).

**Where to configure:**

1. **Console** → **Settings → Models** — choose a provider and enter your API key
2. **`copaw init`** — interactive setup includes LLM provider configuration
3. **Environment variable** — `OPENAI_API_KEY`, `DASHSCOPE_API_KEY`, etc.

Extra tool keys (e.g. `TAVILY_API_KEY` for web search) go in **Settings → Environment Variables**.

---

## Local Models

Run Clerk entirely offline — no API keys required.

| Backend | Best for | Install |
|---|---|---|
| **Ollama** | Cross-platform, easiest setup | `pip install 'copaw[ollama]'` |
| **llama.cpp** | Cross-platform, full control | `pip install 'copaw[llamacpp]'` |
| **MLX** | Apple Silicon Macs | `pip install 'copaw[mlx]'` |

After installing, download a model and set it as default in Console → Settings → Models.

---

## Skills

Skills extend what Clerk can do. Built-in skills include: `browser_visible`, `cron`, `file_reader`,
`pdf`, `docx`, `pptx`, `xlsx`, `news`, `himalaya`.

**Adding a custom skill:**

1. Create a folder under `working/customized_skills/your-skill/`
2. Add a `SKILL.md` file describing the skill's purpose and usage
3. Restart Clerk — it auto-discovers skills on startup

Skills can also be enabled from **Settings → Skill Hub** in the Console.

---

## Desktop App

Clerk ships as a native Windows installer (Electron + NSIS).

**Dev mode:**

```powershell
cd electron
.\dev-start.ps1
```

This starts the Vite frontend (`:5173`), FastAPI backend (`:8088`), and Electron window together.

**Build installer:**

```powershell
cd electron
.\build-desktop.ps1
```

Output: `electron/dist/Clerk-Setup-1.0.0.exe` (NSIS installer).

For full desktop build instructions, see [docs/CLERK_DESKTOP_RUNBOOK.md](docs/CLERK_DESKTOP_RUNBOOK.md).

---

## Docker

```bash
cp .env.docker.example .env.docker
# edit .env.docker — set API keys and port
docker compose up --build -d
```

Open **http://127.0.0.1:8088/** — config, memory, and skills persist in the Docker volume.

```bash
docker compose logs -f clerk
docker compose down
```

---

## Building a Release

```bash
# Bump version
# Edit src/copaw/__version__.py

# Build Python wheel
pip install build
python -m build

# Build Windows installer
cd electron && .\build-desktop.ps1
```

See [CHANGELOG.md](CHANGELOG.md) for the v1.0.0 release notes.

---

## Contributing & Support

- **Issues / PRs:** [https://github.com/geoffkats/clerk/issues](https://github.com/geoffkats/clerk/issues)
- **Email:** katogeoffreyg@gmail.com
- **Developer documentation:** [docs/DEVELOPER_MANUAL.md](docs/DEVELOPER_MANUAL.md)

---

## License

Clerk is released under the [Apache License 2.0](LICENSE).
Clerk-specific additions copyright 2025 Kato Geoffrey Muwanguzi / Synthilogic Enterprise.
Original CoPaw code copyright AgentScope team and contributors.

See [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md) for full attribution.
