// Days and hours written by the interface are those of the clock on the wall, never those of UTC.
process.env.TZ = 'Europe/Rome';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { localDay, localDateTime } from '../src/renderer/src/utils/localDate.js';

const components = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/renderer/src/components');
const sources = fs.readdirSync(components, { recursive: true }).filter((file) => file.endsWith('.jsx'))
  .map((file) => [file, fs.readFileSync(path.join(components, file), 'utf8')]);

test('the first hours of the night belong to their own day', () => {
  const night = new Date(2026, 6, 19, 1, 5, 9);
  assert.equal(night.toISOString().slice(0, 10), '2026-07-18');
  assert.equal(localDay(night), '2026-07-19');
  assert.equal(localDateTime(night), '2026-07-19T01:05:09');
});

test('no page writes a date in UTC', () => {
  assert.deepEqual(sources.filter(([, source]) => source.includes('toISOString')).map(([file]) => file), []);
});

test('no page keeps a failure to itself: a list would look empty, a form would erase the record', () => {
  // The logo leaves its place to an icon, and the count of the bell is read again every minute.
  const allowed = ['Failed to load logo', 'Failed to fetch notification count'];
  const call = String.raw`console\.\w+\((?:[^()]|\([^()]*\))*\)`;
  const alone = new RegExp(String.raw`\.catch\(\s*(?:console\.\w+|\(?\w*\)?\s*=>\s*${call})\s*\)|catch\s*(?:\(\w+\)\s*)?\{\s*${call};?\s*\}`, 'g');
  const silent = sources.flatMap(([file, source]) => [...source.matchAll(alone)].map(([text]) => `${file}: ${text.replace(/\s+/g, ' ')}`));
  assert.deepEqual(silent.filter((text) => !allowed.some((reason) => text.includes(reason))), []);
});
