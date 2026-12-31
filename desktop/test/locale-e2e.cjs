require('./lib/virtual-display.cjs').moveToVirtualDisplay();
// AUD-30, DESIGN_BRIEF §5.4: native date fields follow the language chosen in the app, not the
// system locale, in all five languages. Main keeps the choice and starts Chromium with it from the
// next start; the backend keeps the user's own environment.
const { _electron: electron, expect } = require('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-locale-'));
// Digits typed into a date field fill it in the order of its format: day first except in English.
const typed = { de: '31122027', fr: '31122027', es: '31122027', it: '31122027', en: '12312027' };
let app;

const launch = () => electron.launch({ args: ['--no-sandbox', path.join(__dirname, '..')], env: { ...process.env, ASSOCIAGO_DATA_PATH: dataPath, ASSOCIAGO_MANAGED_BACKEND: '1', LANG: 'en_US.UTF-8', LANGUAGE: 'en_US' }, timeout: 90000 });
async function loginWindow() {
  let main;
  await expect.poll(async () => {
    for (const page of app.windows()) if (await page.locator('.ag-login').count().catch(() => 0)) { main = page; return true; }
    return false;
  }, { timeout: 90000 }).toBe(true);
  return main;
}
async function typeDate(page, digits) {
  await page.evaluate(() => { const input = document.createElement('input'); input.type = 'date'; input.id = 'locale-probe'; document.body.append(input); });
  await page.locator('#locale-probe').focus();
  await page.keyboard.type(digits);
  const value = await page.locator('#locale-probe').inputValue();
  await page.evaluate(() => document.getElementById('locale-probe').remove());
  return value;
}
function backendLanguageEnv() {
  for (const pid of fs.readdirSync('/proc').filter(name => /^\d+$/.test(name))) {
    let cmdline; try { cmdline = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8'); } catch { continue; }
    if (!cmdline.includes(`associago.parent-pid=${app.process().pid}`)) continue;
    const env = fs.readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0');
    return env.find(entry => entry.startsWith('LANGUAGE=')) || 'LANGUAGE unset';
  }
  return null;
}

(async () => {
  app = await launch();
  let main = await loginWindow();
  for (const language of ['de', 'fr', 'es', 'en', 'it']) {
    // The sign-in shows the languages in a globe menu (as in LibrePM); the button shows the chosen code.
    await main.locator('.jl-lang-button').click();
    await main.locator(`.jl-lang-list [role="menuitemradio"][lang="${language}"]`).click();
    await expect(main.locator('.jl-lang-button')).toContainText(language.toUpperCase());
    await expect(main.locator('html')).toHaveAttribute('lang', language);
    await expect.poll(() => JSON.parse(fs.readFileSync(path.join(dataPath, 'config/ui-language.json'), 'utf8')).language).toBe(language);
    await app.close(); app = null;
    app = await launch();
    assert.match(await (await app.firstWindow()).evaluate(() => navigator.language), new RegExp(`^${language}`), `Chromium must start in ${language}`);
    main = await loginWindow();
    await expect(main.locator('html')).toHaveAttribute('lang', language);
    assert.equal(await typeDate(main, typed[language]), '2027-12-31', `Date field order in ${language}`);
    console.log(`PASS Campo data nella lingua dell'app: ${language} (sistema en_US)`);
  }
  await expect.poll(backendLanguageEnv, { timeout: 90000, message: 'The backend keeps the system LANGUAGE' }).toBe('LANGUAGE=en_US');
  console.log('PASS Il backend mantiene l\'ambiente di lingua dell\'utente');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (app) await app.close();
  fs.rmSync(dataPath, { recursive: true, force: true });
});
