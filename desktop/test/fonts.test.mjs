import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const desktop = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = path.join(desktop, 'src/renderer/src/assets');
const read = (file) => fs.readFileSync(file, 'utf8');

// The suite typeface is bundled with the app: no network, licence shipped with every package.
test('Outfit is bundled with its licence and declared for every package', () => {
  const css = read(path.join(assets, 'styles/fonts.css'));
  const urls = [...css.matchAll(/url\('([^']+)'\)/g)].map((match) => match[1]);
  assert.ok(urls.length >= 2, 'no font files referenced');
  for (const url of urls) {
    const file = path.resolve(path.join(assets, 'styles'), url);
    assert.ok(fs.existsSync(file), `missing ${url}`);
    assert.equal(fs.readFileSync(file).subarray(0, 4).toString('latin1'), 'wOF2', `${url} is not a woff2 file`);
  }
  assert.doesNotMatch(css, /https?:\/\//, 'fonts must not come from the network');
  assert.match(read(path.join(assets, 'fonts/outfit/OFL.txt')), /SIL Open Font License, Version 1\.1/);
  const resources = JSON.parse(read(path.join(desktop, 'package.json'))).build.extraResources;
  assert.ok(resources.some((entry) => entry.from === 'src/renderer/src/assets/fonts/outfit' && entry.filter.includes('OFL.txt')),
    'the font licence is not shipped in the packages');
});

test('the app and the splash screen use Outfit first, with a system fallback', () => {
  assert.match(read(path.join(assets, 'main.css')), /^@import '\.\/styles\/fonts\.css';/m);
  assert.match(read(path.join(assets, 'styles/tokens.css')), /--ag-font-sans: 'Outfit', system-ui,/);
  assert.match(read(path.join(assets, 'styles/tokens.css')), /--bs-font-sans-serif: var\(--ag-font-sans\);/);
  const splash = read(path.join(desktop, 'src/renderer/splash.html'));
  assert.match(splash, /href="\.\/src\/assets\/styles\/fonts\.css"/);
  assert.match(splash, /font-family: 'Outfit', system-ui, sans-serif;/);
});
