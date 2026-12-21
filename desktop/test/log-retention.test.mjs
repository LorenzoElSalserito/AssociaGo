import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pruneDailyLogs, LOG_RETENTION_DAYS } from '../src/main/log-retention.mjs';

const folder = names => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-logs-'));
  for (const name of names) fs.writeFileSync(path.join(dir, name), 'x');
  return dir;
};

test('daily desktop logs older than the retention are removed, the rest stays', () => {
  const dir = folder([
    'electron-main-2026-10-01.log', 'electron-main-2026-11-10.log', 'electron-main-2026-11-11.log',
    'electron-main-2026-12-11.log', 'associago-backend.log', 'associago-errors.log', 'notes-2026-01-01.log'
  ]);

  const removed = pruneDailyLogs(dir, { days: 30, now: new Date('2026-12-11T09:00:00Z') });

  assert.deepEqual(removed.sort(), ['electron-main-2026-10-01.log', 'electron-main-2026-11-10.log']);
  assert.deepEqual(fs.readdirSync(dir).sort(), [
    'associago-backend.log', 'associago-errors.log', 'electron-main-2026-11-11.log', 'electron-main-2026-12-11.log', 'notes-2026-01-01.log'
  ]);
});

test('a missing folder, a folder named like a log and the default retention are handled', () => {
  assert.deepEqual(pruneDailyLogs(path.join(os.tmpdir(), 'associago-no-such-folder-xyz')), []);
  const dir = folder([]);
  fs.mkdirSync(path.join(dir, 'electron-main-2020-01-01.log'));
  assert.deepEqual(pruneDailyLogs(dir, { now: new Date('2026-12-11T00:00:00Z') }), []);
  assert.equal(LOG_RETENTION_DAYS, 30);
});
