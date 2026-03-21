# Clerk Desktop App - Electron Wrapper

## Concept
Package Clerk as a native desktop app using Electron:
- Single .exe file for Windows, .app for Mac, .deb for Linux
- No Docker visible to users
- Built-in Ollama management
- Native OS integration (system tray, notifications)

## Implementation Plan

### Structure
```
clerk-desktop/
├── main.js              # Electron main process
├── renderer/          
│   ├── index.html       # UI that embeds Clerk web interface
│   └── app.js           # Renderer process
├── docker/              # Bundled Docker setup
├── ollama/              # Bundled Ollama binaries
└── package.json         # Electron config
```

### Features
- **Auto-setup**: First run automatically sets up Docker + Ollama
- **System Tray**: Always accessible from taskbar
- **Native Menus**: Standard File/Edit/Help menus
- **Auto-Updates**: Built-in update mechanism
- **Offline First**: Works without internet (except Google services)

### User Experience
1. Download `ClerkSetup.exe` (single file ~500MB)
2. Install like any Windows app
3. Launch from Start Menu
4. Everything works out of the box

### Build Commands
```bash
# Package for Windows
npm run build:win

# Package for Mac  
npm run build:mac

# Package for Linux
npm run build:linux
```

### Distribution
- GitHub Releases for direct download
- Windows Store / Mac App Store for discoverability
- Auto-updater keeps users current
```