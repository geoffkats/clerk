const { app, BrowserWindow, Menu, Tray, dialog, shell, ipcMain } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const store = new Store();
const isDev = process.argv.includes('--dev');
const isPackaged = app.isPackaged;

let mainWindow = null;
let tray = null;
let clerkProcess = null;
let splashWindow = null;

// App configuration
const CLERK_PORT = 8088;
const CLERK_URL = `http://127.0.0.1:${CLERK_PORT}`;

class ClerkApp {
  constructor() {
    this.setupApp();
  }

  setupApp() {
    // Handle app ready
    app.whenReady().then(() => {
      this.createSplashWindow();
      this.startClerkBackend();
      this.setupTray();
      this.setupMenu();
    });

    // Handle window closed
    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        this.cleanup();
        app.quit();
      }
    });

    // Handle app activation (macOS)
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createMainWindow();
      }
    });

    // Handle before quit
    app.on('before-quit', (event) => {
      this.cleanup();
    });
  }

  createSplashWindow() {
    splashWindow = new BrowserWindow({
      width: 400,
      height: 300,
      frame: false,
      alwaysOnTop: true,
      transparent: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    });

    splashWindow.loadFile('src/splash.html');
    splashWindow.center();
  }

  async startClerkBackend() {
    try {
      const pythonPath = this.getPythonPath();
      const clerkScript = this.getClerkScript();

      // Start Clerk backend
      clerkProcess = spawn(pythonPath, ['-m', 'copaw'], {
        cwd: this.getResourcesPath(),
        env: {
          ...process.env,
          COPAW_PORT: CLERK_PORT.toString(),
          COPAW_LOG_LEVEL: isDev ? 'DEBUG' : 'INFO',
          COPAW_ENABLED_CHANNELS: 'console'
        }
      });

      clerkProcess.stdout.on('data', (data) => {
        console.log(`Clerk: ${data}`);
      });

      clerkProcess.stderr.on('data', (data) => {
        console.error(`Clerk Error: ${data}`);
      });

      clerkProcess.on('close', (code) => {
        console.log(`Clerk process exited with code ${code}`);
      });

      // Wait for Clerk to start
      await this.waitForClerkReady();
      
      // Close splash and create main window
      if (splashWindow) {
        splashWindow.close();
        splashWindow = null;
      }
      
      this.createMainWindow();

    } catch (error) {
      console.error('Failed to start Clerk:', error);
      this.showError('Failed to start Clerk backend', error.message);
    }
  }

  async waitForClerkReady(maxWait = 30000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWait) {
      try {
        const fetch = require('node-fetch').default;
        const response = await fetch(`${CLERK_URL}/api/version`);
        if (response.ok) {
          return true;
        }
      } catch (error) {
        // Still starting up
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    throw new Error('Clerk backend failed to start within timeout');
  }

  createMainWindow() {
    mainWindow = new BrowserWindow({
      width: 1200,
      height: 800,
      minWidth: 800,
      minHeight: 600,
      icon: this.getIconPath(),
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        webSecurity: !isDev
      },
      titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default'
    });

    // Load Clerk web interface
    mainWindow.loadURL(CLERK_URL);

    // Handle external links
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      shell.openExternal(url);
      return { action: 'deny' };
    });

    // Development tools
    if (isDev) {
      mainWindow.webContents.openDevTools();
    }

    // Handle window closed
    mainWindow.on('closed', () => {
      mainWindow = null;
    });
  }

  setupTray() {
    const iconPath = this.getTrayIconPath();
    tray = new Tray(iconPath);
    
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Show Clerk',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          } else {
            this.createMainWindow();
          }
        }
      },
      {
        label: 'Open in Browser',
        click: () => {
          shell.openExternal(CLERK_URL);
        }
      },
      { type: 'separator' },
      {
        label: 'Check for Updates',
        click: () => {
          // TODO: Implement auto-updater
          dialog.showMessageBox(null, {
            type: 'info',
            title: 'Updates',
            message: 'Auto-updater coming soon!'
          });
        }
      },
      { type: 'separator' },
      {
        label: 'Quit Clerk',
        click: () => {
          this.cleanup();
          app.quit();
        }
      }
    ]);

    tray.setToolTip('Clerk V.5 - AI Agent Platform');
    tray.setContextMenu(contextMenu);
    
    // Double-click to show/hide
    tray.on('double-click', () => {
      if (mainWindow) {
        mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
      } else {
        this.createMainWindow();
      }
    });
  }

  setupMenu() {
    const template = [
      {
        label: 'File',
        submenu: [
          {
            label: 'New Agent',
            accelerator: 'Ctrl+N',
            click: () => {
              // Focus on agents page
              if (mainWindow) {
                mainWindow.webContents.executeJavaScript(`
                  window.location.hash = '#/agents/new';
                `);
              }
            }
          },
          { type: 'separator' },
          {
            label: 'Settings',
            accelerator: 'Ctrl+,',
            click: () => {
              if (mainWindow) {
                mainWindow.webContents.executeJavaScript(`
                  window.location.hash = '#/settings';
                `);
              }
            }
          },
          { type: 'separator' },
          {
            label: 'Quit',
            accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
            click: () => {
              this.cleanup();
              app.quit();
            }
          }
        ]
      },
      {
        label: 'Edit',
        submenu: [
          { label: 'Undo', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
          { label: 'Redo', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
          { type: 'separator' },
          { label: 'Cut', accelerator: 'CmdOrCtrl+X', role: 'cut' },
          { label: 'Copy', accelerator: 'CmdOrCtrl+C', role: 'copy' },
          { label: 'Paste', accelerator: 'CmdOrCtrl+V', role: 'paste' }
        ]
      },
      {
        label: 'View',
        submenu: [
          { label: 'Reload', accelerator: 'CmdOrCtrl+R', role: 'reload' },
          { label: 'Force Reload', accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },
          { label: 'Toggle Developer Tools', accelerator: 'F12', role: 'toggleDevTools' },
          { type: 'separator' },
          { label: 'Actual Size', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
          { label: 'Zoom In', accelerator: 'CmdOrCtrl+Plus', role: 'zoomIn' },
          { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
          { type: 'separator' },
          { label: 'Toggle Fullscreen', accelerator: 'F11', role: 'togglefullscreen' }
        ]
      },
      {
        label: 'Help',
        submenu: [
          {
            label: 'User Guide',
            click: () => {
              shell.openExternal('https://github.com/your-repo/clerk/blob/main/USER_GUIDE.md');
            }
          },
          {
            label: 'Report Issue',
            click: () => {
              shell.openExternal('https://github.com/your-repo/clerk/issues');
            }
          },
          { type: 'separator' },
          {
            label: 'About Clerk',
            click: () => {
              dialog.showMessageBox(mainWindow, {
                type: 'info',
                title: 'About Clerk V.5',
                message: 'Clerk V.5',
                detail: 'AI Agent Platform with Ollama & Google Workspace\\n\\nVersion: 1.0.0\\nElectron: ' + process.versions.electron
              });
            }
          }
        ]
      }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
  }

  getPythonPath() {
    if (isPackaged) {
      return path.join(process.resourcesPath, 'python', 'python.exe');
    } else {
      return 'python'; // Development mode
    }
  }

  getClerkScript() {
    if (isPackaged) {
      return path.join(process.resourcesPath, 'python', 'copaw');
    } else {
      return path.join(__dirname, '..', 'src', 'copaw');
    }
  }

  getResourcesPath() {
    if (isPackaged) {
      return process.resourcesPath;
    } else {
      return path.join(__dirname, '..');
    }
  }

  getIconPath() {
    return path.join(__dirname, '..', 'assets', 'clerk-icon.png');
  }

  getTrayIconPath() {
    const iconName = process.platform === 'win32' ? 'tray-icon.ico' : 'tray-icon.png';
    return path.join(__dirname, '..', 'assets', iconName);
  }

  showError(title, message) {
    dialog.showErrorBox(title, message);
  }

  cleanup() {
    if (clerkProcess) {
      clerkProcess.kill();
      clerkProcess = null;
    }
  }
}

// Start the app
new ClerkApp();