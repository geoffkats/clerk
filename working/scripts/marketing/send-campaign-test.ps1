#!/usr/bin/env powershell
# Test script for sending personalized marketing emails

$TemplateName = "welcome_custom"
$ToEmails = @("katogeoffreyg@gmail.com", "synthilogicenterprise@gmail.com")
$GlobalVariables = @{
    companyName = 'CoPaw'
    firstName = 'Kat'
    headline = 'Your AI-Powered Marketing Automation Partner'
    bodyText = 'CoPaw empowers you with AI-driven campaign orchestration, real-time analytics, and effortless personalization—all in one platform. Boost ROI, save time, and stay ahead of the competition.'
    ctaLink = 'https://copaw.com'
    ctaText = 'Explore CoPaw Now'
    senderName = 'The CoPaw Team'
    unsubscribeLink = 'https://copaw.com/unsubscribe'
}

$SendScript = "C:\Users\User\.copaw\scripts\email\send-email.ps1"
$TemplateDir = "C:\Users\User\.copaw\scripts\marketing\templates"

# Load template
$templatePath = Join-Path $TemplateDir "$TemplateName.html"
if (-not (Test-Path $templatePath)) {
    Write-Host "Template not found: $templatePath" -ForegroundColor Red
    exit 1
}

$templateHtml = Get-Content $templatePath -Raw -Encoding UTF8

# Replace global variables
foreach ($key in $GlobalVariables.Keys) {
    $placeholder = "{{$key}}"
    $templateHtml = $templateHtml.Replace($placeholder, $GlobalVariables[$key])
}

# Send to each recipient
$successCount = 0
foreach ($email in $ToEmails) {
    Write-Host "Sending to: $email" -ForegroundColor Cyan
    
    & powershell -NoProfile -ExecutionPolicy Bypass -File $SendScript `
        -To $email `
        -Subject "Welcome to CoPaw - Your AI Marketing Partner" `
        -Body $templateHtml `
        -IsHtml
    
    if ($LASTEXITCODE -eq 0) {
        $successCount++
        Write-Host "[OK] Successfully sent to $email" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Failed to send to $email" -ForegroundColor Red
    }
    
    Start-Sleep -Seconds 2
}

Write-Host ""
Write-Host "Campaign complete: $successCount/$($ToEmails.Count) sent" -ForegroundColor Yellow
