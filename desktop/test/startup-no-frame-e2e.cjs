require('./lib/virtual-display.cjs').moveToVirtualDisplay();
// TRD-ARC-056: the app window opens and the start-up screen closes even when the first frame is never announced.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron: electron, expect } = require('@playwright/test');

const dataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-no-frame-'));
let app;

(async () => {
  app = await electron.launch({
    args: ['--no-sandbox', '-r', path.join(__dirname, 'lib/no-first-frame.cjs'), path.join(__dirname, '..')],
    env: { ...process.env, ASSOCIAGO_DATA_PATH: dataPath, ASSOCIAGO_MANAGED_BACKEND: '1' },
    timeout: 90000
  });
  const windows = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map((window) => ({
    splash: window.webContents.getURL().includes('splash'),
    visible: window.isVisible()
  })));
  await expect.poll(windows, { timeout: 90000 }).toEqual([{ splash: false, visible: true }]);
  // The window is there before Playwright lists it.
  await expect.poll(async () => app.windows()[0]?.locator('.ag-login').isVisible(), { timeout: 30000 }).toBe(true);
  assert.equal((await windows()).length, 1);
  console.log('PASS the window opens and the start-up screen closes without a first frame');
})().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (app) await app.close();
  fs.rmSync(dataPath, { recursive: true, force: true });
});
