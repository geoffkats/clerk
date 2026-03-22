# Clerk Desktop App (Electron)

Transform Clerk into a standalone desktop application that users can install like any other software - no Docker knowledge required!

## ✨ Benefits

**For Users:**
- 📥 Single installer file (like Discord, Slack, etc.)
- 🚀 Double-click to install and run
- 🔄 Auto-updates (release channel enabled)
- 📱 System tray integration  
- ⚡ No Docker, Python, or technical knowledge needed
- 🔒 Everything runs locally and privately

**For You:**
- 📦 Professional software distribution
- 🛠️ Built-in update mechanism
- 🎯 Wider user adoption (non-technical users)
- 💻 Native OS integration
- 🔧 Easier support (consistent environment)

## 🚀 Quick Start

Comprehensive documentation: `docs/CLERK_DESKTOP_RUNBOOK.md` and `docs/DESKTOP_DISTRIBUTION_GUIDE.md`.

### Development (Test Locally)
```powershell
# Fast inner-loop development (backend + Vite HMR + Electron)
cd electron
.\dev-start.ps1
```

### Build for Distribution  
```powershell
# Build Windows installer
cd electron
.\build-desktop.ps1 -Platform win32

# Build for Mac (on macOS)
.\build-desktop.ps1 -Platform darwin

# Build for Linux
.\build-desktop.ps1 -Platform linux
```

## 📦 What Gets Built

### Windows
- `ClerkSetup.exe` - NSIS installer (~200MB)
- Creates Start Menu shortcut
- Desktop shortcut
- Add/Remove Programs entry
- Auto-updater ready

### Mac  
- `Clerk.dmg` - Standard Mac disk image
- Drag-to-Applications installation
- Notarized for security
- App Store ready

### Linux
- `Clerk.AppImage` - Portable executable
- `clerk.deb` - Debian/Ubuntu package
- `clerk.rpm` - RHEL/Fedora package

## 🏗️ Architecture

```
Clerk Desktop App
├── Electron Frontend (Node.js)
│   ├── Main Process (window management, system tray)
│   └── Renderer Process (web interface)
└── Python Backend (bundled with PyInstaller)
    ├── Clerk Core (FastAPI server)
    ├── Ollama Integration
    └── Google Workspace MCP
```

## 🔧 Build Requirements

- **Node.js** (v18+) and npm
- **Python** (3.11+) with pip
- **PyInstaller** (`pip install pyinstaller`)
- Platform-specific tools:
  - Windows: Visual Studio Build Tools
  - Mac: Xcode Command Line Tools
  - Linux: build-essential

## 📋 First Build Steps

1. **Setup Environment**
   ```powershell
   # Install Node dependencies
   cd electron
   npm install
   
   # Install Python packaging tool
   pip install pyinstaller
   ```

2. **Test Development Mode**
   ```powershell
   .\dev-start.ps1
   # Should open Clerk in Electron window
   ```

3. **Build Installer**
   ```powershell
   .\build-desktop.ps1 -Platform win32
   # Creates installer in electron/dist/
   ```

4. **Test the Installer**  
   - Install the built executable on a clean machine
   - Verify all features work without development tools

## 🚚 Distribution Options

### GitHub Releases
```yaml
# Auto-build on tag push
# Upload installers to GitHub Releases
# Users download directly
```

### Microsoft Store (Windows)
```powershell  
# Package for Windows Store
# Easier discovery and updates
# Trusted installation source
```

### Mac App Store
```bash
# Package for Mac App Store  
# Automatic updates
# Trusted by macOS users
```

### Auto-Updates
- Implemented with `electron-updater` + `electron-builder`
- Uses a generic update feed with release channels (default `latest`)
- Users can manually trigger checks from tray menu: **Check for Updates**
- Update checks also run automatically after startup

## 👤 End-User Installation (Windows)

1. Download `Clerk V.5-Setup-<version>.exe` from the release page.
2. Run the installer and allow Windows SmartScreen if prompted.
3. Choose installation folder and finish setup.
4. Launch **Clerk V.5** from Start Menu or desktop shortcut.
5. Wait for splash screen to complete backend startup.
6. Use tray icon for quick actions: Show Clerk, Open in Browser, Check for Updates, Quit.

## 🔄 Release Channel Setup

Use environment variables when building or launching release artifacts:

```powershell
$env:CLERK_UPDATE_PROVIDER = "github"
$env:CLERK_UPDATE_GITHUB_OWNER = "geoffkats"
$env:CLERK_UPDATE_GITHUB_REPO = "My_employee"
$env:CLERK_UPDATE_GITHUB_PRIVATE = "0"
$env:CLERK_UPDATE_CHANNEL = "latest"  # options: latest, beta, alpha
```

Publish a channel build:

```powershell
cd electron
npm run build:win:publish
```

GitHub release mapping:

```text
latest -> stable GitHub Release
beta/alpha -> GitHub Pre-release
```

## 🎯 User Experience

1. **Installation**
   - User downloads `ClerkSetup.exe` (200MB)
   - Runs installer (next, next, finish)
   - Desktop shortcut created

2. **First Launch**
   - Splash screen while backend starts
   - Auto-opens to Clerk web interface  
   - System tray icon appears

3. **Daily Usage**
   - Launch from Start Menu or desktop
   - Minimizes to system tray when closed
   - Right-click tray → Show/Hide Clerk  
   - Everything "just works"

## 🔍 Comparison: Docker vs Electron

| Feature | Docker Approach | Electron Approach |
|---------|----------------|------------------|
| User Setup | Install Docker + run commands | Download installer, double-click |
| File Size | ~2GB (with images) | ~200MB (single executable) |
| Updates | Manual pull/restart | Automatic in background |
| Technical Skill | Medium (Docker knowledge) | None (regular software) |
| Distribution | Registry + scripts | App stores + direct download |
| Support Complexity | High (Docker issues) | Low (standard app issues) |

## 🚀 Next Steps

1. **Test the setup**: Run `dev-start.ps1` to try it locally
2. **Build installer**: Run `build-desktop.ps1` to create distributable
3. **Test on clean machine**: Install and verify everything works
4. **Setup auto-updates**: Implement electron-updater
5. **Create release workflow**: Automate builds on GitHub Actions

**Result: Clerk becomes as easy to install as Discord, Slack, or any other desktop app!** 🎉