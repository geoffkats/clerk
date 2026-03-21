# 🚀 CoPaw Marketing Agent - Complete Setup

**Status:** ✅ READY - Your AI Marketing Employee is Live!

CoPaw has been transformed into a full-featured AI marketing automation platform. Here's what's been built:

## 📦 What's Installed

### 1. Contact & Lead Management (`manage-contacts.ps1`)
- ✅ Contact database at `C:\Users\User\.copaw\scripts\marketing\contacts.json`
- ✅ Import from CSV
- ✅ Tagging and segmentation
- ✅ Search and export

### 2. HTML Email Templates (`manage-templates.ps1`)
- ✅ Professional responsive email templates
- ✅ Variable replacement ({{firstName}}, {{company}}, etc.)
- ✅ 2 sample templates created (welcome, newsletter)
- ✅ Templates at `C:\Users\User\.copaw\scripts\marketing\templates/`

### 3. AI Content Generation (`generate-content.ps1`)
- ✅ Email copywriting
- ✅ Subject line generation
- ✅ Ad copy creation
- ✅ Uses Ollama llama3.2

### 4. Bulk Email Campaigns (`send-bulk.ps1`)
- ✅ Send HTML emails to segments
- ✅ Automatic personalization
- ✅ Test mode
- ✅ Rate limiting

### 5. Campaign Orchestration (`manage-campaigns.ps1`)
- ✅ Drip campaigns
- ✅ Analytics tracking
- ✅ Campaign management

### 6. Enhanced Email Script
- ✅ HTML email support added to `send-email.ps1`
- ✅ Use `-IsHtml` flag for HTML content

## 🎯 Quick Start - Your First Campaign

### Step 1: Import Contacts
```powershell
cd C:\Users\User\.copaw\scripts\marketing

# Use the sample CSV or create your own
$contacts = @"
Email,FirstName,LastName,Company,Industry
john@example.com,John,Doe,Acme Corp,Technology
jane@example.com,Jane,Smith,Beta Inc,Finance
"@ | Set-Content "my-contacts.csv"

# Import
.\manage-contacts.ps1 -Action import -CsvPath "my-contacts.csv"

# Verify
.\manage-contacts.ps1 -Action list
```

### Step 2: Generate AI Email Content
```powershell
# Generate marketing email
.\generate-content.ps1 `
  -ContentType email `
  -ProductOrService "Your Product Name" `
  -TargetAudience "small business owners" `
  -Tone professional `
  -KeyBenefits "saves time, increases revenue" `
  -CallToAction "Start free trial today"

# Copy the generated content for your template
```

### Step 3: Send Test Campaign
```powershell
# Test mode first (no actual sending)
.\send-bulk.ps1 `
  -TemplateName "welcome" `
  -ToEmails @("katogeoffreyg@gmail.com") `
  -GlobalVariables @{
    companyName="CoPaw Marketing"
    firstName="Geoffrey"
    headline="Welcome to Our Platform"
    bodyText="We're excited to have you here!"
    ctaText="Get Started"
    ctaLink="https://example.com"
    senderName="CoPaw Team"
    unsubscribeLink="https://example.com/unsub"
  } `
  -TestMode

# Remove -TestMode to actually send
```

## 💼 Common Use Cases

### Use Case 1: Product Launch Email

```powershell
# 1. Generate content
.\generate-content.ps1 `
  -ContentType email `
  -ProductOrService "AI-Powered CRM" `
  -TargetAudience "sales teams" `
  -Tone excited `
  -OutputFile "launch-draft.txt"

# 2. Create template (edit the HTML file with content)
.\manage-templates.ps1 -Action create -Name "product-launch" -Subject "Introducing AI CRM"

# 3. Send to customers
.\send-bulk.ps1 `
  -TemplateName "product-launch" `
  -Tag "customers" `
  -GlobalVariables @{companyName="Your Co"; productName="AI CRM"}
```

### Use Case 2: Weekly Newsletter

```powershell
# Send to all subscribers
.\send-bulk.ps1 `
  -TemplateName "newsletter" `
  -Tag "subscribers" `
  -GlobalVariables @{
    companyName="CoPaw Insights"
    newsletterTitle="This Week in AI"
    newsletterDate=(Get-Date -Format "MMMM d, yyyy")
  }
```

### Use Case 3: Lead Nurturing Drip Campaign

```powershell
# Create campaign
.\manage-campaigns.ps1 -Action create -CampaignName "welcome-series"

# View campaigns
.\manage-campaigns.ps1 -Action list

# Check status
.\manage-campaigns.ps1 -Action status - CampaignName "welcome-series"
```

## 🤖 Using with CoPaw Agent

CoPaw now has the **marketing_agent** skill activated. You can ask:

**"Import 50 leads from my CSV file"**
```
Agent will:
1. Ask for CSV path
2. Import contacts
3. Show summary
```

**"Send a product announcement to VIP customers"**
```
Agent will:
1. Generate AI email content
2. Create/select template
3. Send to VIP-tagged contacts
4. Show delivery report
```

**"Create a 4-email onboarding sequence"**
```
Agent will:
1. Generate content for each email
2. Set up drip campaign
3. Configure delivery schedule
```

## 📊 File Structure

```
C:\Users\User\.copaw\scripts\
├── email/
│   ├── send-email.ps1 (✅ Enhanced with HTML support)
│   ├── send-inbox-digest.ps1
│   └── register-daily-digest-task.ps1
└── marketing/
    ├── contacts.json (Contact database)
    ├── campaigns.json (Campaign data)
    ├── sample-contacts.csv (Example CSV)
    ├── manage-contacts.ps1
    ├── manage-templates.ps1
    ├── generate-content.ps1
    ├── send-bulk.ps1
    ├── manage-campaigns.ps1
    └── templates/
        ├── welcome.html
        ├── welcome.json
        ├── newsletter.html
        └── newsletter.json
```

## 🎓 Template Variables

Your HTML templates support these variables:

**Contact Info:**
- `{{firstName}}`, `{{lastName}}`, `{{email}}`, `{{company}}`

**Email Content:**
- `{{companyName}}`, `{{headline}}`, `{{bodyText}}`
- `{{ctaText}}`, `{{ctaLink}}`
- `{{senderName}}`, `{{senderTitle}}`

**Links:**
- `{{unsubscribeLink}}`, `{{preferencesLink}}`

**Custom Fields:**
- Any field from your CSV (e.g., `{{industry}}`, `{{painPoint}}`)

## 🚨 Important Notes

1. **Test First**: Always use `-TestMode` before bulk sending
2. **Gmail Limits**: Free Gmail accounts have 500 emails/day limit
3. **Rate Limiting**: Default 2-second delay between emails
4. **HTML Emails**: Use `-IsHtml` flag in send-email.ps1
5. **AI Content**: Requires Ollama running (`ollama serve`)

## 🎯 Next Steps

1. **Import Your Real Contacts**
   - Create CSV with your contacts
   - Import with `manage-contacts.ps1 -Action import -CsvPath "your-file.csv"`

2. **Customize Templates**
   - Edit HTML files in `templates/` folder
   - Add your branding, colors, logo

3. **Set Up Segments**
   - Tag contacts: `manage-contacts.ps1 -Action tag -Tag "vip" -Emails @("email@example.com")`
   - Send targeted campaigns to segments

4. **Create Automated Workflows**
   - Set up drip campaigns
   - Schedule with CoPaw cron jobs

5. **Track Performance**
   - Monitor open/click rates
   - A/B test subject lines
   - Optimize campaigns

## 📞 Ask CoPaw For Help

Just ask your AI agent:
- "Show me how to send a marketing email"
- "Import contacts from my CSV"
- "Generate email content about [your product]"
- "Send newsletter to all subscribers"
- "Create a welcome email sequence"

---

**🎉 Your AI Marketing Employee is ready to work!**

Start with the Quick Start guide above, or just ask CoPaw what you want to do.
