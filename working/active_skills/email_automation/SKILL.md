---
name: email_automation
description: "Send emails and inbox digests via PowerShell scripts using Himalaya CLI and Gmail SMTP. Automate email workflows with scheduled tasks."
metadata:
  {
    "copaw":
      {
        "emoji": "📨",
        "requires": { "bins": ["himalaya", "powershell"] },
      },
  }
---
# Email Automation

Custom email automation using Himalaya CLI and Gmail SMTP for the Geoffkats account (katogeoffreyg@gmail.com).

## Components

### Scripts Location
All scripts are in `C:\Users\User\.copaw\scripts\email\`:

1. **send-email.ps1** - Direct SMTP email sender
2. **send-inbox-digest.ps1** - Generate and send inbox digest
3. **register-daily-digest-task.ps1** - Windows Task Scheduler registration

### Credentials
- Gmail App Password stored in `C:\Users\User\geoffkats.bat`
- Retrieves via PowerShell script with env var fallback

## Usage

### Send Single Email

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\email\send-email.ps1" `
  -To "recipient@example.com" `
  -Subject "Email subject" `
  -Body "Email body content"
```

**Parameters:**
- `-To` (required): Recipient email address
- `-Subject` (required): Email subject line
- `-Body` (required): Email body content (plain text)
- `-From` (optional): Sender email (defaults to katogeoffreyg@gmail.com)

### Send Inbox Digest

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\email\send-inbox-digest.ps1" `
  -Recipient "katogeoffreyg@gmail.com" `
  -Count 5 `
  -Account "Geoffkats"
```

**Parameters:**
- `-Recipient` (required): Where to send the digest
- `-Count` (optional): Number of recent emails to include (default: 5)
- `-Account` (optional): Himalaya account name (default: "Geoffkats")

The digest includes:
- Email sender
- Subject line
- Received date/time
- Formatted as a numbered list

### Windows Task Scheduler

Daily digest task is registered as "CoPaw-Email-DailyDigest" running at 08:30 AM.

To update the schedule:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\email\register-daily-digest-task.ps1" `
  -TaskName "CoPaw-Email-DailyDigest" `
  -At "08:30" `
  -Recipient "katogeoffreyg@gmail.com" `
  -Count 8 `
  -Account "Geoffkats"
```

## Configuration

### Himalaya Account
Located at `C:\Users\User\AppData\Roaming\himalaya\config.toml`:

```toml
[accounts.Geoffkats]
email = "katogeoffreyg@gmail.com"
backend.type = "imap"
backend.host = "imap.gmail.com"
backend.port = 993
backend.encryption.type = "tls"
backend.login = "katogeoffreyg@gmail.com"
backend.auth.type = "password"
backend.auth.cmd = "C:\\Users\\User\\geoffkats.bat"

message.send.backend.type = "smtp"
message.send.backend.host = "smtp.gmail.com"
message.send.backend.port = 587
message.send.backend.encryption.type = "start-tls"
message.send.backend.login = "katogeoffreyg@gmail.com"
message.send.backend.auth.type = "password"
message.send.backend.auth.cmd = "C:\\Users\\User\\geoffkats.bat"

[accounts.Geoffkats.folder.alias]
inbox = "INBOX"
sent = "[Gmail]/Sent Mail"
drafts = "[Gmail]/Drafts"
trash = "[Gmail]/Trash"
```

## Examples for Agent Use

When the user asks to send an email:
```
Use shell tool to run:
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\email\send-email.ps1" -To "someone@example.com" -Subject "Hello" -Body "Your message here"
```

When the user asks for an inbox update:
```
Use shell tool to run:
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\User\.copaw\scripts\email\send-inbox-digest.ps1" -Recipient "katogeoffreyg@gmail.com" -Count 5
```

## Troubleshooting

- **Authentication errors**: Check that `C:\Users\User\geoffkats.bat` exists and returns the correct password
- **SMTP errors**: Verify Gmail app password is valid and SMTP port 587 is not blocked
- **Himalaya errors**: Run `himalaya account list` to verify account configuration
- **Task not running**: Check Task Scheduler with `Get-ScheduledTask -TaskName "CoPaw-Email-DailyDigest"`

## Technical Details

- **SMTP**: Uses System.Net.Mail.SmtpClient on port 587 with STARTTLS
- **IMAP**: Himalaya CLI for reading emails (port 993, TLS)
- **Authentication**: Gmail app-specific password via command execution
- **Scheduler**: Windows Task Scheduler with Interactive logon type
