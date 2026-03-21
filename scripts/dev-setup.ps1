#!/usr/bin/env pwsh
# Development setup script for instant Docker updates

Write-Host "🚀 CoPaw Development Setup" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan

# Check if console needs building
$consoleDist = "./console/dist"
$consolePackage = "./console/package.json"

if ((-not (Test-Path $consoleDist)) -or ((Get-Item $consolePackage).LastWriteTime -gt (Get-Item $consoleDist -ErrorAction SilentlyContinue).LastWriteTime)) {
    Write-Host "[BUILD] Console frontend needs building..." -ForegroundColor Yellow
    Set-Location console
    npm ci --include=dev
    npm run build
    Set-Location ..
    Write-Host "[BUILD] Console frontend ready!" -ForegroundColor Green
} else {
    Write-Host "[SKIP] Console frontend is up to date" -ForegroundColor Cyan
}

# Build development Docker image (only when dependencies change)
Write-Host "[BUILD] Checking Docker development image..." -ForegroundColor Yellow
docker compose -f docker-compose.dev.yml build --target development
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Docker build failed!" -ForegroundColor Red
    exit 1
}

# Start development container
Write-Host "[START] Starting development container..." -ForegroundColor Yellow
docker compose -f docker-compose.dev.yml down 2>$null
docker compose -f docker-compose.dev.yml up -d

# Wait for health check
Write-Host "[WAIT] Waiting for container to be ready..." -ForegroundColor Yellow
$timeout = 60
$elapsed = 0
do {
    Start-Sleep 2
    $elapsed += 2
    $health = docker inspect clerk-v5-dev --format='{{.State.Health.Status}}' 2>$null
    if ($health -eq "healthy") {
        Write-Host "[READY] Container is healthy!" -ForegroundColor Green
        break
    }
    if ($elapsed -ge $timeout) {
        Write-Host "[TIMEOUT] Container health check timed out" -ForegroundColor Red
        docker compose -f docker-compose.dev.yml logs clerk
        exit 1
    }
    Write-Host "." -NoNewline -ForegroundColor Yellow
} while ($true)

Write-Host ""
Write-Host "✅ DEVELOPMENT SETUP COMPLETE!" -ForegroundColor Green
Write-Host ""
Write-Host "🎯 Access Points:" -ForegroundColor Cyan
Write-Host "   • Web Interface: http://127.0.0.1:8088" -ForegroundColor White
Write-Host "   • Models Page:   http://127.0.0.1:8088/models" -ForegroundColor White
Write-Host "   • API Docs:      http://127.0.0.1:8088/docs" -ForegroundColor White
Write-Host ""
Write-Host "⚡ Development Features:" -ForegroundColor Cyan
Write-Host "   • Code changes update INSTANTLY (no rebuild needed!)" -ForegroundColor Green
Write-Host "   • Source code bind-mounted from ./src/" -ForegroundColor White
Write-Host "   • Google MCP bind-mounted from ./google-workspace-mcp-server/src/" -ForegroundColor White
Write-Host "   • Enhanced logging and debugging enabled" -ForegroundColor White
Write-Host ""
Write-Host "🔧 Development Commands:" -ForegroundColor Cyan
Write-Host "   • View logs:      docker compose -f docker-compose.dev.yml logs -f clerk" -ForegroundColor White
Write-Host "   • Restart:        docker compose -f docker-compose.dev.yml restart clerk" -ForegroundColor White
Write-Host "   • Stop:           docker compose -f docker-compose.dev.yml down" -ForegroundColor White
Write-Host "   • Shell access:   docker exec -it clerk-v5-dev bash" -ForegroundColor White
Write-Host ""
Write-Host "📝 Note: Edit files in ./src/ or ./google-workspace-mcp-server/src/ and see changes instantly!" -ForegroundColor Yellow