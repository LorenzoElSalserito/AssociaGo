// The packaged app carries only the node_modules its main and preload processes load at run time.
// The renderer's libraries (React, Bootstrap, icons, charts, date-fns...) are compiled by vite into
// out/renderer, so copying them again into app.asar only made every installed app about 75 MB larger.
// They stay in "dependencies": they are shipped (inside the bundle), so the SBOM and the license
// gate must keep listing them.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { builtinModules, createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const desktopDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package.json'), 'utf8'))
const builtins = new Set([...builtinModules, 'electron'])

function sources(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return sources(full)
    return /\.(c|m)?js$/.test(entry.name) ? [full] : []
  })
}

// Bare package names that main and preload load (require or import), without node built-ins.
function runtimePackages() {
  const found = new Set()
  for (const file of [...sources(path.join(desktopDir, 'src', 'main')), ...sources(path.join(desktopDir, 'src', 'preload'))]) {
    const text = fs.readFileSync(file, 'utf8')
    for (const match of text.matchAll(/(?:require\(\s*|from\s+|import\(\s*)['"]([^'"]+)['"]/g)) {
      const spec = match[1]
      if (spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('node:')) continue
      const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
      if (!builtins.has(name)) found.add(name)
    }
  }
  return found
}

test('app.asar leaves out node_modules except what main and preload load', () => {
  const files = pkg.build.files
  assert.ok(files.includes('out/**/*'), 'the built app is packaged')
  assert.ok(files.includes('!node_modules/**/*'), 'node_modules are left out by default')
  const kept = files.filter((pattern) => pattern.startsWith('node_modules/')).map((pattern) => pattern.replace(/^node_modules\/|\/\*\*\/\*$/g, ''))
  const needed = runtimePackages()
  assert.deepEqual([...needed].sort(), [...kept].sort(), 'each runtime package is kept, and only those')
  for (const name of needed) {
    assert.ok(pkg.dependencies[name], `${name} is a dependency`)
    const manifest = JSON.parse(fs.readFileSync(path.join(desktopDir, 'node_modules', name, 'package.json'), 'utf8'))
    assert.deepEqual(Object.keys(manifest.dependencies || {}), [], `${name} needs no other package at run time`)
  }
})

test('the renderer libraries stay listed as shipped dependencies', () => {
  for (const name of ['react-bootstrap', 'lucide-react', 'date-fns', 'recharts', 'i18next']) {
    assert.ok(pkg.dependencies[name], `${name} is still a dependency`)
  }
})

test('every package carries the notices of the shipped npm packages', () => {
  const { shippedPackages, noticesText, OUTPUT } = createRequire(import.meta.url)('../scripts/third-party-notices.js')
  const packages = shippedPackages(desktopDir)
  const lock = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package-lock.json'), 'utf8'))
  const names = new Set(packages.map((entry) => entry.name))
  for (const dependency of Object.keys(lock.packages[''].dependencies)) assert.ok(names.has(dependency), `${dependency} is in the notices`)
  for (const dev of ['vite', 'eslint', 'electron-builder']) assert.ok(!names.has(dev), `${dev} is a dev tool`)
  const text = noticesText(packages)
  const react = packages.find((entry) => entry.name === 'react-bootstrap')
  assert.ok(react.texts.length > 0 && text.includes(react.texts[0]), 'license texts are copied whole')
  assert.match(text, /^react-bootstrap \S+\nLicense: MIT$/m)
  // Written by package:prepare and copied to resources/licenses by electron-builder.
  assert.match(fs.readFileSync(path.join(desktopDir, 'scripts', 'package-prepare.js'), 'utf8'), /third-party-notices\.js/)
  const resource = pkg.build.extraResources.find((entry) => entry.from === path.dirname(OUTPUT).split(path.sep).join('/'))
  assert.ok(resource, 'extraResources copies the notices folder')
  assert.equal(resource.to, 'licenses')
  assert.deepEqual(resource.filter, [path.basename(OUTPUT)])
})
