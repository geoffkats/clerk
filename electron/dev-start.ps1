# Development launcher for Clerk Electron app
# Fast inner-loop: backend + Vite HMR + Electron shell (no installer rebuild)

Write-Host "[INFO] Starting Clerk Desktop App (Development Mode)..." -ForegroundColor Green

$electronDir = $PSScriptRoot
$rootDir = Split-Path -Parent $electronDir
$consoleDir = Join-Path $rootDir "console"
$vitePort = 5173

Write-Host "[INFO] Verifying Python dependencies for Google Workspace MCP..." -ForegroundColor Cyan
$requiredPyPackages = @(
    "google-auth-oauthlib",
    "google-auth-httplib2",
    "google-api-python-client"
)
foreach ($pkg in $requiredPyPackages) {
    python -m pip show $pkg | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[INFO] Installing missing package: $pkg" -ForegroundColor Yellow
        python -m pip install $pkg
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to install required Python package: $pkg"
        }
    }
}

if (-not (Test-Path (Join-Path $electronDir "node_modules"))) {
    Write-Host "[INFO] Installing Electron dependencies..." -ForegroundColor Yellow
    Push-Location $electronDir
    npm install
    Pop-Location
}

if (-not (Test-Path (Join-Path $consoleDir "node_modules"))) {
    Write-Host "[INFO] Installing Console dependencies..." -ForegroundColor Yellow
    Push-Location $consoleDir
    npm install
    Pop-Location
}

Write-Host "[INFO] Starting backend on :8088 ..." -ForegroundColor Cyan

# Pre-compile Python source to bytecode for faster startup
Write-Host "[INFO] Pre-compiling Python bytecode for faster startup..." -ForegroundColor Cyan
$srcDir = Join-Path $rootDir "src"
python -m compileall -q "$srcDir" 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Bytecode pre-compilation complete" -ForegroundColor Green
} else {
    Write-Host "[WARN] Bytecode pre-compilation had warnings (non-fatal)" -ForegroundColor Yellow
}

$backendLog = Join-Path $electronDir "backend.log"
$backendErrLog = Join-Path $electronDir "backend-errors.log"
$backendProcess = Start-Process -FilePath "python" -ArgumentList "-m", "copaw", "app", "--bind", "local", "--port", "8088" -WorkingDirectory $rootDir -PassThru -WindowStyle Hidden -RedirectStandardOutput $backendLog -RedirectStandardError $backendErrLog

Write-Host "[INFO] Starting Vite dev server on :$vitePort ..." -ForegroundColor Cyan
$viteLog = Join-Path $electronDir "vite.log"
$viteErrLog = Join-Path $electronDir "vite-errors.log"
$npmCmd = (Get-Command "npm.cmd" -ErrorAction SilentlyContinue).Source
if (-not $npmCmd) {
    $npmCmd = "npm.cmd"
}
$viteProcess = Start-Process -FilePath $npmCmd -ArgumentList "run", "dev" -WorkingDirectory $consoleDir -PassThru -WindowStyle Hidden -RedirectStandardOutput $viteLog -RedirectStandardError $viteErrLog

for ($i = 0; $i -lt 30; $i++) {
    try {
        Invoke-WebRequest -Uri "http://127.0.0.1:$vitePort" -TimeoutSec 2 | Out-Null
        Write-Host "[OK] Vite dev server is ready" -ForegroundColor Green
        break
    } catch {
        Start-Sleep -Milliseconds 500
    }
}

try {
    Invoke-WebRequest -Uri "http://127.0.0.1:8088/api/version" -TimeoutSec 5 | Out-Null
    Write-Host "[OK] Backend is ready" -ForegroundColor Green
} catch {
    Write-Host "[WARN] Backend still warming up; continuing..." -ForegroundColor Yellow
}

Write-Host "[INFO] Launching Electron shell with HMR UI..." -ForegroundColor Cyan
Push-Location $electronDir

try {
    $env:CLERK_UI_URL = "http://127.0.0.1:$vitePort"
    npm run dev
} finally {
    Write-Host "[INFO] Stopping development processes..." -ForegroundColor Yellow

    if ($viteProcess -and -not $viteProcess.HasExited) {
        $viteProcess.Kill()
    }

    if ($backendProcess -and -not $backendProcess.HasExited) {
        $backendProcess.Kill()
    }

    Get-Process | Where-Object { $_.ProcessName -eq "python" -and $_.CommandLine -like "*copaw*" } | Stop-Process -Force -ErrorAction SilentlyContinue
    Get-Process | Where-Object { $_.ProcessName -match "node|npm" } | Where-Object { $_.CommandLine -like "*vite*" } | Stop-Process -Force -ErrorAction SilentlyContinue

    Remove-Item Env:CLERK_UI_URL -ErrorAction SilentlyContinue
    Pop-Location
    Write-Host "[INFO] Development session ended" -ForegroundColor Green
}