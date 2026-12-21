import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { changelogSection, hashesOf, isPackageOf, npmSbom, purl, writeChecksums, writeReleaseAssets } = require('../scripts/release-assets.js');
const desktopDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('only the packages of the version are summed', () => {
  assert.ok(isPackageOf('associago_v1.2.3.AppImage', '1.2.3'));
  assert.ok(isPackageOf('associago_v1.2.3-arm64.dmg', '1.2.3'));
  assert.ok(isPackageOf('associago-desktop-1.2.3-2.x86_64.rpm', '1.2.3'));
  assert.ok(!isPackageOf('associago_v1.2.30.deb', '1.2.3'), 'another version');
  assert.ok(!isPackageOf('associago_v1.2.3.exe.blockmap', '1.2.3'), 'not a package');
  assert.ok(!isPackageOf('associago_v1.2.3.snap', '1.2.3'), 'not a published format');
});

test('purl and hashes follow CycloneDX', () => {
  assert.equal(purl('@tanstack/react-table', '8.0.0'), 'pkg:npm/%40tanstack/react-table@8.0.0');
  const digest = crypto.createHash('sha512').update('x').digest();
  assert.deepEqual(hashesOf(`sha512-${digest.toString('base64')}`), [{ alg: 'SHA-512', content: digest.toString('hex') }]);
  assert.equal(hashesOf(undefined), undefined);
});

test('the npm SBOM lists every shipped package of the lockfile and no dev tool', () => {
  const lock = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package-lock.json'), 'utf8'));
  const sbom = npmSbom(desktopDir, { timestamp: '2026-01-01T00:00:00.000Z' });
  assert.equal(sbom.bomFormat, 'CycloneDX');
  assert.equal(sbom.specVersion, '1.5');
  assert.equal(sbom.metadata.component.version, JSON.parse(fs.readFileSync(path.join(desktopDir, 'package.json'), 'utf8')).version);
  assert.equal(sbom.metadata.component.licenses[0].expression, 'AGPL-3.0-only');
  const names = new Set(sbom.components.map((component) => component.name));
  for (const dependency of Object.keys(lock.packages[''].dependencies)) assert.ok(names.has(dependency), `${dependency} listed`);
  for (const dev of ['electron-builder', 'vite', 'eslint', '@playwright/test']) assert.ok(!names.has(dev), `${dev} is a dev tool`);
  // The Electron runtime ships inside every package (a peer of @electron-toolkit/utils), so it belongs in the SBOM.
  assert.ok(names.has('electron'), 'the Electron runtime is listed');
  const refs = sbom.components.map((component) => component['bom-ref']);
  assert.equal(new Set(refs).size, refs.length, 'each package once');
  assert.ok(sbom.components.every((component) => component.purl.startsWith('pkg:npm/') && component.version));
});

test('SHA256SUMS can be checked by sha256sum and covers packages and SBOMs', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-release-assets-'));
  try {
    fs.writeFileSync(path.join(dir, 'associago_v9.9.9.AppImage'), 'appimage');
    fs.writeFileSync(path.join(dir, 'associago_v9.9.9.deb'), 'deb');
    fs.writeFileSync(path.join(dir, 'associago-desktop-9.9.9-2.x86_64.rpm'), 'rpm');
    fs.writeFileSync(path.join(dir, 'associago_v9.9.8.deb'), 'older');
    const backendBom = path.join(dir, 'bom.json');
    fs.writeFileSync(backendBom, '{"bomFormat":"CycloneDX"}');
    const lines = writeReleaseAssets({ desktopDir, dir, version: '9.9.9', backendBom });
    const files = lines.map((line) => line.split('  ')[1]);
    assert.deepEqual(files, ['associago-desktop-9.9.9-2.x86_64.rpm', 'associago_v9.9.9-backend.cdx.json', 'associago_v9.9.9-npm.cdx.json', 'associago_v9.9.9.AppImage', 'associago_v9.9.9.deb']);
    const output = execFileSync('sha256sum', ['-c', 'SHA256SUMS-9.9.9.txt'], { cwd: dir, encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } });
    assert.equal((output.match(/: OK$/gm) || []).length, 5);
    fs.writeFileSync(path.join(dir, 'associago_v9.9.9.deb'), 'tampered');
    assert.throws(() => execFileSync('sha256sum', ['-c', 'SHA256SUMS-9.9.9.txt'], { cwd: dir, stdio: 'pipe', env: { ...process.env, LC_ALL: 'C' } }));
    assert.deepEqual(writeChecksums(dir, '0.0.1'), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the release text is the version section of the changelog', () => {
  const markdown = '# Changelog\n\n## [Unreleased]\n\n- Next.\n\n## [1.2.3] - 2026-01-02\n\n- Added: A.\n- Fixed: B.\n\n## [1.2.2] - 2026-01-01\n\n- Old.\n';
  assert.equal(changelogSection(markdown, '1.2.3'), '- Added: A.\n- Fixed: B.');
  assert.equal(changelogSection(markdown, '1.2.2'), '- Old.');
  assert.equal(changelogSection(markdown, '9.9.9'), null);
  const real = fs.readFileSync(path.join(desktopDir, '..', 'CHANGELOG.md'), 'utf8');
  assert.ok(changelogSection(real, '0.2.9'), 'the last release has a section');
});

test('the release workflow builds without a version change and publishes a checked draft', () => {
  const workflow = fs.readFileSync(path.join(desktopDir, '..', '.github', 'workflows', 'release.yml'), 'utf8');
  assert.match(workflow, /tags: \[ "v\*" \]/);
  assert.match(workflow, /does not match version/, 'the tag must match package.json');
  assert.match(workflow, /ASSOCIAGO_NO_BUMP: '1'/);
  assert.match(workflow, /cyclonedxBom/);
  assert.match(workflow, /release-assets\.js --dir \.\.\/release --version "\$\{version\}" --notes/);
  assert.match(workflow, /sha256sum -c "SHA256SUMS-\$\{version\}\.txt"/);
  assert.match(workflow, /gh release create .* --draft/);
  assert.match(workflow, /^permissions:\n {2}contents: read/m, 'least privilege by default');
});
