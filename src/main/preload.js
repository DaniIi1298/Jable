const { contextBridge, ipcRenderer } = require('electron');
const CANALES = ['capa', 'ajustes', 'raton', 'entrada', 'dibujo', 'paquete', 'menu', 'icono'];
contextBridge.exposeInMainWorld('jable', {
  oir: (canal, f) => { if (CANALES.includes(canal)) ipcRenderer.on(canal, (_e, ...a) => f(...a)); },
  paquete: () => ipcRenderer.invoke('paquete'),
  cambiar: (c) => ipcRenderer.send('cambiar', c),
  anadir: (t) => ipcRenderer.invoke('anadir', t),
  dibujo: (d) => ipcRenderer.send('dibujo', d),
  hz: (n) => ipcRenderer.send('hz', n),
  probar: (id) => ipcRenderer.send('probar', id),
  atrapar: (n) => ipcRenderer.send('atrapar', n),
  menu: (d) => ipcRenderer.send('menu', d),
  menuListo: (t) => ipcRenderer.send('menu-listo', t),
  elegir: (id) => ipcRenderer.send('elegir', id),
});
