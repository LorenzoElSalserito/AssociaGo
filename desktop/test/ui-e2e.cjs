require('./lib/virtual-display.cjs').moveToVirtualDisplay();
/* Real Electron renderer + real Spring Boot + isolated SQLite. No API mocks. */
const { _electron: electron, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const { resolveBackendJar } = require('./lib/backend-jar.cjs');
const remoteConfig = process.env.ASSOCIAGO_E2E_DB_CONFIG ? JSON.parse(fs.readFileSync(process.env.ASSOCIAGO_E2E_DB_CONFIG)) : null;
if(remoteConfig) assert.ok(['127.0.0.1','localhost'].includes(remoteConfig.dbHost) && /^associago_e2e(?:_|$)/.test(remoteConfig.dbName), 'E2E requires a loopback MariaDB database named associago_e2e or associago_e2e_*');
const artifacts = path.join(root, remoteConfig ? 'desktop/test-results/ui-mariadb' : 'desktop/test-results/ui');
fs.mkdirSync(artifacts, { recursive: true });
const dataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-ui-e2e-'));
require('./lib/api-token.cjs').installApiTokenFetch(dataPath);
const { signIn } = require('./lib/api-token.cjs');
const results = [];
// axe-core on every page and form, both themes. Owner requirement: the latest WCAG (2.2) at
// level A/AA is binding and cannot be bypassed, so every violation of those rules blocks;
// axe-report.json keeps the details of any failure for diagnosis.
const { default: AxeBuilder } = require('@axe-core/playwright');
const axeBaseline = {};
// B-42: in-app confirmation (RD-01) replaces window.confirm(); check it, accept it, and see it close.
async function confirmDialog(confirmKey) {
  const dialog = page.locator('.modal.show.ag-confirm');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: t('common.cancel'), exact: true })).toBeVisible();
  await axe(`confirm ${confirmKey}`, '.modal.show.ag-confirm');
  await dialog.getByRole('button', { name: t(confirmKey), exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

async function axe(where, scope) {
  // Measure the settled UI, not a frame of the opening fade.
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(350);
  // Legacy mode runs axe inside the page: Electron cannot open the helper page newer modes need.
  let builder = new AxeBuilder({ page }).setLegacyMode(true).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
  if (scope) builder = builder.include(scope);
  const { violations } = await builder.analyze();
  for (const v of violations) {
    const entry = axeBaseline[v.id] ||= { impact: v.impact, help: v.help, where: {}, samples: {} };
    entry.where[where] = v.nodes.length;
    for (const node of v.nodes.slice(0, 3)) entry.samples[node.target.join(' ')] ||= (node.failureSummary || '').split('\n').slice(0, 2).join(' ');
  }
  assert.deepEqual(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).slice(0, 5).join(', ')}`), [], `axe ${where}`);
}
let app, backend, api, page;
const translate = JSON.parse(fs.readFileSync(path.join(root, 'desktop/src/renderer/src/locales/it.json')));
const t = key => key.split('.').reduce((value, segment) => value?.[segment], translate) || translate[key] || key;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function request(endpoint, body, method = body ? 'POST' : 'GET', headers = {}) {
  const response = await fetch(`${api}${endpoint}`, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });
  const text = await response.text();
  assert.ok(response.ok, `${method} ${endpoint}: ${response.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}
async function check(name, callback) {
  try { await callback(); results.push({ name, status: 'PASS' }); console.log(`PASS ${name}`); }
  catch (error) { results.push({ name, status: 'FAIL', error: error.message }); throw error; }
}
async function ready() {
  await expect(page.locator('.jl-content .spinner-border')).toHaveCount(0, { timeout: 20000 });
  await expect(page.locator('.jl-page')).not.toBeEmpty();
}
async function nav(id) {
  await page.locator(`[data-nav-id="${id}"]`).click();
  await expect(page.locator('.jl-content')).toHaveAttribute('data-page', id);
  await ready();
}
function button(label, scope = page.locator('.jl-content')) { return scope.getByRole('button', { name: t(label), exact: true }); }
async function modal(label, scope) {
  await button(label, scope).click();
  if (label === 'coupons.addCoupon') {
    await expect(page.locator('.jl-content form input').first()).toBeVisible();
    await button('common.cancel').click();
  } else {
    await expect(page.locator('.modal.show')).toBeVisible();
    await expect(page.locator('.modal.show input, .modal.show select, .modal.show textarea').first()).toBeVisible();
    await axe(`modal ${label}`, '.modal.show');
    await page.locator('.modal.show .btn-close').click();
    await expect(page.locator('.modal.show')).toHaveCount(0);
  }
}

async function tabs(scope = page.locator('.jl-content')) {
  const labels = await scope.locator('.nav-tabs .nav-link').allTextContents();
  for (const label of labels) {
    await scope.locator('.nav-tabs .nav-link').filter({ hasText: label.trim() }).first().click();
    await ready();
    await expect(scope.locator('.nav-tabs .nav-link.active')).toContainText(label.trim());
  }
  return labels;
}
async function main() {
  if (remoteConfig) fs.writeFileSync(path.join(dataPath, 'config.json'), JSON.stringify(remoteConfig));
  const backendLog = fs.openSync(path.join(artifacts, 'backend.log'), 'w');
  const jar = resolveBackendJar(root);
  const testJar = path.join(dataPath, 'backend.jar');
  fs.copyFileSync(jar, testJar);
  backend = spawn('java', [`-Dassociago.data.path=${dataPath}`, '-jar', testJar, '--server.port=0'], { cwd: root, stdio: ['ignore', backendLog, backendLog] });
  const portFile = path.join(dataPath, 'config/connection.json');
  for (let i = 0; i < 180; i++) {
    if (backend.exitCode !== null) throw new Error('Backend exited: see backend.log');
    if (fs.existsSync(portFile)) { const connection = JSON.parse(fs.readFileSync(portFile, 'utf8')); api = connection.apiBaseUrl; try { await request('/auth/associations'); break; } catch {} }
    await sleep(500);
  }
  assert.ok(api, 'Backend readiness timed out');
  // Named accounts: the association comes with its administrator, who signs in by name.
  const assoc = await request('/associations/setup', { name: 'Fondazione Aurora E2E', slug: 'aurora-e2e', email: 'e2e@example.invalid', password: 'E2e-Only-Password42!', type: 'APS', taxCode: '12345678901', adminName: 'Amministrazione E2E', adminUsername: 'admin' });
  await signIn(api, assoc.id, 'admin', 'E2e-Only-Password42!');
  const user = await request('/v1/users', { firstName: 'Elena', lastName: 'Verdi', email: 'elena@example.invalid', taxCode: 'VRDLNE90A41H501X', birthDate: '1990-01-01', gender: 'F' });
  const membership = await request('/v1/memberships', { user: { id: user.id }, association: { id: assoc.id }, role: 'MEMBER', status: 'ACTIVE', joinDate: '2026-01-01' });
  const activity = await request('/v1/activities', { associationId: assoc.id, name: 'Laboratorio cultura', category: 'COURSE', startDate: '2026-01-01', cost: 25, isActive: true });
  await request(`/v1/activities/${activity.id}/participants`, { user: { id: user.id }, registrationDate: '2026-01-01', isActive: true });
  const event = await request('/v1/events', { associationId: assoc.id, name: 'Incontro annuale', type: 'SOCIAL', startDatetime: '2027-11-20T18:00:00', endDatetime: '2027-11-20T20:00:00', status: 'PLANNED', costMember: 10, costNonMember: 20 });
  const assembly = await request('/v1/assemblies', { associationId: assoc.id, title: 'Assemblea ordinaria', date: '2027-11-21T18:00:00', type: 'ORDINARY', status: 'PLANNED' });
  const item = await request('/v1/inventory', { associationId: assoc.id, name: 'Proiettore', inventoryCode: 'INV-E2E', quantity: 2, status: 'AVAILABLE', condition: 'GOOD', currentValue: 200 });
  const volunteer = await request('/v1/volunteers', { userId: user.id, associationId: assoc.id, skills: 'Accoglienza', status: 'ACTIVE' }, 'POST', { 'X-Association-Id': String(assoc.id) });
  await request('/v1/payment-methods', { associationId: assoc.id, name: 'Contanti E2E', type: 'CASH', active: true, hasCommission: false });
  const budget = await request('/v1/budgets', { associationId: assoc.id, title: 'Budget annuale E2E', year: 2026 });
  app = await electron.launch({ args: ['--no-sandbox', path.join(__dirname, 'ui-electron.cjs')], env: { ...process.env, ASSOCIAGO_E2E_API: api, ASSOCIAGO_E2E_DATA_PATH: dataPath, ASSOCIAGO_E2E_SUPPORT_DUE: '1', ASSOCIAGO_E2E_USER_DATA: path.join(dataPath, 'electron') }, timeout: 30000 });
  page = await app.firstWindow();
  page.setDefaultTimeout(10000);
  const errors = [];
  const httpFailures = [];
  page.on('response', response => {
    if (response.url().includes('/api/') && response.status() >= 400 && !response.url().endsWith('/logo')) {
      httpFailures.push(`${response.status()} ${response.url()}`);
    }
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => dialog.accept());
  await page.evaluate(assoc => {
    localStorage.setItem('associago_associations_list', JSON.stringify([{ id: assoc.id, nome: assoc.name, email: assoc.email, tipo: assoc.type }]));
    localStorage.setItem('associago_language', 'it');
  }, assoc);
  await page.reload();
  await check('Accesso con password su backend reale', async () => {
    await page.getByText(assoc.name, { exact: true }).click();
    await page.locator('#login-username').fill('admin');
    await page.locator('input[type=password]').fill('E2e-Only-Password42!');
    await page.locator('button[type=submit]').click();
    await expect(page.locator('.jl-sidebar')).toBeVisible(); await ready();
  });
  await check('Invito mensile a sostenere il progetto dopo l\'accesso', async () => {
    const appeal = page.getByTestId('support-appeal');
    await expect(appeal).toBeVisible();
    await expect(appeal.getByRole('heading', { name: t('support.appeal.title') })).toBeVisible();
    const donate = page.getByTestId('support-appeal-donate');
    const paypal = 'https://www.paypal.com/paypalme/lorenzodemarco92';
    // 10 € is suggested and preselected; every tier sets the amount, "other" leaves it to PayPal.
    await expect(page.getByTestId('support-tier-10')).toBeChecked();
    await expect(donate).toHaveAttribute('href', `${paypal}/10EUR`);
    await expect(appeal).toContainText(t('support.appeal.tier10'));
    await page.getByText(t('support.appeal.other'), { exact: true }).click();
    await expect(donate).toHaveAttribute('href', paypal);
    await expect(appeal).toContainText(t('support.appeal.tierOther'));
    await page.getByTestId('support-tier-25').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByTestId('support-tier-10')).toBeChecked();
    await page.locator('label', { has: page.getByTestId('support-tier-5') }).click();
    await expect(donate).toHaveAttribute('href', `${paypal}/5EUR`);
    await donate.click();
    await expect.poll(() => app.evaluate(() => globalThis.lastExternalUrl)).toBe(`${paypal}/5EUR`);
    await expect(appeal.getByRole('heading', { name: t('support.appeal.thanksTitle') })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(appeal).toBeHidden();
    // Once per month: logging in again in the same session does not show it again.
    assert.equal(await page.evaluate(() => window.api.claimSupportReminder()), null);
  });
  // On demand from the rail (as in LibrePM): the same appeal, fresh, without the "just updated" line, and the cadence untouched.
  await check('Sostieni AssociaGo dalla barra laterale, quando si vuole', async () => {
    const trigger = page.locator('.jl-sidebar').getByRole('button', { name: t('support.trigger'), exact: true });
    await trigger.click();
    const appeal = page.getByTestId('support-appeal');
    await expect(appeal.getByRole('heading', { name: t('support.appeal.title') })).toBeVisible();
    await expect(appeal.locator('.ag-appeal-updated')).toHaveCount(0);
    await expect(page.getByTestId('support-tier-10')).toBeChecked();
    await axe('invito a sostenere a richiesta', '[data-testid="support-appeal"]');
    await page.keyboard.press('Escape');
    await expect(appeal).toBeHidden(); await expect(trigger).toBeFocused();
    assert.equal(await page.evaluate(() => window.api.claimSupportReminder()), null);
  });
  await check('Informativa privacy: avviso al primo accesso ai soci e modello ODT comune', async () => {
    await nav('members');
    const notice = page.getByTestId('privacy-notice');
    await expect(notice).toBeVisible();
    // The first time there is no way around the acknowledgement.
    await expect(notice.getByRole('button', { name: t('common.cancel'), exact: true })).toHaveCount(0);
    const confirm = page.getByTestId('privacy-notice-confirm');
    await expect(confirm).toBeDisabled();
    await app.evaluate(() => { globalThis.lastDownload = null; });
    await page.getByTestId('privacy-template-download').click();
    await expect.poll(() => app.evaluate(() => globalThis.lastDownload?.state)).toBe('completed');
    const odt = await app.evaluate(() => globalThis.lastDownload.destination);
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(odt)).digest('hex'), '4477ef67fb6979a2e049ec4bdfeae87bde0a2d3cb9ca5866da20f063b00bf474');
    await page.getByTestId('privacy-notice-check').check();
    await confirm.click();
    await expect(notice).toBeHidden();
    await nav('dashboard'); await nav('members');
    await expect(page.getByTestId('privacy-notice')).toHaveCount(0);
    await page.getByTestId('privacy-notice-open').click();
    await expect(page.getByTestId('privacy-notice')).toBeVisible();
    await page.getByTestId('privacy-notice').getByRole('button', { name: t('common.cancel'), exact: true }).click();
    await expect(page.getByTestId('privacy-notice')).toBeHidden();
  });
  const routes = ['dashboard','members','register','data-review','activities','events','fiscal','assemblies','inventory','volunteers','attendance','coupons','budget','balance','certificates','communications','manual','settings'];
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.locator('.top-header').getByRole('button', { name: t('common.dark'), exact: true }).click();
    for (const id of routes) await check(`Navigazione ${theme}: ${id}`, async () => {
      await nav(id);
      await expect(page.locator(`[data-nav-id="${id}"]`)).toHaveAttribute('aria-current', 'page');
      assert.equal(errors.length, 0, errors.join('\n'));
      assert.ok(await page.locator('.jl-content').evaluate(element => element.scrollWidth <= element.clientWidth + 2), 'Horizontal page overflow');
      await axe(`${theme} ${id}`);
    });
    await nav('dashboard'); await page.screenshot({ animations: 'disabled', path: path.join(artifacts, `dashboard-${theme}.png`) });
    await nav('members'); await page.screenshot({ animations: 'disabled', path: path.join(artifacts, `members-${theme}.png`) });
  }
  await check('Tema persistente dopo reload e accesso', async () => {
    assert.equal(await page.evaluate(() => localStorage.getItem('associago_theme')), 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
    await page.getByText(assoc.name, { exact: true }).click();
    await expect(page.locator('#login-username')).toHaveValue('admin');
    await page.locator('input[type=password]').fill('E2e-Only-Password42!'); await page.locator('button[type=submit]').click(); await ready();
  });
  await check('Navigazione compressa: tutte destinazioni accessibili', async () => {
    await page.locator('.jl-collapse-btn').click();
    for (const id of routes) await nav(id);
    await page.locator('.jl-collapse-btn').click();
  });
  await check('Palette: tutte destinazioni, tastiera, ricerca senza risultati', async () => {
    for (const id of routes) {
      await page.locator('.ag-search-trigger').click();
      await page.locator(`[data-command-id="${id}"]`).click();
      // The palette fades out; under load it can still cover the page for a moment.
      await expect(page.locator('.command-palette-modal')).toHaveCount(0);
      await expect(page.locator('.jl-content')).toHaveAttribute('data-page', id); await ready();
    }
    await page.keyboard.press('Control+k');
    await page.locator('.command-palette-modal input').fill('zzzzzz'); await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-command-id]')).toHaveCount(0);
    await page.keyboard.press('Escape');
  });
  await nav('dashboard');
  await check('Dashboard: tutti KPI, attività e azioni rapide', async () => {
    await expect(page.locator('.ag-dashboard-kpis .card')).toHaveCount(3);
    for (const id of ['members', 'fiscal', 'events']) {
      await page.locator('.ag-kpi-link').getByRole('button', { name: t(`nav.${id}`) }).click(); await ready();
      await expect(page.locator('.jl-content')).toHaveAttribute('data-page', id); await nav('dashboard');
    }
    await button('dashboard.viewAll').click(); await expect(button('dashboard.less')).toHaveAttribute('aria-expanded', 'true'); await button('dashboard.less').click();
    await modal('dashboard.registerNewMember'); await modal('dashboard.createEvent'); await button('dashboard.recordPayment').click(); await ready();
    await expect(page.locator('.jl-content')).toHaveAttribute('data-page','fiscal');
  });
  for (const [id, label] of [['members','members.addMember'], ['activities','activities.addActivity'], ['events','events.addEvent'], ['assemblies','assemblies.newAssembly'], ['inventory','inventory.addItem'], ['volunteers','volunteers.addVolunteer'], ['coupons','coupons.addCoupon']]) {
    await check(`Apertura modulo: ${id}`, async () => { await nav(id); await modal(label); });
  }
  await check('Soci: modifica persistente e rinnovo senza duplicati', async () => {
    await nav('members'); const row = page.locator('tbody tr').filter({ hasText: 'Elena' });
    await row.getByRole('button', { name: t('common.edit'), exact: true }).click();
    await expect(page.locator('.modal [name=firstName]')).toHaveValue('Elena');
    await page.locator('.modal [name=firstName]').fill('Elena aggiornata'); await page.locator('.modal button[type=submit]').click();
    await expect(page.locator('.modal.show')).toHaveCount(0); await expect(page.locator('tbody')).toContainText('Elena aggiornata');
    const all = await request(`/v1/memberships/association/${assoc.id}`); assert.equal(all.length, 1); assert.equal(all[0].user.firstName, 'Elena aggiornata');
    await page.locator('tbody tr').getByRole('button', { name: t('members.renewMembership'), exact: true }).click();
    await confirmDialog('confirm.renew.action');
    await expect.poll(async () => (await request(`/v1/memberships/${membership.id}`)).expirationDate).not.toBeNull();
  });
  for (const [id, title] of [['activities','Laboratorio cultura'],['events','Incontro annuale'],['assemblies','Assemblea ordinaria'],['inventory','Proiettore'],['volunteers','Elena aggiornata Verdi']]) {
    // One registry: the volunteer shows the person's current name, renamed above.
    await check(`Dettagli e schede: ${id}`, async () => {
      await nav(id); await page.locator('tbody tr').filter({ hasText: title }).getByRole('button',{ name:t('common.viewDetails'), exact:true }).click();
      await ready();
      const detailActions = {
        activities: [['common.participants','common.addParticipant'],['activities.schedule','activities.addSchedule'],['activities.instructors','activities.addInstructor'],['activities.costs','activities.addCost']],
        events: [['common.participants','common.addParticipant']],
        assemblies: [['common.participants','assemblies.registerPresence'],['assemblies.motions','assemblies.addMotion'],['common.documents','assemblies.addDocument']],
        inventory: [['inventory.loansHistory','inventory.registerLoan']],
        volunteers: [['volunteers.shifts','volunteers.addShift'],['common.expenses','volunteers.addExpense']]
      };
      for (const [tab, action] of detailActions[id]) {
        await page.locator('.jl-content .nav-link').filter({hasText:t(tab)}).click();
        await modal(action);
      }
      await tabs();
    });
  }
  await check('Assemblee, prestiti e turni: salvataggi reali', async () => {
    for (const [id, title, tab, action] of [
      ['assemblies','Assemblea ordinaria','common.participants','assemblies.registerPresence'],
      ['inventory','Proiettore','inventory.loansHistory','inventory.registerLoan'],
      ['volunteers','Elena aggiornata Verdi','volunteers.shifts','volunteers.addShift']
    ]) {
      await nav(id);
      await page.locator('tbody tr').filter({hasText:title}).getByRole('button',{name:t('common.viewDetails'),exact:true}).click(); await ready();
      await page.locator('.jl-content .nav-link').filter({hasText:t(tab)}).click(); await button(action).click();
      if (id === 'volunteers') {
        await page.locator('.modal [name=startTime]').fill('2026-10-16T10:00');
        await page.locator('.modal [name=endTime]').fill('2026-10-16T12:00');
        await page.locator('.modal [name=description]').fill('Turno verificato');
      } else await page.locator('.modal [name=memberId]').selectOption(String(membership.id));
      await page.locator('.modal button[type=submit]').click();
      await expect(page.locator('.modal.show')).toHaveCount(0);
    }
    assert.equal((await request(`/v1/assemblies/${assembly.id}/participants`))[0].userAssociationId,membership.id);
    assert.equal((await request(`/v1/inventory/${item.id}/loans`))[0].userAssociationId,membership.id);
  });
  await check('Presenze: crea, registra, modifica, riapre ed elimina', async () => {
    await nav('attendance'); await button('attendanceUi.newSession').click();
    await page.locator('#session-date').fill('2026-10-16'); await page.locator('#session-startTime').fill('10:00'); await page.locator('#session-endTime').fill('11:00');
    await button('common.save').click(); await expect(page.getByRole('status')).toContainText(t('attendanceUi.saved'));
    await page.getByRole('combobox', { name: 'Stato: Elena aggiornata Verdi' }).selectOption('PRESENT');
    const sessions = await request(`/v1/attendance/activity/${activity.id}`); assert.equal(sessions.length, 1);
    await expect.poll(async () => (await request(`/v1/attendance/session/${sessions[0].id}/records`))[0]?.status).toBe('PRESENT');
    await page.locator('#session-notes').fill('Sessione verificata'); await button('common.save').click();
    await nav('dashboard'); await nav('attendance'); await expect(page.locator('tbody')).toContainText('Sessione verificata');
    await button('attendanceUi.manage').click(); await expect(page.getByRole('combobox', { name:'Stato: Elena aggiornata Verdi' })).toHaveValue('PRESENT');
    await nav('dashboard'); await nav('attendance'); await page.getByRole('button', {name:t('common.delete'),exact:true}).click();
    await confirmDialog('confirm.attendanceSession.action');
    await expect.poll(async () => (await request(`/v1/attendance/activity/${activity.id}`)).length).toBe(0);
  });
  await check('Impostazioni: schede, supporto, backup reale', async () => {
    await nav('settings'); await tabs();
    await page.locator('.nav-link').filter({hasText:t('common.general')}).click(); await ready();
    const support = page.getByTestId('support-associago');
    await expect(support).toHaveAttribute('href','https://www.paypal.com/paypalme/lorenzodemarco92');
    await support.click(); await expect.poll(() => app.evaluate(() => globalThis.lastExternalUrl)).toBe('https://www.paypal.com/paypalme/lorenzodemarco92');
    await button('settings.backupNow').click();
    await expect(page.locator('.alert-success').first()).toBeVisible();
    const backups = fs.readdirSync(path.join(dataPath,'backups')); assert.equal(backups.length,1);
    const backupBytes = fs.readFileSync(path.join(dataPath,'backups',backups[0]));
    if (remoteConfig) { const snapshot=JSON.parse(backupBytes); assert.equal(snapshot.database,'MariaDB'); assert.ok(snapshot.tables.find(table=>table.name==='users').rows.length>0); }
    else assert.equal(backupBytes.subarray(0,16).toString(),'SQLite format 3\u0000');
    // B-10: the export is a consistent snapshot downloaded through the backend, never the live file.
    await app.evaluate(()=>{globalThis.lastDownload=null;});
    await page.getByTestId('export-database').click();
    await expect.poll(()=>app.evaluate(()=>globalThis.lastDownload?.state),{timeout:15000}).toBe('completed');
    const exported=fs.readFileSync(await app.evaluate(()=>globalThis.lastDownload.destination));
    if (remoteConfig) assert.equal(JSON.parse(exported).database,'MariaDB');
    else assert.equal(exported.subarray(0,16).toString(),'SQLite format 3\u0000');
    // The restore needs the main process (dialog, backend restart): not offered in this harness.
    await expect(page.getByTestId('restore-database')).toHaveCount(0);
    await page.screenshot({ animations: 'disabled',path:path.join(artifacts,'settings-dark.png')});
  });
  await check('Backup automatico e registro delle richieste sui dati personali', async () => {
    await nav('settings');
    await page.locator('.jl-content .nav-link').filter({hasText:t('common.general')}).click(); await ready();
    const schedule=page.locator('.ag-backup-schedule');
    await expect(schedule.getByTestId('backup-schedule-status')).toBeVisible();
    await expect(schedule.locator('#backup-frequency')).toHaveValue(remoteConfig ? 'OFF' : 'DAILY');
    await schedule.locator('#backup-frequency').selectOption('WEEKLY');
    await schedule.locator('#backup-keep').fill('3');
    await schedule.getByRole('button',{ name:t('common.save'), exact:true }).click();
    await expect(schedule.locator('.alert-success')).toHaveText(t('settings.autoBackup.saved'));
    const saved=await request('/v1/backup/schedule',null,'GET');
    assert.equal(saved.frequency,'WEEKLY'); assert.equal(saved.keep,3);
    await axe('backup automatico');

    await page.locator('.jl-content .nav-link').filter({hasText:t('settings.registry')}).click(); await ready();
    const register=page.locator('section[aria-labelledby="privacy-requests-title"]');
    await register.locator('#privacy-request-name').fill('Persona E2E');
    await register.locator('#privacy-request-type').selectOption('ERASURE');
    await register.locator('#privacy-request-details').fill('Cancellazione dei recapiti');
    await register.getByRole('button',{ name:t('common.add'), exact:true }).click();
    const row=register.getByTestId('privacy-request-row').filter({ hasText:'Persona E2E' });
    await expect(row).toContainText(t('privacyRequests.status.OPEN'));
    await row.getByRole('button',{ name:t('privacyRequests.extend'), exact:true }).click();
    const dialog=page.getByRole('dialog');
    await dialog.locator('#privacy-request-text').fill('Molte richieste in corso');
    await dialog.getByRole('button',{ name:t('privacyRequests.extend'), exact:true }).click();
    await expect(row).toContainText(t('privacyRequests.status.EXTENDED'));
    await row.getByRole('button',{ name:t('privacyRequests.close'), exact:true }).click();
    await dialog.getByLabel(t('privacyRequests.status.COMPLETED')).check();
    await dialog.locator('#privacy-request-text').fill('Recapiti cancellati, dati del libro soci conservati per legge');
    await dialog.getByRole('button',{ name:t('privacyRequests.close'), exact:true }).click();
    await expect(row).toContainText(t('privacyRequests.status.COMPLETED'));
    await expect(row.getByRole('button')).toHaveCount(0);
    await axe('richieste sui dati personali');
    // Named accounts: another association is read with its own administrator's session.
    const other=await request('/associations/setup',{ name:'Altro ente E2E', slug:'altro-ente-e2e', email:'altro@example.invalid', password:'Other-Only-Password42!', type:'APS', taxCode:'98765432109', adminName:'Altro ente', adminUsername:'altro' });
    await signIn(api, other.id, 'altro', 'Other-Only-Password42!'); await signIn(api, assoc.id, 'admin', 'E2e-Only-Password42!');
    const others=await fetch(`${api}/v1/privacy/requests`,{ headers:{ 'X-Association-Id': String(other.id) } }).then(r=>r.json());
    assert.deepEqual(others,[],'Another association sees none of these requests');
  });
  await check('Copia remota in una cartella sincronizzata: backup copiato con impronta, servizi WebDAV', async () => {
    await nav('settings');
    await page.locator('.jl-content .nav-link').filter({hasText:t('common.general')}).click(); await ready();
    const remote=page.locator('.ag-remote-storage');
    await expect(remote.getByTestId('remote-storage-status')).toHaveText(t('remoteStorage.notConfigured'));
    await remote.locator('#remote-provider-folder').check();
    const cloud=fs.mkdtempSync(path.join(dataPath,'cloud-'));
    await remote.locator('#remote-path').fill(cloud);
    await remote.getByRole('button',{ name:t('remoteStorage.test'), exact:true }).click();
    await expect(remote.getByTestId('remote-storage-result')).toHaveText(t('remoteStorage.testOk'));
    await remote.getByRole('button',{ name:t('remoteStorage.save'), exact:true }).click();
    await expect(remote.locator('.alert-success')).toHaveText(t('remoteStorage.saved'));
    await expect(remote.getByTestId('remote-storage-status')).toHaveText(t('remoteStorage.noCopyYet'));
    await axe('copia remota');

    await button('settings.backupNow').click();
    const folder=path.join(cloud,'Suite','AssociaGo','backups');
    const sidecars=()=>fs.existsSync(folder)?fs.readdirSync(folder).filter(f=>f.endsWith('.sha256')):[];
    await expect.poll(()=>sidecars().length,{ message:'backup copied to the synced folder', timeout:20000 }).toBe(1);
    const copy=sidecars()[0].slice(0,-'.sha256'.length);
    const hash=crypto.createHash('sha256').update(fs.readFileSync(path.join(folder,copy))).digest('hex');
    assert.equal(fs.readFileSync(path.join(folder,`${copy}.sha256`),'utf8'),`${hash}  ${copy}\n`);
    assert.deepEqual(fs.readdirSync(folder).filter(f=>f.endsWith('.uploading')),[],'no temporary file left');
    const view=await request('/v1/storage/remote');
    assert.equal(view.provider,'folder'); assert.equal(view.lastFile,copy); assert.equal(view.lastError,null);
    assert.equal(view.hasPassword,false);

    await remote.locator('#remote-provider-webdav').check();
    await remote.locator('#remote-preset').selectOption('pcloud');
    await expect(remote.locator('#remote-url')).toHaveValue('https://ewebdav.pcloud.com/');
    await remote.locator('#remote-url').fill('http://192.168.1.20/dav/');
    await expect(remote.getByText(t('remoteStorage.insecure'))).toBeVisible();
    await axe('copia remota WebDAV');
    await remote.getByRole('button',{ name:t('remoteStorage.forget'), exact:true }).click();
    await expect(remote.getByTestId('remote-storage-status')).toHaveText(t('remoteStorage.notConfigured'));
    assert.ok(fs.existsSync(path.join(folder,copy)),'forgetting the server deletes nothing');
  });

  await check('Economia, certificati, comunicazioni: tutte schede', async () => {
    for (const id of ['fiscal','certificates','communications']) { await nav(id); await tabs(); }
  });
  await check('Budget: dettaglio e righe', async () => { await nav('budget'); await page.getByText('Budget annuale E2E',{exact:true}).click(); await ready(); await expect(page.locator('.jl-content')).toContainText('Budget annuale E2E'); await modal('budget.addLine'); });
  await check('Moduli economia, bilancio, certificati e comunicazioni', async () => {
    for (const [id, labels] of [
      ['fiscal', ['finance.newTransaction','finance.recordRent']],
      ['balance',['balance.computeBalance']],
      ['budget',['budget.newBudget']],
      ['certificates',['common.newTemplate','certificates.issueCertificate']]
    ]) { await nav(id); for (const label of labels) await modal(label); }
  });
  await check('PDF reali (report, ricevuta, confronto, verbale, attestati) e destinatari corretti', async () => {
    const downloadFrom=async (label,locator)=>{
      await app.evaluate(()=>{globalThis.lastDownload=null;});
      await locator.click();
      await expect.poll(()=>app.evaluate(()=>globalThis.lastDownload?.state),{message:`${label}: download not completed`,timeout:15000}).toBe('completed');
      const file=await app.evaluate(()=>globalThis.lastDownload.destination);
      assert.equal(fs.readFileSync(file).subarray(0,4).toString(),'%PDF',`${file} is not a PDF`);
    };
    await nav('activities'); await page.locator('tbody tr').filter({ hasText: 'Laboratorio cultura' }).getByRole('button',{ name:t('common.viewDetails'), exact:true }).click(); await ready();
    await downloadFrom('Report attività',button('activities.report'));
    await request('/v1/finance/transactions',{ associationId: assoc.id, date: new Date().toISOString().slice(0,10), amount: 15, type: 'INCOME', category: 'Quote', description: 'Ricevuta E2E' });
    await nav('fiscal');
    await downloadFrom('Report annuale',page.locator('.jl-content').getByRole('button',{ name:t('finance.annualReport'), exact:true }));
    await downloadFrom('Ricevuta',page.locator('tbody tr').filter({ hasText:'Ricevuta E2E' }).getByTitle(t('finance.downloadReceipt')));
    await page.locator('.jl-content .nav-link').filter({hasText:t('finance.customComparison')}).click();
    await downloadFrom('Confronto annuale',button('finance.exportComparisonPdf'));
    await nav('assemblies'); await page.locator('tbody tr').filter({ hasText: 'Assemblea ordinaria' }).getByRole('button',{ name:t('common.viewDetails'), exact:true }).click(); await ready();
    await downloadFrom('Verbale assemblea',button('assemblies.minutes'));
    const template=await request('/v1/certificates/templates',{ associationId: assoc.id, name: 'Partecipazione E2E', type: 'PARTICIPATION', bodyHtml: '<p>{{firstName}} {{lastName}}</p>' });
    await nav('certificates'); await button('certificates.issueCertificate').click();
    const dialog=page.locator('.modal.show');
    await dialog.locator('select').first().selectOption(String(template.id));
    await dialog.locator('#certificate-recipient').selectOption(String(user.id));
    await dialog.getByRole('button',{ name:t('certificates.issue'), exact:true }).click();
    await expect(dialog).toHaveCount(0);
    await page.locator('.jl-content .nav-link').filter({hasText:t('certificates.issued')}).click();
    const row=page.locator('tbody tr').filter({ hasText: 'Verdi' }).first();
    await expect(row).toBeVisible();
    await downloadFrom('PDF attestato',row.getByRole('button'));
    const batch=await request(`/v1/certificates/batch/activity/${activity.id}?templateId=${template.id}&associationId=${assoc.id}`,{});
    const participantUsers=(await request(`/v1/activities/${activity.id}/participants`)).filter(p=>(p.active ?? p.isActive)!==false && p.user).map(p=>p.user.id);
    assert.ok(batch.length>0 && batch.length===participantUsers.length,'Batch must issue one certificate per member participant');
    assert.deepEqual(batch.map(cert=>cert.userId).sort(),participantUsers.sort());
  });
  await check('Attestato: codice di verifica, revoca con motivo, verifica e frequenza minima', async () => {
    const template=await request('/v1/certificates/templates',{ associationId: assoc.id, name: 'Frequenza E2E', type: 'ATTENDANCE', bodyHtml: '<p>{{firstName}} {{lastName}}</p>', minAttendancePercent: 100 });
    const cert=await request(`/v1/certificates/issue?templateId=${template.id}&userId=${user.id}&associationId=${assoc.id}`,{});
    assert.match(cert.verificationCode||'',/^[0-9a-f]{64}$/,'Every new certificate has a verification code');
    await nav('certificates');
    await page.locator('.jl-content .nav-link').filter({hasText:t('certificates.issued')}).click();
    const row=page.locator('tbody tr').filter({ hasText: cert.certificateNumber });
    await expect(row.locator('.ag-status-chip')).toHaveText(t('certificates.status.ISSUED'));
    await row.getByRole('link').click();
    const detail=page.locator('.modal.show').filter({ has: page.locator('#certificate-detail-title') });
    await expect(detail.getByTestId('certificate-code')).toHaveText(cert.verificationCode);
    const revoke=detail.getByRole('button',{ name:t('certificates.revoke'), exact:true });
    await expect(revoke).toBeDisabled();
    await axe('dettaglio attestato','.modal.show');
    await detail.locator('#certificate-withdraw-reason').fill('Dati errati E2E');
    await revoke.click();
    await confirmDialog('certificates.revoke');
    await expect(detail).toHaveCount(0);
    await expect(row.locator('.ag-status-chip')).toHaveText(t('certificates.status.REVOKED'));
    const verify=async (code)=>{
      await page.locator('#certificate-verify-number').fill(cert.certificateNumber);
      await page.locator('#certificate-verify-code').fill(code);
      await page.getByRole('button',{ name:t('certificates.verify'), exact:true }).click();
      return page.locator('.ag-certificate-verify ~ .alert');
    };
    await expect(await verify(cert.verificationCode.toUpperCase())).toContainText('Dati errati E2E');
    await axe('verifica attestato');
    await expect(await verify('0'.repeat(64))).toHaveText(t('certificates.verifyNotFound'));
    const elsewhere=await fetch(`${api}/v1/certificates/${cert.id}/replace`,{ method:'POST', headers:{ 'Content-Type':'application/json', 'X-Association-Id': String(assoc.id + 1000) }, body: JSON.stringify({ reason: 'Altro ente' }) });
    assert.ok(!elsewhere.ok && elsewhere.status<500,`Another association must not replace this certificate (status ${elsewhere.status})`);
    // With a minimum, the batch dialog says who reaches it before issuing.
    await button('certificates.issueCertificate').click();
    const dialog=page.locator('.modal.show');
    await dialog.locator('#certificate-list-template-id').selectOption(String(template.id));
    await dialog.locator('#certificate-list-activity-id').selectOption(String(activity.id));
    await expect(dialog.getByTestId('certificate-eligibility')).toBeVisible();
    await axe('frequenza minima','.modal.show');
    await dialog.getByRole('button',{ name:t('common.cancel'), exact:true }).click();
    await expect(dialog).toHaveCount(0);
  });
  await check('Documenti: nome dal backend, numero nel registro, verifica di un file intatto o modificato', async () => {
    await nav('fiscal');
    await app.evaluate(()=>{globalThis.lastDownload=null;});
    await page.locator('tbody tr').filter({ hasText:'Ricevuta E2E' }).first().getByTitle(t('finance.downloadReceipt')).click();
    await expect.poll(()=>app.evaluate(()=>globalThis.lastDownload?.state),{message:'receipt download not completed',timeout:15000}).toBe('completed');
    const file=await app.evaluate(()=>globalThis.lastDownload.destination);
    assert.match(path.basename(file),/^ricevuta_\d+_\d{8}_\d{6}\.pdf$/,'The backend names the file: type, detail, date and time');
    const [latest]=await request('/v1/documents/exports?limit=1',null,'GET',{ 'X-Association-Id': String(assoc.id) });
    assert.equal(latest.fileName,path.basename(file),'The download is the latest registered document');
    await nav('settings');
    await page.locator('.jl-content .nav-link').filter({hasText:t('auditLog.tab')}).click(); await ready();
    const register=page.locator('section[aria-labelledby="document-register-title"]');
    await expect(register.locator('tbody tr').filter({ hasText: latest.number })).toBeVisible();
    await register.locator('#document-verify-file').setInputFiles(file);
    await expect(register.locator('.alert-success')).toContainText(latest.number);
    await axe('documenti esportati');
    const changed=path.join(path.dirname(file),'ricevuta-modificata.pdf');
    fs.writeFileSync(changed,Buffer.concat([fs.readFileSync(file),Buffer.from('\n%modified\n')]));
    await register.locator('#document-verify-file').setInputFiles(changed);
    await expect(register.locator('.alert-warning')).toContainText('ricevuta-modificata.pdf');
  });
  await check('Una tabella più larga del suo spazio si scorre da tastiera', async () => {
    const frame=page.locator('.ag-data-table-frame > .table-responsive').first();
    await expect(frame).not.toHaveAttribute('tabindex');
    const wide=await page.addStyleTag({ content:'.ag-data-table--wide { min-width: 120rem; }' });
    await expect(frame).toHaveAttribute('tabindex','0');
    await expect(frame).toHaveAccessibleName(t('table.scroll'));
    await axe('tabella che scorre');
    await frame.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(()=>frame.evaluate(node=>node.scrollLeft)).toBeGreaterThan(0);
    await wide.evaluate(node=>node.remove());
    await expect(frame).not.toHaveAttribute('tabindex');
  });
  await check('Excel reali (libro soci, movimenti, registro attività) e solo dell\'ente attivo', async () => {
    const spreadsheet=async (label,locator)=>{
      await app.evaluate(()=>{globalThis.lastDownload=null;});
      await locator.click();
      await expect.poll(()=>app.evaluate(()=>globalThis.lastDownload?.state),{message:`${label}: download not completed`,timeout:15000}).toBe('completed');
      const file=fs.readFileSync(await app.evaluate(()=>globalThis.lastDownload.destination));
      assert.equal(file.subarray(0,2).toString(),'PK',`${label} is not an xlsx file`);
      // Entry names are stored uncompressed: the data sheets and the notice sheet are all there.
      const entries=file.toString('latin1');
      for (const part of ['[Content_Types].xml','xl/workbook.xml','xl/worksheets/sheet1.xml','xl/worksheets/sheet2.xml']) assert.ok(entries.includes(part),`${label}: ${part} missing`);
      return entries;
    };
    await nav('register');
    const registerItem=page.getByTestId('register-export-xlsx');
    if (!(await registerItem.isVisible())) await page.locator('.jl-content .ag-overflow-toggle').click();
    await spreadsheet('Libro soci',registerItem);
    await nav('fiscal');
    const movements=await spreadsheet('Movimenti',page.locator('.jl-content').getByRole('button',{ name:t('finance.movementsSpreadsheet'), exact:true }));
    assert.ok(movements.includes('xl/worksheets/sheet3.xml'),'Movimenti: summary or notice sheet missing');
    await axe('excel movimenti');
    await nav('activities'); await page.locator('tbody tr').filter({ hasText: 'Laboratorio cultura' }).getByRole('button',{ name:t('common.viewDetails'), exact:true }).click(); await ready();
    const register=await spreadsheet('Registro attività',button('activities.reportSpreadsheet'));
    assert.ok(register.includes('xl/worksheets/sheet3.xml'),'Registro attività: attendance or notice sheet missing');
    await axe('excel attività');
    const elsewhere=await fetch(`${api}/v1/reports/activities/${activity.id}/xlsx`,{ headers:{ 'X-Association-Id': String(assoc.id + 1000) } });
    assert.ok(!elsewhere.ok && elsewhere.status<500,`Another association must not export this activity (status ${elsewhere.status})`);
  });
  await check('Comunicazioni: messaggi e modelli raggiungibili', async () => {
    await nav('communications'); await modal('communications.newMessage');
    await page.locator('.jl-content .nav-link').filter({hasText:t('common.templates')}).click(); await modal('common.newTemplate');
  });
  // RD-08: communications and certificate templates are written with a structured editor, not raw HTML.
  await check('Editor strutturato: formattazione, campi, collegamenti sicuri, tastiera', async () => {
    await nav('communications');
    await page.locator('.jl-content .nav-link').filter({hasText:t('common.templates')}).click();
    await button('common.newTemplate').click();
    const dialog = page.locator('.modal.show');
    await dialog.getByLabel(t('common.name'), { exact: true }).fill('Modello editor E2E');
    await dialog.getByLabel(t('communications.subject'), { exact: true }).fill('Benvenuto');
    const editor = dialog.getByRole('textbox', { name: t('communications.messageBody') });
    const tool = key => dialog.getByRole('toolbar', { name: t('editor.toolbar') }).getByRole('button', { name: t(key), exact: true });
    await editor.click(); await page.keyboard.type('Ciao ');
    await page.keyboard.press('Control+B'); await page.keyboard.type('importante');
    await expect(tool('editor.bold')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Control+B'); await page.keyboard.type(' ');
    await expect(tool('editor.bold')).toHaveAttribute('aria-pressed', 'false');
    // The toolbar is one tab stop reached with Alt+F10; arrows move inside it.
    await page.keyboard.press('Alt+F10'); await expect(tool('editor.heading')).toBeFocused();
    await page.keyboard.press('ArrowRight'); await expect(tool('editor.bold')).toBeFocused();
    await page.keyboard.press('End');
    const fields = dialog.getByRole('button', { name: t('editor.insertField') });
    await expect(fields).toBeFocused();
    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: new RegExp(t('editor.field.name')) }).click();
    await expect(editor).toContainText('{{name}}');
    await expect(editor).toBeFocused();
    // A link must be a web page or an e-mail address.
    await page.keyboard.press('Control+K');
    const address = dialog.getByLabel(t('editor.linkAddress'));
    await address.fill('javascript:alert(1)'); await address.press('Enter');
    await expect(dialog.getByText(t('editor.linkInvalid'))).toBeVisible();
    await address.fill('https://example.org'); await address.press('Enter');
    await expect(editor.locator('a[href="https://example.org"]')).toHaveCount(1);
    await axe('editor strutturato', '.modal.show');
    await button('common.create', dialog).click();
    await expect(page.locator('.modal.show')).toHaveCount(0);
    const saved = (await request(`/v1/communications/templates?associationId=${assoc.id}`)).find(x => x.name === 'Modello editor E2E');
    assert.match(saved.bodyHtml, /<(b|strong)>importante<\/(b|strong)>/);
    assert.match(saved.bodyHtml, /\{\{name\}\}/);
    assert.match(saved.bodyHtml, /href="https:\/\/example\.org"/);
    assert.doesNotMatch(saved.bodyHtml, /javascript:/);
  });
  await check('Consensi: registro nella scheda, messaggi informativi solo a chi ha acconsentito', async () => {
    // The consent registry lives in the member form; its button must not submit that form.
    await nav('members');
    await page.locator('tbody tr').filter({ hasText: 'Elena' }).getByRole('button', { name: t('common.edit'), exact: true }).click();
    const form = page.locator('.modal.show');
    const consents = form.getByRole('region', { name: t('consents.title') });
    await expect(consents.getByText(t('consents.none'))).toBeVisible();
    await expect(consents.getByLabel(t('consents.typeLabel'))).toHaveValue('COMMUNICATIONS_EMAIL');
    await consents.getByLabel(t('consents.expiresOnOptional')).fill('2099-12-31');
    await consents.getByLabel(t('consents.expiresOnOptional')).press('Enter');
    await expect(form).toBeVisible();
    await consents.getByRole('button', { name: t('consents.record'), exact: true }).click();
    const row = consents.locator('tbody tr').filter({ hasText: t('consents.type.COMMUNICATIONS_EMAIL') });
    await expect(row).toContainText(t('consents.state.ACTIVE'));
    await expect(row).toContainText('2099');
    await axe('consensi', '.modal.show');
    await form.locator('.btn-close').click(); await expect(page.locator('.modal.show')).toHaveCount(0);
    const [consent] = await request(`/v1/members/${user.id}/consents`, undefined, 'GET', { 'X-Association-Id': String(assoc.id) });
    assert.equal(consent.consentType, 'COMMUNICATIONS_EMAIL'); assert.equal(consent.lawfulBasis, 'CONSENT'); assert.equal(consent.active, true);

    // An informational message goes only to people with a valid consent.
    await nav('communications');
    await button('communications.newMessage').click();
    const dialog = page.locator('.modal.show');
    await expect(dialog.locator('#communication-purpose-INSTITUTIONAL')).toBeChecked();
    await dialog.getByLabel(t('communications.subject'), { exact: true }).fill('Notiziario E2E');
    await dialog.locator('#communication-purpose-INFORMATIONAL').check();
    await dialog.getByRole('textbox', { name: t('communications.messageBody') }).click(); await page.keyboard.type('Novità del mese');
    await axe('scopo del messaggio', '.modal.show');
    await button('common.create', dialog).click(); await expect(page.locator('.modal.show')).toHaveCount(0);
    const saved = (await request(`/v1/communications?associationId=${assoc.id}`)).find(c => c.subject === 'Notiziario E2E');
    assert.equal(saved.purpose, 'INFORMATIONAL');
    await page.locator('.jl-content').getByRole('button', { name: 'Notiziario E2E', exact: true }).click();
    await button('communications.resolveRecipients').click();
    await expect(page.locator('.jl-content tbody tr').filter({ hasText: 'elena@example.invalid' })).toContainText(t('statusCode.PENDING'));
    await expect(button('communications.send')).toBeEnabled();

    // Withdrawn consent: the next list leaves the person out, with the reason, and nothing can be sent.
    await nav('members');
    await page.locator('tbody tr').filter({ hasText: 'Elena' }).getByRole('button', { name: t('common.edit'), exact: true }).click();
    await page.locator('.modal.show').getByRole('region', { name: t('consents.title') }).getByRole('button', { name: new RegExp(t('consents.revokeAction')) }).click();
    await confirmDialog('consents.revokeAction');
    await expect(page.locator('.modal.show').getByRole('region', { name: t('consents.title') }).locator('tbody tr').first()).toContainText(t('consents.state.REVOKED'));
    await page.locator('.modal.show .btn-close').click(); await expect(page.locator('.modal.show')).toHaveCount(0);
    await nav('communications');
    await page.locator('.jl-content').getByRole('button', { name: 'Notiziario E2E', exact: true }).click();
    await button('communications.resolveRecipients').click();
    await expect(page.locator('.jl-content tbody tr').filter({ hasText: 'elena@example.invalid' })).toContainText(t('communications.excludedNoConsent'));
    await expect(page.locator('.jl-content .ag-consent-note')).toContainText(t('communications.purposeHint.INFORMATIONAL'));
    await expect(button('communications.send')).toBeDisabled();
    await axe('destinatari esclusi', '.jl-content');
  });
  await check('Soci: ricerca e importazione CSV', async () => {
    await nav('members');
    const search = page.getByPlaceholder(t('members.searchMembers'));
    await search.fill('nessun-socio'); await expect(page.locator('tbody')).not.toContainText('Elena');
    await search.fill('Elena'); await expect(page.locator('tbody')).toContainText('Elena');
    await button('dataTransfer.show').click(); await expect(page.locator('.jl-content input[type=file]')).toBeVisible();
  });
  await check('CSV e JSON: esempi, anteprima, import, export e duplicati', async () => {
    const panel=page.getByTestId('member-data-transfer');
    const download=async id => {
      await app.evaluate(()=>{globalThis.lastDownload=null;});
      await page.getByTestId(id).click();
      await expect.poll(()=>app.evaluate(()=>globalThis.lastDownload?.state)).toBe('completed');
      return await app.evaluate(()=>globalThis.lastDownload.destination);
    };
    const jsonPath=await download('template-json');
    const json=JSON.parse(fs.readFileSync(jsonPath));
    json.rows[0].first_name='Èlisa'; json.rows[0].last_name='D’Amico'; json.rows[0].email='elisa@example.invalid';
    json.rows[0].notes='Accenti; virgolette "verificate"\nSeconda riga';
    fs.writeFileSync(jsonPath,JSON.stringify(json));
    const importFile=async (target, expectedSkipped=0) => {
      await panel.locator('input[type=file]').setInputFiles(target);
      await panel.getByRole('button',{name:t('members.generatePreview'),exact:true}).click();
      await expect(panel.getByRole('status')).toContainText(t('members.previewGeneratedSuccessfully'));
      await panel.getByRole('button',{name:t('members.confirmImport'),exact:true}).click();
      await expect(panel.getByRole('status')).toContainText(t('members.importCompleted'));
      if(expectedSkipped) await expect(panel.getByRole('status')).toContainText(`Duplicate: ${expectedSkipped}`);
    };
    await importFile(jsonPath);
    const exportPath=await download('export-json');
    const exported=JSON.parse(fs.readFileSync(exportPath));
    assert.deepEqual(exported.rows.find(row=>row.email==='elisa@example.invalid'),json.rows[0]);
    // The CSV template holds the same example with the same tax code as the edited JSON row:
    // one registry, the tax code is the identity, so it is the same person and already a member.
    const csvPath=await download('template-csv'); await importFile(csvPath,1);
    // Elena and Èlisa: every row of the export is already a member.
    const exportCsv=await download('export-csv'); await importFile(exportCsv,2);
    // OpenDocument first: the .ods template and export read back, nothing duplicated.
    const odsTemplate=await download('template-ods'); assert.ok(odsTemplate.endsWith('.ods'));
    assert.equal(fs.readFileSync(odsTemplate).subarray(30,38).toString(),'mimetype');
    const exportOds=await download('export-ods'); assert.ok(exportOds.endsWith('.ods')); await importFile(exportOds,2);
    assert.equal((await request(`/v1/memberships/association/${assoc.id}`)).length,2);
    const invalid=path.join(dataPath,'invalid.json');json.rows[0].first_name='';fs.writeFileSync(invalid,JSON.stringify(json));
    await panel.locator('input[type=file]').setInputFiles(invalid);
    await panel.getByRole('button',{name:t('members.generatePreview'),exact:true}).click();
    await expect(panel.getByRole('button',{name:t('members.confirmImport'),exact:true})).toBeDisabled();
  });
  await check('Tabella dati: ordinamento, pagine e apertura da tastiera', async () => {
    await nav('members'); await page.getByPlaceholder(t('members.searchMembers')).fill('');
    const table = page.locator('.jl-content .ag-data-table');
    const nameHeader = table.locator('thead th').first();
    // Members sort by surname by default; the header button flips the order and says so with aria-sort.
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    const names = () => table.locator('tbody tr .ag-cell-link').allInnerTexts();
    const before = await names();
    await nameHeader.getByRole('button').click();
    await expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    await expect.poll(names).toEqual([...before].reverse());
    await nameHeader.getByRole('button').click();
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    // The name is a real button: from the keyboard it opens the member.
    const first = table.locator('tbody tr .ag-cell-link').first();
    await first.focus(); await page.keyboard.press('Enter');
    await expect(page.locator('.modal.show')).toBeVisible();
    await page.keyboard.press('Escape'); await expect(page.locator('.modal.show')).toHaveCount(0);
    await axe('tabella dati dei soci', '.ag-data-table');
  });
  await check('Tabella dati: movimenti dal più recente, descrizione apre la modifica', async () => {
    await nav('fiscal');
    const table = page.locator('.jl-content .ag-data-table');
    await expect(table.locator('thead th').nth(1)).toHaveAttribute('aria-sort', 'descending');
    const description = table.locator('tbody tr').filter({ hasText: 'Ricevuta E2E' }).locator('.ag-cell-link');
    await description.focus(); await page.keyboard.press('Enter');
    await expect(page.locator('.modal.show')).toBeVisible();
    await page.keyboard.press('Escape'); await expect(page.locator('.modal.show')).toHaveCount(0);
    await axe('tabella dei movimenti', '.ag-data-table');
  });
  await check('Inventario: stato di conservazione e disponibilità scritti per esteso', async () => {
    await nav('inventory'); await page.locator('tbody tr').filter({ hasText: 'Proiettore' }).getByRole('button', { name: t('common.viewDetails'), exact: true }).click(); await ready();
    await expect(page.locator('.jl-content')).toContainText(t('inventory.good'));
    await expect(page.locator('.jl-content .ag-status-chip').first()).toContainText(t('statusCode.AVAILABLE'));
    await expect(page.locator('.jl-content')).not.toContainText('GOOD');
    await nav('dashboard');
  });
  await check('Impostazioni: modifica profilo, metodi pagamento, firme e registri', async () => {
    await nav('settings'); await button('settings.editProfile').click();
    await expect(page.locator('.jl-content input').first()).toBeEnabled();
    await button('common.cancel').click();
    await page.locator('.jl-content .nav-link').filter({hasText:t('settings.finance')}).click(); await ready();
    await button('settings.addMethod').click(); await expect(page.locator('input[name=name]')).toBeVisible(); await button('common.cancel').click();
    for (const label of ['settings.registry','settings.signatures']) {
      await page.locator('.jl-content .nav-link').filter({hasText:t(label)}).click(); await ready();
      await expect(page.locator('.jl-content input').first()).toBeVisible();
    }
  });
  await check('Assistenti IA: scheda e finestre accessibili nei due temi e in una finestra stretta', async () => {
    await nav('settings'); await page.locator('.jl-content .nav-link').filter({hasText:t('assistants.tab')}).click(); await ready();
    const panel = page.getByTestId('assistants');
    const dialog = page.locator('.modal.show:not(.ag-confirm)');
    const size = value => app.evaluate(({BrowserWindow}, both) => BrowserWindow.getAllWindows()[0].setSize(...both), value);
    const theme = await page.locator('html').getAttribute('data-bs-theme');
    const each = async (where, scope) => {
      for (const next of ['light', 'dark']) {
        await page.evaluate(value => document.documentElement.setAttribute('data-bs-theme', value), next);
        await axe(`${where} ${next}`, scope);
        await page.screenshot({ animations: 'disabled', path: path.join(artifacts, `assistants-${where}-${next}.png`) });
      }
    };
    await each('off');
    await panel.getByLabel(t('assistants.enable')).click(); await confirmDialog('assistants.turnOn');
    await panel.getByLabel(t('assistants.people'), { exact: true }).click(); await confirmDialog('assistants.peopleConfirm');
    await button('assistants.new', panel).click();
    await expect(dialog.getByLabel(t('assistants.scope.people_read'))).not.toBeChecked();
    await each('form', '.modal.show');
    await button('assistants.create', dialog).click();
    await expect(dialog.getByTestId('assistants-config')).toHaveValue(/^claude mcp add --scope user associago .*ASSOCIAGO_TOKEN=ago_/);
    await size([520, 720]);
    await each('ready', '.modal.show');
    assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth), 'The command does not widen the dialog');
    // Leaving without the key is asked for: it cannot be shown again.
    await page.keyboard.press('Escape'); await confirmDialog('assistants.closeAnyway');
    await expect(dialog).toHaveCount(0);
    await each('list');
    assert.ok(await page.locator('.jl-content').evaluate(element => element.scrollWidth <= element.clientWidth + 2), 'Horizontal page overflow');
    await size([1440, 1000]);
    await page.evaluate(value => document.documentElement.setAttribute('data-bs-theme', value), theme);
    await panel.getByLabel(t('assistants.enable')).click();
    await expect(panel).toContainText(t('assistants.stopped'));
  });
  await check('Database: configurazione effettiva e credenziali protette', async () => {
    const state=await request('/v1/database'); assert.equal(state.activeType,remoteConfig?'mariadb':'sqlite'); assert.equal(state.dbPassword,'');
    await nav('settings'); await page.locator('.jl-content .nav-link').filter({hasText:t('settings.database')}).click(); await ready();
    if(remoteConfig) {
      await page.locator('[name=dbPassword]').fill(remoteConfig.dbPassword);
      await button('databaseUi.test').click();
      await expect(page.locator('.alert-success')).toContainText(t('databaseUi.connected'));
      const rejected=await fetch(`${api}/v1/database/test`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...remoteConfig,dbPassword:'Wrong-Password'})});
      assert.equal(rejected.status,400);
    }
    await button('settings.saveDatabaseSettings').click();
    if(remoteConfig) {
      // A remote database restates the privacy duty before saving (DESIGN_BRIEF §6.16).
      await expect(page.getByTestId('privacy-notice')).toBeVisible();
      await page.getByTestId('privacy-notice-check').check(); await page.getByTestId('privacy-notice-confirm').click();
      await expect(page.getByTestId('privacy-notice')).toBeHidden();
    }
    await expect(page.locator('.alert-success')).toContainText(t('databaseUi.saved'));
    assert.equal(JSON.parse(fs.readFileSync(path.join(dataPath,'config.json'))).dbType,remoteConfig?'MARIADB':'SQLITE');
    const result=await request('/v1/database');assert.equal(result.dbPassword,'');
  });
  await check('Interruzione rete: avviso e recupero senza ricaricare app', async () => {
    await page.route('**/api/**', route => route.abort('connectionrefused'));
    await nav('dashboard');
    await expect(page.locator('.jl-main > .alert')).toBeVisible();
    await page.unroute('**/api/**');
    await page.locator('.jl-main > .alert').getByRole('button').click();
    await expect(page.locator('.jl-main > .alert')).toHaveCount(0);
    await button('common.retry').click(); await expect(page.locator('.ag-dashboard-kpis')).toBeVisible();
  });
  await check('Schermo 1366×768 e 1280×720: navigazione senza perdita destinazioni', async () => {
    for (const [width,height] of [[1366,768],[1280,720]]) {
      await app.evaluate(({BrowserWindow}, size) => BrowserWindow.getAllWindows()[0].setSize(...size), [width,height]);
      for (const id of routes) await nav(id);
      await nav('dashboard'); await page.screenshot({ animations: 'disabled',path:path.join(artifacts,`dashboard-${width}.png`)});
    }
  });
  // Narrow space (small window or large zoom): list searches grow with the window, wide tables become one card per row.
  await check('Spazio stretto: ricerca flessibile e tabelle a schede, senza scroll orizzontale', async () => {
    const win = size => app.evaluate(({BrowserWindow}, value) => BrowserWindow.getAllWindows()[0].setSize(...value), size);
    const zoom = factor => app.evaluate(({BrowserWindow}, value) => BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(value), factor);
    // The page actions move into their menu just after a resize: wait for the settled layout. One that stays too wide still fails.
    const noOverflow = message => expect.poll(() => page.locator('.jl-content').evaluate(el => el.scrollWidth <= el.clientWidth + 2), { message }).toBe(true);
    await win([1280, 720]); await nav('members');
    const table = page.locator('.jl-content .ag-data-table--stack').first();
    const firstCell = table.locator('tbody tr').first().locator('td[data-label]').first();
    const labelShown = () => firstCell.evaluate(td => getComputedStyle(td, '::before').content.replace(/"/g, ''));
    assert.equal(await table.evaluate(el => getComputedStyle(el.querySelector('tbody tr')).display), 'table-row', 'wide: a normal table');
    const search = page.locator('.jl-content .ag-list-search');
    assert.ok((await search.boundingBox()).width > 300, 'the search uses the room it has');
    const themeNow = () => page.locator('html').getAttribute('data-bs-theme');
    const toggleTheme = async () => {
      const dark = (await themeNow()) === 'dark';
      await page.locator('.top-header').getByRole('button', { name: t(dark ? 'common.light' : 'common.dark'), exact: true }).click();
      await expect(page.locator('html')).toHaveAttribute('data-bs-theme', dark ? 'light' : 'dark');
    };
    for (const pass of [1, 2]) {
      if (pass === 2) await toggleTheme();
      const theme = await themeNow();
      await win([800, 600]); await zoom(2);
      await expect.poll(() => table.evaluate(el => getComputedStyle(el.querySelector('tbody tr')).display)).toBe('block');
      assert.equal(await labelShown(), await firstCell.getAttribute('data-label'), 'each value shows its column name');
      await expect(table.locator('thead th[aria-sort] .ag-sort').first()).toBeVisible();
      await noOverflow(`no horizontal scroll, ${theme}, 800 px at 200%`);
      for (const id of ['activities', 'events', 'inventory', 'volunteers', 'assemblies']) { await nav(id); await noOverflow(`${id}: no horizontal scroll`); }
      await nav('members');
      assert.ok(await table.evaluate(el => { const box = el.closest('.table-responsive') || el; return box.scrollWidth <= box.clientWidth + 1; }), 'the cards fit their space: no sideways scroll inside the table');
      // Playwright's screenshots crop a zoomed Electron page: Electron captures the whole window instead.
      await table.locator('tbody tr').first().scrollIntoViewIfNeeded();
      const capture = await app.evaluate(async ({BrowserWindow}) => (await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64'));
      fs.writeFileSync(path.join(artifacts, `members-cards-${theme}.png`), Buffer.from(capture, 'base64'));
      await axe(`liste a schede ${theme}`, '.jl-content');
      await zoom(1); await win([1280, 720]);
    }
    await toggleTheme();
    await expect.poll(() => table.evaluate(el => getComputedStyle(el.querySelector('tbody tr')).display)).toBe('table-row');
  });
  // Shell grammar §2.2: view actions stay on one row; with no room the trailing ones move into "More actions".
  await check('Azioni della pagina: una riga a 800 px e menu «Altre azioni» quando manca spazio', async () => {
    const win = size => app.evaluate(({BrowserWindow}, value) => BrowserWindow.getAllWindows()[0].setSize(...value), size);
    const zoom = factor => app.evaluate(({BrowserWindow}, value) => BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(value), factor);
    const toolbar = page.locator('.jl-content .ag-page-toolbar');
    const oneRow = () => toolbar.evaluate(el => {
      const tops = [...el.children].map(child => Math.round(child.getBoundingClientRect().top));
      return new Set(tops).size === 1 && el.scrollWidth <= el.clientWidth + 1;
    });
    await win([800, 600]); await nav('members');
    await expect.poll(oneRow).toBe(true);
    await expect(button('members.addMember')).toBeVisible();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll at 800 px');
    // Icon-only below 1024 px: the search button keeps its name.
    await expect(page.locator('.top-header').getByRole('button', { name: t('navigation.search') })).toBeVisible();
    await axe('barra comandi a 800 px', '.top-header');
    await zoom(2);
    const more = toolbar.getByRole('button', { name: t('toolbar.more') });
    await expect(more).toBeVisible(); await expect.poll(oneRow).toBe(true);
    await expect(button('members.addMember')).toBeVisible();
    await page.screenshot({ animations: 'disabled', path: path.join(artifacts, 'toolbar-overflow.png') });
    await more.click();
    const menu = toolbar.getByRole('menu');
    await expect(menu.getByRole('menuitem', { name: t('privacyNotice.open') })).toBeVisible();
    await axe('menu altre azioni', '.jl-content .ag-page-toolbar');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden(); await expect(more).toBeFocused();
    await zoom(1); await win([1280, 720]);
    await expect(toolbar.getByRole('button', { name: t('toolbar.more') })).toHaveCount(0);
    await expect(button('register.open')).toBeVisible();
    // List states (§8): a search with no match says so, counts in a live region, and "Clear filters" undoes it.
    await nav('members');
    const rows = await page.locator('.jl-content tbody tr').count();
    const search = page.locator('.jl-content').getByRole('textbox', { name: t('members.searchMembers') });
    await search.fill('zzz-nessuna-corrispondenza');
    await expect(page.locator('.jl-content .ag-table-empty')).toContainText(t('list.noResults'));
    await expect(page.locator('.jl-content .ag-result-count')).toHaveText(new RegExp(`^0\\D+\\d+$`));
    await axe('ricerca senza risultati', '.jl-content');
    await button('list.clearFilters').click();
    await expect(search).toHaveValue('');
    await expect(page.locator('.jl-content tbody tr')).toHaveCount(rows);
    await expect(page.locator('.jl-content .ag-result-count')).toHaveText('');
    // Rail context (§2.1): the association being worked on, the same name the breadcrumb starts with.
    await expect(page.locator('.jl-context-name')).toHaveText((await page.locator('.ag-breadcrumb li').first().textContent()).trim());
    // Tiny screen (owner, both apps): below 320 × 480 CSS px the frame stops shrinking and the window scrolls.
    await win([480, 360]); await zoom(2);
    await expect.poll(() => page.evaluate(() => {
      const frame = document.querySelector('.jl-root').getBoundingClientRect();
      return frame.width >= 320 && frame.height >= 480 && document.documentElement.scrollHeight > window.innerHeight;
    })).toBe(true);
    // Below 600 px the icon rail stays (as in LibrePM); its own button opens it over the page and Esc gives the focus back.
    const expand = page.locator('.jl-sidebar').getByRole('button', { name: t('navigation.expand') });
    await expect(page.locator('.jl-sidebar.collapsed [data-nav-id="dashboard"]')).toBeAttached();
    // No separate "Open navigation" button in the bar any more: the rail's own button does it.
    await expect(page.locator('.top-header').getByRole('button', { name: /navigazione/i })).toHaveCount(0);
    await expand.scrollIntoViewIfNeeded(); await expand.click();
    await expect(page.locator('.jl-sidebar.is-overlay')).toBeVisible();
    await expect(page.locator('.jl-sidebar.is-overlay [aria-current="page"]')).toBeFocused();
    await axe('barra laterale sopra la pagina', '.jl-sidebar');
    await page.keyboard.press('Escape');
    await expect(page.locator('.jl-sidebar.is-overlay')).toHaveCount(0);
    await expect(page.locator('.jl-sidebar').getByRole('button', { name: t('navigation.expand') })).toBeFocused();
    await zoom(1); await win([1280, 720]);
    await expect(page.locator('[data-nav-id="dashboard"]')).toBeVisible();
    // The manual has no table wider than a narrow window: long codes wrap instead of scrolling sideways.
    await nav('manual');
    await page.locator('.ag-manual-entry').filter({ hasText: t('manual.chapters.c15') }).click();
    await expect(page.locator('.markdown-body table').first()).toBeVisible();
    await win([600, 700]); await zoom(1.5);
    await expect.poll(() => page.locator('.markdown-body table').evaluateAll(tables => tables.filter(table => table.scrollWidth > table.clientWidth).length)).toBe(0);
    await axe('manuale stretto', '.markdown-body');
    await zoom(1); await win([1280, 720]);
  });
  // B-37 (DS-FRM-003, AUD-17): a failed submit shows a summary with role="alert", gets the focus and links to the fields.
  await check('Moduli: riepilogo errori, obbligatori segnati, link ai campi', async () => {
    await nav('members'); await button('members.addMember').click();
    const form = page.locator('.modal.show');
    await expect(form.locator('.modal-title')).toHaveText(t('modalTitle.member.new'));
    await expect(form.locator('.ag-required-legend')).toBeVisible();
    assert.ok(await form.locator('label.ag-required').count() >= 4);
    await form.locator('[name=firstName]').fill(''); await form.locator('button[type=submit]').click();
    const summary = form.locator('.ag-error-summary[role=alert]');
    await expect(summary).toBeVisible(); await expect(summary).toBeFocused();
    assert.ok(await summary.locator('a').count() >= 3);
    await expect(summary).toContainText(t('common.firstNameIsRequired'));
    await axe('modal errori socio', '.modal.show');
    await summary.locator('a').filter({ hasText: t('common.firstNameIsRequired') }).click();
    await expect(form.locator('[name=firstName]')).toBeFocused();
    await expect(form.locator('[name=firstName]')).toHaveAttribute('aria-invalid', 'true');
    await page.locator('.modal.show .btn-close').click(); await expect(page.locator('.modal.show')).toHaveCount(0);
  });
  // Last of the data checks: the anonymized former member would change the member counts asserted above.
  await check('Conservazione dei dati: dopo 15 anni la persona si anonimizza solo con conferma', async () => {
    const former = await request('/v1/users', { firstName: 'Ugo', lastName: 'Passato', email: 'ugo@example.invalid', taxCode: 'PSSGUO60A01H501Z', birthDate: '1960-01-01' });
    const old = await request('/v1/memberships', { user: { id: former.id }, association: { id: assoc.id }, role: 'MEMBER', status: 'ACTIVE', joinDate: '2001-01-01' });
    await request(`/v1/memberships/${old.id}/cease`, { status: 'RESIGNED', exitDate: '2005-06-30', exitReason: 'Trasferimento' });
    await nav('settings');
    await page.locator('.jl-content .nav-link').filter({hasText:t('settings.registry')}).click(); await ready();
    const panel=page.getByTestId('retention-panel');
    const row=panel.getByTestId('retention-row').filter({ hasText:'Passato Ugo' });
    await expect(row).toBeVisible();
    await expect(row.getByRole('checkbox')).toBeChecked();
    await axe('conservazione dei dati personali');
    const due=(await request('/v1/privacy/retention',null,'GET',{ 'X-Association-Id': String(assoc.id) })).people.length;
    // Only Ugo: the others in the harness are recent or still members.
    await panel.getByLabel(t('retention.selectAll')).uncheck();
    await row.getByRole('checkbox').check();
    await panel.getByRole('button',{ name:t('retention.run'), exact:true }).click();
    const dialog=page.getByRole('dialog');
    await expect(dialog).toContainText(t('retention.confirmMessage'));
    const confirm=dialog.getByRole('button',{ name:t('retention.run'), exact:true });
    await expect(confirm).toBeDisabled();
    await dialog.getByRole('textbox').fill('1');
    await confirm.click();
    await expect(row).toHaveCount(0);
    const person=await request(`/v1/users/${former.id}`,null,'GET',{ 'X-Association-Id': String(assoc.id) });
    assert.match(person.lastName,/^ANON-\d{6}$/); assert.equal(person.taxCode,null); assert.equal(person.email,null);
    assert.ok(person.anonymizedAt,'The person is marked as anonymized');
    const after=(await request('/v1/privacy/retention',null,'GET',{ 'X-Association-Id': String(assoc.id) })).people.length;
    assert.equal(after,due - 1);
  });

  await check('Nessuna eccezione JavaScript non gestita', async () => assert.deepEqual(errors, []));
  await check('Nessun errore HTTP inatteso nelle funzioni visitate', async () => assert.deepEqual(httpFailures, []));
  await check('Zoom: sette livelli, navigazione e persistenza', async () => {
    await nav('settings'); await page.locator('.nav-link').filter({hasText:t('common.general')}).click(); await ready();
    for (const zoom of [25,50,75,100,125,150,200]) {
      await page.locator('#interface-zoom').selectOption(String(zoom));
      await expect.poll(() => app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].webContents.getZoomFactor())).toBeCloseTo(zoom/100, 5);
    }
    for (const id of routes) await nav(id);
    await nav('settings'); await page.locator('.nav-link').filter({hasText:t('common.general')}).click(); await ready();
    await expect(page.locator('#interface-zoom')).toHaveValue('200');
    await page.screenshot({animations:'disabled',path:path.join(artifacts,'zoom-200.png')});
    await page.locator('#interface-zoom').selectOption('100');
    await page.emulateMedia({reducedMotion:'reduce'});
    await nav('dashboard');
    // DS-MOT-004 (B-49): with reduced motion nothing moves; entrances stay as brief fades (≤ 120 ms).
    const reduced=await page.locator('.fade-in').first().evaluate(el=>({distance:getComputedStyle(el).getPropertyValue('--ag-motion-distance').trim(),duration:parseFloat(getComputedStyle(el).animationDuration)*(getComputedStyle(el).animationDuration.endsWith('ms')?1:1000)}));
    assert.equal(reduced.distance,'0px');
    assert.ok(reduced.duration<=120,`fade lasts ${reduced.duration} ms`);
    await page.emulateMedia({reducedMotion:'no-preference'});
  });
  await check('Profilo: informazioni, donazione e logout', async () => {
    await page.locator('.profile-avatar').click(); await page.locator('.profile-dropdown-item').filter({hasText:t('common.appInfo')}).click();
    await expect(page.locator('.modal-title')).toContainText(t('common.appInfo')); await expect(page.getByTestId('donate-app-info')).toHaveAttribute('href','https://www.paypal.com/paypalme/lorenzodemarco92');
    await page.getByTestId('donate-app-info').click();
    await expect.poll(()=>app.evaluate(()=>globalThis.lastExternalUrl)).toBe('https://www.paypal.com/paypalme/lorenzodemarco92');
    await page.locator('.modal .btn-close').click();
    await page.locator('.profile-avatar').click(); await page.locator('.profile-dropdown-item').filter({hasText:t('common.logout')}).click();
    await expect(page.locator('.ag-login')).toBeVisible();
  });
  await check('Accesso: un pulsante col globo apre le lingue con i loro nomi, da mouse e tastiera', async () => {
    const order = ['it','en','de','es','fr','nl','pl','pt'];
    const button = page.locator('.jl-lang-button');
    await expect(button).toHaveAttribute('aria-haspopup','menu');
    await expect(button).toHaveAttribute('aria-expanded','false');
    await expect(button).toHaveAccessibleName(t('common.languageCurrent').replace('{{code}}','IT').replace('{{name}}','Italiano'));
    assert.ok(await button.evaluate(el=>el.offsetHeight)>=40,'target size'); // layout size: the card's entrance scale must not count
    await button.focus(); await page.keyboard.press('Enter');
    const menu = page.getByRole('menu'); const items = menu.getByRole('menuitemradio');
    await expect(button).toHaveAttribute('aria-expanded','true');
    const entries = await items.evaluateAll(nodes=>nodes.map(node=>({lang:node.lang,checked:node.getAttribute('aria-checked')})));
    assert.deepEqual(entries.map(e=>e.lang),order);
    assert.deepEqual(entries.filter(e=>e.checked==='true').map(e=>e.lang),['it']);
    await expect(items.filter({hasText:'Italiano'})).toBeFocused();
    await axe('login language menu','.jl-lang-menu');
    await page.keyboard.press('End'); await expect(items.last()).toBeFocused();
    await page.keyboard.press('Home'); await expect(items.first()).toBeFocused();
    await page.keyboard.press('ArrowUp'); await expect(items.last()).toBeFocused();
    await page.keyboard.press('Home'); await page.keyboard.press('p'); await expect(items.filter({hasText:'Polski'})).toBeFocused();
    await page.keyboard.press('p'); await expect(items.filter({hasText:'Português'})).toBeFocused();
    await page.keyboard.press('Escape'); await expect(menu).toHaveCount(0); await expect(button).toBeFocused();
    await page.keyboard.press('Space'); await expect(menu).toBeVisible();
    await page.keyboard.press('Tab'); await expect(menu).toHaveCount(0); await expect(button).not.toBeFocused();
    await button.click(); await page.getByRole('menuitemradio',{name:'Português'}).click();
    await expect(page.locator('html')).toHaveAttribute('lang','pt-PT');
    await expect(button).toContainText('PT'); await expect(button).toBeFocused();
    await button.click(); await page.mouse.click(5,5); await expect(page.getByRole('menu')).toHaveCount(0);
    await button.click(); await page.getByRole('menuitemradio',{name:'Italiano'}).click();
    await expect(page.locator('html')).toHaveAttribute('lang','it');
  });
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (page && process.exitCode) await page.screenshot({ animations: 'disabled',path:path.join(artifacts,'failure.png')}).catch(()=>{});
  fs.writeFileSync(path.join(artifacts,'report.json'), JSON.stringify({date:new Date().toISOString(), dataPath, results},null,2));
  fs.writeFileSync(path.join(artifacts,'axe-report.json'), JSON.stringify({date:new Date().toISOString(), blocking:'all wcag2a/2aa/21a/21aa/22aa rules', violations:axeBaseline},null,2));
  if (app) await app.close();
  if (backend && backend.exitCode === null) { const exited = new Promise(resolve => backend.once('exit', resolve)); backend.kill('SIGTERM'); await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 15000))]); }
  // The data of a passed run is not needed: remove it (a failed run keeps it for diagnosis).
  if (!process.exitCode) fs.rmSync(dataPath, { recursive: true, force: true, maxRetries: 3 });
  console.log(`Report: ${artifacts}/report.json`);
});
