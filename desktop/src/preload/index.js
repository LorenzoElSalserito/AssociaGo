import { contextBridge, ipcRenderer } from 'electron'

// The renderer reaches the main process only through this whitelist (ADR-011).
// Never expose ipcRenderer itself: it would let any script in the page invoke
// every channel the main process registers.
const api = Object.freeze({
  setZoom: (percent) => ipcRenderer.invoke('ui:set-zoom', percent),
  setLanguage: (language) => ipcRenderer.invoke('ui:set-language', language),
  getBackendInfo: () => ipcRenderer.invoke('get-backend-info'),
  getBackendPort: () => ipcRenderer.invoke('get-backend-port'),
  getAppVersion: () => ipcRenderer.invoke('getAppVersion'),
  claimSupportReminder: () => ipcRenderer.invoke('support:claim-reminder'),
  // The signed-in session, so the main process acts for that person (restore checks the role too).
  setSession: (token) => ipcRenderer.invoke('auth:set-session', token),
  restoreChoose: () => ipcRenderer.invoke('data:restore-choose'),
  restoreApply: () => ipcRenderer.invoke('data:restore-apply'),
  restoreCancel: () => ipcRenderer.invoke('data:restore-cancel'),
  chooseSyncedFolder: () => ipcRenderer.invoke('storage:choose-folder'),
  // Suite: a pending associago:// link (taken once), and the other app when it is installed.
  takeDeepLink: () => ipcRenderer.invoke('deep-link:take'),
  onDeepLink: (callback) => {
    const listener = () => callback()
    ipcRenderer.on('app:deep-link', listener)
    return () => ipcRenderer.removeListener('app:deep-link', listener)
  },
  isPeerInstalled: () => ipcRenderer.invoke('suite:peer-installed'),
  openPeer: () => ipcRenderer.invoke('suite:open-peer'),
  discoverPeer: () => ipcRenderer.invoke('suite:discover-peer'),
  // The command an AI assistant starts AssociaGo's server with; null when the files cannot be prepared.
  assistantLaunch: () => ipcRenderer.invoke('assistants:launch')
})

// Runtime versions shown in the About panel. Read-only data, no capability.
const versions = Object.freeze({
  electron: process.versions.electron,
  chrome: process.versions.chrome,
  node: process.versions.node
})

// The window runs with contextIsolation and sandbox enabled; without isolation
// the preload refuses to expose anything rather than leaking into the page.
if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('api', api)
  contextBridge.exposeInMainWorld('appRuntime', { versions })
} else {
  console.error('[preload] contextIsolation is disabled: no API exposed')
}
