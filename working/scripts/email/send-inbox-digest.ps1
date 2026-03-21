param(
    [Parameter(Mandatory=$false)]
    [string]$Recipient = "katogeoffreyg@gmail.com",

    [Parameter(Mandatory=$false)]
    [int]$Count = 10,

    [Parameter(Mandatory=$false)]
    [string]$Account = "Geoffkats",

    [Parameter(Mandatory=$false)]
    [string]$From = "katogeoffreyg@gmail.com",

    [Parameter(Mandatory=$false)]
    [string]$SubjectPrefix = "[Inbox Digest]",

    [Parameter(Mandatory=$false)]
    [switch]$SendNow
)

$ErrorActionPreference = "Continue"

if ($Count -lt 1) {
    Write-Host "[ERROR] Count must be >= 1" -ForegroundColor Red
    exit 1
}

Write-Host "[INFO] Fetching last $Count emails from $Account..." -ForegroundColor Cyan

# Fetch emails using himalaya (ignore warnings)
$json = & cmd.exe /c "himalaya envelope list --account $Account -f INBOX -s $Count -o json 2>nul"
if ($json -match "error|failed" -or [string]::IsNullOrWhiteSpace($json)) {
    Write-Host "[ERROR] Failed to fetch emails from $Account" -ForegroundColor Red
    Write-Host "  Check that account is configured correctly" -ForegroundColor Red
    exit 1
}

if (-not $json) {
    Write-Host "[ERROR] No data returned from himalaya envelope list" -ForegroundColor Red
    exit 1
}

# Parse JSON
$envelopes = $json | ConvertFrom-Json
if (-not $envelopes) {
    Write-Host "[ERROR] Unable to parse inbox JSON" -ForegroundColor Red
    exit 1
}

$emailList = @($envelopes.value)
if ($emailList.Count -eq 0) {
    Write-Host "[WARNING] No emails found in inbox" -ForegroundColor Yellow
    exit 0
}

# Build HTML digest
$digestHtml = @"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f5f5f5; }
        .container { max-width: 800px; margin: 0 auto; background-color: #fff; padding: 20px; border-radius: 5px; }
        .digest-title { color: #0066cc; margin-bottom: 20px; border-bottom: 2px solid #0066cc; padding-bottom: 10px; }
        .digest-count { color: #666; font-size: 0.95em; margin-bottom: 15px; }
        .email-item { margin-bottom: 15px; padding: 12px; border-left: 4px solid #0066cc; background-color: #f9f9f9; }
        .email-from { font-weight: bold; color: #0066cc; margin-bottom: 3px; }
        .email-date { font-size: 0.85em; color: #888; margin-bottom: 3px; }
        .email-subject { margin: 5px 0; font-weight: 500; }
        .email-id { font-size: 0.8em; color: #aaa; }
        .footer { font-size: 0.85em; color: #999; margin-top: 20px; border-top: 1px solid #ddd; padding-top: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <h2 class="digest-title">Email Inbox Digest</h2>
        <div class="digest-count">Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')</div>
        <p>Summary of your last $($emailList.Count) emails:</p>
"@

# Add each email to digest
$index = 1
foreach ($email in $emailList) {
    $fromName = if ([string]::IsNullOrWhiteSpace($email.from.name)) { $email.from.addr } else { $email.from.name }
    $fromAddr = $email.from.addr
    $date = $email.date
    $subject = if ([string]::IsNullOrWhiteSpace($email.subject)) { "(No Subject)" } else { $email.subject }
    $id = $email.id

    $digestHtml += @"
        <div class="email-item">
            <div class="email-from">$index. From: $fromName &lt;$fromAddr&gt;</div>
            <div class="email-date">Date: $date</div>
            <div class="email-subject"><strong>Subject:</strong> $subject</div>
            <div class="email-id">Message ID: $id</div>
        </div>
"@
    $index++
}

$digestHtml += @"
        <div class="footer">
            This is an automated inbox digest email. View your full inbox in Gmail for complete information.
        </div>
    </div>
</body>
</html>
"@

Write-Host "[OK] Digest prepared: $($emailList.Count) emails" -ForegroundColor Green

# Send digest email
$stamp = Get-Date -Format "yyyy-MM-dd HH:mm"
$subject = "$SubjectPrefix $stamp"

if ($SendNow) {
    $sendScript = "C:\Users\User\.copaw\scripts\email\send-email.ps1"

    if (-not (Test-Path $sendScript)) {
        Write-Host "[ERROR] send-email.ps1 not found at $sendScript" -ForegroundColor Red
        exit 1
    }

    Write-Host "[SEND] Dispatching digest to $Recipient..." -ForegroundColor Cyan

    & $sendScript -To $Recipient -Subject $subject -Body $digestHtml -IsHtml -From $From

    Write-Host "[OK] Digest sent successfully" -ForegroundColor Green
}
else {
    Write-Host "`n[PREVIEW]" -ForegroundColor Yellow
    Write-Host "  To: $Recipient" -ForegroundColor Yellow
    Write-Host "  From: $From" -ForegroundColor Yellow
    Write-Host "  Subject: $subject" -ForegroundColor Yellow
    Write-Host "  Body: HTML ($($digestHtml.Length) chars)" -ForegroundColor Yellow
    Write-Host "`n[TIP] Add -SendNow flag to actually send the digest." -ForegroundColor Cyan
}

exit 0
