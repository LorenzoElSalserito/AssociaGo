import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGE_SIZES, pageRange, validPageSize, compareText } from '../src/renderer/src/utils/table.js';

test('page range reads "1–25 of 128" and clamps the last page', () => {
  assert.deepEqual(pageRange(0, 25, 128), { from: 1, to: 25 });
  assert.deepEqual(pageRange(5, 25, 128), { from: 126, to: 128 });
  assert.deepEqual(pageRange(0, 25, 0), { from: 0, to: 0 });
  assert.deepEqual(pageRange(0, 50, 7), { from: 1, to: 7 });
});

test('only the offered page sizes are accepted', () => {
  assert.deepEqual([...PAGE_SIZES], [25, 50, 100]);
  assert.equal(validPageSize('50'), 50);
  assert.equal(validPageSize(undefined), 25);
  assert.equal(validPageSize(1000), 25);
});

test('text sorts in the UI language ignoring case and accents, numbers by value', () => {
  assert.equal(compareText('élena', 'Elena', 'it'), 0);
  assert.ok(compareText('Rossi', 'Verdi', 'it') < 0);
  assert.ok(compareText('Socio 2', 'Socio 10', 'it') < 0);
  assert.ok(compareText(null, 'a', 'it') < 0);
});
