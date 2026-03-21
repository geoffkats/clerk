# Outbox Dispatch Log Manager
# Logs and retrieves the status of sent email campaigns using CSV format

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("log", "view", "stats")]
    [string]$Action,
    
    [Parameter(Mandatory=$false)]
    [string]$RecipientEmail,
    
    [Parameter(Mandatory=$false)]
    [string]$TemplateName,
    
    [Parameter(Mandatory=$false)]
    [string]$Status = "sent",
    
    [Parameter(Mandatory=$false)]
    [int]$LastN = 10
)

$logPath = "C:\Users\User\.copaw\scripts\marketing\dispatch-log.csv"

function Get-DispatchLog {
    if (Test-Path $logPath) {
        Import-Csv $logPath
    } else {
        @()
    }
}

if ($Action -eq "log") {
    $entry = [PSCustomObject]@{
        Timestamp = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
        Recipient = $RecipientEmail
        Template  = $TemplateName
        Status    = $Status
    }
    $entry | Export-Csv -Path $logPath -Append -NoTypeInformation
    Write-Host "[OK] Dispatch logged: $RecipientEmail -> $Status" -ForegroundColor Green
}
elseif ($Action -eq "view") {
    $history = Get-DispatchLog
    if ($history.Count -eq 0) {
        Write-Host "No dispatch history found" -ForegroundColor Yellow
    } else {
        $recent = $history | Select-Object -Last $LastN
        Write-Host "`n=== OUTBOX DISPATCH LOG ===" -ForegroundColor Cyan
        Write-Host "Latest $LastN deliveries:" -ForegroundColor Gray
        Write-Host ("=" * 70) -ForegroundColor Gray
        
        $recent | ForEach-Object {
            $statusColor = if ($_.Status -eq "sent") { "Green" } else { "Red" }
            Write-Host "[$($_.Timestamp)] To: $($_.Recipient)" -ForegroundColor White
            Write-Host "  Template: $($_.Template) | Status: $($_.Status)" -ForegroundColor $statusColor
        }
        Write-Host ("=" * 70) -ForegroundColor Gray
        Write-Host "Total dispatches: $($history.Count)" -ForegroundColor Cyan
    }
}
else {
    $history = Get-DispatchLog
    $sent = ($history | Where-Object { $_.Status -eq "sent" }).Count
    $failed = ($history | Where-Object { $_.Status -eq "failed" }).Count
    $lastDispatch = if ($history.Count -gt 0) { $history[-1].Timestamp } else { "Never" }
    
    Write-Host "`n=== CAMPAIGN DISPATCH STATS ===" -ForegroundColor Cyan
    Write-Host "Total Dispatches  : $($history.Count)" -ForegroundColor White
    Write-Host "Successful Sends  : $sent" -ForegroundColor Green
    Write-Host "Failed Sends      : $failed" -ForegroundColor Red
    Write-Host "Last Dispatch     : $lastDispatch" -ForegroundColor Yellow
    Write-Host ("=" * 70) -ForegroundColor Gray
}
