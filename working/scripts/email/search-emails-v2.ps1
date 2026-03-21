# search-emails.ps1
# Search/list emails from Gmail inbox for CoPaw agent consumption.

param(
    [Parameter(Mandatory=$false)]
    [string]$Subject,

    [Parameter(Mandatory=$false)]
    [string]$From,

    [Parameter(Mandatory=$false)]
    [string]$Account = "Geoffkats",

    [Parameter(Mandatory=$false)]
    [int]$Limit = 20,

    [Parameter(Mandatory=$false)]
    [switch]$AsJson,

    [Parameter(Mandatory=$false)]
    [switch]$ShowDetails
)

$ErrorActionPreference = "Stop"

if ($Limit -lt 1) {
    if ($AsJson) {
        @{ count = 0; results = @(); error = "Limit must be >= 1" } | ConvertTo-Json -Depth 4
    }
    else {
        Write-Host "[ERROR] Limit must be >= 1" -ForegroundColor Red
    }
    exit 1
}

if ($ShowDetails -and -not $AsJson) {
    Write-Host "[INFO] Reading inbox from account '$Account' (limit $Limit)..." -ForegroundColor Cyan
}

# Use cmd.exe wrapper to avoid PowerShell NativeCommandError on warning output.
$json = & cmd.exe /c "himalaya envelope list --account $Account -f INBOX -s $Limit -o json 2>nul"

if ([string]::IsNullOrWhiteSpace($json)) {
    if ($AsJson) {
        @{ count = 0; results = @() } | ConvertTo-Json -Depth 4
    }
    else {
        Write-Host "[WARNING] No emails returned by himalaya." -ForegroundColor Yellow
    }
    exit 0
}

try {
    $parsed = $json | ConvertFrom-Json
}
catch {
    if ($AsJson) {
        @{ count = 0; results = @(); error = "Failed to parse himalaya JSON" } | ConvertTo-Json -Depth 4
    }
    else {
        Write-Host "[ERROR] Failed to parse himalaya JSON: $_" -ForegroundColor Red
    }
    exit 1
}

# Himalaya output can be either direct array or object with .value array.
if ($parsed -is [array]) {
    $emailList = @($parsed)
}
elseif ($null -ne $parsed.value) {
    $emailList = @($parsed.value)
}
else {
    $emailList = @($parsed)
}

# Optional client-side filtering.
if (-not [string]::IsNullOrWhiteSpace($Subject)) {
    $needle = $Subject.ToLowerInvariant()
    $emailList = @($emailList | Where-Object {
        $subj = if ($null -eq $_.subject) { "" } else { [string]$_.subject }
        $subj.ToLowerInvariant().Contains($needle)
    })
}

if (-not [string]::IsNullOrWhiteSpace($From)) {
    $needle = $From.ToLowerInvariant()
    $emailList = @($emailList | Where-Object {
        $addr = if ($null -eq $_.from -or $null -eq $_.from.addr) { "" } else { [string]$_.from.addr }
        $name = if ($null -eq $_.from -or $null -eq $_.from.name) { "" } else { [string]$_.from.name }
        $addr.ToLowerInvariant().Contains($needle) -or $name.ToLowerInvariant().Contains($needle)
    })
}

if ($AsJson) {
    $results = @()
    foreach ($email in $emailList) {
        $fromAddr = if ($null -eq $email.from -or $null -eq $email.from.addr) { "" } else { [string]$email.from.addr }
        $fromName = if ($null -eq $email.from -or [string]::IsNullOrWhiteSpace($email.from.name)) { $fromAddr } else { [string]$email.from.name }
        $subjectOut = if ([string]::IsNullOrWhiteSpace($email.subject)) { "(No Subject)" } else { [string]$email.subject }

        $results += @{
            id = [string]$email.id
            from_name = $fromName
            from_addr = $fromAddr
            subject = $subjectOut
            date = [string]$email.date
            has_attachment = [bool]$email.has_attachment
        }
    }

    @{ count = $results.Count; results = $results } | ConvertTo-Json -Depth 4
    exit 0
}

if ($ShowDetails) {
    Write-Host "[OK] Found $($emailList.Count) email(s)" -ForegroundColor Green
    Write-Host ""
}

foreach ($email in $emailList) {
    $fromAddr = if ($null -eq $email.from -or $null -eq $email.from.addr) { "" } else { [string]$email.from.addr }
    $fromName = if ($null -eq $email.from -or [string]::IsNullOrWhiteSpace($email.from.name)) { $fromAddr } else { [string]$email.from.name }
    $subjectOut = if ([string]::IsNullOrWhiteSpace($email.subject)) { "(No Subject)" } else { [string]$email.subject }

    Write-Host "[$($email.id)] From: $fromName" -ForegroundColor Cyan
    Write-Host "    Subject: $subjectOut" -ForegroundColor White
    Write-Host "    Date: $($email.date)" -ForegroundColor Gray
    if ($email.has_attachment) {
        Write-Host "    [ATTACHMENT]" -ForegroundColor Yellow
    }
    Write-Host ""
}

exit 0
