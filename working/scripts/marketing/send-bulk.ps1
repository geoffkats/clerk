# Bulk Email Sender with Personalization
# Send HTML emails to multiple contacts with mail merge capabilities

param(
    [Parameter(Mandatory=$true)]
    [string]$TemplateName,
    
    [Parameter(Mandatory=$false)]
    [string]$Segment,
    
    [Parameter(Mandatory=$false)]
    [string]$Tag,
    
    [Parameter(Mandatory=$false)]
    [string[]]$ToEmails,
    
    [Parameter(Mandatory=$false)]
    [hashtable]$GlobalVariables = @{},
    
    [Parameter(Mandatory=$false)]
    [string]$From = "katogeoffreyg@gmail.com",
    
    [Parameter(Mandatory=$false)]
    [switch]$TestMode,
    
    [Parameter(Mandatory=$false)]
    [int]$DelaySeconds = 2
)

$ErrorActionPreference = "Stop"

$ContactsFile = "C:\Users\User\.copaw\scripts\marketing\contacts.json"
$TemplatesDir = "C:\Users\User\.copaw\scripts\marketing\templates"
$SendScript = "C:\Users\User\.copaw\scripts\email\send-email.ps1"

function Load-Contacts {
    if (Test-Path $ContactsFile) {
        return Get-Content $ContactsFile -Raw | ConvertFrom-Json
    } else {
        Write-Error "Contacts file not found. Run manage-contacts.ps1 first."
        exit 1
    }
}

function Load-Template {
    param([string]$Name)
    
    $templateFile = Join-Path $TemplatesDir "$Name.html"
    $metaFile = Join-Path $TemplatesDir "$Name.json"
    
    if (-not (Test-Path $templateFile)) {
        Write-Error "Template '$Name' not found in $TemplatesDir"
        exit 1
    }
    
    $template = Get-Content $templateFile -Raw
    $meta = Get-Content $metaFile -Raw | ConvertFrom-Json
    
    return @{
        html = $template
        subject = $meta.subject
        variables = $meta.variables
    }
}

function Render-PersonalizedEmail {
    param(
        [string]$Template,
        [object]$Contact,
        [hashtable]$GlobalVars
    )
    
    $rendered = $Template
    
    # Replace contact-specific variables
    $rendered = $rendered.Replace('{{firstName}}', $Contact.firstName)
    $rendered = $rendered.Replace('{{lastName}}', $Contact.lastName)
    $rendered = $rendered.Replace('{{email}}', $Contact.email)
    $rendered = $rendered.Replace('{{company}}', $Contact.company)
    
    # Replace custom fields
    if ($Contact.customFields) {
        foreach ($key in $Contact.customFields.PSObject.Properties.Name) {
            $value = $Contact.customFields.$key
            $placeholder = "{{$key}}"
            $rendered = $rendered.Replace($placeholder, $value)
        }
    }
    
    # Replace global variables
    foreach ($key in $GlobalVars.Keys) {
        $placeholder = "{{$key}}"
        $rendered = $rendered.Replace($placeholder, $GlobalVars[$key])
    }
    
    # Replace any remaining variables with empty string
    $rendered = $rendered -replace '\{\{[\w]+\}\}', ''
    
    return $rendered
}

function Send-BulkEmails {
    Write-Host "`n[CAMPAIGN] Bulk Email Campaign" -ForegroundColor Cyan
    Write-Host ("=" * 60) -ForegroundColor Gray
    
    # Load template
    Write-Host "`n[1/5] Loading template '$TemplateName'..." -ForegroundColor Yellow
    $template = Load-Template -Name $TemplateName
    Write-Host "[OK] Template loaded. Subject: $($template.subject)" -ForegroundColor Green
    
    # Load contacts
    Write-Host "`n[2/5] Loading contacts..." -ForegroundColor Yellow
    $data = Load-Contacts
    
    # Filter recipients
    $recipients = @()
    
    if ($ToEmails) {
        Write-Host "Filtering by specific emails..." -ForegroundColor Gray
        $recipients = $data.contacts | Where-Object { $_.email -in $ToEmails -and $_.status -eq 'active' }
    }
    elseif ($Tag) {
        Write-Host "Filtering by tag '$Tag'..." -ForegroundColor Gray
        $recipients = $data.contacts | Where-Object { $Tag -in $_.tags -and $_.status -eq 'active' }
    }
    elseif ($Segment) {
        Write-Host "Filtering by segment '$Segment'..." -ForegroundColor Gray
        $recipients = $data.contacts | Where-Object { $Segment -in $_.segments -and $_.status -eq 'active' }
    }
    else {
        Write-Host "Using all active contacts..." -ForegroundColor Gray
        $recipients = $data.contacts | Where-Object { $_.status -eq 'active' }
    }
    
    if ($recipients.Count -eq 0) {
        Write-Host "[ERROR] No recipients found!" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "[OK] Found $($recipients.Count) recipients" -ForegroundColor Green
    
    # Render subject with global variables
    $subject = $template.subject
    foreach ($key in $GlobalVariables.Keys) {
        $placeholder = "{{$key}}"
        $subject = $subject.Replace($placeholder, $GlobalVariables[$key])
    }
    
    # Test mode: show preview only
    if ($TestMode) {
        Write-Host "`n[TEST MODE] Preview of first email:" -ForegroundColor Magenta
        Write-Host ("=" * 60) -ForegroundColor Gray
        $firstRecipient = $recipients[0]
        $renderedHtml = Render-PersonalizedEmail -Template $template.html -Contact $firstRecipient -GlobalVars $GlobalVariables
        
        Write-Host "To: $($firstRecipient.email)" -ForegroundColor White
        Write-Host "From: $From" -ForegroundColor White
        Write-Host "Subject: $subject" -ForegroundColor White
        Write-Host "`nRendered HTML preview:" -ForegroundColor Yellow
        Write-Host $renderedHtml.Substring(0, [Math]::Min(500, $renderedHtml.Length)) -ForegroundColor Gray
        Write-Host "`n... (truncated)" -ForegroundColor Gray
        Write-Host "`n[OK] Test mode complete. Remove -TestMode to send emails." -ForegroundColor Green
        return
    }
    
    # Confirm before sending
    Write-Host "`n[3/5] Ready to send" -ForegroundColor Yellow
    Write-Host "  Recipients: $($recipients.Count)" -ForegroundColor White
    Write-Host "  Subject: $subject" -ForegroundColor White
    Write-Host "  From: $From" -ForegroundColor White
    
    $confirmation = Read-Host "`nType 'SEND' to confirm"
    if ($confirmation -ne 'SEND') {
        Write-Host "Aborted." -ForegroundColor Yellow
        exit 0
    }
    
    # Send emails
    Write-Host "`n[4/5] Sending emails..." -ForegroundColor Yellow
    
    $sent = 0
    $failed = 0
    $startTime = Get-Date
    
    foreach ($recipient in $recipients) {
        try {
            # Render personalized email
            $renderedHtml = Render-PersonalizedEmail -Template $template.html -Contact $recipient -GlobalVars $GlobalVariables
            
            # Save to temp file
            $tempFile = [System.IO.Path]::GetTempFileName() + ".html"
            $renderedHtml | Set-Content $tempFile -Encoding UTF8
            
            # Send email using existing send-email script
            $result = & powershell -NoProfile -ExecutionPolicy Bypass -File $SendScript `
                -To $recipient.email `
                -From $From `
                -Subject $subject `
                -Body $renderedHtml `
                -IsHtml $true
            
            Remove-Item $tempFile -Force
            
            $sent++
            Write-Host "  [OK] Sent to $($recipient.email)" -ForegroundColor Green
            
            # Delay between sends to avoid rate limiting
            if ($sent -lt $recipients.Count) {
                Start-Sleep -Seconds $DelaySeconds
            }
        }
        catch {
            $failed++
            Write-Host "  [ERROR] Failed to send to $($recipient.email): $_" -ForegroundColor Red
        }
    }
    
    $endTime = Get-Date
    $duration = ($endTime - $startTime).TotalSeconds
    
    # Summary
    Write-Host "`n[5/5] Campaign complete!" -ForegroundColor Yellow
    Write-Host ("=" * 60) -ForegroundColor Gray
    Write-Host "  Sent: $sent" -ForegroundColor Green
    Write-Host "  Failed: $failed" -ForegroundColor Red
    Write-Host "  Duration: $([Math]::Round($duration, 1)) seconds" -ForegroundColor White
    Write-Host "  Average: $([Math]::Round($duration / $recipients.Count, 1)) sec/email" -ForegroundColor White
}


# Check send-email.ps1 compatibility
$htmlSupported = $false
if (Test-Path $SendScript) {
    $scriptContent = Get-Content $SendScript -Raw
    if ($scriptContent -match 'IsHtml') {
        $htmlSupported = $true
    }
}

if (-not $htmlSupported) {
    Write-Host "Note: send-email.ps1 HTML support may be limited" -ForegroundColor Yellow
}

Send-BulkEmails
