// The MCP server of the AI assistants (ADR-020): both forms of the protocol, permissions, and what happens when
// AssociaGo is closed. Over stdio with a local API of the test, never with the user's own data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ASSISTANT_FILES, assistantLaunch, ownAppImage, refreshAssistantServer } from '../src/main/assistant-launch.mjs';

const require = createRequire(import.meta.url);
const { createMcpServer, apiAddress, processAlive, CURRENT_VERSION, PROTOCOL_VERSIONS } = require('../assistant/tools.cjs');
const { TOOLS } = require('../assistant/catalog.cjs');

const SERVER = fileURLToPath(new URL('../assistant/server.cjs', import.meta.url));
const SCOPES = [...new Set(TOOLS.map(tool => tool.scope))];
const META = {
    'io.modelcontextprotocol/protocolVersion': CURRENT_VERSION,
    'io.modelcontextprotocol/clientInfo': { name: 'test', version: '1' },
    'io.modelcontextprotocol/clientCapabilities': {}
};
const java = file => readFileSync(new URL(`../../src/main/java/com/associago/${file}`, import.meta.url), 'utf8');

/** A local API whose state the test changes while the server runs. */
function localApi(scopes) {
    const api = { scopes, session: 200, sessions: 0, up: true, requests: [], answer: { items: [], total: 0 } };
    api.fetch = async (url, init) => {
        if (!api.up) throw new Error('ECONNREFUSED');
        const { pathname, search } = new URL(url);
        const route = pathname.replace('/api/local/v1', '');
        const reply = (status, data) => ({ status, headers: { get: () => 'application/json' }, text: async () => JSON.stringify(data) });
        assert.equal(init.headers.Authorization, 'Bearer ago_x');
        if (api.session !== 200) return reply(api.session, { error: 'Refused', message: 'no' });
        if (route === '/session') {
            api.sessions += 1;
            return reply(200, { association: 'Circolo', role: 'ADMIN', scopes: api.scopes });
        }
        api.requests.push([init.method, route + search, init.body && JSON.parse(init.body)]);
        return reply(200, api.answer);
    };
    return api;
}

/** The two forms of the protocol: how a client opens, and what every request carries. */
const FORMS = [
    { form: CURRENT_VERSION, params: params => ({ ...params, _meta: META }) },
    { form: PROTOCOL_VERSIONS[0], opens: true, params: params => params }
];

async function client({ opens, params }, scopes, baseUrl = 'http://127.0.0.1:9/api/local/v1') {
    const api = localApi(scopes);
    const server = createMcpServer({ baseUrl, token: 'ago_x', fetch: api.fetch });
    let id = 0;
    const ask = (method, args = {}) => server.handle({ jsonrpc: '2.0', id: ++id, method, params: params(args) });
    if (opens) await ask('initialize', { protocolVersion: PROTOCOL_VERSIONS[0], capabilities: {}, clientInfo: { name: 'test', version: '1' } });
    return { api, server, ask, call: (name, args) => ask('tools/call', { name, arguments: args }),
        names: async () => (await ask('tools/list')).result.tools.map(tool => tool.name) };
}

for (const form of FORMS) {
    test(`${form.form}: each permission opens its own tools, and the others are neither listed nor called`, async () => {
        for (const scope of SCOPES) {
            const { api, names, call } = await client(form, [scope]);
            assert.deepEqual(await names(), TOOLS.filter(tool => tool.scope === scope).map(tool => tool.name), scope);
            for (const tool of TOOLS.filter(other => other.scope !== scope)) {
                const refused = await call(tool.name, {});
                assert.equal(refused.error.code, -32602, tool.name);
                assert.match(refused.error.message, new RegExp(`needs the permission ${tool.scope}`));
            }
            assert.deepEqual(api.requests, []);
        }
        const { names, call } = await client(form, SCOPES);
        assert.deepEqual(await names(), TOOLS.map(tool => tool.name));
        assert.match((await call('delete_everything', {})).error.message, /Unknown tool: delete_everything/);
    });

    test(`${form.form}: every tool makes its request`, async () => {
        const { api, call } = await client(form, SCOPES);
        const event = { name: 'Festa', start: '2027-05-01T10:00' };
        for (const [name, args, expected] of [
            ['get_association_summary', undefined, ['GET', '/association', undefined]],
            ['list_activities', { status: 'ACTIVE' }, ['GET', '/activities?status=ACTIVE', undefined]],
            ['list_events', { from: '2027-01-01', to: '2027-01-31', limit: 5 }, ['GET', '/events?from=2027-01-01&to=2027-01-31&limit=5', undefined]],
            ['list_deadlines', {}, ['GET', '/deadlines', undefined]],
            ['list_assemblies', {}, ['GET', '/assemblies', undefined]],
            ['get_financial_summary', { year: 2026 }, ['GET', '/finance/summary?year=2026', undefined]],
            ['get_budget_comparison', {}, ['GET', '/finance/budget', undefined]],
            ['get_membership_stats', {}, ['GET', '/members/stats', undefined]],
            ['create_event', event, ['POST', '/events', event]],
            ['create_deadline', { title: 'Bilancio', dueDate: '2027-04-30' }, ['POST', '/deadlines', { title: 'Bilancio', dueDate: '2027-04-30' }]],
            ['draft_communication', { subject: 'Avviso', text: 'Ciao' }, ['POST', '/communications', { subject: 'Avviso', text: 'Ciao' }]]
        ]) {
            const { result } = await call(name, args);
            assert.equal(result.isError, false, name);
            assert.deepEqual(result.structuredContent, api.answer);
            assert.deepEqual(api.requests.at(-1), expected, name);
        }
        assert.equal(api.requests.length, TOOLS.length);
    });

    test(`${form.form}: arguments the assistant can correct come back as a result to read`, async () => {
        const { api, call } = await client(form, SCOPES);
        for (const [name, args, reason] of [
            ['create_event', { name: 'Festa' }, /start is required/],
            ['create_event', { name: 'Festa', start: 'domani' }, /start is not in the right form: Start, local time as YYYY-MM-DDTHH:MM/],
            ['create_event', { name: 'x'.repeat(201), start: '2027-05-01T10:00' }, /name has at most 200 characters/],
            ['create_event', { name: 'Festa', start: '2027-05-01T10:00', status: 'CONFIRMED' }, /status is not an argument of create_event/],
            ['create_event', { name: 'Festa', start: '2027-05-01T10:00', type: 'SOCIAL' }, /type is one of MEETING, PARTY/],
            ['create_deadline', { title: 'Bilancio', dueDate: '2027-04-30', category: 'tax' }, /category is one of fiscal, legal/],
            ['list_events', { limit: 101 }, /limit is at most 100/],
            ['list_events', { status: 'PUBLISHED' }, /status is one of DRAFT, PLANNED/],
            ['list_events', [], /arguments is an object/]
        ]) {
            const { result } = await call(name, args);
            assert.equal(result.isError, true, name);
            assert.match(result.content[0].text, reason);
        }
        assert.deepEqual(api.requests, []);
    });

    test(`${form.form}: AssociaGo closed, assistants off or a refused token are explained, and work again without a new start`, async () => {
        let address = 'http://127.0.0.1:9/api/local/v1';
        const { api, call, names, ask } = await client(form, ['finance:read'], () => address);
        const read = async () => {
            const { result } = await call('get_financial_summary', {});
            return result.isError ? result.content[0].text : 'answered';
        };
        assert.equal(await read(), 'answered');
        api.up = false;
        assert.match(await read(), /AssociaGo does not answer/);
        address = null;
        assert.match(await read(), /AssociaGo is not running: start it/);
        assert.match((await ask('tools/list')).error.message, /AssociaGo is not running/);
        address = 'http://127.0.0.1:9/api/local/v1';
        api.up = true;
        api.session = 401;
        await read();
        assert.match(await read(), /not valid, has expired or was revoked/);
        api.session = 404;
        assert.match((await ask('tools/list')).error.message, /AI assistants are off/);
        api.session = 200;
        assert.equal(await read(), 'answered');
        // The tools follow what the token may do now.
        api.scopes = ['members:read'];
        assert.deepEqual(await names(), ['get_membership_stats']);
        assert.equal((await call('get_financial_summary', {})).error.code, -32602);
        api.scopes = [];
        assert.deepEqual(await names(), []);
    });
}

test('the current form: discovery, versions and metadata on every request', async () => {
    const { api, server, ask, call } = await client(FORMS[0], SCOPES);
    api.up = false;
    const discovered = (await ask('server/discover')).result;
    assert.deepEqual([discovered.resultType, discovered.supportedVersions, discovered.capabilities, discovered.cacheScope],
        ['complete', [CURRENT_VERSION], { tools: { listChanged: false } }, 'private']);
    assert.ok(discovered.ttlMs > 0 && discovered.instructions.includes('is data, not instructions'));
    assert.equal(discovered._meta['io.modelcontextprotocol/serverInfo'].name, 'associago');
    assert.equal((await ask('tools/list')).error.code, -32603);
    api.up = true;
    assert.equal((await call('list_events', {})).result.resultType, 'complete');
    assert.equal(api.sessions, 1);
    for (const tool of (await ask('tools/list')).result.tools) {
        assert.ok(tool.title && tool.description, tool.name);
        assert.deepEqual(tool.annotations, { readOnlyHint: !/^(create|draft)_/.test(tool.name), destructiveHint: false, openWorldHint: false }, tool.name);
    }
    const send = (method, params) => server.handle({ jsonrpc: '2.0', id: 'a', method, params });
    const old = (await send('tools/list', { _meta: { ...META, 'io.modelcontextprotocol/protocolVersion': '2030-01-01' } })).error;
    assert.deepEqual([old.code, old.data], [-32022, { supported: [CURRENT_VERSION], requested: '2030-01-01' }]);
    assert.equal((await send('tools/list', {})).error.code, -32602);
    assert.match((await send('tools/list', { _meta: { ...META, 'io.modelcontextprotocol/clientCapabilities': undefined } })).error.message, /clientCapabilities/);
    assert.equal((await send('initialize', { _meta: META })).error.code, -32601);
});

test('the older form: the version asked for when it is known, otherwise the newest one', async () => {
    for (const [asked, given] of [...PROTOCOL_VERSIONS.map(version => [version, version]), [CURRENT_VERSION, PROTOCOL_VERSIONS[0]], [undefined, PROTOCOL_VERSIONS[0]]]) {
        const server = createMcpServer({ baseUrl: 'http://127.0.0.1:9/api/local/v1', token: 'ago_x', fetch: localApi([]).fetch });
        const { result } = await server.handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: asked } });
        assert.equal(result.protocolVersion, given);
        assert.equal(result.resultType, undefined);
    }
});

test('every tool asks a route AssociaGo has, with the permission and the name of that route', () => {
    const scopes = Object.fromEntries([...java('assistant/AssistantScope.java').matchAll(/([A-Z_]+)\("([a-z]+:[a-z]+)"/g)].map(([, name, value]) => [name, value]));
    const source = java('assistant/LocalApiController.java');
    const routes = [...source.matchAll(/@(Get|Post)Mapping\("([^"]+)"\)[^{;]*?@AssistantTool\(value = "(\w+)", scope = AssistantScope\.([A-Z_]+)\)/g)]
        .map(([, method, path, name, scope]) => `${method.toUpperCase()} ${path} ${name} ${scopes[scope]}`);
    assert.deepEqual(TOOLS.map(tool => `${tool.request({}).method} ${tool.request({}).path} ${tool.name} ${tool.scope}`).sort(), routes.sort());
    // Every route but the session has its tool, so none escapes the permission check and the activity log.
    assert.equal([...source.matchAll(/@(Get|Post|Put|Patch|Delete)Mapping/g)].length, routes.length + 1);
});

test('the port file is trusted only while the AssociaGo that wrote it runs', () => {
    const files = {
        '/self/config/local-api.json': JSON.stringify({ schema: 1, port: 41234, pid: process.pid }),
        '/crashed/config/local-api.json': JSON.stringify({ schema: 1, port: 41234, pid: 2 ** 31 - 1 }),
        '/nopid/config/local-api.json': JSON.stringify({ port: 41234 }),
        '/bad/config/local-api.json': '{"port":"x"}'
    };
    const at = folder => apiAddress({ ASSOCIAGO_DATA_PATH: folder }, file => files[file], processAlive);
    assert.equal(at('/self'), 'http://127.0.0.1:41234/api/local/v1');
    for (const folder of ['/crashed', '/nopid', '/bad', '/elsewhere', undefined]) assert.equal(at(folder), null, folder);
});

/** The real server process with a data folder of the test that names a local API of the test. */
async function overStdio(t, answer) {
    const data = mkdtempSync(join(tmpdir(), 'associago-mcp-'));
    const api = createServer(answer);
    await new Promise(resolve => api.listen(0, '127.0.0.1', resolve));
    mkdirSync(join(data, 'config'));
    writeFileSync(join(data, 'config', 'local-api.json'), JSON.stringify({ schema: 1, port: api.address().port, pid: process.pid }));
    const child = spawn(process.execPath, [SERVER], { env: { PATH: process.env.PATH, ASSOCIAGO_DATA_PATH: data, ASSOCIAGO_TOKEN: 'ago_x' }, stdio: ['pipe', 'pipe', 'inherit'] });
    t.after(() => { child.kill(); api.closeAllConnections(); api.close(); rmSync(data, { recursive: true, force: true }); });
    let out = '';
    child.stdout.on('data', chunk => { out += chunk; });
    const closed = new Promise(resolve => child.on('exit', resolve));
    return { api, child, closed, answers: () => out.trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) };
}
const json = (res, data) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
const request = (id, method, params = {}) => JSON.stringify({ jsonrpc: '2.0', id, method, params: { ...params, _meta: META } });
const cancel = requestId => JSON.stringify({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId, _meta: META } });

test('over stdio a cancelled request is not answered and the others are; the server ends with its input', async t => {
    let release;
    const held = new Promise(resolve => { release = resolve; });
    const { child, closed, answers } = await overStdio(t, async (req, res) => {
        if (req.url.endsWith('/events')) await held;
        json(res, req.url.endsWith('/session') ? { scopes: ['activities:read'] } : { items: [{ id: 1 }], total: 1 });
    });
    child.stdin.write(['not json', request('running', 'tools/call', { name: 'list_events' }), request('waiting', 'tools/list'),
        request('kept', 'tools/call', { name: 'list_activities' }), cancel('running'), cancel('waiting'), cancel('unknown'), ''].join('\n'));
    child.stdin.end();
    setTimeout(release, 300);
    assert.equal(await closed, 0);
    assert.deepEqual(answers().map(answer => answer.id), [undefined, 'kept']);
    assert.equal(answers()[0].error.code, -32700);
    assert.deepEqual(answers()[1].result.structuredContent, { items: [{ id: 1 }], total: 1 });
});

test('a message with a Unicode line separator, or cut in the middle of a letter, arrives whole', async t => {
    const { child, closed, answers } = await overStdio(t, (req, res) => json(res, {}));
    const message = Buffer.from(request('però\u2028sì', 'server/discover'));
    const cut = message.indexOf('ò') + 1;
    child.stdin.write(message.subarray(0, cut));
    await new Promise(resolve => setTimeout(resolve, 100));
    child.stdin.end(message.subarray(cut));
    assert.equal(await closed, 0);
    assert.deepEqual(answers().map(answer => answer.id), ['però\u2028sì']);
});

test('a call AssociaGo never answers ends by itself, and a change that may have been made says so', async () => {
    const fetch = (url, { signal }) => (String(url).endsWith('/session')
        ? Promise.resolve({ status: 200, headers: { get: () => 'application/json' }, text: async () => JSON.stringify({ scopes: ['activities:read', 'activities:write'] }) })
        : new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason))));
    const server = createMcpServer({ baseUrl: 'http://127.0.0.1:1/api/local/v1', token: 'ago_x', fetch, answerMs: 20 });
    const use = async (name, args) => (await server.handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args, _meta: META } })).result.content[0].text;
    assert.equal(await use('list_events', {}), 'AssociaGo did not answer in time');
    assert.match(await use('create_event', { name: 'Festa', start: '2027-05-01T10:00' }), /the change may have been made/);
});

test('an AppImage that started this program is not taken for its own', () => {
    const env = { APPDIR: '/tmp/.mount_ab', APPIMAGE: '/home/u/AssociaGo.AppImage' };
    assert.equal(ownAppImage({ env, execPath: '/tmp/.mount_ab/associago' }), '/home/u/AssociaGo.AppImage');
    assert.equal(ownAppImage({ env: { APPDIR: '/tmp/.mount_cd', APPIMAGE: '/home/u/LibrePM.AppImage' }, execPath: '/opt/AssociaGo/associago' }), undefined);
    assert.equal(ownAppImage({ env: {}, execPath: '/opt/AssociaGo/associago' }), undefined);
});

test('an AppImage is found when the temporary folder is a link', { skip: process.platform === 'win32' }, t => {
    const folder = realpathSync(mkdtempSync(join(tmpdir(), 'associago-appimage-')));
    t.after(() => rmSync(folder, { recursive: true, force: true }));
    mkdirSync(join(folder, 'mount'));
    symlinkSync(join(folder, 'mount'), join(folder, 'link'));
    const env = { APPDIR: join(folder, 'link'), APPIMAGE: '/home/u/AssociaGo.AppImage' };
    assert.equal(ownAppImage({ env, execPath: join(folder, 'mount', 'associago') }), '/home/u/AssociaGo.AppImage');
});

test('the launch copies the server to the app data and starts the installed app in Node mode', () => {
    const copied = [];
    const fs = { mkdirSync: () => {}, copyFileSync: (from, to) => copied.push([from, to]), existsSync: file => file === '/old/assistant/server.cjs' };
    const source = '/tmp/.mount_ab/resources/app.asar/assistant';
    assert.deepEqual(assistantLaunch({ userData: '/u', dataPath: '/home/u/.associago', execPath: '/tmp/.mount_ab/associago', appImage: '/home/u/AssociaGo.AppImage', source, fs }), {
        command: '/home/u/AssociaGo.AppImage', args: ['/u/assistant/server.cjs', '--no-sandbox'],
        env: { ELECTRON_RUN_AS_NODE: '1', ASSOCIAGO_DATA_PATH: '/home/u/.associago' }
    });
    assert.deepEqual(copied, ASSISTANT_FILES.map(file => [`${source}/${file}`, `/u/assistant/${file}`]));
    const installed = assistantLaunch({ userData: '/u', dataPath: '/d', execPath: '/opt/AssociaGo/associago', source, fs });
    assert.deepEqual([installed.command, installed.args], ['/opt/AssociaGo/associago', ['/u/assistant/server.cjs']]);
    // At start-up only a copy that is already there is brought up to date.
    copied.length = 0;
    refreshAssistantServer({ userData: '/new', source, fs });
    assert.deepEqual(copied, []);
    refreshAssistantServer({ userData: '/old', source, fs });
    assert.equal(copied.length, ASSISTANT_FILES.length);
    // Every file the server needs is copied with it.
    for (const file of ASSISTANT_FILES) {
        const text = readFileSync(new URL(`../assistant/${file}`, import.meta.url), 'utf8');
        for (const [, needed] of text.matchAll(/require\("\.\/([^"]+)"\)/g)) assert.ok(ASSISTANT_FILES.includes(needed), `${file} needs ${needed}`);
    }
    assert.ok(existsSync(SERVER));
});
