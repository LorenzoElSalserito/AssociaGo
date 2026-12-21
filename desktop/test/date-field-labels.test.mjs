import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as espree from 'espree';

// Every DateField must be tied to a label like any other field (B-37): its own id, the controlId
// of the Form.Group around it, or an aria-label.
const sourceRoot = new URL('../src/renderer/src/', import.meta.url);
const files = fs.readdirSync(sourceRoot, { recursive: true }).filter(file => file.endsWith('.jsx'));

const nameOf = el => el.openingElement.name.name;
const has = (el, name) => el.openingElement.attributes.some(a => a.type === 'JSXAttribute' && a.name.name === name);

test('every DateField is tied to a label', () => {
  const unlabeled = [];
  let count = 0;
  for (const file of files) {
    const source = fs.readFileSync(new URL(file, sourceRoot), 'utf8');
    if (!source.includes('<DateField')) continue;
    const ast = espree.parse(source, { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true }, loc: true });
    (function visit(node, insideControlId) {
      if (!node || typeof node.type !== 'string') return;
      if (node.type === 'JSXElement') {
        if (has(node, 'controlId')) insideControlId = true;
        if (nameOf(node) === 'DateField') {
          count++;
          if (!insideControlId && !has(node, 'id') && !has(node, 'aria-label') && !has(node, 'aria-labelledby')) unlabeled.push(`${file}:${node.loc.start.line}`);
        }
      }
      for (const key in node) {
        if (key === 'loc') continue;
        const value = node[key];
        if (Array.isArray(value)) value.forEach(child => visit(child, insideControlId));
        else if (value && typeof value.type === 'string') visit(value, insideControlId);
      }
    })(ast, false);
  }
  assert.ok(count >= 24, `only ${count} DateField found`);
  assert.deepEqual(unlabeled, []);
});
