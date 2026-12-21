import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ZOOM_LEVELS } from '../src/renderer/src/zoom.js';

test('the interface zoom levels are the suite list, in the renderer and in the main process alike', () => {
  assert.deepEqual(ZOOM_LEVELS, [25, 50, 75, 100, 125, 150, 200]);
  const main = fs.readFileSync(new URL('../src/main/index.js', import.meta.url), 'utf8');
  const listed = /const ZOOM_LEVELS = \[([^\]]+)\];/.exec(main);
  assert.ok(listed, 'the main process declares ZOOM_LEVELS');
  assert.deepEqual(listed[1].split(',').map(Number), ZOOM_LEVELS);
});
