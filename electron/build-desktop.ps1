# Build Clerk Desktop App
# This script packages Clerk into a standalone Electron executable

param(
    [string]$Platform = "win32",
    [switch]$Dev
)

Write-Host "🚀 Building Clerk Desktop App for $Platform..." -ForegroundColor Green

$ErrorActionPreference = "Stop"

# Paths
$rootDir = Split-Path -Parent $PSScriptRoot
$electronDir = Join-Path $rootDir "electron"
$pythonDir = Join-Path $electronDir "python"
$assetsDir = Join-Path $electronDir "assets"

# Clean previous builds
Write-Host "🧹 Cleaning previous builds..." -ForegroundColor Yellow
if (Test-Path (Join-Path $electronDir "dist")) {
    Remove-Item (Join-Path $electronDir "dist") -Recurse -Force
}
if (Test-Path $pythonDir) {
    Remove-Item $pythonDir -Recurse -Force
}

# Create directories
New-Item -ItemType Directory -Path $pythonDir -Force | Out-Null
New-Item -ItemType Directory -Path $assetsDir -Force | Out-Null

# Step 1: Build Python standalone executable
Write-Host "🐍 Building Python backend..." -ForegroundColor Cyan

# Install PyInstaller if not available
python -m pip show pyinstaller | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "   Installing PyInstaller..." -ForegroundColor Gray
    python -m pip install pyinstaller
}

# Ensure Google OAuth dependencies exist for MCP auth flow in packaged backend
$requiredPyPackages = @(
    "google-auth-oauthlib",
    "google-auth-httplib2",
    "google-api-python-client"
)
foreach ($pkg in $requiredPyPackages) {
    python -m pip show $pkg | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "   Installing $pkg ..." -ForegroundColor Gray
        python -m pip install $pkg
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to install required Python package: $pkg"
        }
    }
}

$rootDirSpec = ($rootDir -replace "\\", "/")
$backendLauncher = Join-Path $rootDir "clerk-backend-launcher.py"
$backendLauncherSpec = ($backendLauncher -replace "\\", "/")

$launcherContent = @'
import os
import sys


def main() -> None:
    root = os.path.abspath(os.path.dirname(__file__))
    src = os.path.join(root, "src")
    gws_src = os.path.join(root, "google-workspace-mcp-server", "src")

    for candidate in (src, gws_src):
        if os.path.isdir(candidate) and candidate not in sys.path:
            sys.path.insert(0, candidate)

    from copaw.cli.main import cli

    # Packaged desktop backend launches without args; default to serving the app.
    if len(sys.argv) == 1:
        port = os.getenv("COPAW_PORT", "8088")
        sys.argv.extend(["app", "--bind", "local", "--port", str(port)])

    cli()


if __name__ == "__main__":
    main()
'@
Set-Content -Path $backendLauncher -Value $launcherContent -Encoding UTF8

$entryPoint = $backendLauncherSpec
$consoleDataPath = "$rootDirSpec/src/copaw/console"
$consoleDistPath = "$rootDirSpec/console/dist"
$googleMcpPath = "$rootDirSpec/google-workspace-mcp-server/src"
$consoleFlag = if ($Dev) { "True" } else { "False" }

$datasEntries = @()
if (Test-Path (Join-Path $rootDir "console/dist/index.html")) {
    $datasEntries += "        ('$consoleDistPath', 'console/dist'),"
} elseif (Test-Path (Join-Path $rootDir "src/copaw/console/index.html")) {
    $datasEntries += "        ('$consoleDataPath', 'copaw/console'),"
} else {
    Write-Host "   ⚠️ Console assets not found at console/dist or src/copaw/console, skipping bundle include" -ForegroundColor Yellow
}
if (Test-Path (Join-Path $rootDir "google-workspace-mcp-server/src")) {
    $datasEntries += "        ('$googleMcpPath', 'google_workspace_mcp'),"
}
$datasLiteral = ($datasEntries -join "`n")

# Create PyInstaller spec for Clerk
$pyinstallerSpec = @"
# -*- mode: python ; coding: utf-8 -*-
import sys, os
from PyInstaller.utils.hooks import collect_submodules, collect_data_files

block_cipher = None

# Collect all submodules for packages that use conditional/dynamic imports
_reme_hidden = collect_submodules('reme')
_agentscope_hidden = collect_submodules('agentscope_runtime')
_copaw_hidden = collect_submodules('copaw')
_uvicorn_hidden = collect_submodules('uvicorn')
_fastapi_hidden = collect_submodules('fastapi')
_pydantic_hidden = collect_submodules('pydantic')
_starlette_hidden = collect_submodules('starlette')

try:
    _reme_datas = collect_data_files('reme')
except Exception:
    _reme_datas = []

try:
    _agentscope_datas = collect_data_files('agentscope_runtime')
except Exception:
    _agentscope_datas = []

a = Analysis(
    ['$entryPoint'],
    pathex=['$rootDirSpec', '$rootDirSpec/src', '$rootDirSpec/google-workspace-mcp-server/src'],
    binaries=[],
    datas=[
$datasLiteral
    ] + _reme_datas + _agentscope_datas,
    hiddenimports=[
        'copaw',
        'google_workspace_mcp',
        'google_auth_oauthlib',
        'google_auth_oauthlib.flow',
        'google_auth_httplib2',
        'googleapiclient',
        'googleapiclient.discovery',
        'uvicorn',
        'fastapi',
        'selenium',
        'requests',
        'ollama',
        'reme',
        'reme.config',
        'reme.core',
        'reme.extension',
        'reme.memory',
        'reme.reme',
        'reme.reme_cli',
        'reme.reme_fb',
        'agentscope_runtime',
        'agentscope_runtime.engine',
        'agentscope_runtime.engine.runner',
        'agentscope_runtime.engine.schemas',
        'agentscope_runtime.engine.schemas.agent_schemas',
        'pydantic',
        'pydantic.v1',
        'pydantic_settings',
        'apscheduler',
        'apscheduler.schedulers',
        'apscheduler.schedulers.asyncio',
        'apscheduler.triggers',
        'apscheduler.triggers.interval',
        'apscheduler.triggers.cron',
        'dotenv',
        'python_dotenv',
        'httpx',
        'anyio',
        'anyio._backends._asyncio',
        'anyio.streams',
        'click',
        'aiofiles',
        'multipart',
        'watchfiles',
        'websockets',
        'websockets.legacy',
    ] + _reme_hidden + _agentscope_hidden + _copaw_hidden + _uvicorn_hidden,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='clerk-backend',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=$consoleFlag,
    disable_windowed_traceback=False,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='clerk-backend',
)
"@

$specPath = Join-Path $rootDir "clerk-backend.spec"
$pyinstallerSpec | Out-File -FilePath $specPath -Encoding UTF8

# Build Python executable
Push-Location $rootDir
try {
    Write-Host "   Running PyInstaller..." -ForegroundColor Gray
    python -m PyInstaller --distpath $pythonDir --workpath (Join-Path $rootDir "build") $specPath
    
    # Copy the built backend
    $builtBackend = Join-Path $pythonDir "clerk-backend"
    if (-not (Test-Path $builtBackend)) {
        throw "PyInstaller failed to create backend"
    }
    
    Write-Host "   ✅ Python backend built successfully" -ForegroundColor Green
} finally {
    Pop-Location
}

# Step 2: Create app icons (if they don't exist)
Write-Host "🎨 Preparing app icons..." -ForegroundColor Cyan

$logoPng = Join-Path $rootDir "clerklogo.png"
$clerkPng = Join-Path $assetsDir "clerk-icon.png"
$trayPng = Join-Path $assetsDir "tray-icon.png"
$clerkIco = Join-Path $assetsDir "clerk-icon.ico"
$trayIco = Join-Path $assetsDir "tray-icon.ico"

if (Test-Path $logoPng) {
    if (-not (Test-Path $clerkPng) -or (Get-Item $clerkPng).Length -lt 100) {
        Copy-Item $logoPng $clerkPng -Force
        Write-Host "   Created clerk-icon.png from clerklogo.png" -ForegroundColor Gray
    }
    if (-not (Test-Path $trayPng) -or (Get-Item $trayPng).Length -lt 100) {
        Copy-Item $logoPng $trayPng -Force
        Write-Host "   Created tray-icon.png from clerklogo.png" -ForegroundColor Gray
    }
} else {
    Write-Host "   ⚠️ clerklogo.png not found in repo root" -ForegroundColor Yellow
}

# Create valid .ico files using Pillow when missing/invalid.
$needsIco = (-not (Test-Path $clerkIco)) -or ((Get-Item $clerkIco).Length -lt 100) -or (-not (Test-Path $trayIco)) -or ((Get-Item $trayIco).Length -lt 100)
if ($needsIco) {
    Write-Host "   Generating .ico icons with Pillow..." -ForegroundColor Gray
    $icoScript = @"
from PIL import Image
img = Image.open(r'$logoPng').convert('RGBA')
sizes = [(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)]
img.save(r'$clerkIco', format='ICO', sizes=sizes)
img.save(r'$trayIco', format='ICO', sizes=sizes)
"@
    python -c $icoScript
    if ($LASTEXITCODE -ne 0) {
        python -m pip install Pillow
        if ($LASTEXITCODE -ne 0) { throw "Failed to install Pillow for icon generation" }
        python -c $icoScript
        if ($LASTEXITCODE -ne 0) { throw "Failed to generate .ico icons" }
    }
}

if ($Platform -eq "win32") {
    if ((-not (Test-Path $clerkIco)) -or ((Get-Item $clerkIco).Length -lt 100)) {
        throw "Windows icon missing/invalid at $clerkIco"
    }
}

# Step 3: Install Electron dependencies
Write-Host "📦 Installing Electron dependencies..." -ForegroundColor Cyan
Push-Location $electronDir
try {
    if (-not (Test-Path "node_modules")) {
        npm install
    }
    Write-Host "   ✅ Dependencies installed" -ForegroundColor Green
} finally {
    Pop-Location
}

# Step 4: Build Electron app
Write-Host "⚡ Building Electron app..." -ForegroundColor Cyan
Push-Location $electronDir
try {
    if ($Platform -eq "win32") {
        npm run build:win
        if ($LASTEXITCODE -ne 0) { throw "electron-builder failed for win32" }
    } elseif ($Platform -eq "darwin") {
        npm run build:mac
        if ($LASTEXITCODE -ne 0) { throw "electron-builder failed for darwin" }
    } elseif ($Platform -eq "linux") {
        npm run build:linux
        if ($LASTEXITCODE -ne 0) { throw "electron-builder failed for linux" }
    } else {
        npm run build
        if ($LASTEXITCODE -ne 0) { throw "electron-builder failed" }
    }
    
    $distPath = Join-Path $electronDir "dist"
    if (Test-Path $distPath) {
        Write-Host "   ✅ Electron app built successfully" -ForegroundColor Green
        Write-Host "   📁 Output: $distPath" -ForegroundColor Gray
    } else {
        throw "Electron build failed"
    }
} finally {
    Pop-Location
}

# Step 5: Create installer/package info
Write-Host "📋 Build completed!" -ForegroundColor Green
Write-Host ""
Write-Host "🎉 Clerk Desktop App built successfully:" -ForegroundColor Cyan

$builtFiles = Get-ChildItem (Join-Path $electronDir "dist") | Where-Object { $_.Extension -in @(".exe", ".msi", ".dmg", ".AppImage", ".deb", ".rpm") }
foreach ($file in $builtFiles) {
    $size = [math]::Round($file.Length / 1MB, 1)
    Write-Host "   📦 $($file.Name) ($size MB)" -ForegroundColor Gray
}

Write-Host ""
Write-Host "💡 Distribution:" -ForegroundColor Yellow
Write-Host "   • Users double-click the installer"
Write-Host "   • No Docker, Python, or technical knowledge required"
Write-Host "   • Includes Ollama integration and Google Workspace MCP"
Write-Host "   • Auto-updates (when implemented)"
Write-Host ""
Write-Host "🚀 Test the built app locally before distributing!"

# Cleanup
Remove-Item $specPath -Force -ErrorAction SilentlyContinue
Remove-Item $backendLauncher -Force -ErrorAction SilentlyContinue
if (Test-Path (Join-Path $rootDir "build")) {
    Remove-Item (Join-Path $rootDir "build") -Recurse -Force
}