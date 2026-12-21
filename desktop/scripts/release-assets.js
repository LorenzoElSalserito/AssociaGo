#!/usr/bin/env node
// Release attachments, made next to the packages in dist-electron:
//
//   associago_v<version>-npm.cdx.json      CycloneDX SBOM of the shipped npm dependencies (from package-lock.json)
//   associago_v<version>-backend.cdx.json  CycloneDX SBOM of the backend (./gradlew cyclonedxBom), when present
//   SHA256SUMS-<version>.txt               SHA-256 of every package and SBOM of the version, `sha256sum -c` format
//
//   node scripts/release-assets.js [--dir dist-electron] [--version x.y.z] [--notes notes.md]
//
// --notes also writes the version's section of CHANGELOG.md, the text of the GitHub release.
//
// Run by the electron-builder hook after every package build, and by the release workflow on the packages of
// all three systems together. No dependency: hashes with node:crypto, the SBOM from the lockfile.

const crypto = require('crypto')
const fs = require('fs')
const path = require('path')

const PACKAGE_EXTENSIONS = ['.AppImage', '.deb', '.rpm', '.exe', '.dmg', '.zip']

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
}

// A package of this version: electron-builder's `associago_v<version>…` names and alien's
// `associago-desktop-<version>-<release>.<arch>.rpm`.
function isPackageOf(name, version) {
  if (!PACKAGE_EXTENSIONS.some((ext) => name.endsWith(ext))) return false
  return name.startsWith(`associago_v${version}.`) || name.startsWith(`associago_v${version}-`) ||
    name.startsWith(`associago-desktop-${version}-`)
}

const sbomName = (version, part) => `associago_v${version}-${part}.cdx.json`

function purl(name, version) {
  return `pkg:npm/${name.startsWith('@') ? `%40${name.slice(1)}` : name}@${version}`
}

// npm's integrity is `sha512-<base64>`; CycloneDX wants the algorithm and the hex digest.
function hashesOf(integrity) {
  const match = /^sha(256|384|512)-(.+)$/.exec(integrity || '')
  return match ? [{ alg: `SHA-${match[1]}`, content: Buffer.from(match[2], 'base64').toString('hex') }] : undefined
}

function licenseOf(desktopDir, location) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(desktopDir, location, 'package.json'), 'utf8'))
    const license = typeof pkg.license === 'string' ? pkg.license : pkg.license?.type
    return license ? [{ expression: license }] : undefined
  } catch {
    return undefined
  }
}

/** The CycloneDX 1.5 SBOM of the npm packages shipped in the app (dev dependencies are not shipped). */
function npmSbom(desktopDir, { timestamp = new Date().toISOString() } = {}) {
  const lock = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package-lock.json'), 'utf8'))
  // The app itself from package.json: the lockfile's root entry may lack the license.
  const root = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package.json'), 'utf8'))
  const appName = root.name || 'associago-desktop'
  const components = new Map()
  for (const [location, entry] of Object.entries(lock.packages || {})) {
    if (!location || entry.dev || entry.link || !entry.version) continue
    const name = entry.name || location.slice(location.lastIndexOf('node_modules/') + 'node_modules/'.length)
    const ref = purl(name, entry.version)
    if (components.has(ref)) continue
    components.set(ref, {
      type: 'library', 'bom-ref': ref, name, version: entry.version, purl: ref,
      hashes: hashesOf(entry.integrity), licenses: licenseOf(desktopDir, location),
      ...(entry.optional ? { scope: 'optional' } : {}),
    })
  }
  return {
    bomFormat: 'CycloneDX', specVersion: '1.5', version: 1,
    serialNumber: `urn:uuid:${crypto.randomUUID()}`,
    metadata: {
      timestamp,
      component: { type: 'application', 'bom-ref': purl(appName, root.version), name: appName,
        version: root.version, licenses: root.license ? [{ expression: root.license }] : undefined },
    },
    components: [...components.values()].sort((a, b) => a['bom-ref'].localeCompare(b['bom-ref'])),
  }
}

/** Writes SHA256SUMS-<version>.txt for the version's packages and SBOMs in dir; returns its lines. */
function writeChecksums(dir, version) {
  const names = fs.readdirSync(dir)
    .filter((name) => isPackageOf(name, version) || name === sbomName(version, 'npm') || name === sbomName(version, 'backend'))
    .sort()
  const lines = names.map((name) => `${sha256(path.join(dir, name))}  ${name}`)
  fs.writeFileSync(path.join(dir, `SHA256SUMS-${version}.txt`), lines.length ? `${lines.join('\n')}\n` : '')
  return lines
}

function writeReleaseAssets({ desktopDir, dir, version, backendBom }) {
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, sbomName(version, 'npm')), `${JSON.stringify(npmSbom(desktopDir), null, 2)}\n`)
  if (backendBom && fs.existsSync(backendBom)) fs.copyFileSync(backendBom, path.join(dir, sbomName(version, 'backend')))
  return writeChecksums(dir, version)
}

/** The body of the `## [version]` section of a CHANGELOG, without its heading; null when the version has none. */
function changelogSection(markdown, version) {
  const lines = markdown.split('\n')
  const start = lines.findIndex((line) => line.startsWith(`## [${version}]`))
  if (start < 0) return null
  const end = lines.findIndex((line, index) => index > start && line.startsWith('## ['))
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim()
}

function main(argv) {
  const desktopDir = path.resolve(__dirname, '..')
  const option = (name) => { const index = argv.indexOf(name); return index >= 0 ? argv[index + 1] : undefined }
  const version = option('--version') || JSON.parse(fs.readFileSync(path.join(desktopDir, 'package.json'), 'utf8')).version
  const dir = path.resolve(desktopDir, option('--dir') || 'dist-electron')
  const lines = writeReleaseAssets({ desktopDir, dir, version, backendBom: path.join(desktopDir, '..', 'build', 'reports', 'application.cdx.json') })
  const notes = option('--notes')
  if (notes) {
    const section = changelogSection(fs.readFileSync(path.join(desktopDir, '..', 'CHANGELOG.md'), 'utf8'), version)
    if (!section) throw new Error(`CHANGELOG.md has no section for ${version}`)
    fs.writeFileSync(notes, `${section}\n\nEvery file is listed with its SHA-256 in SHA256SUMS-${version}.txt (check with \`sha256sum -c SHA256SUMS-${version}.txt\`). The .cdx.json files are the software bills of materials of the app and of its backend.\n`)
  }
  console.log(`[release-assets] ${lines.length} file(s) in SHA256SUMS-${version}.txt (${dir})`)
  for (const line of lines) console.log(`  ${line}`)
}

if (require.main === module) main(process.argv.slice(2))

module.exports = { changelogSection, hashesOf, isPackageOf, npmSbom, purl, writeChecksums, writeReleaseAssets }
