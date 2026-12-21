// Reference edition: codes come only from real numbers, padded, translated in every language.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { padNumber, referenceCode, referenceLabel } from '../src/renderer/src/utils/reference.js';

test('register numbers are padded to four digits, other codes kept as they are', () => {
  assert.equal(padNumber(42), '0042');
  assert.equal(padNumber('12345'), '12345');
  assert.equal(padNumber('A-7'), 'A-7');
  assert.equal(padNumber(null), '');
});

test('no real number, no reference: nothing is invented', () => {
  assert.equal(referenceCode('register', {}), '');
  assert.equal(referenceCode('transaction', {}), '');
  assert.equal(referenceCode('unknown', { id: 3 }), '');
  assert.equal(referenceLabel('register', {}, () => 'x'), '');
});

test('labels use the translated prefix in every UI language', () => {
  const dir = new URL('../src/renderer/src/locales/', import.meta.url);
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const reference = JSON.parse(fs.readFileSync(new URL(file, dir), 'utf8')).reference;
    for (const type of ['register', 'transaction']) {
      assert.match(reference?.[type] || '', /\{\{code\}\}/, `${file}: reference.${type}`);
    }
  }
  const t = (key, { code }) => `${key}:${code}`;
  assert.equal(referenceLabel('register', { registerNumber: 7 }, t), 'reference.register:0007');
});
