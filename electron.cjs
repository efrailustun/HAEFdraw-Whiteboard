const { app, BrowserWindow, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'Tecton Canvas',
    autoHideMenuBar: true,
    show: false, // Show gracefully when ready
    backgroundColor: '#121212',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false, // Allows local file loading without cross-origin issues
      sandbox: false,
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  const isDev = process.env.NODE_ENV === 'development' || process.argv.includes('--dev');

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    // Determine the exact path of index.html inside dist
    const indexPath = path.join(__dirname, 'dist', 'index.html');
    const altPath = path.join(app.getAppPath(), 'dist', 'index.html');
    
    if (fs.existsSync(indexPath)) {
      mainWindow.loadFile(indexPath).catch((err) => {
        dialog.showErrorBox('Yukleme Hatasi', `Dosya yuklenemedi:\n${err.message}`);
        app.quit();
      });
    } else if (fs.existsSync(altPath)) {
      mainWindow.loadFile(altPath).catch((err) => {
        dialog.showErrorBox('Yukleme Hatasi', `Dosya yuklenemedi:\n${err.message}`);
        app.quit();
      });
    } else {
      dialog.showErrorBox(
        'Arayuz Bulunamadi',
        `Gerekli HTML dosyasi bulunamadi:\n${indexPath}\n\nLutfen derleme (build) isleminin basariyla tamamlandigindan emin olun.`
      );
      app.quit();
    }
  }

  // Debugging shortcut: F12 or Ctrl+Shift+I to inspect console if needed
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i')) {
      mainWindow.webContents.toggleDevTools();
      event.preventDefault();
    }
  });

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Failed to load:', errorCode, errorDescription);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
