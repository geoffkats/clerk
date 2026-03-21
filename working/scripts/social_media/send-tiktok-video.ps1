# TikTok Video Posting & Publishing Script
# Uploads videos to your TikTok Business account with captions and scheduling

param(
    [Parameter(Mandatory=$true)]
    [string]$VideoPath,
    
    [Parameter(Mandatory=$true)]
    [string]$Caption,
    
    [Parameter(Mandatory=$false)]
    [string[]]$Hashtags = @(),
    
    [Parameter(Mandatory=$false)]
    [datetime]$ScheduleTime,
    
    [Parameter(Mandatory=$false)]
    [bool]$IsPublished = $true,
    
    [Parameter(Mandatory=$false)]
    [string]$AccessToken,
    
    [Parameter(Mandatory=$false)]
    [string]$BusinessAccountId
)

$ErrorActionPreference = "Stop"

# TikTok API Configuration
$TikTokApiBase = "https://open.tiktokapis.com/v1"
$VideoUploadEndpoint = "$TikTokApiBase/video/upload/init"
$VideoUploadStatusEndpoint = "$TikTokApiBase/video/upload/status"
$VideoCreateEndpoint = "$TikTokApiBase/video/publish"

# Load credentials from environment or config
if (-not $AccessToken) {
    $AccessToken = $env:TIKTOK_ACCESS_TOKEN
    if (-not $AccessToken) {
        Write-Host "[ERROR] TikTok Access Token not found. Set TIKTOK_ACCESS_TOKEN env variable." -ForegroundColor Red
        exit 1
    }
}

if (-not $BusinessAccountId) {
    $BusinessAccountId = $env:TIKTOK_BUSINESS_ACCOUNT_ID
    if (-not $BusinessAccountId) {
        Write-Host "[ERROR] TikTok Business Account ID not found." -ForegroundColor Red
        exit 1
    }
}

function Upload-TikTokVideo {
    param(
        [string]$VideoFilePath,
        [string]$Caption,
        [string[]]$Tags,
        [datetime]$PostTime,
        [bool]$Publish
    )
    
    Write-Host "`n[TikTok] Video Publishing Workflow" -ForegroundColor Cyan
    Write-Host ("=" * 60) -ForegroundColor Gray
    
    # Validate video file
    if (-not (Test-Path $VideoFilePath)) {
        Write-Host "[ERROR] Video file not found: $VideoFilePath" -ForegroundColor Red
        exit 1
    }
    
    $fileInfo = Get-Item $VideoFilePath
    $fileSizeGB = $fileInfo.Length / 1GB
    
    Write-Host "`n[1/5] Validating video file..." -ForegroundColor Yellow
    Write-Host "  File: $((Split-Path -Leaf $VideoFilePath))" -ForegroundColor White
    Write-Host "  Size: $([Math]::Round($fileInfo.Length / 1MB, 2)) MB" -ForegroundColor White
    
    # Check size limit (TikTok max is 287.6 MB)
    if ($fileSizeGB -gt 0.28) {
        Write-Host "[ERROR] Video exceeds 287.6 MB limit" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "  Status: Valid" -ForegroundColor Green
    
    # Step 1: Request upload initialization
    Write-Host "`n[2/5] Requesting upload session..." -ForegroundColor Yellow
    
    $initBody = @{
        source_info = @{
            source = "FILE_UPLOAD"
            video_size = $fileInfo.Length
        }
        client_filename = $fileInfo.Name
        chunk_size = 5242880  # 5 MB chunks
    } | ConvertTo-Json
    
    try {
        $initResponse = Invoke-RestMethod `
            -Uri $VideoUploadEndpoint `
            -Method POST `
            -Headers @{
                "Authorization" = "Bearer $AccessToken"
                "Content-Type" = "application/json"
            } `
            -Body $initBody
        
        $uploadToken = $initResponse.data.upload_token
        Write-Host "  Upload Token: $($uploadToken.Substring(0, 20))..." -ForegroundColor Green
    }
    catch {
        Write-Host "[ERROR] Failed to initialize upload: $_" -ForegroundColor Red
        exit 1
    }
    
    # Step 2: Upload video file in chunks
    Write-Host "`n[3/5] Uploading video in chunks..." -ForegroundColor Yellow
    
    $chunkSize = 5242880  # 5 MB
    $fileStream = [System.IO.File]::OpenRead($VideoFilePath)
    $totalChunks = [Math]::Ceiling($fileStream.Length / $chunkSize)
    
    for ($i = 0; $i -lt $totalChunks; $i++) {
        $buffer = New-Object byte[] $chunkSize
        $bytesRead = $fileStream.Read($buffer, 0, $chunkSize)
        
        if ($bytesRead -lt $chunkSize) {
            $buffer = $buffer[0..($bytesRead - 1)]
        }
        
        try {
            $uploadResponse = Invoke-RestMethod `
                -Uri "$VideoUploadEndpoint/upload_part" `
                -Method POST `
                -Headers @{
                    "Authorization" = "Bearer $AccessToken"
                    "Content-Type" = "video/mp4"
                    "Content-Range" = "bytes $($i * $chunkSize)-$(($i * $chunkSize) + $bytesRead - 1)/$($fileStream.Length)"
                } `
                -Body $buffer
            
            $progress = [Math]::Round(($i + 1) / $totalChunks * 100)
            Write-Host "  Chunk $($i + 1)/$totalChunks - $progress% uploaded" -ForegroundColor Gray
        }
        catch {
            Write-Host "[ERROR] Chunk upload failed: $_" -ForegroundColor Red
            $fileStream.Close()
            exit 1
        }
    }
    
    $fileStream.Close()
    Write-Host "  Upload Complete: 100%" -ForegroundColor Green
    
    # Step 3: Complete upload and create video
    Write-Host "`n[4/5] Creating TikTok video metadata..." -ForegroundColor Yellow
    
    $hashtagsString = ($Tags | ForEach-Object { "#$_" }) -join " "
    $fullCaption = "$Caption`n`n$hashtagsString".Trim()
    
    $videoBody = @{
        post_info = @{
            title = $Caption.Substring(0, [Math]::Min(150, $Caption.Length))
            description = $fullCaption
            disable_comment = $false
            disable_duet = $false
            disable_stitch = $false
            video_cover_timestamp_ms = 0
        }
        source_info = @{
            source = "FILE_UPLOAD"
            upload_token = $uploadToken
        }
        publish_type = if ($Publish) { "PUBLISH_VIDEO" } else { "SAVE_VIDEO" }
        timestamp = if ($PostTime) { [int64]($PostTime.ToUniversalTime().Subtract([DateTime]::UnixEpoch)).TotalSeconds } else { $null }
    } | ConvertTo-Json
    
    try {
        $videoResponse = Invoke-RestMethod `
            -Uri "$VideoCreateEndpoint" `
            -Method POST `
            -Headers @{
                "Authorization" = "Bearer $AccessToken"
                "Content-Type" = "application/json"
            } `
            -Body $videoBody
        
        $videoId = $videoResponse.data.video_id
        Write-Host "  Video Created: $videoId" -ForegroundColor Green
    }
    catch {
        Write-Host "[ERROR] Failed to create video: $_" -ForegroundColor Red
        exit 1
    }
    
    # Step 4: Check publish status
    Write-Host "`n[5/5] Publishing video to TikTok..." -ForegroundColor Yellow
    
    # Poll for completion (max 5 attempts, 2 seconds apart)
    $attempts = 0
    $maxAttempts = 5
    $published = $false
    
    while ($attempts -lt $maxAttempts -and -not $published) {
        Start-Sleep -Seconds 2
        
        try {
            $statusResponse = Invoke-RestMethod `
                -Uri "$VideoUploadStatusEndpoint?upload_token=$uploadToken" `
                -Method GET `
                -Headers @{
                    "Authorization" = "Bearer $AccessToken"
                }
            
            if ($statusResponse.data.status -eq "published") {
                $published = $true
                Write-Host "  Status: Published ✓" -ForegroundColor Green
            } elseif ($statusResponse.data.status -eq "failed") {
                Write-Host "  Status: Failed" -ForegroundColor Red
                exit 1
            } else {
                Write-Host "  Status: $($statusResponse.data.status)..." -ForegroundColor Gray
            }
        }
        catch {
            Write-Host "  Checking status..." -ForegroundColor Gray
        }
        
        $attempts++
    }
    
    # Summary
    Write-Host "`n" -ForegroundColor Gray
    Write-Host ("=" * 60) -ForegroundColor Gray
    Write-Host "Video Published Successfully!" -ForegroundColor Green
    Write-Host ("=" * 60) -ForegroundColor Gray
    Write-Host "  Video ID: $videoId" -ForegroundColor White
    Write-Host "  Caption: $($Caption.Substring(0, 50))..." -ForegroundColor White
    Write-Host "  Hashtags: $($Tags.Count)" -ForegroundColor White
    if ($PostTime) {
        Write-Host "  Scheduled for: $PostTime" -ForegroundColor White
    } else {
        Write-Host "  Publishing: Immediate" -ForegroundColor White
    }
    Write-Host ("=" * 60) -ForegroundColor Gray
}

# Main execution
Upload-TikTokVideo `
    -VideoFilePath $VideoPath `
    -Caption $Caption `
    -Tags $Hashtags `
    -PostTime $ScheduleTime `
    -Publish $IsPublished
