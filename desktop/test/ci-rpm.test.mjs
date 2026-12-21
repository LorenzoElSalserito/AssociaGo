// The rpm in CI (owner decision of 2026-12-13): the Linux job of build.yml installs alien and asks
// for the rpm with ASSOCIAGO_CI_RPM=1; every other CI build still skips it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

test('in CI the rpm is made only when the job asks for it', () => {
  const afterBuild = require('../scripts/after-all-artifact-build.js')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-ci-rpm-'))
  const bin = path.join(dir, 'bin')
  fs.mkdirSync(bin)
  const calls = path.join(dir, 'calls.txt')
  fs.writeFileSync(path.join(bin, 'fakeroot'), `#!/bin/sh\necho "$@" >> '${calls}'\ntouch associago-desktop-9.9.9-2.x86_64.rpm\n`, { mode: 0o755 })
  fs.writeFileSync(path.join(bin, 'alien'), '#!/bin/sh\nexit 0\n', { mode: 0o755 })
  const deb = path.join(dir, 'associago_v9.9.9.deb')
  fs.writeFileSync(deb, 'deb')
  const saved = { PATH: process.env.PATH, CI: process.env.CI, RPM: process.env.ASSOCIAGO_CI_RPM }
  const restore = (name, value) => (value === undefined ? delete process.env[name] : (process.env[name] = value))
  try {
    process.env.PATH = `${bin}:${saved.PATH}`
    process.env.CI = 'true'
    process.env.ASSOCIAGO_CI_RPM = '1'
    afterBuild.convertToRpm(deb)
    assert.equal(fs.readFileSync(calls, 'utf8').trim(), 'alien --to-rpm --scripts associago_v9.9.9.deb')
    assert.ok(fs.existsSync(path.join(dir, 'associago-desktop-9.9.9-2.x86_64.rpm')))

    fs.rmSync(calls)
    process.env.ASSOCIAGO_CI_RPM = '0'
    afterBuild.convertToRpm(deb)
    assert.equal(fs.existsSync(calls), false, 'Any other value leaves the rpm out')
  } finally {
    process.env.PATH = saved.PATH
    restore('CI', saved.CI)
    restore('ASSOCIAGO_CI_RPM', saved.RPM)
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('the Linux job of build.yml installs alien, asks for the rpm and uploads it', () => {
  const workflow = fs.readFileSync(path.join(rootDir, '.github', 'workflows', 'build.yml'), 'utf8')
  const step = (name) => {
    const start = workflow.indexOf(`- name: ${name}`)
    assert.ok(start >= 0, `step "${name}" exists`)
    const next = workflow.indexOf('- name:', start + 1)
    return workflow.slice(start, next < 0 ? undefined : next)
  }
  const install = step('Install alien for the rpm')
  assert.match(install, /if: matrix\.os == 'ubuntu-latest'/)
  assert.match(install, /apt-get install -y alien rpm fakeroot/)
  assert.ok(workflow.indexOf('- name: Install alien for the rpm') < workflow.indexOf('- name: Build for Linux'))
  const build = step('Build for Linux')
  assert.match(build, /npm run build:linux/)
  assert.match(build, /ASSOCIAGO_CI_RPM: '1'/)
  for (const other of ['Build for Windows', 'Build for macOS']) {
    assert.doesNotMatch(step(other), /ASSOCIAGO_CI_RPM/)
  }
  assert.match(step('Upload Artifacts'), /desktop\/dist-electron\/\*\.rpm/)
})

test('the release from a tag carries the rpm too', () => {
  const workflow = fs.readFileSync(path.join(rootDir, '.github', 'workflows', 'release.yml'), 'utf8')
  const install = workflow.indexOf('- name: Install alien for the rpm')
  const build = workflow.indexOf('- name: Build the packages (no version change)')
  assert.ok(install >= 0 && install < build, 'alien is installed before the build')
  assert.match(workflow.slice(install, build), /if: matrix\.os == 'ubuntu-latest'[\s\S]*apt-get install -y alien rpm fakeroot/)
  assert.match(workflow.slice(build, workflow.indexOf('- name:', build + 1)), /ASSOCIAGO_CI_RPM: '1'/)
  assert.match(workflow, /desktop\/dist-electron\/associago-desktop-\*\.rpm/)
  assert.match(workflow, /-name 'associago-desktop-\*\.rpm'/)
})
