# Clerk V.5 - Simple Installation Guide

**Clerk is an AI agent platform that works on your computer - no cloud required!**

## 🚀 What You Get

- **AI Chat Interface** - Talk to AI models running on your computer
- **Google Workspace Integration** - Automate Gmail, Calendar, Drive, Docs
- **Browser Automation** - Control websites and fill forms automatically
- **No Subscription** - Everything runs locally on your machine

## 📋 Quick Install (5 minutes)

### Step 1: Download the Installer
- Download `install-clerk.ps1` to your Downloads folder
- Right-click the file → **Run with PowerShell**

### Step 2: Install Ollama (AI Models)
- Download Ollama from: **https://ollama.com/download**
- Install it (it's like having ChatGPT on your computer)
- Open Command Prompt and run: `ollama pull llama3.2`

### Step 3: Start Clerk
- Double-click **"Start Clerk"** on your desktop
- Your browser will open to: **http://127.0.0.1:8088**
- That's it! 🎉

## 💻 Using Clerk

### Chat with AI
1. Go to **http://127.0.0.1:8088**
2. Type your questions in the chat
3. AI responds using models on your computer

### Automate Google Workspace
1. Click **"Agents"** in Clerk
2. Connect your Google account (one-time setup)
3. Create automations like:
   - "Read my latest emails and summarize them"
   - "Create a calendar event for tomorrow's meeting"
   - "Upload this file to Google Drive"

### Browser Automation
- Automate repetitive website tasks
- Fill forms automatically
- Take screenshots of web pages

## 🔧 Troubleshooting

### Clerk Won't Start
- **Check Ollama**: Make sure Ollama is installed and running
- **Check Docker**: The installer handles this automatically
- **Restart Computer**: Sometimes needed after first install

### Can't Access Web Interface
- Try: **http://127.0.0.1:8088** (not localhost)
- Wait 30 seconds after starting Clerk
- Check Windows Firewall isn't blocking it

### Google Workspace Not Working
- You need to connect your Google account first
- Follow the setup wizard in Clerk
- Grant necessary permissions when prompted

## 📞 Getting Help

### Built-in Help
- Clerk has built-in tutorials and help guides
- Check the **"Help"** section in the web interface

### Common Questions
- **Is my data safe?** Yes, everything runs on your computer
- **Do I need internet?** Only for Google services and downloading AI models
- **Can I use different AI models?** Yes, install them via Ollama
- **How much does it cost?** Free! No subscriptions needed

## 🔄 Updates

Clerk updates automatically, but you can:
- Run the installer again to get the latest version
- Check for updates in the Clerk web interface

## 🚫 Uninstalling

To remove Clerk:
1. Run **"stop-clerk.bat"** in the Clerk folder
2. Delete the Clerk folder from your computer
3. Remove the desktop shortcut
4. Uninstall Docker Desktop if you don't need it

---

**🎉 Welcome to Clerk V.5!** 
*Your personal AI assistant that respects your privacy and works entirely on your computer.*