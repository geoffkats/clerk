# Marketing Contact Manager
# Manage contacts, segments, tags for email marketing campaigns

param(
    [Parameter(Mandatory=$false)]
    [ValidateSet('add', 'import', 'list', 'segment', 'tag', 'export', 'search')]
    [string]$Action = 'list',
    
    # For 'add' action
    [string]$Email,
    [string]$FirstName,
    [string]$LastName,
    [string]$Company,
    [hashtable]$CustomFields,
    
    # For 'import' action
    [string]$CsvPath,
    
    # For 'segment' action
    [string]$SegmentName,
    [string]$Filter,
    
    # For 'tag' action
    [string]$Tag,
    [string[]]$Emails,
    
    # For 'search' action
    [string]$Query,
    
    # For 'export' action
    [string]$OutputPath
)

$ErrorActionPreference = "Stop"

$ContactsFile = "C:\Users\User\.copaw\scripts\marketing\contacts.json"

function Load-Contacts {
    if (Test-Path $ContactsFile) {
        $data = Get-Content $ContactsFile -Raw | ConvertFrom-Json
        return $data
    } else {
        return @{
            version = 1
            contacts = @()
            segments = @()
            tags = @()
        }
    }
}

function Save-Contacts {
    param($Data)
    $Data | ConvertTo-Json -Depth 10 | Set-Content $ContactsFile -Encoding UTF8
}

function Add-Contact {
    param(
        [string]$Email,
        [string]$FirstName,
        [string]$LastName,
        [string]$Company,
        [hashtable]$CustomFields
    )
    
    $data = Load-Contacts
    
    # Check if contact already exists
    $existing = $data.contacts | Where-Object { $_.email -eq $Email }
    if ($existing) {
        Write-Host "Contact $Email already exists. Updating..." -ForegroundColor Yellow
        $existing.firstName = $FirstName
        $existing.lastName = $LastName
        $existing.company = $Company
        $existing.customFields = $CustomFields
        $existing.updatedAt = (Get-Date).ToString("o")
    } else {
        $contact = @{
            id = [Guid]::NewGuid().ToString()
            email = $Email
            firstName = $FirstName
            lastName = $LastName
            company = $Company
            customFields = $CustomFields
            tags = @()
            segments = @()
            status = "active"
            source = "manual"
            createdAt = (Get-Date).ToString("o")
            updatedAt = (Get-Date).ToString("o")
        }
        $data.contacts += $contact
        Write-Host "✓ Added contact: $Email" -ForegroundColor Green
    }
    
    Save-Contacts $data
    return $data.contacts | Where-Object { $_.email -eq $Email }
}

function Import-ContactsFromCsv {
    param([string]$CsvPath)
    
    if (-not (Test-Path $CsvPath)) {
        Write-Error "CSV file not found: $CsvPath"
        return
    }
    
    $csv = Import-Csv $CsvPath
    $data = Load-Contacts
    $imported = 0
    $updated = 0
    
    foreach ($row in $csv) {
        $email = $row.Email
        if (-not $email) { continue }
        
        $existing = $data.contacts | Where-Object { $_.email -eq $email }
        
        $customFields = @{}
        foreach ($prop in $row.PSObject.Properties) {
            if ($prop.Name -notin @('Email', 'FirstName', 'LastName', 'Company')) {
                $customFields[$prop.Name] = $prop.Value
            }
        }
        
        if ($existing) {
            $existing.firstName = $row.FirstName
            $existing.lastName = $row.LastName
            $existing.company = $row.Company
            $existing.customFields = $customFields
            $existing.updatedAt = (Get-Date).ToString("o")
            $updated++
        } else {
            $contact = @{
                id = [Guid]::NewGuid().ToString()
                email = $email
                firstName = $row.FirstName
                lastName = $row.LastName
                company = $row.Company
                customFields = $customFields
                tags = @()
                segments = @()
                status = "active"
                source = "csv_import"
                createdAt = (Get-Date).ToString("o")
                updatedAt = (Get-Date).ToString("o")
            }
            $data.contacts += $contact
            $imported++
        }
    }
    
    Save-Contacts $data
    Write-Host "✓ Imported $imported new contacts, updated $updated existing" -ForegroundColor Green
}

function List-Contacts {
    $data = Load-Contacts
    Write-Host "`n📋 Contact Database Summary" -ForegroundColor Cyan
    Write-Host "Total Contacts: $($data.contacts.Count)" -ForegroundColor White
    Write-Host "Active: $(($data.contacts | Where-Object { $_.status -eq 'active' }).Count)" -ForegroundColor Green
    Write-Host "Segments: $($data.segments.Count)" -ForegroundColor Yellow
    Write-Host "Tags: $($data.tags.Count)" -ForegroundColor Magenta
    Write-Host ""
    
    if ($data.contacts.Count -gt 0) {
        Write-Host "Recent Contacts:" -ForegroundColor Cyan
        $data.contacts | Select-Object -First 10 | ForEach-Object {
            $name = "$($_.firstName) $($_.lastName)".Trim()
            if (-not $name) { $name = "(No name)" }
            Write-Host "  • $($_.email) - $name - $($_.company)" -ForegroundColor White
        }
    }
}

function Add-TagToContacts {
    param(
        [string]$Tag,
        [string[]]$Emails
    )
    
    $data = Load-Contacts
    $tagged = 0
    
    # Add tag to global tags if not exists
    if ($Tag -notin $data.tags) {
        $data.tags += $Tag
    }
    
    foreach ($email in $Emails) {
        $contact = $data.contacts | Where-Object { $_.email -eq $email }
        if ($contact) {
            if ($Tag -notin $contact.tags) {
                $contact.tags += $Tag
                $tagged++
            }
        }
    }
    
    Save-Contacts $data
    Write-Host "✓ Tagged $tagged contacts with '$Tag'" -ForegroundColor Green
}

function Search-Contacts {
    param([string]$Query)
    
    $data = Load-Contacts
    $results = $data.contacts | Where-Object {
        $_.email -like "*$Query*" -or
        $_.firstName -like "*$Query*" -or
        $_.lastName -like "*$Query*" -or
        $_.company -like "*$Query*"
    }
    
    Write-Host "`n🔍 Search Results for '$Query':" -ForegroundColor Cyan
    Write-Host "Found $($results.Count) matches`n" -ForegroundColor White
    
    $results | ForEach-Object {
        $name = "$($_.firstName) $($_.lastName)".Trim()
        Write-Host "  • $($_.email)" -ForegroundColor Yellow
        Write-Host "    Name: $name" -ForegroundColor White
        Write-Host "    Company: $($_.company)" -ForegroundColor White
        if ($_.tags.Count -gt 0) {
            Write-Host "    Tags: $($_.tags -join ', ')" -ForegroundColor Magenta
        }
        Write-Host ""
    }
}

# Main execution
switch ($Action) {
    'add' {
        if (-not $Email) {
            Write-Error "Email is required for 'add' action"
            exit 1
        }
        Add-Contact -Email $Email -FirstName $FirstName -LastName $LastName -Company $Company -CustomFields $CustomFields
    }
    'import' {
        if (-not $CsvPath) {
            Write-Error "CsvPath is required for 'import' action"
            exit 1
        }
        Import-ContactsFromCsv -CsvPath $CsvPath
    }
    'list' {
        List-Contacts
    }
    'tag' {
        if (-not $Tag -or -not $Emails) {
            Write-Error "Tag and Emails are required for 'tag' action"
            exit 1
        }
        Add-TagToContacts -Tag $Tag -Emails $Emails
    }
    'search' {
        if (-not $Query) {
            Write-Error "Query is required for 'search' action"
            exit 1
        }
        Search-Contacts -Query $Query
    }
    'export' {
        $data = Load-Contacts
        if (-not $OutputPath) { $OutputPath = "contacts_export_$(Get-Date -Format 'yyyyMMdd_HHmmss').csv" }
        $data.contacts | Export-Csv $OutputPath -NoTypeInformation -Encoding UTF8
        Write-Host "✓ Exported $($data.contacts.Count) contacts to $OutputPath" -ForegroundColor Green
    }
}
