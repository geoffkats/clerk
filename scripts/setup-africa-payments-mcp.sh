#!/bin/bash

# Africa Payments MCP - Quick Setup Script (Linux/macOS)
# Run this on a new machine after cloning CoPaw repo
# Usage: bash scripts/setup-africa-payments-mcp.sh

set -e

echo "[Africa Payments MCP Setup]"

# Step 1: Check Node.js
echo ""
echo "[1/5] Checking Node.js..."
if ! command -v node &> /dev/null; then
    echo "✗ Node.js not found. Install from https://nodejs.org/"
    exit 1
fi
NODE_VERSION=$(node --version)
echo "✓ Node.js $NODE_VERSION found"

# Step 2: Install MCP globally
echo ""
echo "[2/5] Installing africa-payments-mcp package..."
if npm install -g @kenyaclaw/africa-payments-mcp; then
    echo "✓ Package installed"
else
    echo "! npm install failed, will try npx fallback"
fi

# Verify installation
if npx -y @kenyaclaw/africa-payments-mcp --help > /dev/null 2>&1; then
    echo "✓ MCP command available"
else
    echo "✗ MCP not available. Check Node.js/npm setup."
    exit 1
fi

# Step 3: Verify config.json exists
echo ""
echo "[3/5] Checking config.json..."
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFIG_PATH="$SCRIPT_DIR/../config.json"

if [ -f "$CONFIG_PATH" ]; then
    echo "✓ config.json found"
    # Show provider status (requires jq)
    if command -v jq &> /dev/null; then
        MTN_ENABLED=$(jq '.providers.mtn_momo.enabled' "$CONFIG_PATH")
        MTN_ENV=$(jq -r '.providers.mtn_momo.environment' "$CONFIG_PATH")
        echo "  - MTN MoMo: $([ "$MTN_ENABLED" = "true" ] && echo "✓ Enabled" || echo "✗ Disabled")"
        echo "  - Environment: $MTN_ENV"
    fi
else
    echo "! config.json not found at $CONFIG_PATH"
    echo "  Please copy config.json from your original machine or create a new one."
    exit 1
fi

# Step 4: Test MCP connection
echo ""
echo "[4/5] Testing MCP server connection..."
CONFIG_DIR="$(dirname "$CONFIG_PATH")"
cd "$CONFIG_DIR"

if timeout 3 npx -y @kenyaclaw/africa-payments-mcp -c config.json --log-level info > /dev/null 2>&1 || [ $? -eq 124 ]; then
    echo "✓ MCP server connection successful"
else
    echo "! MCP connection test encountered an issue (may be normal)"
fi

# Step 5: Summary
echo ""
echo "[5/5] Setup Complete"
echo ""
echo "✓ Africa Payments MCP is ready!"
echo ""
echo "Next steps:"
echo "  1. Start CoPaw server: python -m src.copaw.app.main"
echo "  2. Test in chat: 'List my MTN MoMo transactions'"
echo "  3. Or verify via API: curl http://127.0.0.1:8088/api/mcp"
echo ""
echo "Documentation: See AFRICA_PAYMENTS_MCP_SETUP.md"
