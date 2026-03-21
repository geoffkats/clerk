# TikTok Viral Content Generator
# Uses Ollama/LLM to generate viral hooks, scripts, and captions

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("hook", "script", "caption", "hashtags", "ideas")]
    [string]$ContentType,
    
    [Parameter(Mandatory=$false)]
    [string]$Topic = "AI marketing automation",
    
    [Parameter(Mandatory=$false)]
    [string]$Niche = "B2B SaaS",
    
    [Parameter(Mandatory=$false)]
    [string]$TargetAudience = "Founders and marketers",
    
    [Parameter(Mandatory=$false)]
    [int]$NumIdeas = 5,
    
    [Parameter(Mandatory=$false)]
    [string]$OllamaHost = "http://localhost:11434"
)

$ErrorActionPreference = "Stop"

function Call-OllamAI {
    param([string]$Prompt)
    
    $requestBody = @{
        model = "llama3.2"
        prompt = $Prompt
        stream = $false
        temperature = 0.8
    } | ConvertTo-Json
    
    try {
        $response = Invoke-RestMethod `
            -Uri "$OllamaHost/api/generate" `
            -Method POST `
            -Headers @{"Content-Type" = "application/json"} `
            -Body $requestBody `
            -TimeoutSec 120
        
        return $response.response
    }
    catch {
        Write-Host "[ERROR] Failed to call Ollama AI: $_" -ForegroundColor Red
        exit 1
    }
}

function Generate-ViralHook {
    Write-Host "`n[TikTok Content] Viral Hook Generator" -ForegroundColor Cyan
    Write-Host ("=" * 70) -ForegroundColor Gray
    
    $prompt = @"
Generate 5 EXTREMELY viral TikTok hooks for this content:

Topic: $Topic
Niche: $Niche
Target Audience: $TargetAudience

Requirements:
- Hook must grab attention in 3 seconds
- Use pattern interrupts, questions, or shocking facts
- Include specific numbers/statistics when relevant
- Make viewers want to watch the full video
- Use modern language, not formal tone

Format each hook on a new line starting with a number.
"@
    
    $hooks = Call-OllamAI -Prompt $prompt
    
    Write-Host "`nGenerated Viral Hooks:" -ForegroundColor Green
    Write-Host ("=" * 70) -ForegroundColor Gray
    Write-Host $hooks
    Write-Host ("=" * 70) -ForegroundColor Gray
}

function Generate-Script {
    Write-Host "`n[TikTok Content] 30-Second Script Generator" -ForegroundColor Cyan
    Write-Host ("=" * 70) -ForegroundColor Gray
    
    $prompt = @"
Write a VIRAL 30-second TikTok video script for:

Topic: $Topic
Niche: $Niche
Target Audience: $TargetAudience

Format as:
[0-3s] HOOK: (Attention grabber)
[3-15s] PROBLEM: (Show the pain point)
[15-25s] SOLUTION: (Your offer/solution)
[25-30s] CTA: (Call to action - "link in bio", "follow", etc)

Guidelines:
- Each section should be conversational and punchy
- Use emojis in descriptions for tone
- Add notes for visual elements in [brackets]
- Make it feel natural, not scripted
- Include trending sound suggestion
- Recommend best posting times
"@
    
    $script = Call-OllamAI -Prompt $prompt
    
    Write-Host "`nGenerated 30-Second Script:" -ForegroundColor Green
    Write-Host ("=" * 70) -ForegroundColor Gray
    Write-Host $script
    Write-Host ("=" * 70) -ForegroundColor Gray
}

function Generate-Caption {
    Write-Host "`n[TikTok Content] Engaging Caption Generator" -ForegroundColor Cyan
    Write-Host ("=" * 70) -ForegroundColor Gray
    
    $prompt = @"
Write a VIRAL TikTok caption for this video:

Topic: $Topic
Niche: $Niche
Target Audience: $TargetAudience

Requirements:
- Start with a hook or question
- 2-3 sentences maximum
- Include 1-2 strategic emojis
- End with soft CTA ("tag someone who...", "follow for more", etc)
- Use language your audience speaks
- Make it shareable

Generate 3 different captions with different vibes:
1. Professional but friendly
2. Casual and funny
3. Controversial/controversial (but not offensive)
"@
    
    $captions = Call-OllamAI -Prompt $prompt
    
    Write-Host "`nGenerated Captions:" -ForegroundColor Green
    Write-Host ("=" * 70) -ForegroundColor Gray
    Write-Host $captions
    Write-Host ("=" * 70) -ForegroundColor Gray
}

function Generate-Hashtags {
    Write-Host "`n[TikTok Content] Trending Hashtags Research" -ForegroundColor Cyan
    Write-Host ("=" * 70) -ForegroundColor Gray
    
    $prompt = @"
Research the BEST TikTok hashtags for this content:

Topic: $Topic
Niche: $Niche
Target Audience: $TargetAudience

Provide hashtags organized by tier:

🔥 MEGA (500M+ views) - Use 1-2:
(Most viral hashtags)

🚀 TRENDING (100M-500M views) - Use 2-3:
(Rising hashtags in your niche)

💡 NICHE (10M-100M views) - Use 3-4:
(Specific to your industry)

🎯 MICRO (1M-10M views) - Use 2-3:
(Hyper-targeted niche tags)

Include estimated monthly search volume and reason why each hashtag works for your content.
"@
    
    $hashtags = Call-OllamAI -Prompt $prompt
    
    Write-Host "`nHashtag Research:" -ForegroundColor Green
    Write-Host ("=" * 70) -ForegroundColor Gray
    Write-Host $hashtags
    Write-Host ("=" * 70) -ForegroundColor Gray
}

function Generate-ContentIdeas {
    Write-Host "`n[TikTok Content] Viral Content Ideas Generator" -ForegroundColor Cyan
    Write-Host ("=" * 70) -ForegroundColor Gray
    
    $prompt = @"
Generate $NumIdeas viral TikTok CONTENT IDEAS for a creator in:

Niche: $Niche
Target Audience: $TargetAudience
General Topic: $Topic

For each idea, provide:
- Concept name
- Hook/Opening line
- Format (tutorial, storytime, trend-jacking, etc)
- Why it will go viral
- Recommended content length (15-60s)
- Best time to post

Make them original, actionable, and likely to get 100K+ views.
"@
    
    $ideas = Call-OllamAI -Prompt $prompt
    
    Write-Host "`nViral Content Ideas:" -ForegroundColor Green
    Write-Host ("=" * 70) -ForegroundColor Gray
    Write-Host $ideas
    Write-Host ("=" * 70) -ForegroundColor Gray
}

# Main execution
switch ($ContentType.ToLower()) {
    "hook" { Generate-ViralHook }
    "script" { Generate-Script }
    "caption" { Generate-Caption }
    "hashtags" { Generate-Hashtags }
    "ideas" { Generate-ContentIdeas }
    default {
        Write-Host "Unknown content type: $ContentType" -ForegroundColor Red
        exit 1
    }
}

Write-Host "`n✨ Content generated successfully!" -ForegroundColor Green
