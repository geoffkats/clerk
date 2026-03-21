# Clerk V.5 - One-Click Installer for Windows
# Simple installation script that handles Docker behind the scenes

param(
    [switch]$SkipDockerCheck,
    [string]$InstallPath = "$env:USERPROFILE\Clerk"
)

Write-Host "🚀 Installing Clerk V.5..." -ForegroundColor Green
Write-Host "   AI Agent Platform with Ollama & Google Workspace" -ForegroundColor Gray

# Check if Docker is installed
if (-not $SkipDockerCheck) {
    try {
        docker --version | Out-Null
        Write-Host "✅ Docker found" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Docker not found. Installing Docker Desktop..." -ForegroundColor Yellow
        
        # Download and install Docker Desktop silently
        $dockerUrl = "https://desktop.docker.com/win/stable/Docker%20Desktop%20Installer.exe"
        $dockerInstaller = "$env:TEMP\DockerDesktopInstaller.exe"
        
        Write-Host "📥 Downloading Docker Desktop..." -ForegroundColor Cyan
        Invoke-WebRequest -Uri $dockerUrl -OutFile $dockerInstaller
        
        Write-Host "🔧 Installing Docker Desktop (this may take a few minutes)..." -ForegroundColor Cyan
        Start-Process -FilePath $dockerInstaller -ArgumentList "install", "--quiet" -Wait
        
        Write-Host "⚠️  Please restart your computer after installation completes." -ForegroundColor Yellow
        Write-Host "   Then run this installer again." -ForegroundColor Yellow
        exit 0
    }
}

# Create installation directory
New-Item -ItemType Directory -Path $InstallPath -Force | Out-Null
Set-Location $InstallPath

# Download pre-built Docker image (much faster than building)
Write-Host "📥 Downloading Clerk (pre-built)..." -ForegroundColor Cyan
docker pull ghcr.io/your-username/copaw-clerk:latest
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to download Clerk image" -ForegroundColor Red
    Write-Host "   Check your internet connection" -ForegroundColor Gray
    exit 1
}

# Create minimal docker-compose.yml for end users
Write-Host "🔧 Setting up Clerk..." -ForegroundColor Cyan
$dockerCompose = @"
services:
  clerk:
    image: ghcr.io/your-username/copaw-clerk:latest
    container_name: clerk-v5
    restart: unless-stopped
    ports:
      - "8088:8088"
    environment:
      COPAW_PORT: 8088
      COPAW_WORKING_DIR: /app/working
      COPAW_ENVS_FILE: /app/working/envs.json
      COPAW_ENABLED_CHANNELS: console
      COPAW_LOG_LEVEL: INFO
      COPAW_OPENAPI_DOCS: false
      OLLAMA_BASE_URL: http://host.docker.internal:11434
      OLLAMA_HOST: http://host.docker.internal:11434
    volumes:
      - clerk_working:/app/working
    shm_size: "1gb"
    healthcheck:
      test: ["CMD-SHELL", "curl --fail --silent http://127.0.0.1:8088/api/version > /dev/null || exit 1"]
      interval: 30s
      timeout: 10s
      retries: 5
      start_period: 60s

volumes:
  clerk_working:
"@

$dockerCompose | Out-File -FilePath "$InstallPath\docker-compose.yml" -Encoding UTF8

# Create launcher script
$launcherScript = @"
@echo off
title Clerk V.5 - AI Agent Platform

echo 🚀 Starting Clerk V.5...
echo    Web interface will open at http://127.0.0.1:8088
echo.

REM Check if Ollama is running
curl -s http://127.0.0.1:11434/api/tags >nul 2>&1
if errorlevel 1 (
    echo ⚠️  Ollama not detected. Please start Ollama first.
    echo    Download from: https://ollama.com/download
    echo.
    pause
    exit /b 1
)

REM Start Clerk
docker compose up -d
if errorlevel 1 (
    echo ❌ Failed to start Clerk. Please check Docker is running.
    pause
    exit /b 1
)

echo ✅ Clerk is starting...
echo    Opening web interface...
timeout /t 5 >nul

REM Open web interface
start http://127.0.0.1:8088

echo.
echo 💡 Tips:
echo    - Web interface: http://127.0.0.1:8088
echo    - To stop Clerk: run "stop-clerk.bat"
echo    - For support: check the guide in this folder
echo.
pause
"@

$launcherScript | Out-File -FilePath "$InstallPath\start-clerk.bat" -Encoding ASCII

# Create stop script
$stopScript = @"
@echo off
title Clerk V.5 - Stop

echo 🛑 Stopping Clerk...
docker compose down
echo ✅ Clerk stopped.
pause
"@

$stopScript | Out-File -FilePath "$InstallPath\stop-clerk.bat" -Encoding ASCII

# Create desktop shortcuts
$shell = New-Object -ComObject WScript.Shell

$startShortcut = $shell.CreateShortcut("$env:USERPROFILE\Desktop\Start Clerk.lnk")
$startShortcut.TargetPath = "$InstallPath\start-clerk.bat"
$startShortcut.WorkingDirectory = $InstallPath
$startShortcut.IconLocation = "shell32.dll,137"
$startShortcut.Description = "Start Clerk V.5 AI Agent Platform"
$startShortcut.Save()

Write-Host "✅ Installation complete!" -ForegroundColor Green
Write-Host ""
Write-Host "🎉 Clerk V.5 is ready to use:" -ForegroundColor Cyan
Write-Host "   📁 Installed to: $InstallPath" -ForegroundColor Gray
Write-Host "   🖥️  Desktop shortcut created: 'Start Clerk'" -ForegroundColor Gray
Write-Host "   🌐 Web interface: http://127.0.0.1:8088" -ForegroundColor Gray
Write-Host ""
Write-Host "📋 Next steps:" -ForegroundColor Yellow
Write-Host "   1. Install Ollama: https://ollama.com/download" -ForegroundColor Gray
Write-Host "   2. Double-click 'Start Clerk' on your desktop" -ForegroundColor Gray
Write-Host "   3. Open http://127.0.0.1:8088 in your browser" -ForegroundColor Gray
Write-Host ""
Write-Host "❓ Need help? Check the user guide in: $InstallPath" -ForegroundColor Cyan