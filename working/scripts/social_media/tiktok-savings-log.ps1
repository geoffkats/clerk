# TikTok Savings Log
# Records avoided API costs for each successful browser-based publish.

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("log", "view", "stats")]
    [string]$Action,

    [Parameter(Mandatory=$false)]
    [string]$JobId,

    [Parameter(Mandatory=$false)]
    [string]$VideoPath,

    [Parameter(Mandatory=$false)]
    [double]$SavedFeeUsd = 0.15,

    [Parameter(Mandatory=$false)]
    [int]$LastN = 20,

    [Parameter(Mandatory=$false)]
    [switch]$AsJson
)

$LogPath = "C:\Users\User\.copaw\scripts\social_media\tiktok-savings.csv"

function Ensure-Header {
    if (-not (Test-Path $LogPath)) {
        "Timestamp,JobId,VideoPath,SavedFeeUsd" | Set-Content -Path $LogPath -Encoding UTF8
    }
}

if ($Action -eq "log") {
    Ensure-Header
    $safeVideo = if ($VideoPath) { $VideoPath.Replace(",", " ") } else { "" }
    $safeJob = if ($JobId) { $JobId.Replace(",", " ") } else { "" }
    $line = "{0},{1},{2},{3}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $safeJob, $safeVideo, $SavedFeeUsd
    Add-Content -Path $LogPath -Value $line -Encoding UTF8
    Write-Host "[OK] Saved API fee logged: USD $SavedFeeUsd" -ForegroundColor Green
}
elseif ($Action -eq "view") {
    if (-not (Test-Path $LogPath)) {
        Write-Host "No savings log found." -ForegroundColor Yellow
        exit 0
    }

    $rows = @(Import-Csv -Path $LogPath)
    $rows = @($rows | Select-Object -Last $LastN)
    Write-Host "`n=== TIKTOK SAVINGS LOG ===" -ForegroundColor Cyan
    foreach ($row in $rows) {
        Write-Host "[$($row.Timestamp)] Job=$($row.JobId) Saved=USD $($row.SavedFeeUsd)" -ForegroundColor White
    }
}
else {
    if (-not (Test-Path $LogPath)) {
        Write-Host "No savings log found." -ForegroundColor Yellow
        exit 0
    }

    $rows = @(Import-Csv -Path $LogPath)
    $total = 0.0
    $monthTotal = 0.0
    $now = Get-Date
    foreach ($row in $rows) {
        $fee = [double]$row.SavedFeeUsd
        $total += $fee
        try {
            $ts = [datetime]::ParseExact($row.Timestamp, "yyyy-MM-dd HH:mm:ss", $null)
            if ($ts.Year -eq $now.Year -and $ts.Month -eq $now.Month) {
                $monthTotal += $fee
            }
        }
        catch {
            # Ignore rows with unexpected timestamp format.
        }
    }

    $payload = @{
        posts_logged = $rows.Count
        total_saved_usd = [Math]::Round($total, 2)
        month_saved_usd = [Math]::Round($monthTotal, 2)
        avg_saved_per_post_usd = [Math]::Round($total / [Math]::Max($rows.Count, 1), 3)
    }

    if ($AsJson) {
        $payload | ConvertTo-Json -Depth 4
        exit 0
    }

    Write-Host "`n=== TIKTOK SAVINGS STATS ===" -ForegroundColor Cyan
    Write-Host "Posts Logged      : $($payload.posts_logged)" -ForegroundColor White
    Write-Host "Total Saved (USD) : $($payload.total_saved_usd)" -ForegroundColor Green
    Write-Host "Month Saved (USD) : $($payload.month_saved_usd)" -ForegroundColor Green
    Write-Host "Avg Saved / Post  : $($payload.avg_saved_per_post_usd)" -ForegroundColor White
}
