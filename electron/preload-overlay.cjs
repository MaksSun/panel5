// electron/preload-overlay.cjs
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('overlayAPI', {
    close: () => ipcRenderer.send('overlay:close')
});
