# Clerk V.5 Desktop Distribution Guide

This guide covers release packaging, end-user installation, and auto-update channel publishing for Clerk V.5.

For full end-to-end operations documentation, see `docs/CLERK_DESKTOP_RUNBOOK.md`.

## Development vs Release

- Development (fast): `pwsh -NoProfile -File .\\electron\\dev-start.ps1`
- Release (heavy): build console then package installer

Use the development flow for daily coding. Use release flow only when preparing distribution artifacts.

## 1. Build the Installer

Prerequisites:
- Node.js 18+
- Python 3.10+
- PowerShell 7+

Build command:

```powershell
cd electron
pwsh -NoProfile -File .\build-desktop.ps1 -Platform win32
```

Expected artifact:
- `electron/dist/Clerk V.5-Setup-<version>.exe`

## 2. End-User Installation Steps (Windows)

1. Download the latest `Clerk V.5-Setup-<version>.exe`.
2. Double-click the installer.
3. Approve UAC/SmartScreen prompt if shown.
4. Select install location.
5. Keep desktop and Start Menu shortcuts enabled.
6. Finish installation and launch Clerk V.5.
7. Wait for splash screen while backend initializes.
8. Verify app loads at `http://127.0.0.1:8088` inside the desktop window.

## 3. Auto-Updates via GitHub Release Channels

Clerk uses `electron-updater` with GitHub Releases as the update source.
Configure release channel and repository metadata at build/release time:

```powershell
$env:CLERK_UPDATE_PROVIDER = "github"
$env:CLERK_UPDATE_GITHUB_OWNER = "geoffkats"
$env:CLERK_UPDATE_GITHUB_REPO = "My_employee"
$env:CLERK_UPDATE_GITHUB_PRIVATE = "0"  # set to 1 for private repo
$env:CLERK_UPDATE_CHANNEL = "latest"  # latest | beta | alpha
```

Publish installer metadata and artifacts:

```powershell
cd electron
npm run build:win:publish
```

GitHub channel strategy:

```text
latest  -> GitHub Release (stable)
beta    -> GitHub Pre-release
alpha   -> GitHub Pre-release
```

## 4. User Update Experience

- App checks for updates automatically after startup.
- User can manually check from tray menu: `Check for Updates`.
- If update exists, app prompts user to download.
- After download, app prompts to restart and apply.

## 5. Release Checklist

- Confirm installer launches on clean Windows VM.
- Confirm tray icon appears and opens main window.
- Confirm `Check for Updates` contacts the configured channel.
- Confirm update prompt appears when newer version exists.
- Confirm restart installs update successfully.
- Confirm `GH_TOKEN` is available in CI when publishing.

## 6. Rollout Strategy

1. Publish to `alpha` for internal validation.
2. Promote same build to `beta` for pilot users.
3. Promote stable builds to `latest` for all users.
