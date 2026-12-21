import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Domain terms must be the same in the app, the PDF texts and the manual.
// Each pattern is a term that was replaced by the glossary one and must not come back.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(root, '..');

const retired = {
  it: [/\btransazion[ei]\b/i, /\bbilancio annuale\b/i, /\bEmetti certificato\b/, /\b[Rr]endiconto\b(?!\s+finanziario)/],
  de: [/Freiwillige/, /Jahresbilanz/, /Transaktion/, /Zertifikat(?!\s+des\s+Servers)/, /\bBilanz(en)?\b/, /Ehrenamtliche\/r/],
  es: [/\bbalance anual\b/i, /\btransacci[oó]n(es)?\b/i],
  fr: [/\bbilan annuel\b/i, /\btransactions?\b/i, /\bÉmettre un certificat\b/, /\bmouvements?\b(?!\s+de\s+caisse)/i]
};

function strings(node, out = []) {
  for (const value of Object.values(node)) {
    if (typeof value === 'string') out.push(value);
    else if (value && typeof value === 'object') strings(value, out);
  }
  return out;
}

function sources(lang) {
  const locale = strings(JSON.parse(fs.readFileSync(path.join(root, 'src/renderer/src/locales', `${lang}.json`), 'utf8')));
  const docsDir = path.join(root, 'src/renderer/public/docs', lang);
  const manual = fs.readdirSync(docsDir).filter((f) => f.endsWith('.md'))
    .flatMap((f) => fs.readFileSync(path.join(docsDir, f), 'utf8').split('\n'));
  // Only the values: property keys are identifiers, not text.
  const pdf = fs.readFileSync(path.join(repo, 'src/main/resources/i18n', `messages_${lang}.properties`), 'utf8')
    .split('\n').map((line) => line.slice(line.indexOf('=') + 1));
  return [...locale, ...manual, ...pdf];
}

for (const [lang, patterns] of Object.entries(retired)) {
  test(`${lang}: app, manual and PDF use the glossary terms`, () => {
    const lines = sources(lang);
    for (const pattern of patterns) {
      const hits = lines.filter((line) => pattern.test(line));
      assert.deepEqual(hits, [], `${pattern} still used`);
    }
  });
}

test('manual chapter titles in the app match the chapter headings', () => {
  for (const lang of ['it', 'en', 'de', 'es', 'fr']) {
    const chapters = JSON.parse(fs.readFileSync(path.join(root, 'src/renderer/src/locales', `${lang}.json`), 'utf8')).manual.chapters;
    const docsDir = path.join(root, 'src/renderer/public/docs', lang);
    for (const file of fs.readdirSync(docsDir).filter((f) => /^\d\d_.*\.md$/.test(f) && !f.startsWith('01'))) {
      const heading = fs.readFileSync(path.join(docsDir, file), 'utf8').split('\n')[0].replace(/^#\s*/, '').trim();
      assert.equal(chapters[`c${file.slice(0, 2)}`], heading, `${lang}/${file}`);
    }
  }
});
