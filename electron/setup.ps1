# Setup Clerk Electron Development Environment
# Run this once to prepare everything for Electron development

Write-Host "🚀 Setting up Clerk Electron Development Environment..." -ForegroundColor Green

$electronDir = $PSScriptRoot
$rootDir = Split-Path -Parent $electronDir

# Check Prerequisites
Write-Host "🔍 Checking prerequisites..." -ForegroundColor Cyan

# Node.js
try {
    $nodeVersion = node --version
    Write-Host "   ✅ Node.js: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Node.js not found. Please install from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Python
try {
    $pythonVersion = python --version
    Write-Host "   ✅ Python: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Python not found. Please install Python 3.11+" -ForegroundColor Red
    exit 1
}

# Install Node.js dependencies
Write-Host "📦 Installing Node.js dependencies..." -ForegroundColor Cyan
Push-Location $electronDir
npm install
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✅ Node.js dependencies installed" -ForegroundColor Green
} else {
    Write-Host "   ❌ Failed to install Node.js dependencies" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location

# Install Python dependencies  
Write-Host "🐍 Installing Python build tools..." -ForegroundColor Cyan
pip install pyinstaller
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✅ PyInstaller installed" -ForegroundColor Green
} else {
    Write-Host "   ❌ Failed to install PyInstaller" -ForegroundColor Red
    exit 1
}

# Create assets directory and placeholder icons
Write-Host "🎨 Setting up assets..." -ForegroundColor Cyan
$assetsDir = Join-Path $electronDir "assets"
New-Item -ItemType Directory -Path $assetsDir -Force | Out-Null

# Create simple placeholder icons (you'll want to replace these with real icons)
$placeholderIcon = @"
# This is a placeholder icon file
# Replace with actual .png, .ico, or .icns icons for production
Clerk Desktop App Icon
"@

$iconFiles = @("clerk-icon.png", "clerk-icon.ico", "clerk-icon.icns", "tray-icon.png", "tray-icon.ico")
foreach ($iconFile in $iconFiles) {
    $iconPath = Join-Path $assetsDir $iconFile
    if (-not (Test-Path $iconPath)) {
        $placeholderIcon | Out-File $iconPath -Encoding UTF8
    }
}

Write-Host "   ✅ Assets directory created" -ForegroundColor Green

# Test that Clerk backend can start
Write-Host "🧪 Testing Clerk backend..." -ForegroundColor Cyan
Push-Location $rootDir
try {
    # Try to import copaw to make sure it's accessible
    $testResult = python -c "
import sys
sys.path.append('src')
try:
    import copaw
    print('✅ Clerk backend accessible')
except ImportError as e:
    print(f'❌ Clerk import failed: {e}')
    sys.exit(1)
"
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Clerk backend accessible" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Clerk backend not accessible" -ForegroundColor Red
        Write-Host "   💡 Make sure you're running from the CoPaw directory" -ForegroundColor Yellow
    }
} finally {
    Pop-Location
}

# Create development launch script shortcut
Write-Host "🔗 Creating development shortcuts..." -ForegroundColor Cyan
$shell = New-Object -ComObject WScript.Shell

$devShortcut = $shell.CreateShortcut("$env:USERPROFILE\Desktop\Clerk Dev Mode.lnk")
$devShortcut.TargetPath = "powershell.exe"
$devShortcut.Arguments = "-ExecutionPolicy Bypass -File `"$electronDir\dev-start.ps1`""
$devShortcut.WorkingDirectory = $electronDir
$devShortcut.IconLocation = "shell32.dll,25"
$devShortcut.Description = "Start Clerk in Electron development mode"
$devShortcut.Save()

$buildShortcut = $shell.CreateShortcut("$env:USERPROFILE\Desktop\Build Clerk.lnk")
$buildShortcut.TargetPath = "powershell.exe"
$buildShortcut.Arguments = "-ExecutionPolicy Bypass -File `"$electronDir\build-desktop.ps1`""
$buildShortcut.WorkingDirectory = $electronDir
$buildShortcut.IconLocation = "shell32.dll,21"
$buildShortcut.Description = "Build Clerk Desktop installer"
$buildShortcut.Save()

Write-Host "   ✅ Desktop shortcuts created" -ForegroundColor Green

# Final setup complete
Write-Host ""
Write-Host "🎉 Clerk Electron development environment setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Next steps:" -ForegroundColor Yellow
Write-Host "   1. Double-click 'Clerk Dev Mode' on your desktop to test"
Write-Host "   2. Modify electron/src/main.js to customize the app"
Write-Host "   3. Replace placeholder icons in electron/assets/"
Write-Host "   4. Run 'Build Clerk' desktop shortcut to create installer"
Write-Host ""
Write-Host "💡 Development workflow:" -ForegroundColor Cyan  
Write-Host "   • Use 'Clerk Dev Mode' for testing changes"
Write-Host "   • Edit electron/src/ files for UI changes"
Write-Host "   • Edit ../src/copaw/ for backend changes"
Write-Host "   • Build installer when ready to distribute"
Write-Host ""
Write-Host "🚀 Ready to make Clerk accessible to everyone!" -ForegroundColor Green