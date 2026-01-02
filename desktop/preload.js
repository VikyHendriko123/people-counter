const { contextBridge, shell, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    openExternalLink: (url) => shell.openExternal(url),
    closeApp: () => ipcRenderer.send('app-close')
});

  window.addEventListener('DOMContentLoaded', () => {
    const keepAlive = () => requestAnimationFrame(keepAlive);
    keepAlive();
});