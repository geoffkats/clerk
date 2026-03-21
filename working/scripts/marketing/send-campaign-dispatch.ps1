# Campaign Dispatch Manager - Synchronized Email Sending with Logging
# Sends bulk personalized emails and logs all dispatch events for Mission Control

param(
    [Parameter(Mandatory=$true)]
    [string]$TemplateName,
    
    [Parameter(Mandatory=$false)]
    [string[]]$ToEmails,
    
    [Parameter(Mandatory=$false)]
    [hashtable]$GlobalVariables = @{},
    
    [Parameter(Mandatory=$false)]
    [string]$From = "katogeoffreyg@gmail.com",
    
    [Parameter(Mandatory=$false)]
    [int]$DelaySeconds = 2
)

$ErrorActionPreference = "Stop"

$TemplatesDir = "C:\Users\User\.copaw\scripts\marketing\templates"
$SendScript = "C:\Users\User\.copaw\scripts\email\send-email.ps1"
$DispatchLog = "C:\Users\User\.copaw\scripts\marketing\outbox-dispatch-log.ps1"

# If GlobalVariables is empty, use defaults
if ($GlobalVariables.Count -eq 0) {
    $GlobalVariables = @{
        companyName = "CoPaw"
        headline = "Your AI-Powered Marketing Automation Partner"
        bodyText = "CoPaw empowers you with AI-driven campaign orchestration, real-time analytics, and effortless personalization—all in one platform."
        ctaLink = "https://copaw.com"
        ctaText = "Explore CoPaw Now"
        senderName = "The CoPaw Team"
        unsubscribeLink = "https://copaw.com/unsubscribe"
    }
}

function Send-CampaignEmails {
    param(
        [string]$Template,
        [string[]]$Recipients,
        [hashtable]$Variables
    )
    
    Write-Host "`n[CAMPAIGN] Personalized Template Dispatch" -ForegroundColor Cyan
    Write-Host ("=" * 70) -ForegroundColor Gray
    
    # Load template
    $templatePath = Join-Path $TemplatesDir "$Template.html"
    if (-not (Test-Path $templatePath)) {
        Write-Host "[ERROR] Template '$Template' not found" -ForegroundColor Red
        exit 1
    }
    
    $html = Get-Content $templatePath -Raw -Encoding UTF8
    Write-Host "[1/3] Template loaded: $Template" -ForegroundColor Green
    
    # Prepare campaign
    Write-Host "[2/3] Preparing $($Recipients.Count) dispatches..." -ForegroundColor Cyan
    
    $sent = 0
    $failed = 0
    
    foreach ($email in $Recipients) {
        try {
            # Inject variables into template
            $personalized = $html
            
            # Apply global variables first
            foreach ($key in $Variables.Keys) {
                $placeholder = "{{$key}}"
                $personalized = $personalized.Replace($placeholder, $Variables[$key])
            }
            
            # Clear any remaining placeholders
            $personalized = $personalized -replace '\{\{[\w]+\}\}', ''
            
            # Send email
            & $SendScript `
                -To $email `
                -Subject "Welcome to CoPaw - Your AI-Powered Marketing Automation Partner" `
                -Body $personalized `
                -IsHtml
            
            # Log dispatch
            & $DispatchLog -Action "log" `
                -RecipientEmail $email `
                -TemplateName $Template `
                -Status "sent"
            
            Write-Host "  [OK] Sent to $email" -ForegroundColor Green
            $sent++
            
            if ($sent -lt $Recipients.Count) {
                Start-Sleep -Seconds $DelaySeconds
            }
        }
        catch {
            # Log failure
            & $DispatchLog -Action "log" `
                -RecipientEmail $email `
                -TemplateName $Template `
                -Status "failed"
            
            Write-Host "  [ERROR] Failed to send to $email : $_" -ForegroundColor Red
            $failed++
        }
    }
    
    # Summary
    Write-Host "`n[3/3] Campaign Dispatch Summary" -ForegroundColor Cyan
    Write-Host ("=" * 70) -ForegroundColor Gray
    Write-Host "Total Recipients  : $($Recipients.Count)" -ForegroundColor White
    Write-Host "Successful Sends  : $sent" -ForegroundColor Green
    Write-Host "Failed Sends      : $failed" -ForegroundColor Red
    Write-Host ("=" * 70) -ForegroundColor Gray
    
    # Show dispatch log
    Write-Host ""
    & $DispatchLog -Action "stats"
}

# Main execution
Send-CampaignEmails -Template $TemplateName -Recipients $ToEmails -Variables $GlobalVariables
