require('./lib/virtual-display.cjs').moveToVirtualDisplay();
/* First-run wizard: real Electron renderer + real Spring Boot on an empty, isolated SQLite. No API mocks. */
const { _electron: electron, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const { resolveBackendJar } = require('./lib/backend-jar.cjs');
const artifacts = path.join(root, 'desktop/test-results/setup-wizard');
fs.mkdirSync(artifacts, { recursive: true });
const dataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-wizard-e2e-'));
require('./lib/api-token.cjs').installApiTokenFetch(dataPath);
const translate = JSON.parse(fs.readFileSync(path.join(root, 'desktop/src/renderer/src/locales/it.json')));
const t = key => key.split('.').reduce((value, part) => value?.[part], translate) || translate[key] || key;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const results = [];
let app, backend, api;

async function check(name, callback) {
  try { await callback(); results.push({ name, status: 'PASS' }); console.log(`PASS ${name}`); }
  catch (error) { results.push({ name, status: 'FAIL', error: error.message }); throw error; }
}

async function main() {
  const backendLog = fs.openSync(path.join(artifacts, 'backend.log'), 'w');
  const jar = resolveBackendJar(root);
  const testJar = path.join(dataPath, 'backend.jar');
  fs.copyFileSync(jar, testJar);
  backend = spawn('java', [`-Dassociago.data.path=${dataPath}`, '-jar', testJar, '--server.port=0'], { cwd: root, stdio: ['ignore', backendLog, backendLog] });
  const portFile = path.join(dataPath, 'config/connection.json');
  for (let i = 0; i < 180 && !api; i++) {
    if (backend.exitCode !== null) throw new Error('Backend exited: see backend.log');
    if (fs.existsSync(portFile)) {
      const candidate = JSON.parse(fs.readFileSync(portFile, 'utf8')).apiBaseUrl;
      try { if ((await fetch(`${candidate}/auth/associations`)).ok) api = candidate; } catch {}
    }
    if (!api) await sleep(500);
  }
  assert.ok(api, 'Backend readiness timed out');

  app = await electron.launch({ args: ['--no-sandbox', path.join(__dirname, 'ui-electron.cjs')], env: { ...process.env, ASSOCIAGO_E2E_API: api, ASSOCIAGO_E2E_DATA_PATH: dataPath, ASSOCIAGO_E2E_USER_DATA: path.join(dataPath, 'electron') }, timeout: 30000 });
  const page = await app.firstWindow();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => dialog.accept());
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('associago_language', 'it'); });
  await page.reload();

  const wizard = page.locator('form.ag-view');
  await check('Primo avvio: wizard creazione associazione visibile', async () => {
    await expect(page.getByRole('heading', { name: t('auth.setupNewAssociation') })).toBeVisible();
    await expect(page.locator('.ag-wizard-section')).toHaveText([`1${t('auth.associationDetails')}`, `2${t('auth.administratorAccess')}`]);
    // No cancel on first run: there is nothing to go back to.
    await expect(wizard.getByRole('button', { name: t('common.cancel') })).toHaveCount(0);
  });

  // Suite typeface bundled with the app (Outfit), loaded from the package and used by the interface.
  await check('Carattere Outfit incorporato e in uso', async () => {
    const font = await page.evaluate(async () => {
      await document.fonts.ready;
      await document.fonts.load('600 16px Outfit');
      const faces = [...document.fonts].filter(face => face.family.replace(/["']/g, '') === 'Outfit');
      return { loaded: faces.some(face => face.status === 'loaded'), sources: faces.length,
        body: getComputedStyle(document.body).fontFamily, input: getComputedStyle(document.querySelector('input')).fontFamily,
        check: document.fonts.check('16px Outfit') };
    });
    assert.ok(font.loaded && font.check, `Outfit not loaded: ${JSON.stringify(font)}`);
    assert.match(font.body, /^"?Outfit"?,/);
    assert.match(font.input, /^"?Outfit"?,/);
  });

  await check('Wizard: animazioni concluse e layout stabile', async () => {
    await page.waitForFunction(() => document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).every(a => a.playState === 'finished'));
    const opacity = await page.locator('.login-card').evaluate(el => getComputedStyle(el).opacity);
    assert.equal(opacity, '1');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Horizontal overflow');
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1), 'Vertical overflow on first-run wizard');
    await page.screenshot({ path: path.join(artifacts, 'wizard-light.png') });
    await page.evaluate(() => document.documentElement.setAttribute('data-bs-theme', 'dark'));
    await page.screenshot({ path: path.join(artifacts, 'wizard-dark.png') });
    await page.evaluate(() => document.documentElement.setAttribute('data-bs-theme', 'light'));
  });

  await check('Wizard: movimento ridotto senza spostamenti', async () => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // DS-MOT-004 (B-49): no travel, only brief fades (≤ 120 ms), no infinite backdrop animation.
    const card = await page.locator('.login-card').evaluate(el => {
      const style = getComputedStyle(el);
      const seconds = parseFloat(style.animationDuration) * (style.animationDuration.endsWith('ms') ? 0.001 : 1);
      return { distance: style.getPropertyValue('--ag-motion-distance').trim(), ms: seconds * 1000 };
    });
    assert.equal(card.distance, '0px');
    assert.ok(card.ms <= 120, `entrance lasts ${card.ms} ms`);
    const backdrop = await page.locator('.ag-login').evaluate(el => getComputedStyle(el, '::before').animationIterationCount);
    assert.notEqual(backdrop, 'infinite');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  });

  // D4 (DS-FRM-002/003): native checks with our messages, summary with focus and links, error cleared on leaving a fixed field.
  await check('Wizard: riepilogo errori e messaggi sotto i campi', async () => {
    await wizard.locator('button[type=submit]').click();
    const summary = wizard.locator('.ag-error-summary[role=alert]');
    await expect(summary).toBeVisible(); await expect(summary).toBeFocused();
    // Named accounts: the administrator's name and username are required too (6 fields).
    await expect(summary.locator('a')).toHaveCount(6);
    await expect(wizard.locator('#login-page-name-error')).toHaveText(t('form.validation.associationName'));
    await expect(wizard.locator('#login-page-name')).toHaveAttribute('aria-invalid', 'true');
    await summary.locator('a').first().click();
    await expect(wizard.locator('#login-page-name')).toBeFocused();
    await wizard.locator('#login-page-name').fill('Associazione Wizard E2E');
    await wizard.locator('#login-page-email').fill('non-una-email');
    await wizard.locator('#login-page-password').focus();
    await expect(wizard.locator('#login-page-name-error')).toHaveCount(0);
    await expect(wizard.locator('#login-page-email-error')).toHaveText(t('form.validation.emailFormat'));
    assert.equal((await (await fetch(`${api}/auth/associations`)).json()).length, 0, 'Association created from an invalid form');
  });

  await check('Wizard: codice fiscale non valido bloccato', async () => {
    await wizard.locator('input[type=text]').first().fill('Associazione Wizard E2E');
    await wizard.locator('input[type=text]').nth(1).fill('123');
    await wizard.locator('#login-page-admin-name').fill('Anna Wizard');
    await wizard.locator('#login-page-admin-username').fill('anna.wizard');
    await wizard.locator('input[type=email]').fill('wizard@example.invalid');
    await wizard.locator('input[type=password]').fill('Wizard-Only-Password42!');
    await wizard.locator('button[type=submit]').click();
    await expect(page.locator('.alert-danger')).toBeVisible();
    assert.equal((await (await fetch(`${api}/auth/associations`)).json()).length, 0, 'Association created with invalid fiscal code');
  });

  await check('Wizard: creazione reale e accesso all’app', async () => {
    await wizard.locator('input[type=text]').nth(1).fill('12345678901');
    await wizard.locator('button[type=submit]').click();
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 });
    const list = await (await fetch(`${api}/auth/associations`)).json();
    assert.equal(list.length, 1);
    assert.equal(list[0].name, 'Associazione Wizard E2E');
  });

  await check('Ritorno: elenco associazioni usabile da tastiera', async () => {
    await page.reload();
    const choice = page.locator('.ag-choice').filter({ hasText: 'Associazione Wizard E2E' });
    await expect(choice).toBeVisible();
    await choice.getByRole('button', { name: 'Associazione Wizard E2E' }).focus();
    await page.keyboard.press('Enter');
    await page.locator('input[type=password]').fill('Wizard-Only-Password42!');
    await page.keyboard.press('Enter');
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 });
  });

  await check('Resta connesso: accesso automatico, poi Esci lo disattiva', async () => {
    const logout = async () => {
      await page.locator('.profile-avatar').click();
      await page.locator('.profile-dropdown-item').filter({ hasText: t('common.logout') }).click();
    };
    await logout();
    const choice = page.locator('.ag-choice').filter({ hasText: 'Associazione Wizard E2E' });
    await choice.click();
    await page.locator('#rem').check();
    await page.locator('input[type=password]').fill('Wizard-Only-Password42!');
    await page.keyboard.press('Enter');
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 });
    await page.reload();
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 });
    await logout();
    await expect(choice).toBeVisible({ timeout: 20000 });
    await page.reload();
    await expect(choice).toBeVisible({ timeout: 20000 });
    await expect(page.locator('.jl-sidebar')).toHaveCount(0);
  });

  // D4: the wizard opened again starts clean (no summary of the last visit stealing focus);
  // leaving an edited field by clicking "Save" still saves the click (no message pushes the button away).
  await check('Wizard riaperto pulito; clic su Salva dopo un campo non perso', async () => {
    const add = page.getByRole('button', { name: t('auth.addAnotherAssociation') });
    await add.click();
    const form = page.locator('form.ag-view');
    await form.locator('button[type=submit]').click();
    await expect(form.locator('.ag-error-summary')).toBeVisible();
    await form.getByRole('button', { name: t('common.cancel') }).click();
    await add.click();
    await expect(page.locator('form.ag-view')).toBeVisible();
    await expect(page.locator('.ag-error-summary')).toHaveCount(0);
    await expect(page.locator('#login-page-name')).not.toHaveAttribute('aria-invalid', 'true');
    await page.locator('#login-page-name').fill('x');
    await page.locator('#login-page-name').fill('');
    await page.locator('form.ag-view button[type=submit]').click();
    const summary = page.locator('.ag-error-summary');
    await expect(summary).toBeFocused();
    // Named accounts: the administrator's name and username are required too (6 fields).
    await expect(summary.locator('a')).toHaveCount(6);
    await page.locator('form.ag-view').getByRole('button', { name: t('common.cancel') }).click();
  });

  await check('Nessuna eccezione JavaScript non gestita', async () => assert.deepEqual(errors, []));
}

main()
  .catch(error => { console.error(error); process.exitCode = 1; })
  .finally(async () => {
    fs.writeFileSync(path.join(artifacts, 'report.json'), JSON.stringify({ results }, null, 2));
    if (app) await app.close().catch(() => {});
    if (backend) backend.kill();
    fs.rmSync(dataPath, { recursive: true, force: true });
    console.log(`Report: ${path.join(artifacts, 'report.json')}`);
  });
