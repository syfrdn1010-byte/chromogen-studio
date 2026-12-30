const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('chromogenNative', {
  platform: process.platform,
  isElectron: true,
  openPhotos: () => ipcRenderer.invoke('dialog:openPhotos'),
  openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  saveSidecar: (filePath, state) => ipcRenderer.invoke('file:saveSidecar', { filePath, state }),
  exportImage: (defaultName, base64Data, extension) =>
    ipcRenderer.invoke('dialog:exportImage', { defaultName, base64Data, extension }),
  revealInFinder: (filePath) => ipcRenderer.invoke('shell:revealInFinder', filePath),
  onMenuAction: (cb) => {
    const handler = (_e, action) => cb(action);
    ipcRenderer.on('menu:action', handler);
    return () => ipcRenderer.removeListener('menu:action', handler);
  },
  onMenuTab: (cb) => {
    const handler = (_e, tab) => cb(tab);
    ipcRenderer.on('menu:tab', handler);
    return () => ipcRenderer.removeListener('menu:tab', handler);
  },
});
