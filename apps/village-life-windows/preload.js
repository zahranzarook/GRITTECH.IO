// The one thing the page may ask of Windows: the price of the unlock in the Microsoft Store, and to buy it.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('villageStore', (what, id) => ipcRenderer.invoke('store', String(what), String(id)));
