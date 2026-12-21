import test from 'node:test';
import assert from 'node:assert/strict';
import { datePattern, formatDate } from '../src/renderer/src/utils/format.js';
import { rangeFor } from '../src/renderer/src/utils/dateRanges.js';

const letters = {
  it: { day: 'gg', month: 'mm', year: 'aaaa' },
  en: { day: 'dd', month: 'mm', year: 'yyyy' },
  de: { day: 'TT', month: 'MM', year: 'JJJJ' },
  fr: { day: 'jj', month: 'mm', year: 'aaaa' }
};

test('date fields show the format of the interface language', () => {
  assert.equal(datePattern('it', letters.it), 'gg/mm/aaaa');
  assert.equal(datePattern('en', letters.en), 'mm/dd/yyyy');
  assert.equal(datePattern('de', letters.de), 'TT.MM.JJJJ');
  assert.equal(datePattern('fr', letters.fr), 'jj/mm/aaaa');
});

test('a date-only value keeps its day in any time zone', () => {
  assert.equal(formatDate('2026-01-01', 'it'), '01/01/2026');
  assert.equal(formatDate('2026-12-31', 'de'), '31.12.2026');
  assert.equal(formatDate('', 'it'), '');
});

test('quick ranges cover whole months and financial years', () => {
  const today = new Date(2026, 1, 14);
  assert.deepEqual(rangeFor('month', today), ['2026-02-01', '2026-02-28']);
  assert.deepEqual(rangeFor('year', today), ['2026-01-01', '2026-12-31']);
  assert.deepEqual(rangeFor('previousYear', today), ['2025-01-01', '2025-12-31']);
});
