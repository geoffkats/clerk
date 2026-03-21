# TikTok Ghost Dispatch
# Browser-first posting workflow using outbox/archive handoff.
#
# Flow:
# 1) Write publish job JSON into outbox\tiktok
# 2) Browser agent performs upload/publish via web UI
# 3) On success, a *.success.json marker is written in archive\tiktok
# 4) Script logs Saved API Fee in tiktok-savings.csv

param(
    [Parameter(Mandatory=$true)]
    [string]$VideoPath,

    [Parameter(Mandatory=$true)]
    [string]$Caption,

    [Parameter(Mandatory=$false)]
    [string[]]$Hashtags = @(),

    [Parameter(Mandatory=$false)]
    [string[]]$RequiredHashtags = @("codeacademyuganda", "copaw"),

    [Parameter(Mandatory=$false)]
    [double]$EstimatedApiFeeUsd = 0.15,

    [Parameter(Mandatory=$false)]
    [int]$WaitTimeoutSec = 900,

    [Parameter(Mandatory=$false)]
    [switch]$NoWait
)

$ErrorActionPreference = "Stop"

$OutboxDir = "C:\Users\User\.copaw\scripts\social_media\outbox\tiktok"
$ArchiveDir = "C:\Users\User\.copaw\scripts\social_media\archive\tiktok"
$SavingsScript = "C:\Users\User\.copaw\scripts\social_media\tiktok-savings-log.ps1"

if (-not (Test-Path $OutboxDir)) {
    New-Item -ItemType Directory -Path $OutboxDir -Force | Out-Null
}
if (-not (Test-Path $ArchiveDir)) {
    New-Item -ItemType Directory -Path $ArchiveDir -Force | Out-Null
}

if (-not (Test-Path $VideoPath)) {
    Write-Host "[ERROR] Video file not found: $VideoPath" -ForegroundColor Red
    exit 1
}

if ([string]::IsNullOrWhiteSpace($Caption)) {
    Write-Host "[ERROR] Caption is required and cannot be empty." -ForegroundColor Red
    exit 1
}

$mergedTags = @($Hashtags + $RequiredHashtags)
$normalized = @()
foreach ($tag in $mergedTags) {
    if ([string]::IsNullOrWhiteSpace($tag)) {
        continue
    }

    $parts = @($tag -split ",")
    foreach ($part in $parts) {
        if ([string]::IsNullOrWhiteSpace($part)) {
            continue
        }
        $cleanTag = $part.Trim().TrimStart('#').ToLowerInvariant()
        if (-not ($normalized -contains $cleanTag)) {
            $normalized += $cleanTag
        }
    }
}

$jobId = "tiktok-" + (Get-Date -Format "yyyyMMdd-HHmmss") + "-" + ([guid]::NewGuid().ToString("N").Substring(0, 8))
$jobFile = Join-Path $OutboxDir ($jobId + ".json")
$successMarker = Join-Path $ArchiveDir ($jobId + ".success.json")
$failedMarker = Join-Path $ArchiveDir ($jobId + ".failed.json")

$job = @{
    job_id = $jobId
    platform = "tiktok"
    mode = "ghost_injection"
    created_at = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
    estimated_api_fee_usd = $EstimatedApiFeeUsd
    video_path = $VideoPath
    caption = $Caption
    hashtags = $normalized
    publish_url = "https://www.tiktok.com/upload"
    status = "queued"
}

$job | ConvertTo-Json -Depth 6 | Set-Content -Path $jobFile -Encoding UTF8

Write-Host "[OK] TikTok job queued in outbox" -ForegroundColor Green
Write-Host "  Job ID: $jobId" -ForegroundColor White
Write-Host "  Outbox: $jobFile" -ForegroundColor White
Write-Host "  Hashtags: #$($normalized -join ' #')" -ForegroundColor White
Write-Host "  Next: run browser agent to process queue" -ForegroundColor Yellow

if ($NoWait) {
    exit 0
}

Write-Host "`n[WAIT] Monitoring archive for publish result..." -ForegroundColor Cyan
$start = Get-Date

while (((Get-Date) - $start).TotalSeconds -lt $WaitTimeoutSec) {
    if (Test-Path $successMarker) {
        Write-Host "[OK] Publish succeeded (archive marker found)" -ForegroundColor Green

        if (Test-Path $SavingsScript) {
            & $SavingsScript -Action "log" -JobId $jobId -VideoPath $VideoPath -SavedFeeUsd $EstimatedApiFeeUsd
        }

        Write-Host "[OK] Saved API Fee recorded: USD $EstimatedApiFeeUsd" -ForegroundColor Green
        exit 0
    }

    if (Test-Path $failedMarker) {
        Write-Host "[ERROR] Publish failed (archive failure marker found)" -ForegroundColor Red
        exit 1
    }

    Start-Sleep -Seconds 3
}

$timeoutMarker = Join-Path $ArchiveDir ($jobId + ".timeout.json")
@{
    job_id = $jobId
    platform = "tiktok"
    status = "timeout"
    timed_out_at = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
    outbox_job = $jobFile
} | ConvertTo-Json -Depth 4 | Set-Content -Path $timeoutMarker -Encoding UTF8

Write-Host "[ERROR] Timed out waiting for archive marker after $WaitTimeoutSec seconds" -ForegroundColor Red
exit 1
