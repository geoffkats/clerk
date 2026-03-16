# =============================================================================
# DroidClaw ADB Connectivity Test for CoPaw Physical Employee
# =============================================================================

param(
    [string]$AdbPath = "adb"
)

Write-Host "`n[DROIDCLAW] ADB Device Verification" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan

# Check if ADB is available
$adbTest = & $AdbPath version 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] ADB not found. Install Android SDK Platform Tools." -ForegroundColor Red
    exit 1
}

Write-Host "[OK] ADB version: $($adbTest -split '\n' | Select-Object -First 1)" -ForegroundColor Green

# Get list of connected devices
Write-Host "`n[CHECK] Scanning for connected devices..." -ForegroundColor Yellow
$devices = & $AdbPath devices
Write-Host $devices

# Parse and validate devices
$deviceList = $devices -split "`n" | Where-Object { $_ -and -not $_.StartsWith("List") -and -not $_.StartsWith("*") -and $_.Trim() }

if ($deviceList.Count -eq 0) {
    Write-Host "`n[ERROR] No Android devices found!" -ForegroundColor Red
    Write-Host "  - Connect your Android phone via USB" -ForegroundColor Yellow
    Write-Host "  - Enable Developer Mode (tap Build Number 7x in Settings)" -ForegroundColor Yellow
    Write-Host "  - Enable USB Debugging" -ForegroundColor Yellow
    Write-Host "  - Check for USB Authorization popup on your device" -ForegroundColor Yellow
    exit 1
}

# Validate each device
$authorizedCount = 0
foreach ($line in $deviceList) {
    $parts = $line -split '\s+' | Where-Object { $_.Trim() }
    if ($parts.Count -ge 2) {
        $deviceId = $parts[0]
        $status = $parts[1]
        
        if ($status -eq "authorized") {
            Write-Host "[OK] Device '$deviceId' is AUTHORIZED and ready" -ForegroundColor Green
            $authorizedCount++
        } elseif ($status -eq "unauthorized") {
            Write-Host "[WARN] Device '$deviceId' is UNAUTHORIZED" -ForegroundColor Red
            Write-Host "  → Accept the USB authorization prompt on your phone!" -ForegroundColor Yellow
        } elseif ($status -eq "offline") {
            Write-Host "[WARN] Device '$deviceId' is OFFLINE" -ForegroundColor Red
            Write-Host "  → Check USB connection or restart adb: adb kill-server && adb devices" -ForegroundColor Yellow
        } else {
            Write-Host "[INFO] Device '$deviceId' status: $status" -ForegroundColor Cyan
        }
    }
}

# Final verdict
Write-Host "`n=====================================" -ForegroundColor Cyan
if ($authorizedCount -gt 0) {
    Write-Host "[SUCCESS] Physical Employee Ready!" -ForegroundColor Green
    Write-Host "  → $authorizedCount authorized device(s) ready for DroidClaw" -ForegroundColor Green
    Write-Host "`nNext step: Start Ollama and run DroidClaw perception loop" -ForegroundColor Cyan
    exit 0
} else {
    Write-Host "[FAILURE] No authorized devices. Fix the issues above and retry." -ForegroundColor Red
    exit 1
}