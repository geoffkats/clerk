param(
    [string]$TaskName = "CoPaw-Email-DailyDigest",
    [string]$At = "08:30",
    [string]$Recipient = "katogeoffreyg@gmail.com",
    [int]$Count = 10,
    [string]$Account = "Geoffkats"
)

$scriptPath = Join-Path $PSScriptRoot "send-inbox-digest.ps1"
if (-not (Test-Path $scriptPath)) {
    throw "Digest script not found: $scriptPath"
}

$actionArgs = "-NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`" -Recipient `"$Recipient`" -Count $Count -Account `"$Account`""
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument $actionArgs
$trigger = New-ScheduledTaskTrigger -Daily -At $At
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Principal $principal -Description "Daily inbox digest email via Himalaya" -Force -ErrorAction Stop | Out-Null
Write-Output "Scheduled task '$TaskName' created. Runs daily at $At."
