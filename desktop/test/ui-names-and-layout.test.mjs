import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUDIT_FIELD_KEYS, auditFields } from '../src/renderer/src/utils/auditFields.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/renderer/src');
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), 'utf8');
const components = fs.readdirSync(path.join(root, 'components')).filter(name => name.endsWith('.jsx'));
const LANGUAGES = ['it', 'en', 'de', 'fr', 'es', 'nl', 'pl', 'pt'];
const locale = language => JSON.parse(read('locales', `${language}.json`));
const word = (data, key) => key.split('.').reduce((value, part) => value?.[part], data);

test('the fields of an audit entry are said in words, in every language', () => {
  for (const language of LANGUAGES) {
    const data = locale(language);
    assert.deepEqual(AUDIT_FIELD_KEYS.filter(key => typeof word(data, key) !== 'string'), [], language);
    assert.ok(data.auditLog.otherFields, language);
  }
  const t = key => word(locale('it'), key);
  assert.equal(auditFields('status, exitDate', t, 'it'), 'Stato e Data di uscita');
  assert.equal(auditFields('status, statutePath, logo', t, 'it'), 'Stato e altri dati', 'a field without a label is never shown as code');
  assert.equal(auditFields('startDate, startDatetime', t, 'it'), 'Data inizio', 'the same words are said once');
});

test('every form dialog takes its name from its title', () => {
  const unnamed = [];
  for (const file of components) {
    const source = read('components', file);
    for (const [tag] of source.matchAll(/<FormModal show=[\s\S]*?>\n/g)) {
      const id = tag.match(/aria-labelledby=(?:"([\w-]+)"|\{)/);
      if (!id || (id[1] && !source.includes(`id="${id[1]}"`))) unnamed.push(`${file}: ${tag.trim()}`);
    }
  }
  assert.deepEqual(unnamed, []);
});

test('a page never jumps from its h1 to an h4, h5 or h6', () => {
  const jumps = components.flatMap(file => read('components', file).split('\n')
    .flatMap((line, i) => /<h[4-6][\s>]/.test(line) ? [`${file}:${i + 1}`] : []));
  assert.deepEqual(jumps, []);
  // A third level needs a second one above it: in the same file, or in the page that hosts the importer.
  const orphans = components.filter(file => /<h3[\s>]/.test(read('components', file)) && !/<h2[\s>]/.test(read('components', file)));
  assert.deepEqual(orphans, ['CsvImporter.jsx']);
});

test('an empty checkbox or switch has the edge of a field', () => {
  assert.match(read('assets', 'main.css'), /^\.form-check-input \{[^}]*border-color: var\(--control-border\)/m);
});

test('texts with a value to fill in always receive it', () => {
  assert.match(read('components', 'RemoteStoragePanel.jsx'), /remoteStorage\.folderHint', \{ folder:/);
});

test('text stops at the smallest size of the scale', () => {
  const small = [];
  for (const [folder, file] of [['assets', 'main.css'], ['assets', 'styles/layout.css'], ...components.map(name => ['components', name])]) {
    read(folder, file).split('\n').forEach((line, i) => {
      for (const [, size, unit] of line.matchAll(/font-size: (\d*\.?\d+)(rem|px)/g)) {
        if (Number(size) * (unit === 'rem' ? 16 : 1) < 13) small.push(`${file}:${i + 1}`);
      }
    });
  }
  assert.deepEqual(small, []);
});
