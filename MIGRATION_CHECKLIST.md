# Quick Migration Checklist

**Moving Clerk to a new machine?** Use this checklist.

## Pre-Migration (On Current Machine)

**Backup these files:**
```
✓ config.json                              # MTN MoMo credentials
✓ .env.local (if exists)                   # Local environment variables
✓ credentials.json (if using Google APIs)  # Google Workspace auth
✓ token.json (if Google API cached)        # Google token cache
```

Create a migration folder:
```bash
mkdir ~/CoPaw_Migration
cp config.json ~/CoPaw_Migration/
cp .env.local ~/CoPaw_Migration/ 2>/dev/null || true
cp credentials.json ~/CoPaw_Migration/ 2>/dev/null || true
```

## On New Machine

### Phase 1: Clone & Install (10 min)

```bash
# Clone repo
git clone https://github.com/YourOrg/CoPaw.git
cd CoPaw

# Install Python dependencies
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -e .

# Install Node.js dependencies (for console UI)
cd console
npm install
cd ..
```

### Phase 2: Restore Credentials (5 min)

```bash
# Copy back the sensitive files
cp ~/CoPaw_Migration/config.json .
cp ~/CoPaw_Migration/.env.local . 2>/dev/null || true
cp ~/CoPaw_Migration/credentials.json . 2>/dev/null || true

# Verify files are in place
ls -la config.json
```

### Phase 3: Setup Africa Payments MCP (5 min)

**Option A: Automated (Recommended)**

```powershell
# Windows PowerShell
.\scripts\setup-africa-payments-mcp.ps1
```

```bash
# Linux/macOS
bash scripts/setup-africa-payments-mcp.sh
```

**Option B: Manual**

```bash
# Install Node.js 18+ first, then:
npm install -g @kenyaclaw/africa-payments-mcp

# Verify it works
npx -y @kenyaclaw/africa-payments-mcp -c config.json --log-level info
```

### Phase 4: Start Services (5 min)

```bash
# Terminal 1: Start CoPaw API server
python -m src.copaw.app.main

# Terminal 2: Start Web Console (optional)
cd console && npm run dev

# Terminal 3: Test via API
curl http://127.0.0.1:8088/api/mcp
```

### Phase 5: Verify Integration (5 min)

```bash
# Test MCP is registered
curl http://127.0.0.1:8088/api/mcp | grep africa_payments

# Test agent has tools
curl -X POST http://127.0.0.1:8088/api/agent/process \
  -H "Content-Type: application/json" \
  -d '{
    "input": [{"role": "user", "content": [{"type": "text", "text": "List my MTN MoMo transactions"}]}],
    "session_id": "main",
    "user_id": "default"
  }'
```

Expected: Agent calls `unified_list_transactions` and returns results.

---

## File Checklist

| File | Copy? | Sensitive? | Purpose |
|------|-------|-----------|---------|
| `config.json` | ✓ YES | 🔴 HIGH | MTN MoMo API credentials |
| `.env.local` | ✓ YES | 🔴 HIGH | API keys / secrets |
| `credentials.json` | ✓ YES | 🔴 HIGH | Google OAuth tokens |
| `token.json` | ✓ YES | 🔴 HIGH | Google API cache |
| `.gitignore` | ✓ Update | 🟡 MED | Ensure config.json is listed |
| Source code (`src/`) | ✗ NO | 🟢 LOW | Clone from git |
| Console UI (`console/`) | ✗ NO | 🟢 LOW | Clone from git |
| Scripts (`scripts/`) | ✗ NO | 🟢 LOW | Clone from git |

---

## Troubleshooting

**"config.json not found"**
```bash
# Verify it exists
ls -la config.json

# If missing, copy from backup
cp ~/CoPaw_Migration/config.json .
```

**"MCP not available"**
```bash
# Install or reinstall
npm install -g @kenyaclaw/africa-payments-mcp

# Or use npx (no install needed)
npx -y @kenyaclaw/africa-payments-mcp -c config.json --log-level info
```

**"Invalid credentials"**
```bash
# Check API keys in config.json
cat config.json | grep -A 5 "mtn_momo"

# Rotate credentials if compromised
# Then update config.json and restart
```

**"Agent still says 'no tools available'"**
```bash
# Restart CoPaw server
# Kill the process and restart:
python -m src.copaw.app.main

# Wait 10 seconds for MCP to connect
# Test again
```

---

## Total Migration Time

- Phase 1 (Clone): **10 minutes**
- Phase 2 (Secrets): **5 minutes**
- Phase 3 (MCP Setup): **5 minutes**
- Phase 4 (Start): **5 minutes**
- Phase 5 (Verify): **5 minutes**

**Total: ~30 minutes** ⏱️

---

## Full Documentation

For detailed setup, environment variables, Docker deployment, and troubleshooting, see:
📖 [AFRICA_PAYMENTS_MCP_SETUP.md](AFRICA_PAYMENTS_MCP_SETUP.md)
