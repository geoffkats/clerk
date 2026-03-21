# Development launcher for Clerk Electron app
# This runs Clerk in development mode for testing

Write-Host "🚀 Starting Clerk Desktop App (Development Mode)..." -ForegroundColor Green

$electronDir = $PSScriptRoot
$rootDir = Split-Path -Parent $electronDir

# Check if Node.js dependencies are installed
if (-not (Test-Path (Join-Path $electronDir "node_modules"))) {
    Write-Host "📦 Installing Node.js dependencies..." -ForegroundColor Yellow
    Push-Location $electronDir
    npm install
    Pop-Location
}

# Start the Python backend in the background
Write-Host "🐍 Starting Clerk backend..." -ForegroundColor Cyan
Push-Location $rootDir

$backendProcess = Start-Process -FilePath "python" -ArgumentList "-m", "copaw" -PassThru -WindowStyle Hidden -RedirectStandardOutput "backend.log" -RedirectStandardError "backend-errors.log"

# Wait a moment for backend to start
Start-Sleep -Seconds 3

# Check if backend is responding
try {
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:8088/api/version" -TimeoutSec 5
    Write-Host "   ✅ Backend started successfully" -ForegroundColor Green
} catch {
    Write-Host "   ⚠️ Backend may still be starting..." -ForegroundColor Yellow
}

Pop-Location

# Start Electron app in development mode
Write-Host "⚡ Launching Electron interface..." -ForegroundColor Cyan
Push-Location $electronDir

try {
    npm run dev
} finally {
    # Cleanup: Kill backend process when Electron closes
    Write-Host "🛑 Stopping backend..." -ForegroundColor Yellow
    if ($backendProcess -and -not $backendProcess.HasExited) {
        $backendProcess.Kill()
    }
    
    # Also kill any remaining Python processes running Clerk
    Get-Process | Where-Object { $_.ProcessName -eq "python" -and $_.CommandLine -like "*copaw*" } | Stop-Process -Force -ErrorAction SilentlyContinue
    
    Pop-Location
    Write-Host "✅ Development session ended" -ForegroundColor Green
}