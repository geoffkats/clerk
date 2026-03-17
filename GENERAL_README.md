# Clerk V.5 General Fixes and Debug Guide

This file summarizes the key fixes applied and how to recover quickly if issues happen again.

## What Was Fixed

### 1. Browserbase startup failures
- Symptom: Clerk V.5 startup crashed with Browserbase 401 / connection errors.
- Fix: Browserbase MCP client disabled in Clerk V.5 MCP config.

### 2. Google Workspace MCP connection closed
- Symptom: `Failed to initialize MCP client 'google_workspace': Connection closed`.
- Root causes found:
  - Invalid OAuth scope token state (`invalid_scope`).
  - Token missing `refresh_token` after auth, causing non-interactive startup failure.
- Fixes applied:
  - Re-authenticated and regenerated `token.json` with valid scopes.
  - Updated `google-workspace-mcp-server/manual_auth.py` to always request:
    - `access_type='offline'`
    - `prompt='consent'`
    - `include_granted_scopes='true'`
  - Confirmed MCP initializes successfully in Clerk V.5 logs.

### 3. Secret management moved to Environments flow
- Goal: avoid hardcoding full secrets directly inside MCP client `env` blocks.
- Fixes applied:
  - Added stdio MCP env inheritance from process env in `src/copaw/app/mcp/manager.py`.
  - Added `${VAR_NAME}` placeholder resolution for MCP `env` values.
  - Kept secrets in the Clerk V.5 env store and used placeholders where possible.

### 4. Serper + Notion + Playwright MCP integration
- Playwright MCP enabled.
- Serper MCP enabled (replacing Brave Search).
- Notion MCP enabled with placeholder-based token usage.

## Important Files

- Clerk V.5 user config: `C:/Users/User/.copaw/config.json`
- Clerk V.5 env store (backing Environments tab): `src/copaw/envs/envs.json`
- MCP manager logic: `src/copaw/app/mcp/manager.py`
- Google MCP auth helper: `google-workspace-mcp-server/manual_auth.py`
- Google OAuth token: `google-workspace-mcp-server/token.json`

## Current Required Environment Keys

- `GOOGLE_CREDENTIALS_PATH`
- `GOOGLE_TOKEN_PATH`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`
- `SERPER_API_KEY`
- `NOTION_TOKEN`

## Start Clerk V.5

```powershell
copaw app --bind lan
```

## Debug Checklist

### A. Verify env keys are loaded
```powershell
copaw env list
```

### B. Test Google auth state quickly
```powershell
C:/Users/User/AppData/Local/Programs/Python/Python310/python.exe -c "import json; p=r'C:/Users/User/Desktop/CoPaw/google-workspace-mcp-server/token.json'; d=json.load(open(p,'r',encoding='utf-8')); print('HAS_REFRESH_TOKEN=', 'refresh_token' in d and bool(d.get('refresh_token'))); print('SCOPES=', d.get('scopes'))"
```

Expected:
- `HAS_REFRESH_TOKEN= True`

### C. Re-auth Google if MCP fails
```powershell
C:/Users/User/AppData/Local/pypoetry/Cache/virtualenvs/google-workspace-mcp-N5uYP9F9-py3.10/Scripts/python.exe manual_auth.py
```

Then complete browser consent and restart Clerk V.5.

### D. Run Clerk V.5 with debug logs
```powershell
copaw app --bind lan --log-level debug
```

Look for:
- `MCP client 'google_workspace' initialized successfully`
- `MCP client 'playwright' initialized successfully`
- `MCP client 'serper_search' initialized successfully`
- `MCP client 'notion' initialized successfully`

## Known Non-blocking Warnings

These may appear and are usually not fatal:
- `Vector search disabled...` (embedding not configured)
- `websockets.server.WebSocketServerProtocol is deprecated`
- `Error during MCP client cleanup: Attempted to exit cancel scope in a different task...` (during shutdown)

## Recovery Sequence (Fast)

1. `copaw env list`
2. Re-run Google auth (`manual_auth.py`) if token invalid/missing refresh token.
3. Start Clerk V.5 with debug logs.
4. Confirm MCP initialized-successfully lines.
5. If one MCP still fails, disable only that MCP temporarily and keep the rest running.

## Security Notes

- Rotate any token/API key that was pasted into chat/history.
- Prefer placeholders and env keys over raw secret values in config files.
- Keep `token.json` and API keys backed up securely for machine migration.
