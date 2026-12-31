const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  setZoom: percent => ipcRenderer.invoke('ui:set-zoom', percent),
  getBackendInfo: () => ipcRenderer.invoke('e2e:backend-info'),
  getAppVersion: async () => '0.1.6-e2e',
  claimSupportReminder: () => ipcRenderer.invoke('support:claim-reminder'),
  assistantLaunch: () => ipcRenderer.invoke('assistants:launch')
});
