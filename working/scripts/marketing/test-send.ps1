# Quick Test - Send HTML Marketing Email
$ErrorActionPreference = "Stop"

Write-Host "`nSending test marketing email..." -ForegroundColor Cyan

# Load template
$templateHtml = Get-Content "C:\Users\User\.copaw\scripts\marketing\templates\welcome.html" -Raw

# Replace variables
$html = $templateHtml.Replace('{{companyName}}', 'CoPaw Marketing AI')
$html = $html.Replace('{{firstName}}', 'Geoffrey')
$html = $html.Replace('{{headline}}', 'Your AI Marketing Employee is Live!')
$html = $html.Replace('{{bodyText}}', 'CoPaw has been transformed into a complete marketing automation platform. You can now manage contacts, create campaigns, generate AI content, and send personalized HTML emails at scale.')
$html = $html.Replace('{{ctaText}}', 'Open Dashboard')
$html = $html.Replace('{{ctaLink}}', 'http://127.0.0.1:8088')
$html = $html.Replace('{{senderName}}', 'CoPaw AI Team')
$html = $html.Replace('{{unsubscribeLink}}', 'http://127.0.0.1:8088#unsubscribe')

# Remove any remaining placeholders
$html = $html -replace '\{\{[\w]+\}\}', ''

# Send email
$sendScript = "C:\Users\User\.copaw\scripts\email\send-email.ps1"
Write-Host "Sending to: katogeoffreyg@gmail.com" -ForegroundColor Yellow

& powershell -NoProfile -ExecutionPolicy Bypass -File $sendScript `
    -To "katogeoffreyg@gmail.com" `
    -From "katogeoffreyg@gmail.com" `
    -Subject "CoPaw Marketing AI - Your New Marketing Employee" `
    -Body $html `
    -IsHtml

Write-Host "Test email sent!" -ForegroundColor Green
