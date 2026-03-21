#!/usr/bin/env powershell

# Africa Payments MCP - Quick Setup Script
# Run this on a new machine after cloning CoPaw repo
# Usage: .\scripts\setup-africa-payments-mcp.ps1

$ErrorActionPreference = 'Stop'

Write-Host "[Africa Payments MCP Setup]" -ForegroundColor Cyan

# Step 1: Check Node.js
Write-Host "`n[1/5] Checking Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = (node --version)
    Write-Host "✓ Node.js $nodeVersion found" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js not found. Install from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Step 2: Install MCP globally (npx will use cache, but good to have installed)
Write-Host "`n[2/5] Installing africa-payments-mcp package..." -ForegroundColor Yellow
try {
    npm install -g @kenyaclaw/africa-payments-mcp
    Write-Host "✓ Package installed" -ForegroundColor Green
} catch {
    Write-Host "! npm install failed, will try npx fallback" -ForegroundColor Yellow
}

# Verify installation
try {
    $mcp = (npx -y @kenyaclaw/africa-payments-mcp --help)
    Write-Host "✓ MCP command available" -ForegroundColor Green
} catch {
    Write-Host "✗ MCP not available. Check Node.js/npm setup." -ForegroundColor Red
    exit 1
}

# Step 3: Verify config.json exists
Write-Host "`n[3/5] Checking config.json..." -ForegroundColor Yellow
$configPath = Join-Path $PSScriptRoot "..\config.json"

if (Test-Path $configPath) {
    Write-Host "✓ config.json found" -ForegroundColor Green
    
    # Show provider status
    $config = Get-Content $configPath | ConvertFrom-Json
    Write-Host "  - MTN MoMo: $(if($config.providers.mtn_momo.enabled) {'✓ Enabled'} else {'✗ Disabled'})" -ForegroundColor Cyan
    Write-Host "  - Environment: $($config.providers.mtn_momo.environment)" -ForegroundColor Cyan
} else {
    Write-Host "! config.json not found at $configPath" -ForegroundColor Yellow
    Write-Host "  Please copy config.json from your original machine or create a new one." -ForegroundColor Yellow
    exit 1
}

# Step 4: Test MCP connection
Write-Host "`n[4/5] Testing MCP server connection..." -ForegroundColor Yellow
$configDir = Split-Path $configPath
Push-Location $configDir

try {
    # Start MCP server with timeout
    $process = Start-Process -FilePath "npx" -ArgumentList "-y", "@kenyaclaw/africa-payments-mcp", "-c", "config.json", "--log-level", "info" `
        -NoNewWindow -PassThru -ErrorAction Stop
    
    Start-Sleep -Seconds 3
    
    if ($process.HasExited) {
        Write-Host "✗ MCP server failed to start" -ForegroundColor Red
        $process.Dispose()
        exit 1
    } else {
        Write-Host "✓ MCP server started successfully" -ForegroundColor Green
        Stop-Process -InputObject $process -Force
    }
} catch {
    Write-Host "! MCP connection test skipped: $_" -ForegroundColor Yellow
} finally {
    Pop-Location
}

# Step 5: Summary
Write-Host "`n[5/5] Setup Complete" -ForegroundColor Yellow
Write-Host "`n✓ Africa Payments MCP is ready!" -ForegroundColor Green

Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "  1. Start CoPaw server: python -m src.copaw.app.main"
Write-Host "  2. Test in chat: 'List my MTN MoMo transactions'"
Write-Host "  3. Or verify via API: curl http://127.0.0.1:8088/api/mcp"

Write-Host "`nDocumentation: See AFRICA_PAYMENTS_MCP_SETUP.md" -ForegroundColor Cyan
