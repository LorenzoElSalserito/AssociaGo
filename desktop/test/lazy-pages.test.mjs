import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Commented-out lines are not part of the app.
const app = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'renderer', 'src', 'App.jsx'), 'utf8')
  .split('\n').filter(line => !line.trim().startsWith('//')).join('\n');

test('pages and forms other than the dashboard load on first use', () => {
  const lazy = new Set([...app.matchAll(/const (\w+) = lazy\(\(\) => import\('\.\/components\/\1'\)\);/g)].map(m => m[1]));
  const pages = [...app.matchAll(/component: (\w+) \}/g)].map(m => m[1]);
  assert.ok(pages.length >= 15, 'the page list was found');
  for (const page of pages.filter(name => name !== 'Dashboard')) assert.ok(lazy.has(page), `${page} is loaded lazily`);
  for (const form of [...app.matchAll(/return <(\w+Form) \{\.\.\.commonProps\}/g)].map(m => m[1])) assert.ok(lazy.has(form), `${form} is loaded lazily`);
});

test('the heavy pages stay out of the startup bundle', () => {
  for (const heavy of ['FiscalDashboard', 'ManualDashboard']) {
    assert.doesNotMatch(app, new RegExp(`import ${heavy} from`), `${heavy} (charts, manual) must not be imported statically`);
  }
  assert.match(app, /<Suspense fallback=\{<PageLoading/, 'pages wait inside Suspense with a loading status');
});
