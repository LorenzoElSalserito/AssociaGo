import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Named accounts: the app sends its session with every request, never replays a refused sign-in,
// signs in again once with "Keep me signed in" and otherwise goes back to the sign-in page.
const source = await readFile(new URL('../src/renderer/src/api.js', import.meta.url), 'utf8');
let instance = 0;
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });

async function client() {
  const events = [];
  const data = new Map();
  globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key) };
  globalThis.window = { api: { getBackendInfo: async () => ({ apiBaseUrl: 'http://127.0.0.1:8000/api', apiToken: 'launch-token' }) },
    dispatchEvent: event => events.push(event) };
  globalThis.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options?.detail; } };
  const module = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}#session-${instance++}`);
  return { api: module.associago, events, data };
}

const signIn = (overrides = {}) => ({
  sessionToken: 'session-1', account: { accountId: 4, username: 'anna', displayName: 'Anna', role: 'SECRETARY' },
  mustChangePassword: false, association: { id: 7, name: 'Circolo', email: 'c@example.invalid', type: 'APS' }, ...overrides,
});

test('a signed-in session travels with every request, with the launch token', async () => {
  const { api, data } = await client();
  const sent = [];
  globalThis.fetch = async (url, init) => { sent.push({ url, headers: init.headers, body: init.body }); return json(sent.length === 1 ? signIn() : []); };
  const session = await api.login(7, 'anna', 'Correct-Horse-42');
  assert.equal(session.account.role, 'SECRETARY');
  assert.deepEqual(JSON.parse(sent[0].body), { associationId: 7, username: 'anna', password: 'Correct-Horse-42', remember: false });
  await api.members.getAll();
  assert.equal(sent[1].headers['X-Session-Token'], 'session-1');
  assert.equal(sent[1].headers['X-AssociaGo-Token'], 'launch-token');
  assert.equal(sent[1].headers['X-Association-Id'], 7);
  assert.equal(api.rememberedUsername(7), 'anna');
  assert.equal(data.get('associago_autologin_v1'), undefined);
});

test('a refused sign-in is not replayed: only a launch-token 401 is', async () => {
  const { api } = await client();
  let calls = 0;
  globalThis.fetch = async () => { calls++; return json({ code: 'auth.invalidCredentials', message: 'Wrong username or password.' }, 401); };
  await assert.rejects(api.login(7, 'anna', 'wrong'), error => error.status === 401 && error.code === 'auth.invalidCredentials'
    && error.message === 'Wrong username or password.');
  assert.equal(calls, 1);

  calls = 0;
  globalThis.fetch = async () => (++calls === 1 ? json({ code: 'API_TOKEN' }, 401) : json([]));
  assert.deepEqual(await api.members.getAll(), []);
  assert.equal(calls, 2);
});

test('an association of an earlier version answers with the setup of its first account', async () => {
  const { api } = await client();
  globalThis.fetch = async () => json({ setupRequired: true, setupToken: 'setup-1', association: { id: 7 } });
  const result = await api.login(7, null, 'old-password');
  assert.equal(result.setupRequired, true);
  assert.equal(api.getSession(), null);
});

test('an expired session signs in again once with the remember token, then the request goes on', async () => {
  const { api, data, events } = await client();
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, token: init.headers['X-Session-Token'] });
    if (url.endsWith('/auth/login')) return json(signIn({ rememberToken: 'remember-1' }));
    if (url.endsWith('/v1/auth/resume')) return json(signIn({ sessionToken: 'session-2', rememberToken: 'remember-1' }));
    return calls.filter(call => call.url.endsWith('/v1/members')).length === 1 ? json({ code: 'SESSION_REQUIRED' }, 401) : json(['ok']);
  };
  await api.login(7, 'anna', 'Correct-Horse-42', true);
  assert.deepEqual(JSON.parse(data.get('associago_autologin_v1')), { associationId: 7, rememberToken: 'remember-1' });
  assert.deepEqual(await api.members.getAll(), ['ok']);
  assert.equal(calls.at(-1).token, 'session-2');
  assert.equal(events.filter(event => event.type === 'associago:session-ended').length, 0);
});

test('without a remember token an expired session ends and the app is told', async () => {
  const { api, events } = await client();
  globalThis.fetch = async (url) => (url.endsWith('/auth/login') ? json(signIn()) : json({ code: 'SESSION_REQUIRED', message: 'Sign in to continue.' }, 401));
  await api.login(7, 'anna', 'Correct-Horse-42');
  await assert.rejects(api.members.getAll(), error => error.code === 'SESSION_REQUIRED');
  assert.equal(api.getSession(), null);
  assert.deepEqual(events.filter(event => event.type === 'associago:session-ended').map(event => event.detail.reason), ['expired']);
});

test('signing out forgets the session and the remember token, and tells the backend', async () => {
  const { api, data, events } = await client();
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url, token: init.headers['X-Session-Token'], body: init.body });
    return json(url.endsWith('/auth/login') ? signIn({ rememberToken: 'remember-1' }) : {}); };
  await api.login(7, 'anna', 'Correct-Horse-42', true);
  await api.logout();
  assert.equal(api.getSession(), null);
  assert.equal(data.get('associago_autologin_v1'), undefined);
  assert.equal(calls.at(-1).token, 'session-1');
  assert.deepEqual(JSON.parse(calls.at(-1).body), { rememberToken: 'remember-1' });
  assert.equal(events.filter(event => event.type === 'associago:session-ended').length, 0);
});

test('the remembered sign-in of an earlier version is ignored', async () => {
  const { api, data } = await client();
  data.set('associago_autologin_v1', JSON.stringify({ associationId: 7, token: 'old-session-id' }));
  let calls = 0;
  globalThis.fetch = async () => { calls++; return json({}); };
  assert.equal(await api.resume(), null);
  assert.equal(calls, 0);
});
