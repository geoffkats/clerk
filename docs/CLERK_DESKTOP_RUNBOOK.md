# Clerk Desktop Runbook

This document is the complete operations guide for Clerk V.5 desktop development, packaging, release updates, and Google Workspace authentication.

## 1. Workflow Split (Important)

Use two workflows:

- Development workflow (fast): no installer rebuild
- Release workflow (heavy): build and publish installer

Do not rebuild the full installer for every code change.

## 2. Development Workflow (Fast Iteration)

Use this command:

```powershell
pwsh -NoProfile -File .\electron\dev-start.ps1
```

What this does:
- Starts backend on `http://127.0.0.1:8088`
- Starts Vite dev server on `http://127.0.0.1:5173`
- Launches Electron shell pointing to Vite UI (`CLERK_UI_URL`)

Result:
- UI changes hot-reload immediately
- No `npm run build` required for every change
- No `.exe` rebuild required for every change

### Logs during development

- `electron/backend.log`
- `electron/backend-errors.log`
- `electron/vite.log`
- `electron/vite-errors.log`

## 3. Release Workflow (Installer Build)

When ready to release:

1. Build console bundle (static assets)
2. Build desktop package

```powershell
cd console
npm run build
cd ..
pwsh -NoProfile -File .\electron\build-desktop.ps1 -Platform win32
```

Expected output:
- `electron/dist/Clerk V.5-Setup-<version>.exe`
- `electron/dist/latest.yml`
- `electron/dist/*.blockmap`

## 4. Auto-Updates (GitHub Releases)

Configured provider:
- Owner: `geoffkats`
- Repo: `My_employee`

Runtime env vars:

```powershell
$env:CLERK_UPDATE_PROVIDER = "github"
$env:CLERK_UPDATE_GITHUB_OWNER = "geoffkats"
$env:CLERK_UPDATE_GITHUB_REPO = "My_employee"
$env:CLERK_UPDATE_GITHUB_PRIVATE = "0"
$env:CLERK_UPDATE_CHANNEL = "latest"  # latest | beta | alpha
```

Publish build:

```powershell
cd electron
npm run build:win:publish
```

Channel mapping:
- `latest` -> stable GitHub Release
- `beta` -> GitHub Pre-release
- `alpha` -> GitHub Pre-release

## 5. Google Workspace MCP Setup (In-App)

New setup path in the app:
- Sidebar -> Settings -> MCP & OAuth
- Route: `/mcp-settings`

Flow:
1. Enter Google OAuth client id + secret
2. Click Start OAuth Flow
3. Authorize in browser
4. Paste auth code
5. Clerk stores token and enables Google tools

Stored files:
- `~/.copaw/credentials.json`
- `~/.copaw/token.json`

API endpoints used by UI:
- `GET /mcp/google-workspace-status`
- `POST /mcp/authenticate-google`
- `POST /mcp/complete-google-auth`
- `GET /mcp/auth-status`

## 6. End-User Installation

1. Download `Clerk V.5-Setup-<version>.exe`
2. Install
3. Open Clerk V.5
4. (If needed) configure Google Workspace in MCP & OAuth page
5. Use tray menu for update checks

## 7. Verification Checklist

After each release:

- Installer launches on clean machine
- Main UI loads
- Tray menu works
- Check for Updates works
- MCP & OAuth page is visible
- Google auth completes and token is saved

## 8. Troubleshooting

### MCP auth page not visible
- Cause: console bundle not updated in packaged build
- Fix:

```powershell
cd console
npm run build
cd ..
pwsh -NoProfile -File .\electron\build-desktop.ps1 -Platform win32
```

### Dev changes not showing
- Cause: using packaged build instead of dev launcher
- Fix: run `electron/dev-start.ps1`

### Update checks fail
- Verify `CLERK_UPDATE_*` variables
- Verify releases exist in `geoffkats/My_employee`
- Verify `latest.yml` uploaded for target channel

### Google auth fails
- Verify OAuth app type and redirect URI
- Ensure required scopes are granted
- Re-authenticate from MCP & OAuth page

## 9. Commands Reference

Development:

```powershell
pwsh -NoProfile -File .\electron\dev-start.ps1
```

Release build:

```powershell
cd console; npm run build
cd ..; pwsh -NoProfile -File .\electron\build-desktop.ps1 -Platform win32
```

Publish updates:

```powershell
cd electron
npm run build:win:publish
```

## 10. Source of Truth Files

- `electron/src/main.js` (runtime behavior, updater, startup/perf metrics)
- `electron/dev-start.ps1` (fast dev workflow)
- `electron/package.json` (electron-builder publish config)
- `console/src/pages/Settings/MCP/index.tsx` (Google OAuth UI)
- `src/copaw/app/routers/mcp_auth.py` (Google OAuth backend endpoints)
