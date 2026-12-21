import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  STARTUP_FAILURE, readStartupFailure, clearStartupFailure, restorableBackup, restorePreUpgradeBackup, diagnostics, redact
} from '../src/main/startup-recovery.mjs';
import { messages } from '../src/main/i18n.mjs';

const home = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-recovery-'));
  fs.mkdirSync(path.join(dir, 'config'));
  fs.mkdirSync(path.join(dir, 'backups'));
  return dir;
};
const report = (dir, failure) => fs.writeFileSync(path.join(dir, STARTUP_FAILURE), JSON.stringify(failure));

test('the report of a failed start is read, and a missing or broken one is ignored', () => {
  const dir = home();
  assert.equal(readStartupFailure(dir), null);
  fs.writeFileSync(path.join(dir, STARTUP_FAILURE), '{ broken');
  assert.equal(readStartupFailure(dir), null);
  report(dir, { phase: 'migration', fromVersion: '40', targetVersion: '47' });
  assert.equal(readStartupFailure(dir).phase, 'migration');
  clearStartupFailure(dir);
  assert.equal(readStartupFailure(dir), null);
});

test('only a SQLite copy inside the backups folder can be restored', () => {
  const dir = home();
  const backup = path.join(dir, 'backups', 'pre-migration_v40_x.db');
  fs.writeFileSync(backup, 'before');
  assert.equal(restorableBackup(dir, { backup }), backup);
  assert.equal(restorableBackup(dir, { backup: null }), null);
  assert.equal(restorableBackup(dir, { backup: path.join(dir, 'backups', 'snapshot.json') }), null, 'MariaDB snapshot');
  assert.equal(restorableBackup(dir, { backup: path.join(dir, 'backups', 'gone.db') }), null);
  const outside = path.join(os.tmpdir(), `outside-${process.pid}.db`);
  fs.writeFileSync(outside, 'x');
  assert.equal(restorableBackup(dir, { backup: outside }), null);
});

test('restoring puts the pre-upgrade copy back and keeps the current database and its journal', () => {
  const dir = home();
  const backup = path.join(dir, 'backups', 'pre-migration_v40_x.db');
  fs.writeFileSync(backup, 'before');
  fs.writeFileSync(path.join(dir, 'associago.db'), 'after-failed-upgrade');
  fs.writeFileSync(path.join(dir, 'associago.db-wal'), 'wal');
  report(dir, { phase: 'migration', backup });

  const { database, kept } = restorePreUpgradeBackup({ dataPath: dir, failure: readStartupFailure(dir), now: () => new Date('2026-12-11T10:20:30Z') });

  assert.equal(fs.readFileSync(database, 'utf8'), 'before');
  assert.equal(fs.existsSync(`${database}-wal`), false, 'no stale journal on the restored file');
  assert.equal(path.basename(kept), 'failed-upgrade_20261211_102030.db');
  assert.equal(fs.readFileSync(kept, 'utf8'), 'after-failed-upgrade');
  assert.equal(fs.readFileSync(`${kept}-wal`, 'utf8'), 'wal');
  assert.equal(readStartupFailure(dir), null);
  assert.equal(fs.readFileSync(backup, 'utf8'), 'before', 'the backup itself stays');
});

test('without a usable backup nothing is touched', () => {
  const dir = home();
  fs.writeFileSync(path.join(dir, 'associago.db'), 'data');
  assert.throws(() => restorePreUpgradeBackup({ dataPath: dir, failure: { phase: 'backup', backup: null } }));
  assert.equal(fs.readFileSync(path.join(dir, 'associago.db'), 'utf8'), 'data');
});

test('diagnostics carry the failure and log errors without personal data', () => {
  const log = [
    '2026-12-11 10:00:01 INFO started',
    '[Backend] 2026-12-11 10:00:02 ERROR Migration V47 failed: UNIQUE constraint failed for \'Mario Rossi\' mario.rossi@example.org',
    '[Backend] WARN tax code RSSMRA80A01H501U phone +39 333 1234567 IBAN IT60X0542811101000000123456',
    '[Main] log in /home/lorenzo/.associago/logs'
  ].join('\n');
  const text = diagnostics({
    failure: { phase: 'migration', fromVersion: '40', targetVersion: '47', backup: '/x.db', error: 'Error at mario@example.org' },
    versions: { app: '0.2.4' },
    logText: log
  });
  assert.match(text, /app: 0\.2\.4/);
  assert.match(text, /"phase": "migration"/);
  assert.match(text, /"backupTaken": true/);
  assert.match(text, /Migration V47 failed/);
  assert.match(text, /2026-12-11 10:00:02/, 'dates and times stay readable');
  assert.doesNotMatch(text, /INFO started/, 'only warnings and errors');
  for (const secret of ['Mario Rossi', 'mario.rossi@example.org', 'mario@example.org', 'RSSMRA80A01H501U', '1234567', 'IT60X0542811101000000123456', 'lorenzo']) {
    assert.ok(!text.includes(secret), `leaked ${secret}`);
  }
  assert.equal(redact(null), '');
});

test('the recovery window is translated in every language, with the same four actions', () => {
  const keys = Object.keys(messages.it).filter(key => key.startsWith('startupFailure.'));
  for (const action of ['restore', 'openLogs', 'exportDiagnostics', 'quit']) assert.ok(keys.includes(`startupFailure.${action}`), action);
  for (const [language, table] of Object.entries(messages)) {
    for (const key of keys) assert.ok(table[key], `${language} ${key}`);
    assert.doesNotMatch(table['startupFailure.migrationMessage'], /\b(du|dich|dir|dein)\b/i, `${language} formal`);
  }
});

test('a link inside the backups folder is never restored', async () => {
  const fsm = await import('node:fs');
  const osm = await import('node:os');
  const pathm = await import('node:path');
  const dir = fsm.mkdtempSync(pathm.join(osm.tmpdir(), 'ag-recovery-link-'));
  fsm.mkdirSync(pathm.join(dir, 'backups'));
  const target = pathm.join(dir, 'elsewhere.db');
  fsm.writeFileSync(target, 'not a backup');
  const link = pathm.join(dir, 'backups', 'pre-migration_v32_20261211_120000.db');
  fsm.symlinkSync(target, link);
  try {
    assert.equal(restorableBackup(dir, { backup: link }), null);
  } finally {
    fsm.rmSync(dir, { recursive: true, force: true });
  }
});
