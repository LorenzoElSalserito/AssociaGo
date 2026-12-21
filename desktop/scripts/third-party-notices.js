// Writes build/licenses/THIRD_PARTY_NOTICES.txt: name, version, license and license text of every
// npm package shipped with the app (the non-dev entries of package-lock.json, the same set as the
// license gate and the npm SBOM). The renderer's libraries are compiled into out/renderer and no
// longer travel as node_modules inside app.asar, so their notices travel here instead, in
// resources/licenses of every package (extraResources in package.json).
//
//   node scripts/third-party-notices.js
//
// No dependency: reads the lockfile and the installed packages.
const fs = require('fs')
const path = require('path')

const desktopDir = path.resolve(__dirname, '..')
const OUTPUT = path.join('build', 'licenses', 'THIRD_PARTY_NOTICES.txt')
const NOTICE_FILE = /^(licen[cs]e|copying|notice)([.\-_].*)?$/i

function licenseOf(entry, manifest) {
  if (entry.license) return entry.license
  if (typeof manifest.license === 'string') return manifest.license
  if (manifest.license && manifest.license.type) return manifest.license.type
  if (Array.isArray(manifest.licenses)) {
    return manifest.licenses.map((l) => (typeof l === 'string' ? l : l.type)).join(' OR ')
  }
  return 'UNKNOWN'
}

/** The shipped npm packages with their license texts, sorted by name and version. */
function shippedPackages(dir = desktopDir) {
  const lock = JSON.parse(fs.readFileSync(path.join(dir, 'package-lock.json'), 'utf8'))
  const seen = new Map()
  for (const [location, entry] of Object.entries(lock.packages || {})) {
    if (location === '' || entry.dev || entry.devOptional || entry.link) continue
    const packageDir = path.join(dir, location)
    const manifestPath = path.join(packageDir, 'package.json')
    if (!fs.existsSync(manifestPath)) {
      if (entry.optional) continue // a platform package of another system
      throw new Error(`${location} is not installed: run npm ci first`)
    }
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    const name = entry.name || manifest.name || location.slice(location.lastIndexOf('node_modules/') + 13)
    const version = entry.version || manifest.version
    const key = `${name}@${version}`
    if (seen.has(key)) continue
    const texts = fs
      .readdirSync(packageDir)
      .filter((file) => NOTICE_FILE.test(file) && fs.statSync(path.join(packageDir, file)).isFile())
      .sort()
      .map((file) => fs.readFileSync(path.join(packageDir, file), 'utf8').trim())
    seen.set(key, { name, version, license: licenseOf(entry, manifest), texts })
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))
}

function noticesText(packages) {
  const rule = '='.repeat(78)
  const parts = [
    'AssociaGo includes the following third-party npm packages.',
    'Each is listed with its version, its license and the license text it is distributed with.',
    ''
  ]
  for (const pkg of packages) {
    parts.push(rule, `${pkg.name} ${pkg.version}`, `License: ${pkg.license}`, rule, '')
    parts.push(pkg.texts.length ? pkg.texts.join('\n\n') : '(The package carries no license file; its license is named above.)', '')
  }
  return parts.join('\n')
}

function writeNotices(dir = desktopDir) {
  const packages = shippedPackages(dir)
  const file = path.join(dir, OUTPUT)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, noticesText(packages))
  return { file, packages }
}

if (require.main === module) {
  const { file, packages } = writeNotices()
  console.log(`[third-party-notices] ${packages.length} packages -> ${path.relative(desktopDir, file)}`)
}

module.exports = { OUTPUT, shippedPackages, noticesText, writeNotices }
