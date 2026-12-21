// Suite contract §Shell §1: every text token reaches 4.5:1 on the grounds it is
// used on, every non-text indicator 3:1, in the light and in the dark theme. Body, muted
// and link text go further, to the 7:1 of WCAG 2.2 AAA (owner: maximum accessibility).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../src/renderer/src/assets/styles/tokens.css', import.meta.url), 'utf8');

function block(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, `missing block ${selector}`);
  const body = css.slice(start, css.indexOf('\n}', start));
  const values = {};
  for (const [, name, value] of body.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) values[name] = value;
  return values;
}

const shared = block(':root, [data-bs-theme]');
const themes = {
  light: { ...shared, ...block(':root, [data-bs-theme="light"]') },
  dark: { ...shared, ...block(':root, [data-bs-theme="light"]'), ...block('[data-bs-theme="dark"]') },
};

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const grounds = ['--body-bg', '--card-bg', '--surface-muted'];
const text = [
  ...['--text-color', '--text-muted', '--primary-color', '--ag-color-gold-text'].flatMap(fg => grounds.map(bg => [fg, bg])),
  ...['success', 'danger', 'info', 'neutral', 'warning', 'gold'].flatMap(tone => [
    [`--ag-color-${tone}-text`, '--card-bg'], [`--ag-color-${tone}-text`, `--ag-color-${tone}-subtle`]]),
  ['--ag-color-text-placeholder', '--input-bg'],
  ...['--ag-sidebar-text', '--ag-sidebar-muted', '--ag-sidebar-link'].flatMap(fg =>
    ['--ag-sidebar-bg', '--ag-sidebar-hover', '--ag-sidebar-active'].map(bg => [fg, bg])),
  ...['--brand-primary', '--brand-hover', '--ag-color-success-solid', '--ag-color-danger-solid', '--ag-color-info-solid',
    '--ag-color-neutral-solid'].map(bg => ['--ag-color-on-solid', bg]),
  ['--ag-color-on-warning', '--warning-color'],
  ['--ag-color-on-paper', '--ag-color-paper'], ['--ag-color-on-paper-muted', '--ag-color-paper'],
];
const enhanced = ['--text-color', '--text-muted', '--primary-color'].flatMap(fg => grounds.map(bg => [fg, bg]))
  .concat([['--ag-color-on-solid', '--brand-primary'], ['--ag-sidebar-text', '--ag-sidebar-bg'], ['--ag-sidebar-link', '--ag-sidebar-bg']]);
const indicators = [
  ['--control-border', '--card-bg'], ['--control-border', '--input-bg'],
  ['--ag-sidebar-accent', '--ag-sidebar-active'], ['--ag-sidebar-focus', '--ag-sidebar-bg'],
  ['--ag-sidebar-focus', '--ag-sidebar-hover'], ['--ag-color-gold', '--ag-sidebar-bg'],
];

for (const [theme, tokens] of Object.entries(themes)) {
  test(`${theme} theme: text tokens reach 4.5:1 (7:1 for body, muted and links) and indicators 3:1`, () => {
    const failures = [];
    for (const [pairs, min] of [[text, 4.5], [enhanced, 7], [indicators, 3]]) {
      for (const [fg, bg] of pairs) {
        assert.ok(tokens[fg] && tokens[bg], `${theme}: ${fg} or ${bg} has no colour value`);
        const value = ratio(tokens[fg], tokens[bg]);
        if (value < min) failures.push(`${fg} on ${bg}: ${value.toFixed(2)} < ${min}`);
      }
    }
    assert.deepEqual(failures, []);
  });
}
