import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Translation keys are grouped by module (`members.addMember`), never an English sentence used as a key,
// and every key the renderer asks for exists.
const src = new URL('../src/renderer/src/', import.meta.url);
const locales = ['it', 'en', 'de', 'es', 'fr'];
const read = locale => JSON.parse(fs.readFileSync(new URL(`locales/${locale}.json`, src), 'utf8'));
const lookup = (data, key) => key.split('.').reduce((value, part) => value?.[part], data);
const files = fs.readdirSync(src, { recursive: true })
  .map(file => file.replaceAll('\\', '/'))
  .filter(file => /\.(jsx?|mjs)$/.test(file) && !file.startsWith('locales/'));
const sources = files.map(file => [file, fs.readFileSync(new URL(file, src), 'utf8')]);

for (const locale of locales) {
  test(`${locale}: every key belongs to a namespace`, () => {
    const data = read(locale);
    const loose = Object.entries(data).filter(([, value]) => typeof value === 'string').map(([key]) => key);
    assert.deepEqual(loose, []);
    const sentences = Object.keys(data).filter(key => /\s/.test(key));
    assert.deepEqual(sentences, [], 'namespaces are identifiers, not sentences');
  });
}

test('every literal key passed to t() exists', () => {
  const data = read('it');
  const missing = [];
  for (const [file, source] of sources) {
    for (const match of source.matchAll(/(?<![\w$])(?:i18n\.)?t\(\s*(['"])((?:\\.|(?!\1).)*)\1/g)) {
      const key = match[2];
      const value = lookup(data, key) ?? lookup(data, `${key}_other`);
      if (typeof value !== 'string') missing.push(`${file}: ${key}`);
    }
    for (const match of source.matchAll(/(?<![\w$])(?:i18n\.)?t\(\s*`([A-Za-z]+(?:\.[A-Za-z]+)*)\.\$\{/g)) {
      if (typeof lookup(data, match[1]) !== 'object') missing.push(`${file}: ${match[1]}.*`);
    }
  }
  assert.deepEqual(missing, []);
});

test('data values are never compared with a translation key', () => {
  const namespaces = new Set(Object.keys(read('it')));
  const found = [];
  for (const [file, source] of sources) {
    for (const match of source.matchAll(/[=!]==?\s*(['"])([A-Za-z]+(?:\.[A-Za-z0-9_]+)+)\1|(['"])([A-Za-z]+(?:\.[A-Za-z0-9_]+)+)\3\s*[=!]==?/g)) {
      const key = match[2] ?? match[4];
      if (namespaces.has(key.split('.')[0])) found.push(`${file}: ${key}`);
    }
  }
  assert.deepEqual(found, []);
});

test('key tables kept in code point to existing keys', () => {
  const data = read('it');
  const namespaces = new Set(Object.keys(data));
  const missing = [];
  for (const [file, source] of sources) {
    for (const match of source.matchAll(/(['"])([A-Za-z]+(?:\.[A-Za-z0-9_]+)+)\1/g)) {
      const key = match[2];
      if (!namespaces.has(key.split('.')[0]) || /\.(md|png|svg|json|css|pdf|odt|ods|xlsx)$/.test(key)) continue;
      if (lookup(data, key) === undefined && lookup(data, `${key}_one`) === undefined) missing.push(`${file}: ${key}`);
    }
  }
  assert.deepEqual(missing, []);
});
