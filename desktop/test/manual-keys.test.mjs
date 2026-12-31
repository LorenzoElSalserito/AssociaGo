// The manual shows keys as keys: no tag of the source reaches the reader, in any language.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import keyboardKeys from '../src/renderer/src/utils/keyboardKeys.js';

const docs = new URL('../src/renderer/public/docs/', import.meta.url);
const reader = unified().use(remarkParse).use(remarkGfm).use(keyboardKeys);
const read = (markdown) => reader.runSync(reader.parse(markdown));
const nodes = (node, type) => (node.type === type ? [node] : (node.children ?? []).flatMap(child => nodes(child, type)));

test('every chapter in every language is free of raw tags and keeps its keys', () => {
  const languages = readdirSync(docs, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name);
  assert.equal(languages.length, 8);
  for (const language of languages) {
    let keys = 0;
    for (const file of readdirSync(new URL(`${language}/`, docs)).filter(name => name.endsWith('.md'))) {
      const source = readFileSync(new URL(`${language}/${file}`, docs), 'utf8');
      const page = read(source);
      assert.deepEqual(nodes(page, 'html').map(node => node.value), [], `${language}/${file}`);
      const found = nodes(page, 'keyboardKey').length;
      assert.equal(found, source.split('<kbd>').length - 1, `${language}/${file}`);
      keys += found;
    }
    assert.ok(keys > 0, language);
  }
});

test('any other tag stays text', () => {
  assert.deepEqual(nodes(read('Press <kbd>K</kbd> or <b>this</b> <kbd>x'), 'html').map(node => node.value), ['<b>', '</b>', '<kbd>']);
});
