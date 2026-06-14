const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'default',
    title: 'Furniture Boutique — Challan Management System',
    backgroundColor: '#0a0a0a',
    show: false,
  });

  // Load the built React app
  const isDev = process.env.NODE_ENV === 'development';
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.maximize();
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) createWindow();
});

// IPC: Save backup file
ipcMain.handle('save-backup', async (event, data) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Save Database Backup',
    defaultPath: `furniture_boutique_backup_${new Date().toISOString().split('T')[0]}.db`,
    filters: [{ name: 'Database Files', extensions: ['db'] }],
  });
  if (!result.canceled && result.filePath) {
    fs.writeFileSync(result.filePath, Buffer.from(data));
    return { success: true, path: result.filePath };
  }
  return { success: false };
});

// IPC: Load backup file
ipcMain.handle('load-backup', async (event) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Database Backup',
    filters: [{ name: 'Database Files', extensions: ['db'] }],
    properties: ['openFile'],
  });
  if (!result.canceled && result.filePaths[0]) {
    const data = fs.readFileSync(result.filePaths[0]);
    return { success: true, data: Array.from(data) };
  }
  return { success: false };
});
