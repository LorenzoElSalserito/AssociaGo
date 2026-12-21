import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const locales = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/renderer/src/locales');
const languages = ['it', 'en', 'de', 'es', 'fr'];
const flatten = (object, prefix = '') => Object.entries(object).flatMap(([key, value]) =>
  value && typeof value === 'object' ? flatten(value, `${prefix}${key}.`) : [[`${prefix}${key}`, value]]);
const dictionaries = Object.fromEntries(languages.map(lang =>
  [lang, Object.fromEntries(flatten(JSON.parse(fs.readFileSync(path.join(locales, `${lang}.json`), 'utf8'))))]));

// TRD-I18N-001, AUD-24: every key in all five languages, no empty texts.
test('the five dictionaries have the same keys and no empty texts', () => {
  const reference = Object.keys(dictionaries.it).sort();
  for (const lang of languages) {
    assert.deepEqual(Object.keys(dictionaries[lang]).sort(), reference, `${lang}.json keys differ from it.json`);
    assert.deepEqual(Object.entries(dictionaries[lang]).filter(([, text]) => text === '').map(([key]) => key), [], `${lang}: empty texts`);
  }
});

// AUD-24: a phrase key with dots is stored nested ("Saved." → "Saved": { "": … }); written also flat,
// the same key exists twice with possibly different texts.
test('no key written twice', () => {
  for (const lang of languages) {
    const keys = flatten(JSON.parse(fs.readFileSync(path.join(locales, `${lang}.json`), 'utf8'))).map(([key]) => key);
    assert.equal(new Set(keys).size, keys.length, `${lang}: the same key appears twice`);
  }
});

// RD-11, TRD-I18N-008, AUD-25: in it/es/fr only the first letter is capital ("Salva configurazione").
test('Italian, Spanish and French labels use sentence case', () => {
  const titleCase = /^[A-ZÀ-Þ][a-zà-ÿ]+ (?:(?:de|del|della|di|la|le|du|des|en|e|y|et)\s)?[A-ZÀ-Þ][a-zà-ÿ]{2,}$/;
  const proper = new Set(['Terzo settore']);
  for (const lang of ['it', 'es', 'fr']) {
    const offenders = Object.values(dictionaries[lang]).filter(text => titleCase.test(text) && !proper.has(text));
    assert.deepEqual(offenders, [], `${lang}: Title Case labels`);
  }
});
