import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as espree from 'espree';

// B-36 (TRD-A11Y-008): static accessibility guards on the renderer JSX, so B-37, B-38 and
// B-40 cannot regress. Runtime checks (focus, contrast in the real theme) stay in the e2e.
const rendererRoot = new URL('../src/renderer/', import.meta.url);
const sourceRoot = new URL('src/', rendererRoot);
const files = fs.readdirSync(sourceRoot, { recursive: true }).filter(file => file.endsWith('.jsx'));

const nameOf = el => {
  const n = el.openingElement.name;
  return n.type === 'JSXIdentifier' ? n.name : n.type === 'JSXMemberExpression' ? `${n.object.name}.${n.property.name}` : '';
};
const attr = (el, name) => el.openingElement.attributes.find(a => a.type === 'JSXAttribute' && a.name.name === name);
const FIELDS = new Set(['input', 'select', 'textarea', 'Form.Control', 'Form.Select']);
const NO_LABEL_NEEDED = new Set(['hidden', 'submit', 'button', 'checkbox', 'radio', 'file']);

function scan(file) {
  const source = fs.readFileSync(new URL(file, sourceRoot), 'utf8');
  const ast = espree.parse(source, { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true }, loc: true });
  const found = { unnamedIconButtons: [], unlabeledFields: [], unlabeledChecks: [], brokenLabels: [] };
  const ids = new Set();
  const htmlFors = [];
  (function visit(node, parent, insideControlId, insideLabel) {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'JSXElement') {
      const name = nameOf(node);
      if (attr(node, 'controlId')) insideControlId = true;
      if (name === 'label' || name === 'Form.Label') insideLabel = true;
      const id = attr(node, 'id');
      if (id?.value?.type === 'Literal') ids.add(id.value.value);
      const htmlFor = attr(node, 'htmlFor');
      if (htmlFor?.value?.type === 'Literal') htmlFors.push([htmlFor.value.value, node.loc.start.line]);
      if (name === 'button' || name === 'Button') {
        const children = node.children.filter(c => !(c.type === 'JSXText' && !c.value.trim()));
        const iconOnly = children.length > 0 && children.every(c => c.type === 'JSXElement' && /^[A-Z]/.test(nameOf(c)));
        if (iconOnly && !attr(node, 'aria-label') && !attr(node, 'aria-labelledby')) found.unnamedIconButtons.push(`${file}:${node.loc.start.line}`);
      }
      if (FIELDS.has(name)) {
        const type = attr(node, 'type')?.value?.value;
        const wrappedInLabel = parent?.type === 'JSXElement' && ['label', 'Form.Label'].includes(nameOf(parent));
        if (!NO_LABEL_NEEDED.has(type) && !insideControlId && !wrappedInLabel
            && !attr(node, 'id') && !attr(node, 'aria-label') && !attr(node, 'aria-labelledby')) {
          found.unlabeledFields.push(`${file}:${node.loc.start.line}`);
        }
      }
      // Checkboxes and radios: react-bootstrap ties `label` to the input only through `id`.
      const checkType = name === 'input' ? attr(node, 'type')?.value?.value : null;
      if ((name === 'Form.Check' || checkType === 'checkbox' || checkType === 'radio')
          && !insideControlId && !insideLabel && !attr(node, 'id') && !attr(node, 'aria-label') && !attr(node, 'aria-labelledby')) {
        found.unlabeledChecks.push(`${file}:${node.loc.start.line}`);
      }
    }
    for (const key in node) {
      if (key === 'loc' || key === 'parent') continue;
      const value = node[key];
      if (Array.isArray(value)) value.forEach(child => visit(child, node, insideControlId, insideLabel));
      else if (value && typeof value.type === 'string') visit(value, node, insideControlId, insideLabel);
    }
  })(ast, null, false, false);
  for (const [target, line] of htmlFors) if (!ids.has(target)) found.brokenLabels.push(`${file}:${line} → #${target}`);
  return found;
}

const results = files.map(scan);
const all = key => results.flatMap(r => r[key]);

test('every icon-only button has an accessible name (B-38)', () => {
  assert.deepEqual(all('unnamedIconButtons'), []);
});

test('every text field is tied to a label or named (B-37)', () => {
  assert.deepEqual(all('unlabeledFields'), []);
});

test('every checkbox and radio is tied to its label (B-37)', () => {
  assert.deepEqual(all('unlabeledChecks'), []);
});

test('every label htmlFor points to an id in the same component (B-37)', () => {
  assert.deepEqual(all('brokenLabels'), []);
});

// Ids repeated on purpose in mutually exclusive branches of one render (only one is mounted).
const EXCLUSIVE_BRANCH_IDS = new Set(['components/SupportAppealModal.jsx#ag-appeal-title']);

test('ids written in JSX are unique within each component', () => {
  const duplicates = [];
  for (const file of files) {
    const source = fs.readFileSync(new URL(file, sourceRoot), 'utf8');
    const seen = new Map();
    for (const match of source.matchAll(/\bid="([^"]+)"/g)) seen.set(match[1], (seen.get(match[1]) || 0) + 1);
    for (const [id, count] of seen) if (count > 1 && !EXCLUSIVE_BRANCH_IDS.has(`${file}#${id}`)) duplicates.push(`${file}: #${id} ×${count}`);
  }
  assert.deepEqual(duplicates, []);
});

test('the documents declare a language and follow the UI language (B-40)', () => {
  for (const page of ['index.html', 'splash.html']) {
    assert.match(fs.readFileSync(new URL(page, rendererRoot), 'utf8'), /<html lang="[a-z]{2}">/, page);
  }
  const i18n = fs.readFileSync(new URL('i18n.js', sourceRoot), 'utf8');
  assert.match(i18n, /document\.documentElement\.lang\s*=/);
  assert.match(fs.readFileSync(new URL('splash.js', sourceRoot), 'utf8'), /document\.documentElement\.lang\s*=/);
});

test('warning text uses the AA token, never the Bootstrap yellow (B-41)', () => {
  const css = fs.readFileSync(new URL('assets/main.css', sourceRoot), 'utf8');
  assert.match(css, /\.text-warning\s*\{\s*color:\s*var\(--ag-color-warning-text\)\s*!important;?\s*\}/);
  const tokens = fs.readFileSync(new URL('assets/styles/tokens.css', sourceRoot), 'utf8');
  assert.equal((tokens.match(/--ag-color-warning-text:/g) || []).length, 2, 'light and dark values');
});
