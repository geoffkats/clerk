# TikTok Mission Control Stats
# Aggregates queue, archive, and savings ROI metrics for dashboard use.

param(
    [Parameter(Mandatory=$false)]
    [switch]$AsJson
)

$OutboxDir = "C:\Users\User\.copaw\scripts\social_media\outbox\tiktok"
$ArchiveDir = "C:\Users\User\.copaw\scripts\social_media\archive\tiktok"
$SavingsScript = "C:\Users\User\.copaw\scripts\social_media\tiktok-savings-log.ps1"

if (-not (Test-Path $OutboxDir)) {
    New-Item -ItemType Directory -Path $OutboxDir -Force | Out-Null
}
if (-not (Test-Path $ArchiveDir)) {
    New-Item -ItemType Directory -Path $ArchiveDir -Force | Out-Null
}

$outboxJobs = @(Get-ChildItem -Path $OutboxDir -Filter "*.json" -File)
$successMarkers = @(Get-ChildItem -Path $ArchiveDir -Filter "*.success.json" -File)
$failedMarkers = @(Get-ChildItem -Path $ArchiveDir -Filter "*.failed.json" -File)
$timeoutMarkers = @(Get-ChildItem -Path $ArchiveDir -Filter "*.timeout.json" -File)

$totalCompleted = $successMarkers.Count + $failedMarkers.Count
$successRatio = if ($totalCompleted -gt 0) { [Math]::Round(($successMarkers.Count / $totalCompleted) * 100, 2) } else { 0 }

$savings = @{
    posts_logged = 0
    total_saved_usd = 0.0
    month_saved_usd = 0.0
    avg_saved_per_post_usd = 0.0
}

if (Test-Path $SavingsScript) {
    try {
        $json = & $SavingsScript -Action stats -AsJson
        if (-not [string]::IsNullOrWhiteSpace($json)) {
            $parsed = $json | ConvertFrom-Json
            $savings.posts_logged = $parsed.posts_logged
            $savings.total_saved_usd = $parsed.total_saved_usd
            $savings.month_saved_usd = $parsed.month_saved_usd
            $savings.avg_saved_per_post_usd = $parsed.avg_saved_per_post_usd
        }
    }
    catch {
        # Keep zero defaults if savings parser fails.
    }
}

$payload = @{
    timestamp = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
    outbox_count = $outboxJobs.Count
    archive_success_count = $successMarkers.Count
    archive_failed_count = $failedMarkers.Count
    archive_timeout_count = $timeoutMarkers.Count
    success_ratio_percent = $successRatio
    savings = $savings
}

if ($AsJson) {
    $payload | ConvertTo-Json -Depth 5
    exit 0
}

Write-Host "`n=== TIKTOK MISSION CONTROL ===" -ForegroundColor Cyan
Write-Host "Outbox Pending        : $($payload.outbox_count)" -ForegroundColor White
Write-Host "Archive Success       : $($payload.archive_success_count)" -ForegroundColor Green
Write-Host "Archive Failed        : $($payload.archive_failed_count)" -ForegroundColor Red
Write-Host "Archive Timeout       : $($payload.archive_timeout_count)" -ForegroundColor Yellow
Write-Host "Success Ratio (%)     : $($payload.success_ratio_percent)" -ForegroundColor White
Write-Host "Total Saved (USD)     : $($payload.savings.total_saved_usd)" -ForegroundColor Green
Write-Host "Month Saved (USD)     : $($payload.savings.month_saved_usd)" -ForegroundColor Green
Write-Host "Avg Saved/Post (USD)  : $($payload.savings.avg_saved_per_post_usd)" -ForegroundColor White
