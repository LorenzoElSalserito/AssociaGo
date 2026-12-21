import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { statusTone, statusLabel, STATUS_DOMAINS } from '../src/renderer/src/utils/status.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src/renderer/src');

test('one meaning per colour across domains (DESIGN_BRIEF §5.10)', () => {
  assert.equal(statusTone('member', 'ACTIVE'), 'success');
  assert.equal(statusTone('member', 'EXPIRED'), 'danger');
  assert.equal(statusTone('member', 'SUSPENDED'), 'warning');
  assert.equal(statusTone('loan', 'ACTIVE'), 'info', 'an item on loan is not a warning');
  assert.equal(statusTone('loan', 'RETURNED'), 'success');
  assert.equal(statusTone('volunteer', 'ACTIVE'), 'success');
  assert.equal(statusTone('participant', 'CHECKED_IN'), 'success');
  assert.equal(statusTone('communication', 'FAILED'), 'danger');
  assert.equal(statusTone('active', true), 'success');
  assert.equal(statusTone('active', false), 'neutral');
  assert.equal(statusTone('member', 'SOMETHING_NEW'), 'neutral');
  assert.equal(statusTone('nope', 'ACTIVE'), 'neutral');
});

test('event and assembly states have translated labels', () => {
  const t = key => `t:${key}`;
  assert.equal(statusLabel('assembly', 'CALLED', t), 't:common.called');
  assert.equal(statusLabel('event', 'PLANNED', t), 't:common.planned');
  assert.equal(statusLabel('event', 'UNKNOWN', t), 'UNKNOWN');
});

test('every tone used by the maps has its style', () => {
  const css = fs.readFileSync(path.join(src, 'assets/main.css'), 'utf8');
  const tones = new Set(STATUS_DOMAINS.flatMap(domain =>
    ['ACTIVE', 'INACTIVE', 'EXPIRED', 'PENDING', 'SENT', 'FAILED', 'DRAFT', 'true', 'false'].map(value => statusTone(domain, value))));
  for (const tone of tones) assert.match(css, new RegExp(`\\.ag-tone-${tone}\\s*\\{`), tone);
});

test('status badges are not coloured by hand in components', () => {
  const offenders = [];
  for (const file of fs.readdirSync(path.join(src, 'components')).filter(f => f.endsWith('.jsx'))) {
    const text = fs.readFileSync(path.join(src, 'components', file), 'utf8');
    text.split('\n').forEach((line, i) => {
      if (/<Badge\b[^>]*\bbg=\{[^}]*\b(status|isActive|active)\b/.test(line)) offenders.push(`${file}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, []);
});

test('stylesheets take colours from the tokens (B-43)', () => {
  const styles = [path.join(src, 'assets/main.css'), ...fs.readdirSync(path.join(src, 'assets/styles'))
    .filter(f => f.endsWith('.css') && f !== 'tokens.css').map(f => path.join(src, 'assets/styles', f))];
  const offenders = [];
  for (const file of styles) {
    fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      const code = line.replace(/\/\*.*?\*\//g, '');
      if (/#[0-9a-fA-F]{3,8}\b/.test(code)) offenders.push(`${path.basename(file)}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, []);
});
