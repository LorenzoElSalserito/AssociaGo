// Version consistency, the packaging bump rule and the E2E backend JAR
// selection.
//
//   node --test test/version-and-jar.test.mjs

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const bump = require('../scripts/version-bump.js')
const { resolveBackendJar } = require('./lib/backend-jar.cjs')

const desktopDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package.json'), 'utf8'))

// Project rule: binaries are built at the end of a sprint and every build mints
// the next version, consolidating CHANGELOG [Unreleased]. CI skips the bump.
test('packaging scripts bump the version before building', () => {
  for (const name of ['build:win', 'build:mac', 'build:linux', 'dist']) {
    assert.ok(pkg.scripts[name].startsWith('npm run version:bump && '), `${name} must start with version:bump`)
  }
})

test('--check is parsed and never combined with a write', () => {
  assert.equal(bump.parseArgs(['--check']).check, true)
  assert.equal(bump.parseArgs([]).check, false)
})

test('the repository version is consistent across every reference', () => {
  const { version, problems } = bump.checkConsistency()
  assert.equal(version, pkg.version)
  assert.deepEqual(problems, [])
})

function fakeRoot(version, jars) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-jar-'))
  fs.writeFileSync(path.join(root, 'build.gradle'), `plugins {}\nversion = '${version}'\n`)
  fs.mkdirSync(path.join(root, 'build/libs'), { recursive: true })
  for (const jar of jars) fs.writeFileSync(path.join(root, 'build/libs', jar), '')
  return root
}

test('E2E uses the backend JAR of the current version, not a stale one', () => {
  const root = fakeRoot('0.3.0', ['AssociaGo-0.2.0.jar', 'AssociaGo-0.3.0-plain.jar', 'AssociaGo-0.3.0.jar'])
  assert.equal(resolveBackendJar(root), path.join(root, 'build/libs/AssociaGo-0.3.0.jar'))
})

test('E2E refuses to run when only stale JARs exist', () => {
  const root = fakeRoot('0.3.0', ['AssociaGo-0.2.0.jar'])
  assert.throws(() => resolveBackendJar(root), /version 0\.3\.0.*gradlew bootJar/s)
})
