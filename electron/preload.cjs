// electron/preload.cjs
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("kiosk", {
    onExitPrompt: (cb) => ipcRenderer.on("kiosk:prompt-exit", cb),
    tryExit: (pin) => ipcRenderer.invoke("kiosk:try-exit", pin),
});
