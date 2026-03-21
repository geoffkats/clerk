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
try {
    pip show pyinstaller | Out-Null
} catch {
    Write-Host "   Installing PyInstaller..." -ForegroundColor Gray
    pip install pyinstaller
}

# Create PyInstaller spec for Clerk
$pyinstallerSpec = @"
# -*- mode: python ; coding: utf-8 -*-

block_cipher = None

a = Analysis(
    ['$rootDir/src/copaw/__main__.py'],
    pathex=['$rootDir'],
    binaries=[],
    datas=[
        ('$rootDir/src/copaw/console/dist', 'copaw/console/dist'),
        ('$rootDir/google-workspace-mcp-server/src', 'google_workspace_mcp'),
    ],
    hiddenimports=[
        'copaw',
        'google_workspace_mcp',
        'uvicorn',
        'fastapi',
        'selenium',
        'requests',
        'ollama'
    ],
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
    console=$($Dev ? "True" : "False"),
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
    pyinstaller --distpath $pythonDir --workpath (Join-Path $rootDir "build") $specPath
    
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

$iconFiles = @{
    "clerk-icon.png" = "📋"
    "clerk-icon.ico" = "📋"  
    "clerk-icon.icns" = "📋"
    "tray-icon.png" = "🔹"
    "tray-icon.ico" = "🔹"
}

foreach ($iconFile in $iconFiles.Keys) {
    $iconPath = Join-Path $assetsDir $iconFile
    if (-not (Test-Path $iconPath)) {
        # Create a simple colored square as placeholder
        # In real build, you'd use actual icon files
        Write-Host "   Creating placeholder $iconFile..." -ForegroundColor Gray
        "Placeholder icon: $($iconFiles[$iconFile])" | Out-File $iconPath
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
    } elseif ($Platform -eq "darwin") {
        npm run build:mac  
    } elseif ($Platform -eq "linux") {
        npm run build:linux
    } else {
        npm run build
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
if (Test-Path (Join-Path $rootDir "build")) {
    Remove-Item (Join-Path $rootDir "build") -Recurse -Force
}