#!/usr/bin/env node
// The files the Linux packages carry besides the app: the card shown by software centres (AppStream), the script the
// rpm runs when an installation or an upgrade ends, and the Debian copyright file. The first two are written in
// build/linux before packaging; deb-finalize.js asks for the last.

const fs = require('fs')
const path = require('path')
const meta = require('./lib/release-meta')

const APP_ID = 'io.github.lorenzoelsalserito.AssociaGo'
const OUTPUT = path.join(meta.paths.desktopDir, 'build', 'linux')
const RELEASES = 10
const pkg = meta.readJson(meta.paths.packageJson)
const texts = meta.readJson(path.join(__dirname, 'linux', 'appstream-texts.json'))

const xml = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const lang = (code) => (code === 'en' ? '' : ` xml:lang="${code}"`)

function metainfo(history = meta.readHistory()) {
  const languages = Object.keys(texts)
  const releases = history.releases
    .slice(0, RELEASES)
    .map(({ version, date }) => `    <release version="${version}" date="${meta.isoDate(new Date(date))}"/>`)
  return `<?xml version="1.0" encoding="UTF-8"?>
<component type="desktop-application">
  <id>${APP_ID}</id>
  <metadata_license>CC0-1.0</metadata_license>
  <project_license>${pkg.license}</project_license>
  <name>${pkg.build.productName}</name>
${languages.map((code) => `  <summary${lang(code)}>${xml(texts[code].summary)}</summary>`).join('\n')}
  <developer id="io.github.lorenzoelsalserito">
    <name>${xml(pkg.author.name)}</name>
  </developer>
  <description>
${languages.map((code) => `    <p${lang(code)}>${xml(texts[code].description)}</p>`).join('\n')}
  </description>
  <launchable type="desktop-id">${pkg.build.executableName}.desktop</launchable>
  <icon type="stock">${pkg.build.executableName}</icon>
  <categories>
    <category>Office</category>
  </categories>
  <url type="homepage">${pkg.homepage}</url>
  <url type="bugtracker">${pkg.homepage}/issues</url>
  <content_rating type="oars-1.1"/>
  <releases>
${releases.join('\n')}
  </releases>
</component>
`
}

// Debian Policy 12.5: a licence missing from /usr/share/common-licenses, as the AGPL is, must be in this file as a whole.
function copyright(license = fs.readFileSync(meta.paths.license, 'utf8')) {
  const holder = `${pkg.author.name} <${pkg.author.email}>`
  const body = license
    .replace(/\r\n/g, '\n')
    .trimEnd()
    .split('\n')
    .map((line) => (line.trim() ? ` ${line.trimEnd()}` : ' .'))
  return [
    'Format: https://www.debian.org/doc/packaging-manuals/copyright-format/1.0/',
    `Upstream-Name: ${pkg.build.productName}`,
    `Upstream-Contact: ${holder}`,
    `Source: ${pkg.homepage}`,
    '',
    'Files: *',
    `Copyright: ${new Date().getFullYear()} ${holder}`,
    `License: ${pkg.license}`,
    ...body,
    ''
  ].join('\n')
}

// electron-builder fills these names in for its own hooks; RPM's last hook has to be filled in here.
function transactionEnd() {
  const names = { sanitizedProductName: pkg.build.productName, executable: pkg.build.executableName }
  return fs
    .readFileSync(path.join(__dirname, 'linux', 'after-install.tpl'), 'utf8')
    .replace(/\$\{([a-zA-Z]+)\}/g, (match, name) => names[name] || match)
    .replace("stage='files'", "stage='end'")
}

if (require.main === module) {
  fs.mkdirSync(OUTPUT, { recursive: true })
  fs.writeFileSync(path.join(OUTPUT, `${APP_ID}.metainfo.xml`), metainfo())
  fs.writeFileSync(path.join(OUTPUT, 'posttrans.sh'), transactionEnd())
  console.log(`[linux-files] ${path.relative(meta.paths.desktopDir, OUTPUT)}`)
}

module.exports = { APP_ID, metainfo, copyright, transactionEnd }
