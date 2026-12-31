const { app, BrowserWindow, ipcMain } = require('electron');
ipcMain.handle('ui:set-zoom', (event, percent) => event.sender.setZoomFactor(percent / 100));
const path = require('node:path');
const fs = require('node:fs');
// The backend of this suite is started by ui-e2e.cjs; its per-launch token (ADR-014) is in connection.json.
ipcMain.handle('e2e:backend-info', () => {
  let apiToken = null;
  try { apiToken = JSON.parse(fs.readFileSync(path.join(process.env.ASSOCIAGO_E2E_DATA_PATH, 'config/connection.json'), 'utf8')).apiToken; } catch {}
  return { apiBaseUrl: process.env.ASSOCIAGO_E2E_API, apiToken };
});
// The monthly support appeal is due once in this run, as on the first launch of a new month,
// only for the suite that checks it (ASSOCIAGO_E2E_SUPPORT_DUE=1); the others behave as if it
// had already been shown this month, so it does not cover the pages they test.
let supportReminderClaimed = process.env.ASSOCIAGO_E2E_SUPPORT_DUE !== '1';
ipcMain.handle('support:claim-reminder', () => {
  if (supportReminderClaimed) return null;
  supportReminderClaimed = true;
  return 'month';
});
// As in src/main/index.js, with this suite's folders.
ipcMain.handle('assistants:launch', async () => (await import('../src/main/assistant-launch.mjs')).assistantLaunch({
  userData: app.getPath('userData'), dataPath: process.env.ASSOCIAGO_E2E_DATA_PATH, execPath: process.execPath, source: path.join(__dirname, '../assistant'), fs
}));
app.disableHardwareAcceleration();
app.setPath('userData', process.env.ASSOCIAGO_E2E_USER_DATA);
app.whenReady().then(async () => {
  const window = new BrowserWindow({ width: 1440, height: 1000, show: true, webPreferences: { preload: path.join(__dirname, 'ui-preload.cjs'), contextIsolation: true } });
  window.webContents.session.on('will-download', (_event, item) => {
    const destination=path.join(process.env.ASSOCIAGO_E2E_USER_DATA,item.getFilename());
    item.setSavePath(destination);
    item.once('done', (_event,state) => {globalThis.lastDownload={destination,state};});
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    globalThis.lastExternalUrl = url;
    return { action: 'deny' };
  });
  await window.loadFile(path.join(__dirname, '../out/renderer/index.html'));
});
app.on('window-all-closed', () => app.quit());
