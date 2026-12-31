require('./lib/virtual-display.cjs').moveToVirtualDisplay();
/* New features through the real UI: coupons, event check-in, motion voting, notification bell, audit log, UI language. */
const { _electron: electron, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const { resolveBackendJar } = require('./lib/backend-jar.cjs');
const remoteConfig = process.env.ASSOCIAGO_E2E_DB_CONFIG ? JSON.parse(fs.readFileSync(process.env.ASSOCIAGO_E2E_DB_CONFIG)) : null;
if (remoteConfig) assert.ok(['127.0.0.1', 'localhost'].includes(remoteConfig.dbHost) && /^associago_e2e(?:_|$)/.test(remoteConfig.dbName), 'E2E requires a loopback MariaDB database named associago_e2e or associago_e2e_*');
const artifacts = path.join(root, remoteConfig ? 'desktop/test-results/features-mariadb' : 'desktop/test-results/features');
fs.mkdirSync(artifacts, { recursive: true });
const dataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-features-e2e-'));
require('./lib/api-token.cjs').installApiTokenFetch(dataPath);
const { signIn } = require('./lib/api-token.cjs');
const locale = lang => JSON.parse(fs.readFileSync(path.join(root, `desktop/src/renderer/src/locales/${lang}.json`)));
const dictionaries = { it: locale('it'), en: locale('en') };
let lang = 'it';
const t = (key, vars = {}) => {
  const dict = dictionaries[lang];
  const value = key.split('.').reduce((v, part) => v?.[part], dict) ?? dict[key] ?? key;
  return String(typeof value === 'object' ? value[''] ?? key : value).replace(/\{\{(\w+)\}\}/g, (_, name) => vars[name] ?? '');
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const results = [];
let app, backend, api, page;

async function request(endpoint, body, method = body ? 'POST' : 'GET', headers = {}) {
  const response = await fetch(`${api}${endpoint}`, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });
  const text = await response.text();
  assert.ok(response.ok, `${method} ${endpoint}: ${response.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}
async function check(name, callback) {
  try { await callback(); results.push({ name, status: 'PASS' }); console.log(`PASS ${name}`); }
  catch (error) { results.push({ name, status: 'FAIL', error: error.message }); await page?.screenshot({ path: path.join(artifacts, 'failure.png') }).catch(() => {}); throw error; }
}
const ready = () => expect(page.locator('.jl-content .spinner-border')).toHaveCount(0, { timeout: 20000 });
async function nav(id) {
  await page.locator(`[data-nav-id="${id}"]`).click();
  await expect(page.locator('.jl-content')).toHaveAttribute('data-page', id); await ready();
}
const content = () => page.locator('.jl-content');
const leaveQuestion = () => page.locator('.modal.show.ag-confirm').filter({ hasText: t('confirm.unsaved.title') });
const openDetail = async (id, title) => { await nav(id); await content().locator('tbody tr').filter({ hasText: title }).getByRole('button', { name: t('common.viewDetails'), exact: true }).click(); await ready(); };
const tab = label => content().locator('.nav-link').filter({ hasText: t(label) }).first().click();

async function main() {
  if (remoteConfig) fs.writeFileSync(path.join(dataPath, 'config.json'), JSON.stringify(remoteConfig));
  const log = fs.openSync(path.join(artifacts, 'backend.log'), 'w');
  const jar = resolveBackendJar(root);
  fs.copyFileSync(jar, path.join(dataPath, 'backend.jar'));
  backend = spawn('java', [`-Dassociago.data.path=${dataPath}`, '-jar', path.join(dataPath, 'backend.jar'), '--server.port=0'], { cwd: root, stdio: ['ignore', log, log] });
  const portFile = path.join(dataPath, 'config/connection.json');
  for (let i = 0; i < 180 && !api; i++) {
    if (backend.exitCode !== null) throw new Error('Backend exited: see backend.log');
    if (fs.existsSync(portFile)) { const candidate = JSON.parse(fs.readFileSync(portFile, 'utf8')).apiBaseUrl; try { if ((await fetch(`${candidate}/auth/associations`)).ok) api = candidate; } catch {} }
    if (!api) await sleep(500);
  }
  assert.ok(api, 'Backend readiness timed out');

  // Named accounts: the association comes with its administrator, who signs in by name.
  const assoc = await request('/associations/setup', { name: 'Circolo Funzioni E2E', slug: 'funzioni-e2e', email: 'funzioni@example.invalid', password: 'Features-Only-42!', type: 'APS', taxCode: '12345678901', adminName: 'Segreteria Funzioni', adminUsername: 'admin' });
  await signIn(api, assoc.id, 'admin', 'Features-Only-42!');
  const h = { 'X-Association-Id': String(assoc.id) };
  const user = await request('/v1/users', { firstName: 'Giulia', lastName: 'Bianchi', email: 'giulia@example.invalid', taxCode: 'BNCGLI90A41H501X', birthDate: '1990-01-01', gender: 'F' });
  const membership = await request('/v1/memberships', { user: { id: user.id }, association: { id: assoc.id }, role: 'MEMBER', status: 'ACTIVE', joinDate: '2026-01-01' });
  await request('/v1/activities', { associationId: assoc.id, name: 'Corso di fotografia', category: 'COURSE', startDate: '2026-01-01', cost: 100, isActive: true });
  const event = await request('/v1/events', { associationId: assoc.id, name: 'Cena sociale', type: 'PARTY', startDatetime: '2027-11-20T19:00:00', status: 'PLANNED', costMember: 30, costNonMember: 40 });
  await request('/v1/coupons', { associationId: assoc.id, code: 'SOCI10', description: 'Sconto soci', discountType: 'PERCENTAGE', discountValue: 10, maxUses: 0, isActive: true });
  await request(`/v1/events/${event.id}/participants`, { event: { id: event.id }, user: { id: user.id } }, 'POST', h);
  const assembly = await request('/v1/assemblies', { associationId: assoc.id, title: 'Assemblea di primavera', date: '2027-04-20T18:00:00', type: 'ORDINARY', status: 'IN_PROGRESS' });
  await request(`/v1/assemblies/${assembly.id}/participants`, { assemblyId: assembly.id, userAssociationId: membership.id, participationType: 'PRESENT', role: 'MEMBER' });
  await request(`/v1/assemblies/${assembly.id}/motions`, { assemblyId: assembly.id, title: 'Approvazione bilancio', votingType: 'SIMPLE', orderNumber: 1 });

  app = await electron.launch({ args: ['--no-sandbox', path.join(__dirname, 'ui-electron.cjs')], env: { ...process.env, TZ: 'Europe/Rome', ASSOCIAGO_E2E_API: api, ASSOCIAGO_E2E_DATA_PATH: dataPath, ASSOCIAGO_E2E_USER_DATA: path.join(dataPath, 'electron') }, timeout: 30000 });
  page = await app.firstWindow();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => dialog.accept());
  await page.evaluate(a => {
    localStorage.clear();
    localStorage.setItem('associago_associations_list', JSON.stringify([{ id: a.id, nome: a.name, email: a.email, tipo: a.type }]));
    localStorage.setItem('associago_language', 'it');
    // The privacy notice is checked by ui-e2e; here it is already acknowledged.
    localStorage.setItem(`associago_privacy_notice_ack_${a.id}`, new Date().toISOString());
  }, assoc);
  await page.reload();
  await page.getByText(assoc.name, { exact: true }).click();
  await page.locator('#login-username').fill('admin');
  await page.locator('input[type=password]').fill('Features-Only-42!');
  await page.locator('button[type=submit]').click();
  await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 }); await ready();

  await check('Coupon: verifica, sconto applicato e utilizzo conteggiato', async () => {
    await openDetail('activities', 'Corso di fotografia');
    await content().getByRole('button', { name: t('common.addParticipant'), exact: true }).click();
    const modal = page.locator('.modal.show');
    await modal.locator('select').first().selectOption({ index: 1 });
    await modal.getByLabel(t('couponApply.label')).fill('soci10');
    await modal.getByRole('button', { name: t('couponApply.apply'), exact: true }).click();
    await expect(modal).toContainText('90');
    await modal.locator('button[type=submit]').click();
    await expect(modal).toHaveCount(0);
    await expect(content().locator('tbody tr').filter({ hasText: 'Giulia' })).toContainText('90');
    const coupon = (await request(`/v1/coupons/association/${assoc.id}`)).find(c => c.code === 'SOCI10');
    assert.equal(coupon.currentUses, 1);
    await content().getByRole('button', { name: t('common.addParticipant'), exact: true }).click();
    await page.locator('.modal.show').getByLabel(t('couponApply.label')).fill('NONESISTE');
    await page.locator('.modal.show').getByRole('button', { name: t('couponApply.apply'), exact: true }).click();
    await expect(page.locator('.modal.show')).toContainText(t('couponApply.errors.COUPON_NOT_FOUND'));
    await page.keyboard.press('Escape');
    await leaveQuestion().getByRole('button', { name: t('confirm.unsaved.action'), exact: true }).click();
    await expect(page.locator('.modal.show')).toHaveCount(0);
  });

  await check('Eventi: check-in e annullamento aggiornano gli indicatori', async () => {
    await openDetail('events', 'Cena sociale');
    const toggle = content().locator('button[aria-pressed]').first();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    const participant = (await request(`/v1/events/${event.id}/participants`))[0];
    assert.equal(participant.status, 'CHECKED_IN');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  await check('Assemblee: voto registrato con esito calcolato', async () => {
    await openDetail('assemblies', 'Assemblea di primavera');
    await expect(content().locator('tbody tr').filter({ hasText: 'Giulia' }).first()).toBeVisible();
    await tab('assemblies.motions');
    await content().locator('tbody tr').filter({ hasText: 'Approvazione bilancio' }).getByRole('button', { name: t('assemblyVoting.recordVote') }).click();
    const modal = page.locator('.modal.show');
    await modal.locator('#vote-votesInFavor').fill('1');
    await modal.locator('#vote-votesAgainst').fill('0');
    await modal.locator('#vote-votesAbstain').fill('0');
    await expect(modal).toContainText(t('assemblyVoting.outcome.APPROVED'));
    await modal.getByRole('button', { name: t('assemblyVoting.save'), exact: true }).click();
    await expect(modal).toHaveCount(0);
    await expect(content().locator('tbody tr').filter({ hasText: 'Approvazione bilancio' })).toContainText(t('assemblyVoting.outcome.APPROVED'));
  });

  await check('Campanella: notifica dell’associazione apre l’evento', async () => {
    const bell = page.locator('.ag-notif-trigger');
    await expect(bell.locator('.ag-notif-badge')).toBeVisible({ timeout: 40000 });
    await bell.click();
    const item = page.locator('.ag-notif-item').first();
    await expect(item).toBeVisible();
    await item.click();
    await expect(content()).toHaveAttribute('data-page', 'events');
    const unread = await request('/v1/notifications/unread-count', null, 'GET', h);
    assert.ok(unread.count < 2, 'Notification not marked as read');
  });

  await check('Registro attività: operazioni registrate e filtrabili', async () => {
    await nav('settings');
    await tab('auditLog.tab');
    await ready();
    const rows = content().locator('tbody tr');
    await expect(rows.first()).toBeVisible();
    assert.ok(await rows.count() > 0);
    const entries = await request(`/v1/audit?associationId=${assoc.id}&size=200`);
    const list = entries.content ?? entries;
    assert.ok(list.some(entry => entry.entityType && entry.action), 'No audit entries recorded');
  });

  // Coupons live in one place (Administration); activities and events link to the coupons valid for them.
  await check('Coupon in un solo punto: menu Amministrazione e coupon validi per attività ed evento', async () => {
    await request('/v1/coupons', { associationId: assoc.id, code: 'CENA5', description: 'Solo cena', discountType: 'FIXED_AMOUNT', discountValue: 5, maxUses: 0, isActive: true, applicableEvents: [{ id: event.id }] });
    const admin = page.locator('.jl-nav-group').filter({ has: page.locator('.jl-nav-heading', { hasText: t('navigation.administration') }) });
    await expect(admin.locator('[data-nav-id="inventory"]')).toHaveCount(1);
    await expect(admin.locator('[data-nav-id="coupons"]')).toHaveCount(1);
    for (const id of ['activities', 'events']) {
      await nav(id);
      await expect(content().locator('.nav-link').filter({ hasText: t('common.coupons') })).toHaveCount(0);
    }
    await openDetail('activities', 'Corso di fotografia');
    await content().getByRole('button', { name: t('couponList.applicableLink'), exact: true }).click();
    await expect(page.locator('.jl-content')).toHaveAttribute('data-page', 'coupons'); await ready();
    await expect(content().locator('.ag-scope-banner')).toContainText('Corso di fotografia');
    await expect(content().locator('tbody')).toContainText('SOCI10');
    await expect(content().locator('tbody')).not.toContainText('CENA5');
    await content().getByRole('button', { name: t('couponList.showAll'), exact: true }).click();
    await expect(content().locator('tbody')).toContainText('CENA5');
    await openDetail('events', 'Cena sociale');
    await content().getByRole('button', { name: t('couponList.applicableLink'), exact: true }).click(); await ready();
    await expect(content().locator('.ag-scope-banner')).toContainText('Cena sociale');
    await expect(content().locator('tbody')).toContainText('CENA5');
    await expect(content().locator('tbody')).toContainText('SOCI10');
  });

  // Date fields show the expected format in the interface language and tie it to the field; one h1 per view.
  await check('Campi data: formato nella lingua dell’app e un solo titolo principale', async () => {
    await nav('dashboard');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(content().locator('.ag-dashboard-kpis h2, .ag-dashboard-kpis h6')).toHaveCount(0);
    await nav('members');
    await expect(page.locator('h1')).toHaveCount(1);
    await content().getByRole('button', { name: t('members.addMember'), exact: true }).click();
    const birth = page.locator('#member-form-birth-date');
    const hintId = (await birth.getAttribute('aria-describedby')).split(' ').pop();
    await expect(page.locator(`[id="${hintId}"]`)).toHaveText(t('dateField.format', { pattern: 'gg/mm/aaaa' }));
    await page.keyboard.press('Escape');
  });

  // Named accounts and roles: each person signs in by name; the role decides what they may change.
  const signOut = async () => {
    await page.locator('.profile-avatar').click();
    await page.locator('.profile-dropdown-item').filter({ hasText: t('common.logout') }).click();
    await expect(page.locator('.ag-login')).toBeVisible({ timeout: 20000 });
  };
  const signInAs = async (name, username, password) => {
    await page.getByText(name, { exact: true }).click();
    if (username) await page.locator('#login-username').fill(username);
    await page.locator('#login-page-field-4').fill(password);
    await page.locator('button[type=submit]').click();
  };

  await check('Utenti e ruoli: un tesoriere creato dall’amministratore sceglie la sua password e non apre le aree riservate', async () => {
    await nav('settings');
    await tab('accounts.tab');
    await ready();
    await content().getByRole('button', { name: t('accounts.add'), exact: true }).click();
    const dialog = page.locator('.modal.show');
    await expect(dialog).toBeVisible();
    await dialog.locator('#account-name').fill('Teo Tesoriere');
    await dialog.locator('#account-username').fill('tesoriere');
    await dialog.locator('#account-role').selectOption('TREASURER');
    await dialog.locator('#account-password').fill('Provisional-Pass-1');
    await dialog.getByRole('button', { name: t('common.save'), exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const row = content().locator('tbody tr').filter({ hasText: 'Teo Tesoriere' });
    await expect(row).toContainText(t('role.TREASURER'));
    await expect(row).toContainText(t('accounts.mustChange'));

    await signOut();
    await signInAs(assoc.name, 'tesoriere', 'Provisional-Pass-1');
    await expect(page.getByRole('heading', { name: t('auth.mustChangeTitle') })).toBeVisible();
    await page.locator('#change-password-new').fill('Treasurer-Own-42!');
    await page.locator('#change-password-confirm').fill('Treasurer-Own-42!');
    await page.locator('form.ag-view button[type=submit]').click();
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 }); await ready();
    await nav('settings');
    await expect(content().locator('.nav-link').filter({ hasText: t('accounts.tab') })).toHaveCount(0);
    await expect(content().locator('.nav-link').filter({ hasText: t('settings.database') })).toHaveCount(0);
    await tab('profile.myAccount');
    await expect(content()).toContainText(t('role.TREASURER'));
    await expect(content()).toContainText('tesoriere');

    // The backend refuses what the role does not allow, whatever the app shows.
    await signIn(api, assoc.id, 'tesoriere', 'Treasurer-Own-42!');
    const refused = await fetch(`${api}/v1/memberships`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Association-Id': String(assoc.id) }, body: '{}' });
    assert.equal(refused.status, 403);
    assert.equal((await refused.json()).code, 'ROLE_FORBIDDEN');
    const audit = await fetch(`${api}/v1/audit?associationId=${assoc.id}`, { headers: { 'X-Association-Id': String(assoc.id) } });
    assert.equal(audit.status, 403, 'The change log is not for the treasurer');
    await signIn(api, assoc.id, 'admin', 'Features-Only-42!');
    const log = await request(`/v1/audit?associationId=${assoc.id}&size=200`);
    const created = (log.content ?? log).find(entry => entry.action === 'ACCOUNT_CREATE');
    assert.equal(created?.actorName, 'Segreteria Funzioni', 'The change log names who created the account');

    await signOut();
    await signInAs(assoc.name, 'admin', 'Features-Only-42!');
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 }); await ready();
  });

  await check('Ogni ruolo apre tutte le sue pagine e schede senza richieste rifiutate né errori', async () => {
    const roles = ['PRESIDENT', 'SECRETARY', 'TREASURER', 'OPERATOR', 'AUDITOR', 'READ_ONLY'];
    for (const role of roles.filter(r => r !== 'TREASURER')) await request('/v1/accounts', { displayName: `Prova ${role}`, username: role.toLowerCase(), role, password: 'Provisional-Pass-1' }, 'POST', h);
    const found = new Set();
    let place = '';
    const refused = response => { if (response.status() === 403) found.add(`${place}: ${new URL(response.url()).pathname}`); };
    page.on('response', refused);
    const look = async where => {
      place = where;
      await ready();
      await page.waitForTimeout(150);
      for (const text of await content().locator('.alert-danger:visible').allInnerTexts()) found.add(`${where}: ${text}`);
      for (const text of await page.locator('.ag-toast-error:visible').allInnerTexts()) found.add(`${where}: ${text}`);
    };
    // Every tab of what is on screen, by its place in the row.
    const tabs = async where => {
      const links = content().locator('.nav-link:visible');
      for (let i = 0; i < await links.count(); i++) {
        const name = (await links.nth(i).innerText()).trim();
        place = `${where} › ${name}`;
        await links.nth(i).click();
        await look(place);
      }
    };
    for (const role of roles) {
      const username = role === 'TREASURER' ? 'tesoriere' : role.toLowerCase();
      const password = role === 'TREASURER' ? 'Treasurer-Own-42!' : 'Own-Password-42!';
      await signOut();
      place = role;
      await signInAs(assoc.name, username, role === 'TREASURER' ? password : 'Provisional-Pass-1');
      if (role !== 'TREASURER') {
        await page.locator('#change-password-new').fill(password);
        await page.locator('#change-password-confirm').fill(password);
        await page.locator('form.ag-view button[type=submit]').click();
      }
      await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 });
      await look(role);
      for (const id of await page.locator('[data-nav-id]').evaluateAll(items => [...new Set(items.map(item => item.dataset.navId))])) {
        place = `${role} › ${id}`;
        await nav(id);
        await look(place);
        await tabs(place);
        const detail = content().getByRole('button', { name: t('common.viewDetails'), exact: true });
        if (await detail.count()) {
          place = `${role} › ${id} › dettaglio`;
          await detail.first().click();
          await look(place);
          await tabs(place);
        }
      }
    }
    page.off('response', refused);
    assert.deepEqual([...found], []);
    await signOut();
    await signInAs(assoc.name, 'admin', 'Features-Only-42!');
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 }); await ready();
  });

  await check('Da una versione precedente: password unica, poi creazione obbligatoria del proprio account', async () => {
    // An association created as in earlier versions: one shared password, no named account.
    const legacy = await request('/associations/setup', { name: 'Circolo Storico E2E', slug: 'storico-e2e', email: 'storico@example.invalid', password: 'Legacy-Only-42!', type: 'APS', taxCode: '98765432109' });
    await signOut();
    await page.evaluate(([a, b]) => {
      localStorage.setItem('associago_associations_list', JSON.stringify([a, b].map(x => ({ id: x.id, nome: x.name, email: x.email, tipo: x.type }))));
      localStorage.setItem(`associago_privacy_notice_ack_${b.id}`, new Date().toISOString());
    }, [assoc, legacy]);
    await page.reload();
    await page.getByText(legacy.name, { exact: true }).click();
    await expect(page.locator('#login-legacy-note')).toHaveText(t('auth.legacySignInHint'));
    await expect(page.locator('#login-username')).toHaveCount(0);
    await page.locator('#login-page-field-4').fill('Legacy-Only-42!');
    await page.locator('button[type=submit]').click();
    await expect(page.getByRole('heading', { name: t('auth.setupAccountTitle') })).toBeVisible();
    const setup = page.locator('form.ag-view');
    await setup.locator('#setup-account-name').fill('Rita Storica');
    await setup.locator('#setup-account-username').fill('Rita.Storica');
    await setup.locator('#setup-account-password').fill('Personal-Pass-42');
    await setup.locator('#setup-account-confirm').fill('Different-Pass-42');
    await setup.locator('button[type=submit]').click();
    await expect(page.locator('.ag-login .alert-danger')).toHaveText(t('auth.passwordsDoNotMatch'));
    await setup.locator('#setup-account-confirm').fill('Personal-Pass-42');
    await setup.locator('button[type=submit]').click();
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 }); await ready();

    // From now on the old shared password opens nothing; the personal account does.
    const old = await fetch(`${api}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Session-Token': 'none' }, body: JSON.stringify({ associationId: legacy.id, password: 'Legacy-Only-42!' }) });
    assert.equal(old.status, 401);
    await signOut();
    await page.getByText(legacy.name, { exact: true }).click();
    await expect(page.locator('#login-username')).toHaveValue('rita.storica');
    await page.locator('#login-page-field-4').fill('Personal-Pass-42');
    await page.locator('button[type=submit]').click();
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 }); await ready();

    await signOut();
    await signInAs(assoc.name, 'admin', 'Features-Only-42!');
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 }); await ready();
  });

  await check('Richiesta di cancellazione: «Anonimizza ora» per una persona uscita, il libro soci conserva il nome', async () => {
    const person = await request('/v1/users', { firstName: 'Carlo', lastName: 'Uscito', email: 'carlo@example.invalid', taxCode: 'SCTCRL80A01H501U', birthDate: '1980-01-01', gender: 'M' });
    const card = await request('/v1/memberships', { user: { id: person.id }, association: { id: assoc.id }, role: 'MEMBER', status: 'ACTIVE', joinDate: '2026-01-01' });
    await request(`/v1/memberships/${card.id}/cease`, { status: 'RESIGNED', exitDate: new Date().toISOString().slice(0, 10), exitReason: 'Dimissioni' });
    await request('/v1/privacy/requests', { subjectName: 'Carlo Uscito', requestType: 'ERASURE', receivedOn: new Date().toISOString().slice(0, 10) }, 'POST', h);
    await nav('settings');
    await tab('settings.registry'); await ready();
    const register = page.locator('section[aria-labelledby="privacy-requests-title"]');
    const row = register.getByTestId('privacy-request-row').filter({ hasText: 'Carlo Uscito' });
    await row.getByRole('button', { name: t('privacyRequests.anonymizeNow'), exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('#privacy-request-anonymize-warning')).toHaveText(t('privacyRequests.anonymizeWarning'));
    const people = dialog.locator('#privacy-request-person');
    await expect(people.locator('option', { hasText: 'Uscito Carlo' })).toHaveCount(1);
    await expect(people.locator('option', { hasText: 'Bianchi Giulia' })).toHaveCount(0);
    await people.selectOption(String(person.id));
    await expect(dialog.locator('#privacy-request-text')).toHaveValue(t('privacyRequests.anonymizeOutcome'));
    await dialog.getByRole('button', { name: t('privacyRequests.anonymizeConfirm'), exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const closed = register.getByTestId('privacy-request-row').filter({ hasText: `ANON-${String(person.id).padStart(6, '0')}` });
    await expect(closed).toContainText(t('privacyRequests.status.COMPLETED'));
    const after = await request(`/v1/users/${person.id}`, null, 'GET', h);
    assert.equal(after.lastName, `ANON-${String(person.id).padStart(6, '0')}`);
    assert.equal(after.taxCode ?? null, null);
    const book = await request('/v1/memberships/register', null, 'GET', h);
    assert.ok(JSON.stringify(book).includes('Uscito'), 'The members register keeps the name');
  });

  await check('Suite: collegamento guidato con un LibrePM sullo stesso computer, i suoi dati proposti in «Completa i dati»', async () => {
    const http = require('node:http');
    const peerToken = `librepm-e2e-${'k'.repeat(40)}`;
    const seen = [];
    const fake = http.createServer((req, res) => {
      let raw = '';
      req.on('data', chunk => { raw += chunk; });
      req.on('end', () => {
        const route = new URL(req.url, 'http://127.0.0.1').pathname.replace('/api/suite/v1', '');
        seen.push(`${req.method} ${route}`);
        const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); };
        if (req.method === 'POST' && route === '/pair') {
          const body = JSON.parse(raw || '{}');
          return body.code === 'ABCDEFGH' && body.app === 'associago' && /^http:\/\/127\.0\.0\.1:\d+\/api\/suite\/v1$/.test(body.suiteBaseUrl)
            ? send(200, { schema: 1, app: 'librepm', label: 'LibrePM E2E', token: peerToken })
            : send(400, { code: 'SUITE_PAIRING_CODE' });
        }
        if (req.headers.authorization !== `Suite ${peerToken}`) return send(401, { code: 'SUITE_TOKEN' });
        if (req.method === 'DELETE') return send(204);
        if (route === '/export/refs') {
          return send(200, { items: [
            { type: 'stakeholder', id: 'st-1', code: 'ST-1', label: 'Giulia Bianchi', state: 'active', updated_at: '2026-12-01T10:00:00Z' },
            { type: 'funder', id: 'fu-1', code: 'FU-1', label: 'Fondazione Esempio', state: 'active', updated_at: '2026-12-01T10:00:00Z' }
          ], next_cursor: null });
        }
        return send(404, {});
      });
    });
    await new Promise(resolve => fake.listen(0, '127.0.0.1', resolve));
    const address = `http://127.0.0.1:${fake.address().port}/api/suite/v1`;
    try {
      await nav('settings');
      await tab('suite.tab'); await ready();
      const panel = page.locator('section[aria-labelledby="suite-title"]');
      await expect(panel).toContainText(t('suite.state.NOT_PAIRED'));
      await panel.getByTestId('suite-start').click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toContainText(t('suite.steps.intro.never'));
      await dialog.getByRole('button', { name: t('suite.next'), exact: true }).click();
      await dialog.getByLabel(t('suite.steps.pair.type'), { exact: true }).check();
      await dialog.getByLabel(t('suite.steps.pair.codeField'), { exact: true }).fill('abcd-efgh');
      await dialog.locator('#suite-address').fill(address);
      await dialog.getByTestId('suite-pair-submit').click();
      await expect(dialog.getByTestId('suite-read')).toBeVisible();
      assert.ok(seen.includes('POST /pair'), 'LibrePM received the pairing request');
      await dialog.getByTestId('suite-read').click();
      await expect(dialog.locator('#suite-type-stakeholder')).toBeChecked();
      await expect(dialog.locator('#suite-type-funder')).toBeChecked();
      await dialog.locator('#suite-type-funder').uncheck();
      await dialog.getByTestId('suite-propose').click();
      await expect(dialog.getByTestId('suite-result')).toHaveText(t('suite.steps.done.text_one', { count: 1, matched: 1 }));
      await dialog.getByRole('button', { name: t('suite.steps.done.open'), exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await ready();
      const title = content().getByRole('heading', { name: t('dataReview.kind.SUITE_LINK_PROPOSAL.title'), exact: true });
      for (let step = 0; step < 30 && !(await title.isVisible()); step++) {
        await content().getByRole('button', { name: t('dataReview.later') }).click();
      }
      await content().getByRole('button', { name: t('dataReview.suite.linkTo', { name: 'Bianchi Giulia' }), exact: true }).click();
      await expect(content()).toContainText(t('dataReview.done.linked'));
      const state = await request('/v1/suite/status', null, 'GET', h);
      assert.equal(state.peer?.label, 'LibrePM E2E');
      const stakeholders = state.types.find(type => type.type === 'stakeholder');
      assert.deepEqual([stakeholders.count, stakeholders.linked], [1, 1]);
      assert.equal(state.types.find(type => type.type === 'funder').proposed, 0, 'Unchosen kinds are not proposed');
      const response = await fetch(`${api}/suite/v1/export/refs`);
      assert.equal(response.status, 401, 'The suite API answers only the paired app');
      await fetch(`${api}/v1/suite/peers/${state.peer.id}`, { method: 'DELETE', headers: h });
      assert.ok(seen.includes('DELETE /pair'), 'LibrePM is told when the pairing ends');
    } finally {
      fake.close();
    }
  });

  await check('Assistenti IA: accensione, collegamento, server avviato con il testo copiato, registro e revoca', async () => {
    await nav('settings');
    await tab('assistants.tab');
    const panel = page.getByTestId('assistants');
    const dialog = page.getByRole('dialog', { name: t('assistants.new') });
    const asked = title => page.getByRole('dialog', { name: title });
    await expect(panel).toContainText(t('assistants.state.OFF'));
    await expect(panel.getByRole('button', { name: t('assistants.new') })).toHaveCount(0);
    await panel.getByLabel(t('assistants.enable')).click();
    await expect(asked(t('assistants.onTitle'))).toContainText(t('assistants.provider'));
    await asked(t('assistants.onTitle')).getByRole('button', { name: t('feedback.cancel'), exact: true }).click();
    await expect(panel.getByLabel(t('assistants.enable'))).not.toBeChecked();
    await panel.getByLabel(t('assistants.enable')).click();
    await asked(t('assistants.onTitle')).getByRole('button', { name: t('assistants.turnOn'), exact: true }).click();
    await expect(panel).toContainText(t('assistants.state.ON'));

    await panel.getByRole('button', { name: t('assistants.new') }).click();
    await expect(dialog.getByLabel(t('assistants.name'))).toHaveValue('Claude Code');
    await dialog.getByLabel(t('assistants.assistant')).selectOption('other');
    await dialog.getByLabel(t('assistants.name')).fill(' ');
    await dialog.getByRole('button', { name: t('assistants.create'), exact: true }).click();
    await expect(dialog).toContainText(t('assistants.nameMissing'));
    await dialog.getByLabel(t('assistants.name')).fill('Prova');
    await expect(dialog.getByLabel(t('assistants.scope.people_read'))).toHaveCount(0);
    await expect(dialog.getByLabel(t('assistants.scope.activities_write'))).not.toBeChecked();
    await dialog.getByLabel(t('assistants.scope.activities_write')).check();
    await dialog.getByRole('button', { name: t('assistants.create'), exact: true }).click();
    const text = await dialog.getByTestId('assistants-config').inputValue();
    await dialog.getByRole('button', { name: t('assistants.done'), exact: true }).click();
    await asked(t('assistants.closeTitle')).getByRole('button', { name: t('feedback.cancel'), exact: true }).click();
    await dialog.getByRole('button', { name: t('assistants.copy'), exact: true }).click();
    await expect(dialog).toContainText(t('assistants.copied'));
    await dialog.getByRole('button', { name: t('assistants.done'), exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(panel.locator('li')).toContainText([`Prova …${text.match(/ago_[\w-]+/)[0].slice(-4)}`]);

    // What the person pastes is enough: the server starts, finds AssociaGo and stays within the permissions.
    const { command, args, env } = JSON.parse(text).mcpServers.associago;
    const server = spawn(command, args, { env: { PATH: process.env.PATH, HOME: dataPath, ...env }, stdio: ['pipe', 'pipe', 'inherit'] });
    const answers = require('node:readline').createInterface({ input: server.stdout })[Symbol.asyncIterator]();
    const _meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} };
    const ask = async (method, params = {}) => {
      server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: { ...params, _meta } })}\n`);
      const answer = JSON.parse((await answers.next()).value);
      assert.ok(answer.result, JSON.stringify(answer));
      return answer.result;
    };
    try {
      const tools = (await ask('tools/list')).tools.map(tool => tool.name);
      assert.ok(tools.includes('create_event') && !tools.includes('draft_communication'), tools.join());
      const summary = await ask('tools/call', { name: 'get_association_summary' });
      assert.equal(summary.structuredContent.name, 'Circolo Funzioni E2E');
      assert.equal(summary.structuredContent.people, undefined);
      const created = await ask('tools/call', { name: 'create_event', arguments: { name: 'Gita proposta', start: '2027-06-01T09:00' } });
      assert.equal(created.isError, false, created.content[0].text);
      assert.equal((await request(`/v1/events?associationId=${assoc.id}`)).find(e => e.name === 'Gita proposta').status, 'DRAFT');

      await nav('events');
      await expect(content().locator('tbody tr').filter({ hasText: 'Gita proposta' })).toContainText(t('common.draft'));
      await nav('settings'); await tab('auditLog.tab'); await ready();
      await expect(content().locator('tbody tr').filter({ hasText: t('auditLog.action.AI_WRITE') }))
        .toContainText(t('assistants.call', { tool: t('assistants.tool.create_event'), name: 'Prova' }));

      await tab('assistants.tab');
      await panel.locator('li').getByRole('button', { name: t('assistants.revoke') }).click();
      await asked(t('assistants.revokeTitle', { name: 'Prova' })).getByRole('button', { name: t('assistants.revoke'), exact: true }).click();
      await expect(panel).toContainText(t('assistants.empty'));
      const refused = await ask('tools/call', { name: 'get_association_summary' });
      assert.equal(refused.isError, true);
      const ended = new Promise(resolve => server.once('exit', resolve));
      server.stdin.end();
      assert.equal(await ended, 0, 'The server ends with its input');
    } finally {
      server.kill();
    }
  });

  await check('Date: salvare un\'assemblea o un evento senza toccarli non sposta giorno né ora', async () => {
    const night = await request('/v1/events', { associationId: assoc.id, name: 'Festa di mezza estate', type: 'PARTY', startDatetime: '2027-07-17T21:30:00', endDatetime: '2027-07-18T00:45:00', status: 'PLANNED' });
    for (const [id, title, endpoint, fields] of [
      ['assemblies', 'Assemblea di primavera', `/v1/assemblies/${assembly.id}`, ['date']],
      ['events', 'Festa di mezza estate', `/v1/events/${night.id}`, ['startDatetime', 'endDatetime']],
    ]) {
      const moments = async () => { const stored = await request(endpoint); return fields.map(field => stored[field]); };
      const before = await moments();
      await nav(id);
      await content().locator('tbody tr').filter({ hasText: title }).getByRole('button', { name: t('common.edit'), exact: true }).click();
      const modal = page.locator('.modal.show');
      await expect(modal.locator(id === 'events' ? '[name=name]' : '[name=title]')).toHaveValue(title);
      await modal.locator('button[type=submit]').click();
      await expect(modal).toHaveCount(0);
      assert.deepEqual(await moments(), before, id);
    }
  });

  await check('Letture fallite: elenchi, dettagli e moduli lo dicono e si riprovano, mai vuoti', async () => {
    const failed = where => where.getByRole('alert').filter({ hasText: t('list.loadError') });
    const retry = where => failed(where).getByRole('button', { name: t('common.retry'), exact: true }).click();
    const answers = /\/api\/v1\//;
    for (const id of ['members', 'activities', 'events', 'fiscal', 'assemblies', 'inventory', 'coupons', 'budget', 'balance', 'certificates', 'communications']) {
      await nav('dashboard');
      await page.route(answers, route => route.abort());
      await nav(id);
      await expect(failed(content()), id).toBeVisible();
      await expect(content().locator('.ag-table-empty'), id).toHaveCount(0);
      await page.unroute(answers);
      await retry(content()); await ready();
      await expect(failed(content()), id).toHaveCount(0);
      for (const close of await page.locator('.ag-toast-close').all()) await close.click().catch(() => {});
    }
    await nav('assemblies');
    const row = content().locator('tbody tr').filter({ hasText: 'Assemblea di primavera' });
    await page.route(answers, route => route.abort());
    await row.getByRole('button', { name: t('common.edit'), exact: true }).click();
    const modal = page.locator('.modal.show');
    await expect(failed(modal)).toBeVisible();
    await expect(modal.locator('form')).toHaveCount(0);
    await page.unroute(answers);
    await retry(modal);
    await expect(modal.locator('[name=title]')).toHaveValue('Assemblea di primavera');
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
  });

  await check('Modulo modificato: X, Esc e clic fuori chiedono prima di uscire, Annulla no', async () => {
    await nav('members');
    const add = content().getByRole('button', { name: t('members.addMember'), exact: true });
    const form = page.locator('.modal.show').filter({ has: page.locator('[name=firstName]') });
    const leave = leaveQuestion().getByRole('button', { name: t('confirm.unsaved.action'), exact: true });
    const stay = leaveQuestion().getByRole('button', { name: t('common.cancel'), exact: true });
    await add.click();
    await expect(form).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0);

    await add.click();
    await form.locator('[name=firstName]').fill('Nadia');
    for (const close of [
      () => page.keyboard.press('Escape'),
      () => form.locator('.btn-close').click(),
      () => page.mouse.click(5, 5),
    ]) {
      await close();
      await expect(leaveQuestion()).toBeVisible();
      await stay.click();
      await expect(leaveQuestion()).toHaveCount(0);
      await expect(form.locator('[name=firstName]')).toHaveValue('Nadia');
    }
    await page.keyboard.press('Escape');
    await leave.click();
    await expect(page.locator('.modal.show')).toHaveCount(0);
    await add.click();
    await expect(form.locator('[name=firstName]')).toHaveValue('');
    await form.locator('[name=firstName]').fill('Nadia');
    await form.getByRole('button', { name: t('common.cancel'), exact: true }).click();
    await expect(page.locator('.modal.show')).toHaveCount(0);
  });

  await check('Impostazioni: cambiare pagina con dati non salvati chiede prima', async () => {
    await nav('settings');
    await content().getByRole('button', { name: t('settings.editProfile'), exact: true }).click();
    const phone = page.locator('#settings-dashboard-telefono');
    await phone.fill('06 1234567');
    await page.locator('[data-nav-id="members"]').click();
    await leaveQuestion().getByRole('button', { name: t('common.cancel'), exact: true }).click();
    await expect(phone).toHaveValue('06 1234567');
    await page.locator('[data-nav-id="members"]').click();
    await leaveQuestion().getByRole('button', { name: t('confirm.unsaved.action'), exact: true }).click();
    await expect(phone).toHaveCount(0);
    await nav('settings');
    await content().getByRole('button', { name: t('settings.editProfile'), exact: true }).click();
    await expect(phone).not.toHaveValue('06 1234567');
    await content().getByRole('button', { name: t('common.cancel'), exact: true }).click();
    await nav('members');
    await expect(leaveQuestion()).toHaveCount(0);
  });

  await check('Impostazioni: cambiare scheda chiede solo per ciò che andrebbe perso', async () => {
    await nav('settings');
    await content().getByRole('button', { name: t('settings.editProfile'), exact: true }).click();
    const phone = page.locator('#settings-dashboard-telefono');
    await phone.fill('06 7654321');
    // The profile is still there on the way back: no question.
    await tab('settings.finance');
    await expect(leaveQuestion()).toHaveCount(0);
    await content().getByRole('button', { name: t('settings.addMethod') }).click();
    const method = page.locator('#payment-method-form-name');
    await method.fill('Bonifico');
    await tab('common.general');
    await leaveQuestion().getByRole('button', { name: t('common.cancel'), exact: true }).click();
    await expect(method).toHaveValue('Bonifico');
    await tab('common.general');
    await leaveQuestion().getByRole('button', { name: t('confirm.unsaved.action'), exact: true }).click();
    await expect(method).toHaveCount(0);
    // The database settings stay as well, even when the profile is left without saving.
    await tab('settings.database');
    const wasRemote = await content().locator('#useRemoteDb').isChecked();
    await content().locator('#useRemoteDb').setChecked(true);
    const host = content().locator('[name="dbHost"]');
    const savedHost = await host.inputValue();
    await host.fill('db.example.org');
    await tab('settings.associationProfile');
    await expect(leaveQuestion()).toHaveCount(0);
    await expect(phone).toHaveValue('06 7654321');
    await content().getByRole('button', { name: t('common.cancel'), exact: true }).click();
    await expect(phone).not.toHaveValue('06 7654321');
    await tab('settings.database');
    await expect(host).toHaveValue('db.example.org');
    await page.locator('[data-nav-id="settings"]').click();
    await leaveQuestion().getByRole('button', { name: t('confirm.unsaved.action'), exact: true }).click();
    await tab('settings.database');
    await expect(content().locator('#useRemoteDb')).toBeChecked({ checked: wasRemote });
    if (wasRemote) await expect(host).toHaveValue(savedHost);

    // Saving one signature leaves the name being typed in another.
    await tab('settings.signatures');
    const [president, treasurer] = ['PRESIDENT', 'TREASURER'].map(role => page.locator(`#signature-${role}-name`));
    const save = field => content().locator('.card').filter({ has: field }).last().getByRole('button', { name: t('common.save'), exact: true });
    await president.fill('Ada Neri');
    await treasurer.fill('Teo Verdi');
    await save(president).click();
    await expect(save(president)).toHaveCount(0);
    await expect(treasurer).toHaveValue('Teo Verdi');
    await tab('settings.finance');
    await leaveQuestion().getByRole('button', { name: t('common.cancel'), exact: true }).click();
    await save(treasurer).click();
    await expect(save(treasurer)).toHaveCount(0);
    await tab('settings.finance');
    await expect(leaveQuestion()).toHaveCount(0);
  });

  await check('Comunicazione scritta a metà: anche la ricerca dei comandi chiede prima di andare altrove', async () => {
    await nav('communications');
    await content().getByRole('button', { name: t('communications.newMessage'), exact: true }).click();
    const dialog = page.locator('.modal.show').filter({ hasText: t('communications.newMessage') });
    await dialog.locator('#communication-dashboard-subject').fill('Avviso ai soci');
    const search = async () => {
      await page.keyboard.press('Control+k');
      await page.locator('.command-palette-modal input').fill(t('nav.inventory'));
      await page.keyboard.press('Enter');
    };
    await search();
    await leaveQuestion().getByRole('button', { name: t('common.cancel'), exact: true }).click();
    await expect(dialog.locator('#communication-dashboard-subject')).toHaveValue('Avviso ai soci');
    await search();
    await leaveQuestion().getByRole('button', { name: t('confirm.unsaved.action'), exact: true }).click();
    await expect(page.locator('.jl-content')).toHaveAttribute('data-page', 'inventory');
    await expect(page.locator('.modal.show')).toHaveCount(0);
  });

  await check('Evento scritto a metà: «Nuovo socio» dalla ricerca dei comandi chiede prima di prenderne il posto', async () => {
    await nav('events');
    await content().getByRole('button', { name: t('events.addEvent'), exact: true }).click();
    const name = page.locator('#event-form-name');
    await name.fill('Festa d’estate');
    const newMember = async () => {
      await page.keyboard.press('Control+k');
      await page.locator('.command-palette-modal input').fill(t('common.newMember'));
      await page.keyboard.press('Enter');
    };
    await newMember();
    await leaveQuestion().getByRole('button', { name: t('common.cancel'), exact: true }).click();
    await expect(name).toHaveValue('Festa d’estate');
    await newMember();
    await leaveQuestion().getByRole('button', { name: t('confirm.unsaved.action'), exact: true }).click();
    const member = page.locator('.modal.show').filter({ hasText: t('modalTitle.member.new') });
    await expect(member).toBeVisible();
    await expect(name).toHaveCount(0);
    // The new form is empty: closing it asks nothing.
    await member.locator('.modal-header .btn-close').click();
    await expect(page.locator('.modal.show')).toHaveCount(0);
  });

  await check('Sessione scaduta con una finestra aperta: al nuovo accesso la finestra non torna', async () => {
    await nav('events');
    await content().getByRole('button', { name: t('events.addEvent'), exact: true }).click();
    await expect(page.locator('#event-form-name')).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event('associago:session-ended')));
    await expect(page.locator('.ag-login')).toBeVisible({ timeout: 20000 });
    await signInAs(assoc.name, 'admin', 'Features-Only-42!');
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 }); await ready();
    await expect(page.locator('.modal.show')).toHaveCount(0);
  });

  await check('Soci di un’ASD: a chi non può leggere i certificati medici non appare un errore', async () => {
    const type = async kind => request(`/associations/${assoc.id}`, { ...await request(`/associations/${assoc.id}`), type: kind }, 'PUT');
    const enter = async (username, password) => {
      await signInAs(assoc.name, username, password);
      await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 }); await ready();
    };
    await signOut();
    await type('ASD');
    await enter('tesoriere', 'Treasurer-Own-42!');
    const asked = [];
    page.on('request', sent => { if (sent.url().includes('medical-certificates')) asked.push(sent.url()); });
    await nav('members');
    await expect(content().locator('tbody tr').filter({ hasText: 'Giulia' }).first()).toBeVisible();
    await expect(page.locator('.ag-toast').filter({ hasText: t('list.loadError') })).toHaveCount(0);
    assert.deepEqual(asked, []);
    await signOut();
    await enter('admin', 'Features-Only-42!');
    await nav('members');
    await expect.poll(() => asked.length).toBeGreaterThan(0);
    await signOut();
    await type('APS');
    await enter('admin', 'Features-Only-42!');
  });

  await check('Firme: l\'immagine si elimina solo dopo la domanda, con il nome', async () => {
    await request('/v1/signatures', { associationId: assoc.id, signerRole: 'PRESIDENT', signerName: 'Ada Neri', signerTitle: 'Presidente' });
    await nav('settings');
    await content().getByRole('tab', { name: t('settings.signatures') }).or(content().locator('.nav-link').filter({ hasText: t('settings.signatures') })).first().click();
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    await content().locator('#signature-PRESIDENT-image').setInputFiles({ name: 'firma.png', mimeType: 'image/png', buffer: png });
    const image = content().getByRole('img', { name: 'Ada Neri' });
    await expect(image).toBeVisible();
    const question = page.getByRole('alertdialog').or(page.getByRole('dialog')).filter({ hasText: t('confirm.signatureImage.title', { name: 'Ada Neri' }) });
    await content().getByRole('button', { name: t('common.delete'), exact: true }).click();
    await question.getByRole('button', { name: t('common.cancel'), exact: true }).click();
    await expect(image).toBeVisible();
    await content().getByRole('button', { name: t('common.delete'), exact: true }).click();
    await question.getByRole('button', { name: t('confirm.signatureImage.action'), exact: true }).click();
    await expect(image).toHaveCount(0);
  });

  await check('Lingua inglese: interfaccia ed errori del backend tradotti', async () => {
    await nav('settings');
    await page.evaluate(() => localStorage.setItem('associago_language', 'en'));
    await page.reload(); lang = 'en';
    await page.getByText(assoc.name, { exact: true }).click();
    await page.locator('#login-username').fill('admin');
    await page.locator('input[type=password]').fill('Features-Only-42!');
    await page.locator('button[type=submit]').click();
    await expect(page.locator('.jl-sidebar')).toBeVisible({ timeout: 20000 }); await ready();
    await expect(page.locator('[data-nav-id="members"]')).toContainText(t('nav.members'));
    await nav('members');
    await content().getByRole('button', { name: t('members.addMember'), exact: true }).click();
    await expect(page.locator('.modal.show')).toContainText(t('memberForm.birthDate'));
    await page.keyboard.press('Escape');
    const response = await fetch(`${api}/v1/database/test`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept-Language': 'en' }, body: JSON.stringify({ dbType: 'MARIADB', dbHost: '127.0.0.1', dbPort: '1', dbName: 'x', dbUser: 'x', dbPassword: 'x' }) });
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.doesNotMatch(body.message, /\b(Connessione|database non|Verificare)\b/, `Backend message not localized: ${body.message}`);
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
