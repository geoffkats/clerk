# Africa Payments MCP Integration Setup Guide

**Last Updated:** March 19, 2026  
**Status:** ✅ Tested and working with MTN MoMo Uganda Sandbox

## Quick Summary

The Africa Payments MCP provides programmatic access to African mobile money providers:
- **MTN MoMo Uganda** (primary provider in this setup)
- Built on Model Context Protocol (stdio transport)
- Exposes 3 tools: `unified_list_transactions`, `unified_verify_transaction`, `unified_get_rates`

---

## Installation Steps

### Step 1: Prerequisites

Ensure you have:
- **Node.js 18+** (for npx)
- **Python 3.10+** (CoPaw runtime)
- **npm** or equivalent package manager

Verify:
```powershell
node --version    # Should be v18+
python --version  # Should be 3.10+
```

### Step 2: Install africa_payments_mcp Package

#### Option A: Via npm Install (Recommended for Reproducibility)

```bash
npm install -g @kenyaclaw/africa-payments-mcp
```

Then verify installation:
```bash
africa-payments-mcp --help
```

#### Option B: Via npx (Zero-install, uses cache)

The package will be fetched on first run but won't require global installation:
```powershell
npx -y @kenyaclaw/africa-payments-mcp --help
```

### Step 3: Add Configuration File

Create a `config.json` file **in the CoPaw workspace root** (`C:\Users\User\Desktop\CoPaw\`):

```json
{
  "providers": {
    "mtn_momo": {
      "enabled": true,
      "environment": "sandbox",
      "apiUser": "cfb9fec8-3d7f-424d-b550-12dcc7ee127e",
      "apiKey": "4493d43e11584aa690ae28106aaa791a",
      "subscriptionKey": "99d7210e84284863ba67d3d657490d12",
      "targetEnvironment": "sandbox"
    },
    "airtel_money": {
      "enabled": false,
      "environment": "sandbox",
      "clientId": "n",
      "clientSecret": "n"
    }
  },
  "defaults": {
    "currency": "UGX",
    "country": "UG",
    "provider": "mtn_momo"
  },
  "server": {
    "port": 3000,
    "logLevel": "info",
    "webhookBaseUrl": ""
  }
}
```

**Critical:** This file contains API credentials. **DO NOT commit to git** — add to `.gitignore`:

```bash
echo "config.json" >> .gitignore
```

### Step 4: Configure in CoPaw Runtime

The CoPaw configuration is already set up in `src/copaw/config/config.py` (lines 249-257). It defines:

```python
"africa_payments": MCPClientConfig(
    name="africa_payments_mcp",
    description="African Payment Providers - MTN MoMo Uganda (live integration)",
    enabled=True,
    command="africa-payments-mcp",      # or "npx", "-y", "@kenyaclaw/africa-payments-mcp"
    args=["-c", "config.json", "--log-level", "info"],
    env={},
    cwd=".",  # Workspace root where config.json lives
),
```

**No changes needed** — this is already configured for you.

### Step 5: Verify Setup

#### Test 1: Direct MCP Server Connection

```powershell
# Start MCP server directly
cd C:\Users\User\Desktop\CoPaw
africa-payments-mcp -c config.json --log-level info
```

Expected output:
```
[INFO] Started MCP server on stdio
[INFO] MTN MoMo provider connected to sandbox
```

If successful, press `Ctrl+C` to stop.

#### Test 2: Via CoPaw API

Start CoPaw server, then test the agent:

```powershell
# In CoPaw terminal
python -m src.copaw.app.main

# In another terminal
$body = @{
  input = @(@{
    role = 'user'
    content = @(@{ type = 'text'; text = 'List my recent MTN MoMo transactions.' })
  })
  session_id = 'main'
  user_id = 'default'
} | ConvertTo-Json -Depth 20

Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:8088/api/agent/process' `
  -ContentType 'application/json' -Body $body
```

Expected: Agent calls `unified_list_transactions` tool and returns transaction data (or empty list if none).

#### Test 3: Check Available Tools

```powershell
# List all registered MCP clients
Invoke-RestMethod -Uri 'http://127.0.0.1:8088/api/mcp'
```

Expected response includes:
```json
{
  "clients": [
    {
      "name": "africa_payments_mcp",
      "enabled": true,
      "status": "connected",
      "tools": [
        "unified_list_transactions",
        "unified_verify_transaction", 
        "unified_get_rates"
      ]
    }
  ]
}
```

---

## Available Tools Reference

### 1. `unified_list_transactions`
**Get recent MTN MoMo transactions**

```python
# Example: Agent call
"List my MTN MoMo transactions from the last 7 days"
```

Returns:
- Transaction ID
- Amount (UGX)
- Type (SEND, RECEIVE, PAYMENT)
- Status (SUCCESS, PENDING, FAILED)
- Timestamp

### 2. `unified_verify_transaction`
**Check status of a specific transaction**

```python
# Example: Agent call
"Verify transaction ID: 2024031901ABC123"
```

Requires: Transaction ID  
Returns: Full transaction details + confirmation info

### 3. `unified_get_rates`
**Get currency conversion rates**

```python
# Example: Agent call
"What's the current UGX to USD exchange rate?"
```

Returns: Rates for UGX, USD, EUR, etc.

---

## Troubleshooting

### Issue: "africa-payments-mcp not found"

**Cause:** Package not installed globally  
**Fix:** Use npx instead:

```python
# In src/copaw/config/config.py, change:
command="npx",
args=["-y", "@kenyaclaw/africa-payments-mcp", "-c", "config.json", "--log-level", "info"],
```

### Issue: "config.json not found"

**Cause:** File is not in the workspace root  
**Fix:** Ensure `config.json` exists at `C:\Users\User\Desktop\CoPaw\config.json`

Verify:
```powershell
Test-Path "C:\Users\User\Desktop\CoPaw\config.json"
```

### Issue: "Invalid credentials" or "API authentication failed"

**Cause:** MTN MoMo credentials expired or incorrect  
**Fix:**

1. Verify credentials in `config.json` are valid:
   - `apiUser` (Client ID)
   - `apiKey` (Client Secret)
   - `subscriptionKey` (Subscription Key)

2. Test directly:
```bash
africa-payments-mcp -c config.json --log-level debug
```

Look for error messages about authentication.

### Issue: Agent says "I don't have any Africa Payments MCP function"

**Cause:** MCP client not registered or tools not exposed  
**Fix:**

1. Restart CoPaw server
2. Check `/api/mcp` endpoint (see Test 3 above)
3. Verify `config.py` has `enabled=True`
4. Check logs: `C:\Users\User\Desktop\CoPaw\logs\`

### Issue: Tool returns "No transactions found"

**Note:** This is expected behavior, not an error. Sandbox environment may have no test data.

**To generate test data:**
```powershell
# Agent call to create a test transaction:
"Create a test MTN MoMo payment request for 5000 UGX"

# Then verify:
"Verify that transaction"
```

---

## Migration to Another Machine

### Minimal Steps

1. **Install Node.js 18+**
2. **Copy `config.json`** from old machine to CoPaw workspace root on new machine
3. **Copy `.env.local`** if any secrets are stored there (though none should be in this setup)
4. **Start CoPaw** — it will auto-install and connect the MCP

### Using Docker (Optional)

If deploying on a server:

1. Add `config.json` to Docker build context
2. Include in `deploy/Dockerfile`:
   ```dockerfile
   COPY config.json /app/config.json
   ```

3. Rebuild image:
   ```powershell
   bash scripts/docker_build.sh myregistry/copaw:v1-africa
   ```

---

## Files Involved

| File | Purpose | Location |
|------|---------|----------|
| `config.json` | MTN MoMo credentials + provider settings | Workspace root |
| `src/copaw/config/config.py` | MCP client registration + launch config | Source code |
| `src/copaw/agents/md_files/en/MEMORY.md` | Available tools documentation | Source code |
| `.gitignore` | Exclude credentials from version control | Workspace root |

---

## Security Notes

1. **`config.json` is sensitive** — contains API keys
   - Add to `.gitignore`
   - Never commit to git
   - Restrict file permissions: `chmod 600 config.json`

2. **Sandbox vs. Production**
   - Current setup uses `"environment": "sandbox"` 
   - For production, change to `"environment": "production"` and use real credentials
   - **Always test in sandbox first**

3. **Credential Rotation** (if compromised)
   - Regenerate credentials in MTN MoMo developer dashboard
   - Update `config.json`
   - Restart CoPaw

---

## Quick Reference Commands

```powershell
# Test MCP server
africa-payments-mcp -c config.json --log-level info

# List transactions (via agent)
curl -X POST http://127.0.0.1:8088/api/agent/process `
  -H "Content-Type: application/json" `
  -d '{"input":[{"role":"user","content":[{"type":"text","text":"Show my MTN MoMo transactions"}]}],"session_id":"main","user_id":"default"}'

# Check available tools
curl http://127.0.0.1:8088/api/mcp

# Restart CoPaw (if needed)
# Ctrl+C in CoPaw terminal, then restart
```

---

## Support & Debugging

**Enable debug logging:**

In `config.json`, change:
```json
"server": {
  "logLevel": "debug"  // Changed from "info"
}
```

Logs will show detailed MCP communication.

**Check CoPaw logs:**
```powershell
Get-ChildItem "C:\Users\User\Desktop\CoPaw\logs\" -Recurse | Sort-Object LastWriteTime -Descending | Select-Object -First 5
```

**Test with natural language prompts:**

Agent now knows exactly which 3 tools are available (see MEMORY.md), so won't hallucinate. Try:
- "List my recent MTN MoMo transactions"
- "Verify this transaction ID: [ID]"
- "What's the exchange rate for UGX?"
