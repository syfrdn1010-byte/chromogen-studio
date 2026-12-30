const { app, BrowserWindow, dialog, ipcMain, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const isDev = !app.isPackaged;
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: '#0d0d0f',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 16, y: 15 },
    vibrancy: process.platform === 'darwin' ? 'under-window' : undefined,
    visualEffectState: 'active',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  buildAppMenu();
}

function buildAppMenu() {
  const isMac = process.platform === 'darwin';
  const send = (channel, payload) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(channel, payload);
    }
  };

  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' },
              { type: 'separator' },
              {
                label: 'Preferences…',
                accelerator: 'Cmd+,',
                click: () => send('menu:action', 'settings'),
              },
              { type: 'separator' },
              { role: 'services' },
              { type: 'separator' },
              { role: 'hide' },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit' },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Photo…',
          accelerator: 'CmdOrCtrl+O',
          click: () => send('menu:action', 'open-photo'),
        },
        {
          label: 'Open Folder…',
          accelerator: 'CmdOrCtrl+Shift+O',
          click: () => send('menu:action', 'open-folder'),
        },
        { type: 'separator' },
        {
          label: 'Save Sidecar Edits',
          accelerator: 'CmdOrCtrl+S',
          click: () => send('menu:action', 'save-sidecar'),
        },
        {
          label: 'Export Photo…',
          accelerator: 'CmdOrCtrl+E',
          click: () => send('menu:action', 'export'),
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        {
          label: 'Undo',
          accelerator: 'CmdOrCtrl+Z',
          click: () => send('menu:action', 'undo'),
        },
        {
          label: 'Redo',
          accelerator: 'CmdOrCtrl+Shift+Z',
          click: () => send('menu:action', 'redo'),
        },
        { type: 'separator' },
        {
          label: 'Copy Edit Settings',
          accelerator: 'CmdOrCtrl+Shift+C',
          click: () => send('menu:action', 'copy-edits'),
        },
        {
          label: 'Paste Edit Settings',
          accelerator: 'CmdOrCtrl+Shift+V',
          click: () => send('menu:action', 'paste-edits'),
        },
        {
          label: 'Reset All Edits',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => send('menu:action', 'reset-edits'),
        },
      ],
    },
    {
      label: 'Darkroom',
      submenu: [
        { label: 'Library', accelerator: '1', click: () => send('menu:tab', 'library') },
        { label: 'Film Stock', accelerator: '2', click: () => send('menu:tab', 'film') },
        { label: 'Develop', accelerator: '3', click: () => send('menu:tab', 'develop') },
        { label: 'Color', accelerator: '4', click: () => send('menu:tab', 'color') },
        { label: 'Effects', accelerator: '5', click: () => send('menu:tab', 'effects') },
        { label: 'Face Retouch & Makeup', accelerator: '6', click: () => send('menu:tab', 'retouch') },
        { label: 'Saved Presets', accelerator: '7', click: () => send('menu:tab', 'presets') },
        { label: 'Crop & Transform', accelerator: '8', click: () => send('menu:tab', 'crop') },
        { type: 'separator' },
        {
          label: 'Auto Develop',
          accelerator: 'CmdOrCtrl+Shift+A',
          click: () => send('menu:action', 'auto-develop'),
        },
        {
          label: 'Toggle Split Before/After',
          accelerator: '\\',
          click: () => send('menu:action', 'toggle-split'),
        },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Zoom to Fit', accelerator: 'CmdOrCtrl+0', click: () => send('menu:action', 'zoom-fit') },
        { label: 'Zoom 100%', accelerator: 'CmdOrCtrl+1', click: () => send('menu:action', 'zoom-100') },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', click: () => send('menu:action', 'zoom-in') },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: () => send('menu:action', 'zoom-out') },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        ...(isDev ? [{ role: 'toggleDevTools' }] : []),
      ],
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'zoom' }, ...(isMac ? [{ type: 'separator' }, { role: 'front' }] : [])],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// IPC Handlers for native macOS file dialogs & sidecar persistence
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'tiff', 'tif', 'bmp', 'avif'];

function fileToDataUrl(filePath) {
  const ext = path.extname(filePath).toLowerCase().replace('.', '');
  const mimeMap = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    tiff: 'image/tiff',
    tif: 'image/tiff',
    bmp: 'image/bmp',
    avif: 'image/avif',
  };
  const mime = mimeMap[ext] || 'image/jpeg';
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

ipcMain.handle('dialog:openPhotos', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Open Photos in Chromogen Studio',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Images', extensions: IMAGE_EXTENSIONS },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (result.canceled || !result.filePaths.length) return [];

  return result.filePaths.map((filePath) => {
    const stat = fs.statSync(filePath);
    const sidecarPath = `${filePath}.chromogen.json`;
    let sidecar = null;
    if (fs.existsSync(sidecarPath)) {
      try {
        sidecar = JSON.parse(fs.readFileSync(sidecarPath, 'utf-8'));
      } catch {
        sidecar = null;
      }
    }
    return {
      name: path.basename(filePath),
      filePath,
      size: stat.size,
      modifiedAt: stat.mtimeMs,
      dataUrl: fileToDataUrl(filePath),
      sidecar,
    };
  });
});

ipcMain.handle('dialog:openFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Import Photo Folder',
    properties: ['openDirectory'],
  });
  if (result.canceled || !result.filePaths.length) return [];

  const dir = result.filePaths[0];
  const entries = fs.readdirSync(dir);
  const files = entries
    .filter((f) => IMAGE_EXTENSIONS.includes(path.extname(f).toLowerCase().replace('.', '')))
    .slice(0, 60)
    .map((f) => {
      const filePath = path.join(dir, f);
      const stat = fs.statSync(filePath);
      const sidecarPath = `${filePath}.chromogen.json`;
      let sidecar = null;
      if (fs.existsSync(sidecarPath)) {
        try {
          sidecar = JSON.parse(fs.readFileSync(sidecarPath, 'utf-8'));
        } catch {
          sidecar = null;
        }
      }
      return {
        name: f,
        filePath,
        size: stat.size,
        modifiedAt: stat.mtimeMs,
        dataUrl: fileToDataUrl(filePath),
        sidecar,
      };
    });
  return files;
});

ipcMain.handle('file:saveSidecar', async (_event, { filePath, state }) => {
  if (!filePath) return { ok: false, reason: 'No local file path' };
  const sidecarPath = `${filePath}.chromogen.json`;
  fs.writeFileSync(sidecarPath, JSON.stringify(state, null, 2), 'utf-8');
  return { ok: true, sidecarPath };
});

ipcMain.handle('dialog:exportImage', async (_event, { defaultName, base64Data, extension }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Developed Photo',
    defaultPath: defaultName,
    filters: [{ name: extension.toUpperCase(), extensions: [extension] }],
  });
  if (result.canceled || !result.filePath) return { ok: false };

  const cleanBase64 = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  fs.writeFileSync(result.filePath, Buffer.from(cleanBase64, 'base64'));
  return { ok: true, filePath: result.filePath };
});

ipcMain.handle('shell:revealInFinder', async (_event, filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    shell.showItemInFolder(filePath);
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
