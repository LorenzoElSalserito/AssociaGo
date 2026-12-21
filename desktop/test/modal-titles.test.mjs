import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const renderer = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/renderer/src');
const app = fs.readFileSync(path.join(renderer, 'App.jsx'), 'utf8');
const table = app.slice(app.indexOf('const MODAL_TITLES = {'), app.indexOf('};', app.indexOf('const MODAL_TITLES = {')));
const titles = Object.fromEntries([...table.matchAll(/'([a-z-]+)': \{ key: '(\w+)'(?:, editProp: '(\w+)')? \}/g)].map(m => [m[1], { key: m[2], edit: Boolean(m[3]) }]));
const opened = new Map();
for (const file of fs.readdirSync(path.join(renderer, 'components')).filter(name => name.endsWith('.jsx'))) {
  const source = fs.readFileSync(path.join(renderer, 'components', file), 'utf8');
  for (const m of source.matchAll(/openModal\('([a-z-]+)', \{([^}]*)/g)) opened.set(m[1], (opened.get(m[1]) || '') + m[2]);
}

// AUD-19, §8.2: the shared modal says what it does (verb + object), never a generic "Edit item".
test('every modal opened by the app has its own title', () => {
  const missing = [...opened].filter(([type, props]) => !titles[type] && !/\btitle\b/.test(props)).map(([type]) => type);
  assert.deepEqual(missing, []);
  assert.ok(!app.includes("t('Edit Item')"));
});

test('modal titles exist in all five languages', () => {
  for (const lang of ['it', 'en', 'de', 'es', 'fr']) {
    const locale = JSON.parse(fs.readFileSync(path.join(renderer, 'locales', `${lang}.json`), 'utf8'));
    for (const { key, edit } of Object.values(titles)) {
      assert.ok(locale.modalTitle?.[key]?.new, `${lang}: modalTitle.${key}.new`);
      if (edit) assert.ok(locale.modalTitle[key].edit, `${lang}: modalTitle.${key}.edit`);
    }
  }
});
