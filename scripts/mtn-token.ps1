# MTN MoMo - Quick Token Generator
# Usage: .\scripts\mtn-token.ps1
# Optional: .\scripts\mtn-token.ps1 -Collection   (default)
#           .\scripts\mtn-token.ps1 -Disbursement
#           .\scripts\mtn-token.ps1 -Remittance
#           .\scripts\mtn-token.ps1 -Copy          (copies token to clipboard)

param(
    [switch]$Disbursement,
    [switch]$Remittance,
    [switch]$Copy
)

$ErrorActionPreference = 'Stop'

# Read credentials from config.json
$configPath = Join-Path $PSScriptRoot "..\config.json"
if (-not (Test-Path $configPath)) {
    Write-Host "[ERROR] config.json not found at: $configPath" -ForegroundColor Red
    exit 1
}

$config = Get-Content $configPath | ConvertFrom-Json
$mtn = $config.providers.mtn_momo

if (-not $mtn.enabled) {
    Write-Host "[WARN] MTN MoMo is disabled in config.json" -ForegroundColor Yellow
}

# Choose product endpoint and matching subscription key
if ($Disbursement) {
    $product = "disbursement"
    $subKey  = if ($mtn.disbursementSubscriptionKey) { $mtn.disbursementSubscriptionKey } else { $mtn.subscriptionKey }
} elseif ($Remittance) {
    $product = "remittance"
    $subKey  = if ($mtn.remittanceSubscriptionKey) { $mtn.remittanceSubscriptionKey } else { $mtn.subscriptionKey }
} else {
    $product = "collection"
    $subKey  = $mtn.subscriptionKey
}

$baseUrl = if ($mtn.environment -eq "sandbox") {
    "https://sandbox.momodeveloper.mtn.com"
} else {
    "https://momodeveloper.mtn.com"
}

# Build Basic Auth
$base64 = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("$($mtn.apiUser):$($mtn.apiKey)"))

$headers = @{
    "Authorization"              = "Basic $base64"
    "Ocp-Apim-Subscription-Key" = $subKey
    "Content-Type"               = "application/json"
}

Write-Host ""
Write-Host "MTN MoMo Token Generator" -ForegroundColor Cyan
Write-Host "------------------------" -ForegroundColor Cyan
Write-Host "Environment : $($mtn.environment)"
Write-Host "Product     : $product"
Write-Host "API User    : $($mtn.apiUser)"
Write-Host ""

$response = Invoke-RestMethod -Method Post `
    -Uri "$baseUrl/$product/token/" `
    -Headers $headers `
    -TimeoutSec 30

$token = $response.access_token
$expiresMin = [math]::Round($response.expires_in / 60)

Write-Host "[OK] Token generated! Expires in $expiresMin minutes" -ForegroundColor Green
Write-Host ""
Write-Host "Bearer $token" -ForegroundColor Yellow
Write-Host ""

if ($Copy) {
    $token | Set-Clipboard
    Write-Host "[OK] Token copied to clipboard (without 'Bearer' prefix)" -ForegroundColor Green
} else {
    Write-Host "Tip: Run with -Copy flag to copy token to clipboard:" -ForegroundColor DarkGray
    Write-Host "     .\scripts\mtn-token.ps1 -Copy" -ForegroundColor DarkGray
}

Write-Host ""
