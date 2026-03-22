const { app, BrowserWindow, Menu, Tray, dialog, shell, ipcMain } = require('electron');
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const Store = require('electron-store');
const { autoUpdater } = require('electron-updater');

const store = new Store();
const isDev = process.argv.includes('--dev');
const isPackaged = app.isPackaged;
const rootDir = path.resolve(__dirname, '..', '..');
const APP_NAME = 'Clerk V.5';
const APP_SUBTITLE = 'AI Agent Platform';

let mainWindow = null;
let tray = null;
let clerkProcess = null;
let splashWindow = null;

// App configuration
const CLERK_PORT = 8088;
const CLERK_URL = `http://127.0.0.1:${CLERK_PORT}`;
const CLERK_UI_URL = process.env.CLERK_UI_URL || "";

class ClerkApp {
  constructor() {
    this.backendStderrTail = '';
    this.startupMarkers = { appReadyAt: 0, backendSpawnedAt: 0, backendReadyAt: 0, windowShownAt: 0 };
    this.performanceInterval = null;
    this.autoUpdatesEnabled = false;
    this.updateProvider = process.env.CLERK_UPDATE_PROVIDER || 'github';
    this.updateGitHubOwner = process.env.CLERK_UPDATE_GITHUB_OWNER || 'geoffkats';
    this.updateGitHubRepo = process.env.CLERK_UPDATE_GITHUB_REPO || 'My_employee';
    this.updatePrivateRepo = process.env.CLERK_UPDATE_GITHUB_PRIVATE === '1';
    this.updateChannel = process.env.CLERK_UPDATE_CHANNEL || store.get('update.channel', 'latest');
    this.setupApp();
  }

  setupApp() {
    // Handle app ready
    app.whenReady().then(async () => {
      this.startupMarkers.appReadyAt = Date.now();
      app.setName(APP_NAME);
      this.createSplashWindow();
      this.setupTray();
      this.setupMenu();
      this.configureAutoUpdates();
      this.startPerformanceMonitor();
      await this.startClerkBackend();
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
      const { command, args } = this.getBackendCommand();
      this.startupMarkers.backendSpawnedAt = Date.now();
      const backendExeDir = isPackaged
        ? path.dirname(command)
        : this.getResourcesPath();
      const packagedConsoleDir = path.join(backendExeDir, 'console', 'dist');

      // Start Clerk backend
      clerkProcess = spawn(command, args, {
        cwd: this.getResourcesPath(),
        env: {
          ...process.env,
          COPAW_PORT: CLERK_PORT.toString(),
          COPAW_LOG_LEVEL: isDev ? 'DEBUG' : 'INFO',
          COPAW_ENABLED_CHANNELS: 'console',
          COPAW_CONSOLE_STATIC_DIR: packagedConsoleDir,
        }
      });

      clerkProcess.stdout.on('data', (data) => {
        console.log(`Clerk: ${data}`);
      });

      clerkProcess.stderr.on('data', (data) => {
        const chunk = String(data);
        this.backendStderrTail = `${this.backendStderrTail}${chunk}`.slice(-4000);
        console.error(`Clerk Error: ${chunk}`);
      });

      clerkProcess.on('error', (error) => {
        this.backendStderrTail = `${this.backendStderrTail}\n${error.message}`.slice(-4000);
        console.error('Clerk process spawn error:', error);
      });

      clerkProcess.on('close', (code) => {
        console.log(`Clerk process exited with code ${code}`);
      });

      // Wait for Clerk to start
      await this.waitForClerkReady();
      this.startupMarkers.backendReadyAt = Date.now();
      
      // Close splash and create main window
      if (splashWindow) {
        splashWindow.close();
        splashWindow = null;
      }
      
      this.createMainWindow();

    } catch (error) {
      console.error('Failed to start Clerk:', error);
      const detail = this.backendStderrTail
        ? `${error.message}\n\nRecent backend log:\n${this.backendStderrTail}`
        : error.message;
      this.showError('Failed to start Clerk backend', detail);
    }
  }

  async waitForClerkReady(maxWait = 120000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWait) {
      // Fail fast if the process already exited
      if (clerkProcess && clerkProcess.exitCode !== null) {
        throw new Error(`Clerk backend process exited with code ${clerkProcess.exitCode}`);
      }

      try {
        const ok = await this.checkVersionEndpoint();
        if (ok) {
          return true;
        }
      } catch (error) {
        // Still starting up
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    throw new Error('Clerk backend failed to start within 2 minutes');
  }

  checkVersionEndpoint(timeoutMs = 3000) {
    return new Promise((resolve, reject) => {
      const req = http.get(`${CLERK_URL}/api/version`, (res) => {
        // Drain response data to free socket.
        res.resume();
        resolve(res.statusCode >= 200 && res.statusCode < 300);
      });

      req.setTimeout(timeoutMs, () => {
        req.destroy(new Error('health check timeout'));
      });

      req.on('error', reject);
    });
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
      titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
      title: APP_NAME
    });

    // In dev mode we can point to Vite for instant UI hot reload.
    const uiTarget = CLERK_UI_URL || CLERK_URL;
    mainWindow.loadURL(uiTarget);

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

    mainWindow.once('ready-to-show', () => {
      this.startupMarkers.windowShownAt = Date.now();
      this.logStartupMetrics();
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
        click: async () => {
          await this.checkForUpdatesWithFeedback(true);
        }
      },
      {
        label: this.performanceInterval ? 'Disable Performance Monitor' : 'Enable Performance Monitor',
        click: () => {
          if (this.performanceInterval) {
            clearInterval(this.performanceInterval);
            this.performanceInterval = null;
          } else {
            this.startPerformanceMonitor(true);
          }
          this.setupTray();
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

    tray.setToolTip(`${APP_NAME} - ${APP_SUBTITLE} (v${app.getVersion()})`);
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
                title: `About ${APP_NAME}`,
                message: APP_NAME,
                detail: `${APP_SUBTITLE} with Ollama and Google Workspace\n\nVersion: ${app.getVersion()}\nElectron: ${process.versions.electron}\nNode.js: ${process.versions.node}`
              });
            }
          }
        ]
      }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
  }

  getBackendCommand() {
    if (isPackaged) {
      const packagedBackend = path.join(process.resourcesPath, 'python', 'clerk-backend', 'clerk-backend.exe');
      return {
        command: packagedBackend,
        args: []
      };
    }

    const pythonPath = process.env.COPAW_PYTHON || 'python';
    return {
      command: pythonPath,
      args: ['-m', 'copaw', 'app', '--bind', 'local', '--port', String(CLERK_PORT)]
    };
  }

  getResourcesPath() {
    if (isPackaged) {
      return process.resourcesPath;
    } else {
      return rootDir;
    }
  }

  getIconPath() {
    return path.join(__dirname, '..', 'assets', 'clerk-icon.png');
  }

  getTrayIconPath() {
    const iconName = process.platform === 'win32' ? 'tray-icon.ico' : 'tray-icon.png';
    return path.join(__dirname, '..', 'assets', iconName);
  }

  configureAutoUpdates() {
    if (isDev) {
      console.log('Auto-updates disabled in development mode.');
      return;
    }

    try {
      autoUpdater.autoDownload = false;
      autoUpdater.autoInstallOnAppQuit = true;
      autoUpdater.channel = this.updateChannel;

      if (this.updateProvider === 'github') {
        const releaseType = this.updateChannel === 'latest' ? 'release' : 'prerelease';
        autoUpdater.setFeedURL({
          provider: 'github',
          owner: this.updateGitHubOwner,
          repo: this.updateGitHubRepo,
          private: this.updatePrivateRepo,
          releaseType
        });
      }
      this.autoUpdatesEnabled = true;

      autoUpdater.on('error', (error) => {
        console.error('Auto-update error:', error.message);
      });

      autoUpdater.on('update-available', async (info) => {
        const response = await dialog.showMessageBox(mainWindow, {
          type: 'info',
          title: 'Update Available',
          message: `A new version (${info.version}) is available.`,
          detail: `Current version: ${app.getVersion()}\nChannel: ${this.updateChannel}`,
          buttons: ['Download', 'Later'],
          defaultId: 0,
          cancelId: 1
        });

        if (response.response === 0) {
          await autoUpdater.downloadUpdate();
        }
      });

      autoUpdater.on('update-not-available', () => {
        console.log(`No updates available on channel ${this.updateChannel}.`);
      });

      autoUpdater.on('update-downloaded', async (info) => {
        const response = await dialog.showMessageBox(mainWindow, {
          type: 'info',
          title: 'Update Ready',
          message: `Version ${info.version} has been downloaded.`,
          detail: 'Restart now to apply the update.',
          buttons: ['Restart Now', 'Later'],
          defaultId: 0,
          cancelId: 1
        });

        if (response.response === 0) {
          autoUpdater.quitAndInstall();
        }
      });

      setTimeout(() => {
        this.checkForUpdatesWithFeedback(false).catch((error) => {
          console.error('Background update check failed:', error.message);
        });
      }, 15000);
    } catch (error) {
      this.autoUpdatesEnabled = false;
      console.error('Failed to initialize auto-updater:', error.message);
    }
  }

  async checkForUpdatesWithFeedback(showDialog) {
    if (!this.autoUpdatesEnabled) {
      if (showDialog) {
        await dialog.showMessageBox(mainWindow, {
          type: 'warning',
          title: 'Updates Not Configured',
          message: 'Auto-updates are currently unavailable.',
          detail: 'Set CLERK_UPDATE_GITHUB_OWNER, CLERK_UPDATE_GITHUB_REPO, and CLERK_UPDATE_CHANNEL for release builds.'
        });
      }
      return;
    }

    if (showDialog) {
      await dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Checking for Updates',
        message: `Checking channel '${this.updateChannel}' for updates...`
      });
    }

    await autoUpdater.checkForUpdates();
  }

  startPerformanceMonitor(forceEnable = false) {
    const shouldEnable = forceEnable || isDev || process.env.COPAW_PERF_MONITOR === '1';
    if (!shouldEnable || this.performanceInterval) {
      return;
    }

    const sample = () => {
      try {
        const metrics = app.getAppMetrics();
        const summary = metrics.map((m) => ({
          pid: m.pid,
          type: m.type,
          cpuPercent: Number((m.cpu?.percentCPUUsage || 0).toFixed(2)),
          memoryMB: Number(((m.memory?.workingSetSize || 0) / (1024 * 1024)).toFixed(1))
        }));
        console.log(`Perf sample (${new Date().toISOString()}):`, JSON.stringify(summary));
      } catch (error) {
        console.error('Performance sample failed:', error.message);
      }
    };

    sample();
    this.performanceInterval = setInterval(sample, 60000);
  }

  logStartupMetrics() {
    const { appReadyAt, backendSpawnedAt, backendReadyAt, windowShownAt } = this.startupMarkers;
    const toSeconds = (ms) => Number((ms / 1000).toFixed(2));
    if (!(appReadyAt && backendSpawnedAt && backendReadyAt && windowShownAt)) {
      return;
    }

    const metrics = {
      appToBackendSpawnSec: toSeconds(backendSpawnedAt - appReadyAt),
      backendBootSec: toSeconds(backendReadyAt - backendSpawnedAt),
      readyToWindowSec: toSeconds(windowShownAt - backendReadyAt),
      totalStartupSec: toSeconds(windowShownAt - appReadyAt)
    };
    console.log('Startup metrics:', JSON.stringify(metrics));
  }

  showError(title, message) {
    dialog.showErrorBox(title, message);
  }

  cleanup() {
    if (this.performanceInterval) {
      clearInterval(this.performanceInterval);
      this.performanceInterval = null;
    }

    if (clerkProcess) {
      if (process.platform === 'win32' && clerkProcess.pid) {
        spawn('taskkill', ['/pid', String(clerkProcess.pid), '/t', '/f']);
      } else {
        clerkProcess.kill();
      }
      clerkProcess = null;
    }
  }
}

// Start the app
new ClerkApp();