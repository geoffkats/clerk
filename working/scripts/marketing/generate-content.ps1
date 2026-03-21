# AI Marketing Content Generator
# Generate marketing email content, subject lines, ad copy using CoPaw's LLM

param(
    [Parameter(Mandatory=$false)]
    [ValidateSet('email', 'subject', 'ad-copy', 'social-post', 'landing-page')]
    [string]$ContentType = 'email',
    
    [Parameter(Mandatory=$true)]
    [string]$ProductOrService,
    
    [Parameter(Mandatory=$false)]
    [string]$TargetAudience = "general audience",
    
    [Parameter(Mandatory=$false)]
    [ValidateSet('professional', 'casual', 'excited', 'urgent', 'friendly')]
    [string]$Tone = 'professional',
    
    [Parameter(Mandatory=$false)]
    [string]$KeyBenefits,
    
    [Parameter(Mandatory=$false)]
    [string]$CallToAction,
    
    [Parameter(Mandatory=$false)]
    [int]$Variants = 1,
    
    [Parameter(Mandatory=$false)]
    [string]$OutputFile
)

$ErrorActionPreference = "Stop"

function Generate-EmailContent {
    param(
        [string]$Product,
        [string]$Audience,
        [string]$Tone,
        [string]$Benefits,
        [string]$CTA
    )
    
    $prompt = @"
You are a professional marketing copywriter. Generate a compelling marketing email for:

Product/Service: $Product
Target Audience: $Audience
Tone: $Tone
Key Benefits: $Benefits
Call to Action: $CTA

Write a complete email with:
1. An attention-grabbing subject line
2. A personalized opening
3. Clear value proposition
4. 2-3 benefit-driven paragraphs
5. A strong call-to-action
6. Professional closing

Format the output as:
SUBJECT: [subject line]
---
[email body]

Make it persuasive, authentic, and conversion-focused. Use psychological triggers like scarcity, social proof, or urgency when appropriate.
"@
    
    Write-Host "`n🤖 Generating AI content..." -ForegroundColor Cyan
    Write-Host "Using local LLM via Ollama (llama3.2)..." -ForegroundColor Gray
    
    try {
        # Call Ollama API directly
        $body = @{
            model = "llama3.2"
            prompt = $prompt
            stream = $false
        } | ConvertTo-Json
        
        $response = Invoke-RestMethod -Uri "http://localhost:11434/api/generate" -Method Post -Body $body -ContentType "application/json"
        
        return $response.response
    }
    catch {
        Write-Host "✗ Failed to generate content with AI: $_" -ForegroundColor Red
        Write-Host "Falling back to template-based generation..." -ForegroundColor Yellow
        
        return Generate-TemplateEmail -Product $Product -Audience $Audience -CTA $CTA
    }
}

function Generate-TemplateEmail {
    param(
        [string]$Product,
        [string]$Audience,
        [string]$CTA
    )
    
    $subjects = @(
        "Exclusive Offer: Discover $Product Today",
        "Transform Your Experience with $Product",
        "Limited Time: Get Started with $Product",
        "$Product is Here - Don't Miss Out",
        "Why $audience Love $Product"
    )
    
    $body = @"
Hi {{firstName}},

I'm excited to introduce you to $Product - a game-changing solution designed specifically for $Audience.

Here's what makes $Product special:

✓ Saves you time and increases productivity
✓ Easy to use, powerful results
✓ Trusted by thousands of satisfied customers

We've helped companies just like yours achieve remarkable results, and we're confident $Product can do the same for you.

$CTA

Best regards,
{{senderName}}
"@
    
    $randomSubject = $subjects | Get-Random
    
    return @"
SUBJECT: $randomSubject
---
$body
"@
}

function Generate-SubjectLines {
    param(
        [string]$Product,
        [int]$Count
    )
    
    $prompt = @"
Generate $Count compelling email subject lines for: $Product

Requirements:
- Under 60 characters each
- Use power words and emotional triggers
- Create curiosity or urgency
- Test different approaches (question, benefit, urgency, curiosity)

Output format:
1. [subject line 1]
2. [subject line 2]
...
"@
    
    try {
        $body = @{
            model = "llama3.2"
            prompt = $prompt
            stream = $false
        } | ConvertTo-Json
        
        $response = Invoke-RestMethod -Uri "http://localhost:11434/api/generate" -Method Post -Body $body -ContentType "application/json"
        return $response.response
    }
    catch {
        # Fallback templates
        $templates = @(
            "🎯 $Product: Your Solution for {{benefit}}",
            "Exclusive: $Product Now Available",
            "Why {{audience}} Choose $Product",
            "Transform {{problem}} with $Product",
            "Limited Time: Get $Product Today"
        )
        
        for ($i = 1; $i -le $Count; $i++) {
            Write-Host "$i. $($templates | Get-Random)"
        }
    }
}

function Generate-AdCopy {
    param(
        [string]$Product,
        [string]$Audience
    )
    
    $prompt = @"
Write 3 versions of ad copy for: $Product
Target audience: $Audience
Platform: Facebook/LinkedIn Ads

Each version should include:
- Headline (5-10 words)
- Body text (50-100 words)
- Call-to-action

Make each version test a different approach (benefit-focused, problem-solving, social proof).
"@
    
    try {
        $body = @{
            model = "llama3.2"
            prompt = $prompt
            stream = $false
        } | ConvertTo-Json
        
        $response = Invoke-RestMethod -Uri "http://localhost:11434/api/generate" -Method Post -Body $body -ContentType "application/json"
        return $response.response
    }
    catch {
        return "Ad copy generation failed. Ollama may not be running."
    }
}

# Main execution
Write-Host "`n✨ AI Marketing Content Generator" -ForegroundColor Cyan
Write-Host ("=" * 60) -ForegroundColor Gray

$content = ""

switch ($ContentType) {
    'email' {
        for ($i = 1; $i -le $Variants; $i++) {
            if ($Variants -gt 1) {
                Write-Host "`n📧 Variant $i of $Variants" -ForegroundColor Yellow
            }
            $content = Generate-EmailContent -Product $ProductOrService -Audience $TargetAudience -Tone $Tone -Benefits $KeyBenefits -CTA $CallToAction
            Write-Host "`n$content" -ForegroundColor White
            Write-Host "`n" + ("=" * 60) -ForegroundColor Gray
        }
    }
    'subject' {
        Write-Host "`n📝 Generating $Variants subject line variants..." -ForegroundColor Yellow
        $content = Generate-SubjectLines -Product $ProductOrService -Count $Variants
        Write-Host "`n$content" -ForegroundColor White
    }
    'ad-copy' {
        Write-Host "`n📱 Generating ad copy..." -ForegroundColor Yellow
        $content = Generate-AdCopy -Product $ProductOrService -Audience $TargetAudience
        Write-Host "`n$content" -ForegroundColor White
    }
}

if ($OutputFile) {
    $content | Set-Content $OutputFile -Encoding UTF8
    Write-Host "`n✓ Content saved to: $OutputFile" -ForegroundColor Green
}

Write-Host "`n✓ Generation complete!" -ForegroundColor Green
