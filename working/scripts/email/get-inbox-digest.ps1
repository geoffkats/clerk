# Email Ingest: Fetch Recent Inbox Messages (Outlook COM)
# Reads last N emails from Outlook inbox and returns structured digest
# No external dependencies—uses Windows built-in Outlook automation

param(
    [Parameter(Mandatory=$false)]
    [int]$Count = 10,

    [Parameter(Mandatory=$false)]
    [switch]$AsJson
)

$ErrorActionPreference = "Stop"

try {
    # Create Outlook COM object
    $outlook = New-Object -ComObject Outlook.Application
    $mapi = $outlook.GetNamespace("MAPI")
    $inbox = $mapi.GetDefaultFolder(6)  # 6 = olFolderInbox
}
catch {
    Write-Host "[ERROR] Outlook not installed or COM inaccessible" -ForegroundColor Red
    exit 1
}

# Fetch emails, sorted by date (newest first)
$emails = @()
$items = $inbox.Items
$items.Sort("[ReceivedTime]", $false)

$counter = 0
foreach ($item in $items) {
    if ($counter -ge $Count) { break }
    if ($item.Class -ne 43) { continue }  # 43 = olMail

    $emails += @{
        date       = $item.ReceivedTime.ToString("yyyy-MM-dd HH:mm:ss")
        from       = $item.SenderName
        from_email = $item.SenderEmailAddress
        subject    = $item.Subject
        body       = if ($item.Body.Length -gt 200) { $item.Body.Substring(0, 200) + "..." } else { $item.Body }
        html_body  = if ($item.HTMLBody) { $item.HTMLBody.Substring(0, 500) } else { "" }
    }
    $counter++
}

[System.Runtime.Interopservices.Marshal]::ReleaseComObject($outlook) | Out-Null
[System.Runtime.Interopservices.Marshal]::ReleaseComObject($mapi) | Out-Null

if ($AsJson) {
    $emails | ConvertTo-Json -Depth 3 | Write-Output
}
else {
    Write-Host "[OK] Email Digest: Last $Count messages" -ForegroundColor Green
    Write-Host ""
    foreach ($email in $emails) {
        Write-Host "$($email.date) | $($email.from)" -ForegroundColor Cyan
        Write-Host "  Subject: $($email.subject)" -ForegroundColor White
        Write-Host "  Preview: $($email.body.Substring(0, [Math]::Min(100, $email.body.Length)))" -ForegroundColor Gray
        Write-Host ""
    }
    Write-Host "Total: $($emails.Count) messages" -ForegroundColor Green
}
