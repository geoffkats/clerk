---
name: marketing_agent
description: >
  AI-powered marketing automation: manage contacts, create campaigns, send personalized emails,
  generate AI content, track analytics. Full-featured marketing employee. Use when asked to
  "send marketing emails", "create email campaign", "manage contacts", "import contacts from CSV",
  "generate email content with AI", "send bulk emails", "personalize email templates",
  "create welcome sequence", "add marketing contacts", "send newsletter", "schedule email campaign",
  "track email analytics", "segment contacts by tags", or "build email automation".
metadata:
  {
    "copaw":
      {
        "emoji": "🚀",
        "requires": { "bins": ["himalaya", "powershell"] },
      },
  }
---
# AI Marketing Agent

Transform CoPaw into your AI marketing employee with comprehensive automation capabilities including contact management, campaign orchestration, AI content generation, and analytics.

## 🎯 Core Capabilities

### 1. Contact & Lead Management
Manage your contact database with segmentation and tagging:

**Add individual contact:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-contacts.ps1" `
  -Action add `
  -Email "customer@example.com" `
  -FirstName "John" `
  -LastName "Doe" `
  -Company "Acme Corp"
```

**Import contacts from CSV:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-contacts.ps1" `
  -Action import `
  -CsvPath "C:\path\to\contacts.csv"
```

**CSV Format:**
```csv
Email,FirstName,LastName,Company,Industry,Position
john@example.com,John,Doe,Acme Corp,Technology,CEO
jane@example.com,Jane,Smith,Beta Inc,Finance,CFO
```

**Tag contacts for segmentation:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-contacts.ps1" `
  -Action tag `
  -Tag "vip-customers" `
  -Emails @("john@example.com", "jane@example.com")
```

**List all contacts:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-contacts.ps1" `
  -Action list
```

**Search contacts:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-contacts.ps1" `
  -Action search `
  -Query "Acme"
```

### 2. HTML Email Templates
Create professional HTML email templates with variables:

**Create new template (uses default professional design):**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-templates.ps1" `
  -Action create `
  -Name "product-launch" `
  -Subject "Introducing {{productName}} - Transform Your {{industry}}"
```

**List all templates:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-templates.ps1" `
  -Action list
```

**Preview template in browser:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-templates.ps1" `
  -Action preview `
  -Name "product-launch"
```

**Template Variables Available:**
- `{{firstName}}`, `{{lastName}}`, `{{email}}`, `{{company}}`
- `{{companyName}}`, `{{productName}}`, `{{headline}}`
- `{{bodyText}}`, `{{ctaText}}`, `{{ctaLink}}`
- `{{senderName}}`, `{{senderTitle}}`
- Any custom field from contact database

### 3. AI Content Generation
Generate marketing copy using AI (Ollama llama3.2):

**Generate email content:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\generate-content.ps1" `
  -ContentType email `
  -ProductOrService "CRM Software" `
  -TargetAudience "small business owners" `
  -Tone professional `
  -KeyBenefits "saves time, increases sales, easy to use" `
  -CallToAction "Start free 14-day trial" `
  -Variants 1
```

**Generate A/B test subject lines:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\generate-content.ps1" `
  -ContentType subject `
  -ProductOrService "Marketing Automation Platform" `
  -Variants 5
```

**Generate ad copy:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\generate-content.ps1" `
  -ContentType ad-copy `
  -ProductOrService "Project Management Tool" `
  -TargetAudience "remote teams"
```

**Content Types:** `email`, `subject`, `ad-copy`, `social-post`, `landing-page`  
**Tones:** `professional`, `casual`, `excited`, `urgent`, `friendly`

### 4. Bulk Email Campaigns
Send personalized HTML emails to segments:

**Test mode (preview without sending):**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\send-bulk.ps1" `
  -TemplateName "product-launch" `
  -Tag "vip-customers" `
  -GlobalVariables @{
    companyName="CoPaw Marketing"
    productName="AI Agent Pro"
    ctaLink="https://copaw.com/signup"
    ctaText="Get Started Now"
  } `
  -TestMode
```

**Send to tagged segment:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\send-bulk.ps1" `
  -TemplateName "newsletter" `
  -Tag "subscribers" `
  -GlobalVariables @{
    newsletterTitle="March 2026 Updates"
    newsletterDate="March 2, 2026"
  }
```

**Send to specific emails:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\send-bulk.ps1" `
  -TemplateName "welcome" `
  -ToEmails @("user1@example.com", "user2@example.com") `
  -GlobalVariables @{companyName="YourCo"}
```

**Features:**
- Automatic personalization ({{firstName}}, {{company}}, etc.)
- Rate limiting (default 2 sec delay between emails)
- Delivery confirmation
- HTML rendering with fallback
- Test mode for preview

### 5. Campaign Orchestration
Create drip campaigns and automated workflows:

**Create drip campaign:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-campaigns.ps1" `
  -Action create `
  -CampaignName "welcome-series" `
  -CampaignType drip
```

**List all campaigns:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-campaigns.ps1" `
  -Action list
```

**Campaign status:**
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-campaigns.ps1" `
  -Action status `
  -CampaignName "welcome-series"
```

**Drip Campaign Structure:**
- Day 0: Welcome email
- Day 3: Onboarding email #1
- Day 7: Onboarding email #2
- Day 14: Case study / social proof

### 6. Analytics & Reporting
Track campaign performance:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-campaigns.ps1" `
  -Action analytics
```

**Metrics tracked:**
- Emails sent
- Open rates
- Click-through rates
- Unsubscribe rates
- ROI and conversion tracking

## 🚀 Quick Start Workflows

### Workflow 1: Launch Product to Existing Customers

```powershell
# 1. Generate AI email content
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\generate-content.ps1" `
  -ContentType email `
  -ProductOrService "New AI Feature" `
  -TargetAudience "existing customers" `
  -Tone excited `
  -OutputFile "product-launch-draft.txt"

# 2. Create HTML template with the content
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-templates.ps1" `
  -Action create `
  -Name "ai-feature-launch" `
  -Subject "🚀 New AI Feature: {{featureName}} is Live!"

# 3. Test with small group
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\send-bulk.ps1" `
  -TemplateName "ai-feature-launch" `
  -Tag "beta-testers" `
  -TestMode

# 4. Send to all customers
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\send-bulk.ps1" `
  -TemplateName "ai-feature-launch" `
  -Tag "customers" `
  -GlobalVariables @{featureName="Smart Insights"}
```

### Workflow 2: Import Leads from Event

```powershell
# 1. Import CSV from event
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-contacts.ps1" `
  -Action import `
  -CsvPath "C:\Downloads\conference-leads.csv"

# 2. Tag them
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\manage-contacts.ps1" `
  -Action tag `
  -Tag "conference-2026" `
  -Emails @(Get-Content "C:\Downloads\conference-leads.csv" | ConvertFrom-Csv | Select-Object -ExpandProperty Email)

# 3. Send follow-up
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\send-bulk.ps1" `
  -TemplateName "event-followup" `
  -Tag "conference-2026"
```

### Workflow 3: Weekly Newsletter

```powershell
# 1. Generate newsletter content with AI
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\generate-content.ps1" `
  -ContentType email `
  -ProductOrService "Industry Insights Newsletter" `
  -Variants 1

# 2. Send to subscribers
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\marketing\send-bulk.ps1" `
  -TemplateName "newsletter" `
  -Tag "subscribers" `
  -GlobalVariables @{
    newsletterTitle="This Week in Tech"
    newsletterDate=(Get-Date -Format "MMMM d, yyyy")
  }
```

## 🎯 Agent Integration

When user asks CoPaw to perform marketing tasks:

**"Send a marketing email about our new product to VIP customers"**
```
1. Use generate-content.ps1 to create email copy
2. Use manage-templates.ps1 to create template
3. Use send-bulk.ps1 with -Tag "vip-customers"
```

**"Import 50 leads from the trade show"**
```
1. Ask user for CSV file path
2. Use manage-contacts.ps1 -Action import
3. Tag them with event name
4. Send welcome email
```

**"Create a 4-email onboarding sequence"**
```
1. Use generate-content.ps1 for each email
2. Create templates for each
3. Use manage-campaigns.ps1 to orchestrate
```

## 📊 File Locations

- **Contacts Database:** `C:\Users\User\.copaw\scripts\marketing\contacts.json`
- **Campaigns Data:** `C:\Users\User\.copaw\scripts\marketing\campaigns.json`
- **Templates:** `C:\Users\User\.copaw\scripts\marketing\templates\`
- **Scripts:** `C:\Users\User\.copaw\scripts\marketing\`

## 🔧 Advanced Features

### Custom Template Variables
Templates support any field from contact database:
```html
Hello {{firstName}},

As a {{position}} at {{company}} in the {{industry}} industry,
you'll love how {{productName}} solves {{painPoint}}.
```

### Mail Merge from CSV
Import with custom fields for personalization:
```csv
Email,FirstName,Company,PainPoint,Industry
user@example.com,John,Acme,manual reporting,SaaS
```

### Rate Limiting
Adjust send delay to avoid spam filters:
```powershell
-DelaySeconds 5  # Wait 5 seconds between emails
```

### A/B Testing
Generate multiple subject lines and track performance:
```powershell
# Generate variants
-ContentType subject -Variants 3

# Send to different segments
-Tag "test-group-a"  # Gets subject variant A
-Tag "test-group-b"  # Gets subject variant B
```

## 🚨 Best Practices

1. **Always test first:** Use `-TestMode` before bulk sending
2. **Segment your audience:** Use tags for targeted campaigns
3. **Personalize:** Include {{firstName}} and relevant fields
4. **Monitor deliverability:** Start with small batches
5. **Follow CAN-SPAM:** Include unsubscribe links
6. **Track metrics:** Review analytics after campaigns
7. **A/B test:** Try different subject lines and content
8. **Clean your list:** Remove bounces and unsubscribes

## 📈 Success Metrics

Track these KPIs for your campaigns:
- **Open Rate:** Target 20-30% for cold emails, 30-50% for warm
- **Click Rate:** Target 2-5% minimum
- **Conversion Rate:** Varies by industry (1-5% typical)
- **Unsubscribe Rate:** Keep below 0.5%

## 🛠 Troubleshooting

**AI content generation failing:**
- Ensure Ollama is running: `ollama serve`
- Check model is pulled: `ollama pull llama3.2`

**HTML emails not rendering:**
- Verify `-IsHtml` flag is used in send-email.ps1
- Test template in browser first

**Rate limiting errors:**
- Increase `-DelaySeconds` parameter
- Reduce batch size
- Check Gmail sending limits (500/day for free accounts)

**Contacts not importing:**
- Verify CSV has required columns (Email, FirstName, LastName)
- Check file encoding (UTF-8 recommended)

## 🎓 Examples for Agent

When processing user requests, use this pattern:

**User: "Send our monthly newsletter"**
```
Agent: I'll send the newsletter. Here's my plan:
1. Generate fresh newsletter content with AI
2. Use the newsletter template
3. Send to all subscribers

Executing...
[Run generate-content.ps1]
[Run send-bulk.ps1 with -Tag "subscribers"]
Done! Sent to 247 subscribers.
```

**User: "Add these 10 leads and send them a welcome email"**
```
Agent: I'll import the leads and send welcome emails:
1. Import contacts from your CSV
2. Tag them as "new-leads-march-2026"
3. Send personalized welcome email

[Run manage-contacts.ps1 -Action import]
[Run send-bulk.ps1 with welcome template]
Complete! 10 leads added and welcomed.
```
