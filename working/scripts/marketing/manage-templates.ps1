# HTML Email Template Engine - Simplified Version
param(
    [Parameter(Mandatory=$false)]
    [ValidateSet('create', 'list', 'render')]
    [string]$Action = 'list',
    
    [string]$Name,
    [string]$Subject,
    [hashtable]$Variables,
    [string]$OutputPath
)

$ErrorActionPreference = "Stop"

$TemplatesDir = "C:\Users\User\.copaw\scripts\marketing\templates"
if (-not (Test-Path $TemplatesDir)) {
    New-Item -ItemType Directory -Path $TemplatesDir -Force | Out-Null
}

function Get-DefaultTemplate {
    $html = @'
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{subject}}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 20px auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 20px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; }
        .content { padding: 40px 30px; }
        .content h2 { color: #667eea; }
        .content p { margin: 16px 0; }
        .cta-button { display: inline-block; background: #667eea; color: white !important; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
        .footer { background: #f8f9fa; padding: 30px; text-align: center; font-size: 14px; color: #666; }
        .footer a { color: #667eea; text-decoration: none; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>{{companyName}}</h1>
        </div>
        <div class="content">
            <p>Hi <strong>{{firstName}}</strong>,</p>
            <h2>{{headline}}</h2>
            <p>{{bodyText}}</p>
            <center>
                <a href="{{ctaLink}}" class="cta-button">{{ctaText}}</a>
            </center>
            <p>Best regards,<br><strong>{{senderName}}</strong></p>
        </div>
        <div class="footer">
            <p>{{companyName}} | <a href="{{unsubscribeLink}}">Unsubscribe</a></p>
        </div>
    </div>
</body>
</html>
'@
    return $html
}

function Create-Template {
    param([string]$Name, [string]$Subject)
    
    $templateFile = Join-Path $TemplatesDir "$Name.html"
    if (Test-Path $templateFile) {
        Write-Host "Template '$Name' already exists" -ForegroundColor Yellow
        return
    }
    
    $html = Get-DefaultTemplate
    $html | Set-Content $templateFile -Encoding UTF8
    
    $meta = @{
        name = $Name
        subject = $Subject
        createdAt = (Get-Date).ToString("o")
    } | ConvertTo-Json
    
    $metaFile = Join-Path $TemplatesDir "$Name.json"
    $meta | Set-Content $metaFile -Encoding UTF8
    
    Write-Host "Created template: $Name" -ForegroundColor Green
}

function List-Templates {
    $templates = Get-ChildItem $TemplatesDir -Filter "*.json" -ErrorAction SilentlyContinue
    
    Write-Host "`nEmail Templates ($($templates.Count)):" -ForegroundColor Cyan
    if ($templates.Count -eq 0) {
        Write-Host "No templates found" -ForegroundColor Yellow
        return
    }
    
    foreach ($file in $templates) {
        $meta = Get-Content $file.FullName -Raw | ConvertFrom-Json
        Write-Host "  $($meta.name)" -ForegroundColor Yellow
        Write-Host "    Subject: $($meta.subject)" -ForegroundColor White
    }
}

function Render-Template {
    param([string]$Name, [hashtable]$Variables)
    
    $templateFile = Join-Path $TemplatesDir "$Name.html"
    if (-not (Test-Path $templateFile)) {
        Write-Error "Template not found: $Name"
        return
    }
    
    $html = Get-Content $templateFile -Raw
    
    foreach ($key in $Variables.Keys) {
        $placeholder = "{{$key}}"
        $value = $Variables[$key]
        $html = $html.Replace($placeholder, $value)
    }
    
    return $html
}

# Execute
switch ($Action) {
    'create' {
        if (-not $Name) { Write-Error "Name required"; exit 1 }
        if (-not $Subject) { $Subject = "Email from CoPaw" }
        Create-Template -Name $Name -Subject $Subject
    }
    'list' {
        List-Templates
    }
    'render' {
        if (-not $Name) { Write-Error "Name required"; exit 1 }
        $html = Render-Template -Name $Name -Variables $Variables
        if ($OutputPath) {
            $html | Set-Content $OutputPath -Encoding UTF8
            Write-Host "Saved to: $OutputPath" -ForegroundColor Green
        } else {
            Write-Host $html
        }
    }
}
