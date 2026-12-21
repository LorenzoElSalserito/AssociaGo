import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AVAILABLE_LANGUAGES, LANGUAGE_CODES, languageCode, languageTag } from '../src/renderer/src/languages.js';
import { formatMoney, formatDate } from '../src/renderer/src/utils/format.js';
import { getManualLanguages } from '../src/renderer/src/components/manualLoader.mjs';
import { SUPPORTED_LANGUAGES, messages, chromiumLocale, normalizeLanguage } from '../src/main/i18n.mjs';

// Every language offered in the app is complete everywhere: interface, main-process dialogs, backend
// messages and PDFs, and the whole manual. The languages added after the first five get the same checks the
// first five have in the older tests, adapted to their plural forms.
const root = new URL('../', import.meta.url);
const read = (relative) => fs.readFileSync(new URL(relative, root), 'utf8');
const flat = (object, prefix = '', out = {}) => {
  for (const [key, value] of Object.entries(object)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value; else flat(value, path, out);
  }
  return out;
};
const dictionary = (code) => flat(JSON.parse(read(`src/renderer/src/locales/${code}.json`)));
const placeholders = (text) => [...text.matchAll(/\{\{\s*(\w+)[^}]*\}\}/g)].map((match) => match[1]).sort().join();
const PLURAL = /_(zero|one|two|few|many|other)$/;
const manualChapters = (code) => fs.readdirSync(new URL(`src/renderer/public/docs/${code}/`, root)).filter((file) => file.endsWith('.md')).sort();
const properties = (code) => Object.fromEntries(read(`../src/main/resources/i18n/messages_${code}.properties`).split('\n')
  .filter((line) => line.trim() && !line.startsWith('#') && line.includes('='))
  .map((line) => [line.slice(0, line.indexOf('=')).trim(), line.slice(line.indexOf('=') + 1)]));

test('the same eight languages, in the suite order, everywhere', () => {
  assert.deepEqual(LANGUAGE_CODES, ['it', 'en', 'de', 'es', 'fr', 'nl', 'pl', 'pt']);
  assert.deepEqual([...SUPPORTED_LANGUAGES].sort(), [...LANGUAGE_CODES].sort());
  assert.deepEqual(Object.keys(messages).sort(), [...LANGUAGE_CODES].sort());
  const dictionaries = fs.readdirSync(new URL('src/renderer/src/locales/', root)).map((file) => file.replace('.json', '')).sort();
  assert.deepEqual(dictionaries, [...LANGUAGE_CODES].sort());
  const bundles = fs.readdirSync(new URL('../src/main/resources/i18n/', root)).map((file) => /^messages_(\w+)\.properties$/.exec(file)?.[1]).filter(Boolean).sort();
  assert.deepEqual(bundles, [...LANGUAGE_CODES].sort());
  for (const code of LANGUAGE_CODES) assert.equal(getManualLanguages(code)[0], code, `${code} manual is offered`);
  for (const { name } of AVAILABLE_LANGUAGES) assert.ok(name.length > 1);
});

test('Portuguese is the European variant in Intl and Chromium', () => {
  assert.equal(languageTag('pt'), 'pt-PT');
  assert.equal(languageCode('pt-PT'), 'pt');
  assert.equal(normalizeLanguage('pt-PT'), 'pt');
  assert.equal(chromiumLocale('pt'), 'pt-PT');
  assert.equal(chromiumLocale('nl'), 'nl');
  assert.equal(formatMoney(1234.5, languageTag('pt')).replace(/\s/g, ' '), '1234,50 €');
  assert.equal(formatDate('2027-12-31', languageTag('pt')), '31/12/2027');
  assert.equal(formatDate('2027-12-31', languageTag('nl')), '31-12-2027');
  assert.equal(formatDate('2027-12-31', languageTag('pl')), '31.12.2027');
});

for (const code of ['nl', 'pl', 'pt']) {
  test(`${code}: interface complete, with the plural forms of the language`, () => {
    const english = dictionary('en');
    const target = dictionary(code);
    const categories = new Intl.PluralRules(languageTag(code)).resolvedOptions().pluralCategories
      .filter((category) => category !== 'many' || code === 'pl');
    const problems = [];
    const groups = new Set();
    for (const [key, value] of Object.entries(english)) {
      if (PLURAL.test(key)) { groups.add(key.replace(PLURAL, '')); continue; }
      if (!target[key]?.trim()) problems.push(`missing ${key}`);
      else if (placeholders(target[key]) !== placeholders(value)) problems.push(`placeholders ${key}`);
    }
    for (const base of groups) for (const category of categories) {
      if (!target[`${base}_${category}`]?.trim()) problems.push(`missing ${base}_${category}`);
    }
    for (const key of Object.keys(target)) {
      if (!(key in english) && !(PLURAL.test(key) && groups.has(key.replace(PLURAL, '')))) problems.push(`extra ${key}`);
    }
    assert.deepEqual(problems, []);
  });

  test(`${code}: backend messages complete`, () => {
    const english = properties('en');
    const target = properties(code);
    assert.deepEqual(Object.keys(target), Object.keys(english));
    for (const [key, value] of Object.entries(english)) {
      const indexes = (text) => [...text.matchAll(/\{(\d+)[^}]*\}/g)].map((match) => match[1]).sort().join();
      assert.equal(indexes(target[key]), indexes(value), `${code} ${key}`);
      assert.doesNotMatch(target[key], /(^|[^'])'([^']|$)/, `${code} ${key}: apostrophes are written '' in MessageFormat`);
    }
  });

  test(`${code}: the whole manual, chapter by chapter`, () => {
    assert.deepEqual(manualChapters(code), manualChapters('en'));
    for (const chapter of manualChapters('en')) {
      const shape = (text) => ({
        headings: (text.match(/^#{1,6} /gm) || []).length,
        tables: (text.match(/^\|/gm) || []).length,
        code: (text.match(/`[^`\n]+`/g) || []).join('\n')
      });
      const english = shape(read(`src/renderer/public/docs/en/${chapter}`));
      const target = shape(read(`src/renderer/public/docs/${code}/${chapter}`));
      assert.deepEqual(target, english, `${code}/${chapter}`);
    }
  });
}

test('the suite glossary in the new languages', () => {
  const terms = {
    nl: { 'common.save': 'Opslaan', 'common.cancel': 'Annuleren', 'common.delete': 'Verwijderen' },
    pl: { 'common.save': 'Zapisz', 'common.cancel': 'Anuluj', 'common.delete': 'Usuń' },
    pt: { 'common.save': 'Guardar', 'common.cancel': 'Cancelar', 'common.delete': 'Eliminar' }
  };
  for (const [code, expected] of Object.entries(terms)) {
    const target = dictionary(code);
    for (const [key, value] of Object.entries(expected)) assert.equal(target[key], value, `${code} ${key}`);
  }
  const portuguese = Object.values(dictionary('pt')).join('\n');
  assert.doesNotMatch(portuguese, /\b(você|usuário|senha|salvar|excluir|tela)\b/i, 'European Portuguese, not Brazilian');
});
