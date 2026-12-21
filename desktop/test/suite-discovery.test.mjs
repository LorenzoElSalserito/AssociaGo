import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { discoveryFile, readPeer, removeOwn, suiteBaseUrl, writeOwn } from '../src/main/suite-discovery.mjs';

const temporary = () => fs.mkdtempSync(path.join(os.tmpdir(), 'associago-suite-discovery-'));

test('the suite address is derived from a loopback API base only', () => {
  assert.equal(suiteBaseUrl('http://127.0.0.1:8765/api'), 'http://127.0.0.1:8765/api/suite/v1');
  assert.equal(suiteBaseUrl('http://localhost:8765/api/'), 'http://localhost:8765/api/suite/v1');
  assert.equal(suiteBaseUrl('http://192.168.1.4:8765/api'), null);
  assert.equal(suiteBaseUrl('https://127.0.0.1:8765/api'), null);
  assert.equal(suiteBaseUrl(undefined), null);
  assert.throws(() => discoveryFile('/x', '../evil'));
});

test('the own file is private, holds no token and is removed only while still ours', () => {
  const appData = temporary();
  try {
    assert.equal(writeOwn({ appData, app: 'associago', apiBaseUrl: 'http://127.0.0.1:9000/api', pid: 4242, fs }), true);
    const file = discoveryFile(appData, 'associago');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.deepEqual(Object.keys(data).sort(), ['app', 'pid', 'schema', 'suiteBaseUrl', 'updatedAt']);
    assert.equal(data.suiteBaseUrl, 'http://127.0.0.1:9000/api/suite/v1');
    if (process.platform !== 'win32') assert.equal(fs.statSync(file).mode & 0o777, 0o600);
    assert.equal(fs.readdirSync(path.dirname(file)).length, 1, 'no temporary file left behind');

    removeOwn({ appData, app: 'associago', pid: 1, fs });
    assert.ok(fs.existsSync(file), 'another instance does not remove it');
    removeOwn({ appData, app: 'associago', pid: 4242, fs });
    assert.ok(!fs.existsSync(file));
    removeOwn({ appData, app: 'associago', pid: 4242, fs });
  } finally {
    fs.rmSync(appData, { recursive: true, force: true });
  }
});

test('the other app counts only when its file is valid and its process is alive', () => {
  const appData = temporary();
  try {
    const write = (data) => {
      fs.mkdirSync(path.join(appData, 'associago-librepm-suite'), { recursive: true });
      fs.writeFileSync(discoveryFile(appData, 'librepm'), JSON.stringify(data));
    };
    const alive = () => true;
    assert.equal(readPeer({ appData, app: 'librepm', fs, isAlive: alive }), null);
    write({ schema: 1, app: 'librepm', suiteBaseUrl: 'http://127.0.0.1:7000/api/suite/v1', pid: 77 });
    assert.deepEqual(readPeer({ appData, app: 'librepm', fs, isAlive: alive }), { app: 'librepm', suiteBaseUrl: 'http://127.0.0.1:7000/api/suite/v1' });
    assert.equal(readPeer({ appData, app: 'librepm', fs, isAlive: () => false }), null, 'process gone: app closed');
    write({ schema: 1, app: 'librepm', suiteBaseUrl: 'http://10.0.0.2:7000/api/suite/v1', pid: 77 });
    assert.equal(readPeer({ appData, app: 'librepm', fs, isAlive: alive }), null, 'only this computer');
    write({ schema: 2, app: 'librepm', suiteBaseUrl: 'http://127.0.0.1:7000/api/suite/v1', pid: 77 });
    assert.equal(readPeer({ appData, app: 'librepm', fs, isAlive: alive }), null);
    fs.writeFileSync(discoveryFile(appData, 'librepm'), '{broken');
    assert.equal(readPeer({ appData, app: 'librepm', fs, isAlive: alive }), null);
  } finally {
    fs.rmSync(appData, { recursive: true, force: true });
  }
});
