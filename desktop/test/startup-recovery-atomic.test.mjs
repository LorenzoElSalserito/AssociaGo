import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { STARTUP_FAILURE, readStartupFailure, restorePreUpgradeBackup } from '../src/main/startup-recovery.mjs';

const home = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-recovery-atomic-'));
  fs.mkdirSync(path.join(dir, 'config'));
  fs.mkdirSync(path.join(dir, 'backups'));
  return dir;
};
const report = (dir, failure) => fs.writeFileSync(path.join(dir, STARTUP_FAILURE), JSON.stringify(failure));

test('a restore swaps the copy in whole and leaves no staging file', () => {
  const dir = home();
  const backup = path.join(dir, 'backups', 'pre-migration_v40_x.db');
  fs.writeFileSync(backup, 'before');
  fs.writeFileSync(path.join(dir, 'associago.db'), 'after');
  report(dir, { phase: 'migration', backup });

  const { database } = restorePreUpgradeBackup({ dataPath: dir, failure: readStartupFailure(dir) });

  assert.equal(fs.readFileSync(database, 'utf8'), 'before');
  assert.equal(fs.existsSync(`${database}.restoring`), false);
});

test('a copy that fails half-way leaves the database, its journal and the report as they were', () => {
  const dir = home();
  // A folder with a backup's name passes the path checks but cannot be copied.
  const backup = path.join(dir, 'backups', 'pre-migration_v40_x.db');
  fs.mkdirSync(backup);
  fs.writeFileSync(path.join(dir, 'associago.db'), 'after');
  fs.writeFileSync(path.join(dir, 'associago.db-wal'), 'wal');
  report(dir, { phase: 'migration', backup });

  assert.throws(() => restorePreUpgradeBackup({ dataPath: dir, failure: readStartupFailure(dir) }));

  assert.equal(fs.readFileSync(path.join(dir, 'associago.db'), 'utf8'), 'after');
  assert.equal(fs.readFileSync(path.join(dir, 'associago.db-wal'), 'utf8'), 'wal');
  assert.equal(fs.existsSync(path.join(dir, 'associago.db.restoring')), false);
  assert.notEqual(readStartupFailure(dir), null, 'the report stays so the window can offer the restore again');
});
