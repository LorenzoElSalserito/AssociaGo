import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatMoney } from '../src/renderer/src/utils/format.js';

const components = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/renderer/src/components');
const nbsp = text => text.replace(/[  ]/g, ' ');

// DESIGN_BRIEF §8.2, AUD-12: one currency format per language, true minus sign.
test('formatMoney follows the interface language with two decimals', () => {
  assert.equal(nbsp(formatMoney(12345.5, 'it')), '12.345,50 €');
  assert.equal(formatMoney(1234.5, 'en'), '€1,234.50');
  assert.equal(nbsp(formatMoney(1234.5, 'de')), '1.234,50 €');
  assert.equal(nbsp(formatMoney(1234.5, 'fr')), '1 234,50 €');
  assert.equal(nbsp(formatMoney(0, 'it')), '0,00 €');
});

test('formatMoney uses U+2212 for negatives and + only when asked', () => {
  assert.equal(formatMoney(-10, 'en'), '−€10.00');
  assert.equal(formatMoney(10, 'en', { signed: true }), '+€10.00');
  assert.equal(formatMoney(0, 'en', { signed: true }), '€0.00');
  assert.equal(formatMoney('12.3', 'en'), '€12.30');
  assert.equal(formatMoney(undefined, 'en'), '€0.00');
});

test('no hand-made euro amounts or dollar icons in the renderer', () => {
  const offenders = [];
  for (const file of fs.readdirSync(components).filter(name => name.endsWith('.jsx'))) {
    const source = fs.readFileSync(path.join(components, file), 'utf8');
    if (/(€|&euro;)\s*\$?\{/.test(source)) offenders.push(`${file}: € before a value`);
    if (/\bDollarSign\b/.test(source)) offenders.push(`${file}: DollarSign`);
  }
  assert.deepEqual(offenders, []);
});
