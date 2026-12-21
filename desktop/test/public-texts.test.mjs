import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const locales = path.join(root, 'src/renderer/src/locales');
const docs = path.join(root, 'src/renderer/public/docs');

function strings(node, out = []) {
  for (const value of Object.values(node)) {
    if (typeof value === 'string') out.push(value);
    else if (value && typeof value === 'object') strings(value, out);
  }
  return out;
}

const texts = Object.fromEntries(
  ['it', 'en', 'de', 'es', 'fr'].map((lang) => [
    lang,
    strings(JSON.parse(fs.readFileSync(path.join(locales, `${lang}.json`), 'utf8')))
  ])
);

test('app texts never mention how the app is developed internally', () => {
  for (const [lang, list] of Object.entries(texts)) {
    const hits = list.filter((text) => /\bsprint\b|\b(?:AUD|RD|TRD|B)-\d+\b/i.test(text));
    assert.deepEqual(hits, [], `${lang}: ${hits.join(' | ')}`);
  }
});

test('German texts use the formal "Sie" throughout', () => {
  const informal = /\b(?:du|dich|dir|dein(?:e[mnrs]?)?|deines|hast|bist|kannst|wählst|denk)\b/i;
  const hits = texts.de.filter((text) => informal.test(text));
  assert.deepEqual(hits, []);
});

test('install instructions name the packages as the build produces them', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.build.artifactName, 'associago_v${version}.${ext}');
  assert.equal(pkg.build.dmg.artifactName, 'associago_v${version}-${arch}.${ext}');
  const readme = fs.readFileSync(path.join(root, '..', 'README.md'), 'utf8');
  const manuals = ['it', 'en', 'de', 'es', 'fr'].map((lang) =>
    fs.readFileSync(path.join(docs, lang, '01_intro.md'), 'utf8')
  );
  for (const text of [readme, ...manuals]) {
    // The .rpm is converted from the .deb and keeps the Debian package name.
    assert.match(text, /associago-desktop-\*\.x86_64\.rpm/);
    assert.doesNotMatch(text, /associago_v\*\.rpm/);
    assert.match(text, /arm64/);
  }
});
