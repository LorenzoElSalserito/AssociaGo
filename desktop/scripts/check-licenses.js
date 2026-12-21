#!/usr/bin/env node
// License gate for the dependencies shipped with AssociaGo (AGPL-3.0).
//
//   node scripts/check-licenses.js            # npm production dependencies
//   node scripts/check-licenses.js --bom F    # also a CycloneDX JSON BOM (backend)
//
// Every shipped dependency must carry a license from ALLOWED. Anything else
// (unknown, missing, or a non-free/source-available license) fails the run, so
// a new dependency with an incompatible license cannot slip into a package.
// Dev-only dependencies are not shipped and are not checked.

const fs = require('fs')
const path = require('path')

// Permissive and weak-copyleft licenses compatible with distributing the
// application under AGPL-3.0.
const ALLOWED = new Set([
  '0BSD',
  'AGPL-3.0',
  'AGPL-3.0-only',
  'AGPL-3.0-or-later',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'BSD-3-Clause-No-Nuclear-Warranty',
  'CC-BY-4.0',
  'CC0-1.0',
  'EPL-1.0',
  'EPL-2.0',
  'GPL-2.0-with-classpath-exception',
  'ISC',
  'LGPL-2.1-only',
  'LGPL-2.1-or-later',
  'LGPL-3.0-only',
  'LGPL-3.0-or-later',
  'MIT',
  'MIT-0',
  'MPL-2.0',
  'OFL-1.1',
  'Python-2.0',
  'Unlicense',
  'WTFPL',
  'Zlib'
])

// Long-form names some packages and Maven POMs use instead of SPDX ids.
const ALIASES = new Map([
  ['Apache 2.0', 'Apache-2.0'],
  ['Apache License 2.0', 'Apache-2.0'],
  ['Apache License, Version 2.0', 'Apache-2.0'],
  ['The Apache License, Version 2.0', 'Apache-2.0'],
  ['The Apache Software License, Version 2.0', 'Apache-2.0'],
  ['BSD', 'BSD-3-Clause'],
  ['BSD 3-clause License w/nuclear disclaimer', 'BSD-3-Clause-No-Nuclear-Warranty'],
  ['LGPL-2.1', 'LGPL-2.1-only'],
  ['The MIT License', 'MIT'],
  ['MIT License', 'MIT'],
  ['Eclipse Public License - v 2.0', 'EPL-2.0'],
  ['Eclipse Public License v2.0', 'EPL-2.0'],
  ['Eclipse Public License - v 1.0', 'EPL-1.0'],
  ['GNU Lesser General Public License', 'LGPL-2.1-or-later'],
  ['Mozilla Public License, Version 2.0', 'MPL-2.0']
])

function normalize(id) {
  const trimmed = String(id).trim()
  return ALIASES.get(trimmed) || trimmed
}

// "(MIT OR Apache-2.0)" passes if any alternative is allowed;
// "(MIT AND BSD-3-Clause)" only if every part is.
function expressionAllowed(expression) {
  const clean = expression.replace(/[()]/g, ' ').trim()
  if (/\sOR\s/i.test(clean)) return clean.split(/\s+OR\s+/i).some(expressionAllowed)
  if (/\sAND\s/i.test(clean)) return clean.split(/\s+AND\s+/i).every(expressionAllowed)
  const withMatch = clean.match(/^(\S+)\s+WITH\s+(.+)$/i)
  if (withMatch) {
    // Only the classpath exception is known to make GPL-2.0 usable here.
    const isGpl2 = /^GPL-2\.0(-only|-or-later)?$/i.test(withMatch[1])
    return isGpl2 && /classpath/i.test(withMatch[2]) ? true : ALLOWED.has(normalize(withMatch[1]))
  }
  return ALLOWED.has(normalize(clean))
}

function licenseOf(pkgJson) {
  if (typeof pkgJson.license === 'string') return pkgJson.license
  if (pkgJson.license && pkgJson.license.type) return pkgJson.license.type
  if (Array.isArray(pkgJson.licenses)) {
    return pkgJson.licenses.map((l) => (typeof l === 'string' ? l : l.type)).join(' OR ')
  }
  return null
}

function checkNpm(desktopDir) {
  const lock = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package-lock.json'), 'utf8'))
  const failures = []
  let checked = 0
  for (const [location, entry] of Object.entries(lock.packages || {})) {
    if (location === '' || entry.dev || entry.devOptional || entry.link) continue
    const manifest = path.join(desktopDir, location, 'package.json')
    // Optional platform-specific packages are absent on other platforms.
    if (!fs.existsSync(manifest)) {
      if (entry.optional) continue
      failures.push(`${location}: not installed (run npm ci first)`)
      continue
    }
    const pkgJson = JSON.parse(fs.readFileSync(manifest, 'utf8'))
    const license = entry.license || licenseOf(pkgJson)
    checked++
    if (!license) failures.push(`${location}: no license declared`)
    else if (!expressionAllowed(license)) failures.push(`${location}: ${license}`)
  }
  return { checked, failures }
}

function checkBom(bomFile) {
  const bom = JSON.parse(fs.readFileSync(bomFile, 'utf8'))
  const failures = []
  let checked = 0
  for (const component of bom.components || []) {
    const name = `${component.group ? `${component.group}:` : ''}${component.name}@${component.version}`
    const licenses = (component.licenses || [])
      .map((l) => l.expression || (l.license && (l.license.id || l.license.name)))
      .filter(Boolean)
    checked++
    if (licenses.length === 0) failures.push(`${name}: no license declared`)
    else if (!licenses.some(expressionAllowed)) failures.push(`${name}: ${licenses.join(' / ')}`)
  }
  return { checked, failures }
}

function main(argv) {
  const desktopDir = path.resolve(__dirname, '..')
  const results = [['npm (production)', checkNpm(desktopDir)]]
  const bomIndex = argv.indexOf('--bom')
  if (bomIndex !== -1) results.push([`BOM ${argv[bomIndex + 1]}`, checkBom(argv[bomIndex + 1])])

  let failed = false
  for (const [label, { checked, failures }] of results) {
    console.log(`[check-licenses] ${label}: ${checked} dependencies checked, ${failures.length} not allowed`)
    for (const failure of failures) console.log(`  - ${failure}`)
    if (failures.length > 0) failed = true
  }
  if (failed) process.exit(1)
}

if (require.main === module) main(process.argv.slice(2))

module.exports = { expressionAllowed, normalize }
