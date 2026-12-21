import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const meta = require('../scripts/lib/release-meta.js');

const markdown = `# Changelog\n\n## [Unreleased]\n\n## [1.0.1] - 2026-01-02\n\n- Fixed: B\n- Added: C,\n  continued\n\n## [1.0.0] - 2026-01-01\n\n- Added: A\n`;

test('a released section is read back as the entries the packages carry', () => {
  assert.deepEqual(meta.sectionEntries(markdown, '1.0.1'), ['Fixed: B', 'Added: C, continued']);
  assert.deepEqual(meta.sectionEntries(markdown, '1.0.0'), ['Added: A']);
  assert.equal(meta.sectionEntries(markdown, '0.9.0'), null);
});

test('a CHANGELOG entry edited after the version was recorded is reported', () => {
  const history = { releases: [
    { version: '1.0.1', entries: ['Fixed: B', 'Added: C, continued'] },
    { version: '1.0.0', entries: ['Added: an older wording'] },
    { version: '0.9.0', entries: ['Only in the packages'] },
  ] };
  assert.deepEqual(meta.historyMismatches(markdown, history).map((m) => m.version), ['1.0.0']);
});

test('the repository CHANGELOG and release history agree', () => {
  assert.deepEqual(meta.historyMismatches(meta.readChangelog(), meta.readHistory()), []);
});
