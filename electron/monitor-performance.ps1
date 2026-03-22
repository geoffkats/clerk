param(
    [int]$DurationSeconds = 120,
    [int]$SampleSeconds = 5
)

$ErrorActionPreference = 'Stop'

Write-Host '[INFO] Monitoring Clerk desktop process performance...' -ForegroundColor Cyan
Write-Host "[INFO] Duration: $DurationSeconds seconds, sample interval: $SampleSeconds seconds" -ForegroundColor Cyan

$endTime = (Get-Date).AddSeconds($DurationSeconds)
$sampleIndex = 0

while ((Get-Date) -lt $endTime) {
    $sampleIndex++
    $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'

    $targets = Get-Process | Where-Object {
        $_.ProcessName -match 'clerk|electron|clerk-backend'
    } | Select-Object ProcessName, Id, CPU, WorkingSet64

    if (-not $targets) {
        Write-Host "[$timestamp] [WARN] No Clerk/Electron processes found" -ForegroundColor Yellow
    }
    else {
        Write-Host "[$timestamp] [SAMPLE $sampleIndex]" -ForegroundColor Green
        $targets |
            Select-Object ProcessName, Id,
                @{Name='CPU_Sec';Expression={ [math]::Round($_.CPU, 2) }},
                @{Name='WorkingSetMB';Expression={ [math]::Round($_.WorkingSet64 / 1MB, 1) }} |
            Format-Table -AutoSize
    }

    Start-Sleep -Seconds $SampleSeconds
}

Write-Host '[INFO] Performance monitoring complete.' -ForegroundColor Cyan
