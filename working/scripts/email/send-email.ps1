param(
    [Parameter(Mandatory = $true)]
    [string]$To,

    [Parameter(Mandatory = $true)]
    [string]$Subject,

    [Parameter(Mandatory = $true)]
    [string]$Body,

    [string]$Account = "Geoffkats",
    [string]$From = "katogeoffreyg@gmail.com",
    [string]$SmtpHost = "smtp.gmail.com",
    [int]$SmtpPort = 587,
    [switch]$IsHtml,
    [switch]$DryRun
)

$passwordCommand = "C:\Users\User\geoffkats.bat"
if (-not (Test-Path $passwordCommand)) {
    throw "Password command not found: $passwordCommand"
}

$appPassword = (& $passwordCommand | Select-Object -First 1).Trim()
if ([string]::IsNullOrWhiteSpace($appPassword)) {
    throw "App password is empty."
}

$preview = @"
From: $From
To: $To
Subject: $Subject
SMTP: ${SmtpHost}:${SmtpPort}

$Body
"@

if ($DryRun) {
    Write-Output $preview
    exit 0
}

$ErrorActionPreference = "Stop"

# Convert literal \n and \r\n sequences to actual newlines
$Body = $Body -replace "\\r\\n", [Environment]::NewLine
$Body = $Body -replace "\\n", [Environment]::NewLine

$message = New-Object System.Net.Mail.MailMessage
$message.From = $From
$message.To.Add($To)
$message.Subject = $Subject
$message.Body = $Body
$message.IsBodyHtml = $IsHtml.IsPresent

$smtp = New-Object System.Net.Mail.SmtpClient($SmtpHost, $SmtpPort)
$smtp.EnableSsl = $true
$smtp.Credentials = New-Object System.Net.NetworkCredential($From, $appPassword)

try {
    $smtp.Send($message)
    Write-Output "Email sent to $To"
}
catch {
    $inner = if ($_.Exception.InnerException) { $_.Exception.InnerException.Message } else { "" }
    throw "SMTP send failed: $($_.Exception.Message) $inner"
}
