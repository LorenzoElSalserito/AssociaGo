#!/usr/bin/env node
// Reads the finished deb, rpm and AppImage against the rules of Debian, Ubuntu, Fedora and Red Hat: every library
// declared, licence and application card in place, icons in the standard sizes, hooks that survive an upgrade, digests
// a current RPM accepts, an AppImage that needs no FUSE library. Then it starts the server for AI assistants from each.
// The Linux build ends with it (after-all-artifact-build.js); by hand:
//
//   node scripts/verify-linux-packages.js [file ...]     without files, the packages of this version in dist-electron

const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync } = require('child_process')
const { extractFile } = require('@electron/asar')
const meta = require('./lib/release-meta')
const { APP_ID } = require('./linux-files')
const { DEBIAN, older, requirementsOf, run } = require('./lib/linux-libraries')

const pkg = meta.readJson(meta.paths.packageJson)
const NAME = pkg.build.executableName
const APP = `opt/${pkg.build.productName}`
// The name of the package until 0.2.27: without a word about it, an update would leave two installed copies.
const OLD_NAME = 'associago-desktop'
const ICON_SIZES = [16, 24, 32, 48, 64, 96, 128, 256, 512]
// Lintian speaks of packages Debian builds itself: these do not apply to an app that lives in /opt with its own runtimes.
const NOT_FOR_US = ['dir-or-file-in-opt', 'embedded-library', 'unstripped-binary-or-object']

// The parts every format shares. `root` is the unpacked package, `app` the folder of the program in it.
function common(root, app, desktop, problems) {
  const at = (file) => path.join(root, file)
  const card = `usr/share/metainfo/${APP_ID}.metainfo.xml`
  const attempt = (work) => {
    try {
      work()
    } catch (error) {
      problems.push(error.message)
    }
  }
  attempt(() => run('desktop-file-validate', [at(desktop)]))
  if (!fs.readFileSync(at(desktop), 'utf8').includes(`\nIcon=${NAME}\n`)) problems.push('the desktop entry must name the icon, not a file')
  if (!fs.existsSync(at(card))) problems.push(`missing ${card}`)
  else {
    attempt(() => run('appstreamcli', ['validate', '--no-net', at(card)]))
    if (!fs.readFileSync(at(card), 'utf8').includes(`<release version="${pkg.version}"`)) problems.push(`the application card does not list ${pkg.version}`)
  }
  for (const size of ICON_SIZES) {
    const icon = `usr/share/icons/hicolor/${size}x${size}/apps/${NAME}.png`
    if (!fs.existsSync(at(icon))) problems.push(`missing ${icon}`)
    else if (fs.readFileSync(at(icon)).readUInt32BE(16) !== size) problems.push(`${icon} is not ${size} pixels wide`)
  }
  if (app !== root) {
    if (!fs.existsSync(path.join(app, 'resources/apparmor-profile'))) problems.push('no AppArmor profile: Ubuntu 24.04 and later stop the app')
    if (!fs.existsSync(path.join(app, 'chrome-sandbox'))) problems.push('no chrome-sandbox: the installation stops when it sets its permissions')
    if (fs.existsSync(path.join(app, 'usr'))) problems.push('files of the AppImage in the program folder')
  }
  return requirementsOf(app)
}

// Who installs the package gives Chromium its sandbox: the setuid helper, and the AppArmor profile where one is asked for.
function hooks(text, problems) {
  if (!text.includes('chmod 4755 "$folder/chrome-sandbox"')) problems.push('the installation leaves chrome-sandbox without its permissions')
  if (!text.includes('apparmor_parser --replace')) problems.push('the installation does not load the AppArmor profile')
  if (!text.includes('0|remove|purge)')) problems.push('the removal script does not tell an upgrade from a removal')
}

// Starts the server the way an assistant does, with AssociaGo closed: it presents itself, says to open the app and ends.
function assistant(program, resources, work, problems, appImage = false) {
  const folder = path.join(work, 'assistant')
  fs.mkdirSync(folder)
  for (const file of ['server.cjs', 'tools.cjs', 'catalog.cjs']) {
    fs.writeFileSync(path.join(folder, file), extractFile(path.join(resources, 'app.asar'), `assistant/${file}`))
  }
  const env = { HOME: work, PATH: process.env.PATH, ELECTRON_RUN_AS_NODE: '1', ASSOCIAGO_DATA_PATH: work, ASSOCIAGO_TOKEN: 'ago_test' }
  const args = [path.join(folder, 'server.cjs')]
  if (appImage) {
    // As on a system that denies user namespaces (Ubuntu 24.04 and later).
    fs.writeFileSync(path.join(folder, 'unshare'), '#!/bin/sh\nexit 1\n', { mode: 0o755 })
    env.PATH = `${folder}:${env.PATH}`
    args.push('--no-sandbox')
  }
  const _meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} }
  const input = [
    { jsonrpc: '2.0', id: 1, method: 'server/discover', params: { _meta } },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { _meta, name: 'get_association_summary', arguments: {} } }
  ]
  const result = spawnSync(program, args, { env, encoding: 'utf8', timeout: 60_000, input: `${input.map((item) => JSON.stringify(item)).join('\n')}\n` })
  try {
    const [hello, closed] = result.stdout.trim().split('\n').map((line) => JSON.parse(line).result)
    if (hello._meta['io.modelcontextprotocol/serverInfo'].name !== 'associago') problems.push("the assistants' server does not present itself")
    if (!closed.isError) problems.push("the assistants' server answers although AssociaGo is closed")
    if (result.status !== 0) problems.push(`the assistants' server ends with ${result.status ?? result.signal}`)
  } catch {
    problems.push(`the assistants' server does not answer: ${result.error?.message || `${result.stdout}${result.stderr}`.slice(-600)}`)
  }
}

function checkDeb(file, work) {
  const problems = []
  const root = path.join(work, 'deb')
  run('dpkg-deb', ['-R', file, root])
  if (run('dpkg-deb', ['-f', file, 'Package']).trim() !== NAME) problems.push(`the package is not called ${NAME}`)
  for (const field of ['Conflicts', 'Replaces']) {
    if (!run('dpkg-deb', ['-f', file, field]).startsWith(`${OLD_NAME} (<= `)) problems.push(`${field} does not name ${OLD_NAME}`)
  }
  const depends = run('dpkg-deb', ['-f', file, 'Depends']).trim()
  const { libraries, glibc } = common(root, path.join(root, APP), `usr/share/applications/${NAME}.desktop`, problems)
  const declared = depends.split(/\s*[,|]\s*/).map((item) => item.replace(/\s*\(.*$/, ''))
  for (const [library, program] of libraries) {
    const names = DEBIAN[library]
    if (!names) problems.push(`${program} needs ${library}: bundle it or add its package`)
    else for (const name of names) if (!declared.includes(name)) problems.push(`Depends lacks ${name} (${library}, for ${program})`)
  }
  const libc = /\blibc6 \(>= ([\d.]+)\)/.exec(depends)?.[1] || '0'
  if (older(libc, glibc)) problems.push(`the programs need glibc ${glibc}, Depends says ${libc}`)
  hooks(['postinst', 'postrm'].map((name) => fs.readFileSync(path.join(root, 'DEBIAN', name), 'utf8')).join('\n'), problems)
  const copyright = fs.readFileSync(path.join(root, `usr/share/doc/${NAME}/copyright`), 'utf8')
  if (!copyright.includes('END OF TERMS AND CONDITIONS')) problems.push('the copyright file lacks the text of the licence')
  try {
    run('lintian', ['--fail-on', 'error', '--suppress-tags', NOT_FOR_US.join(','), file])
  } catch (error) {
    problems.push(error.message)
  }
  assistant(path.join(root, APP, NAME), path.join(root, APP, 'resources'), work, problems)
  return problems
}

function checkRpm(file, work) {
  const problems = []
  const root = path.join(work, 'rpm')
  fs.mkdirSync(root)
  const query = (...args) => run('rpm', ['--dbpath', path.join(work, 'rpmdb'), '-qp', '--nosignature', ...args, file])
  run('sh', ['-c', 'rpm2cpio "$1" | cpio -idm --quiet', 'sh', path.resolve(file)], { cwd: root })
  const { libraries } = common(root, path.join(root, APP), `usr/share/applications/${NAME}.desktop`, problems)
  if (query('--queryformat', '%{NAME}') !== NAME) problems.push(`the package is not called ${NAME}`)
  if (!query('--obsoletes').startsWith(`${OLD_NAME} < `)) problems.push(`Obsoletes does not name ${OLD_NAME}`)
  const requires = query('--requires').split('\n').map((line) => line.trim())
  for (const [library, program] of libraries) {
    // The loader is part of glibc and RPM lists it without the (64bit) mark.
    if (library.startsWith('ld-linux')) continue
    if (!requires.includes(`${library}()(64bit)`)) problems.push(`Requires lacks ${library}()(64bit) (for ${program})`)
  }
  const [license, url, digest] = query('--queryformat', '%{LICENSE}\n%{URL}\n%{FILEDIGESTALGO}').split('\n')
  if (license !== pkg.license) problems.push(`License is ${license}, not ${pkg.license}`)
  if (url !== pkg.homepage) problems.push(`URL is ${url}`)
  if (digest !== '8') problems.push('the digests of the files are not SHA-256')
  const scripts = query('--scripts')
  hooks(scripts, problems)
  if (!/^posttrans\b/m.test(scripts)) problems.push('no script at the end of the transaction: an upgrade can leave the command of the old version')
  const licences = `usr/share/licenses/${NAME}`
  if (!fs.existsSync(path.join(root, licences, 'LICENSE'))) problems.push('the text of the licence is missing')
  // RPM removes only the folders it owns: the others would stay behind, empty.
  const owned = new Set(query('--queryformat', '[%{FILEMODES:perms} %{FILENAMES}\n]').split('\n').filter((line) => line.startsWith('d')).map((line) => line.replace(/^\S+ \//, '')))
  const strays = run('find', [APP, licences, '-type', 'd'], { cwd: root }).trim().split('\n').filter((folder) => !owned.has(folder))
  if (strays.length) problems.push(`the package does not own ${strays.length} of its folders, such as /${strays[0]}`)
  assistant(path.join(root, APP, NAME), path.join(root, APP, 'resources'), work, problems)
  return problems
}

function checkAppImage(file, work) {
  const problems = []
  run(path.resolve(file), ['--appimage-extract'], { cwd: work })
  const root = path.join(work, 'squashfs-root')
  common(root, root, `${NAME}.desktop`, problems)
  if (/NEEDED/.test(run('objdump', ['-p', file]))) problems.push('the AppImage needs libraries of the system to open itself (FUSE 2)')
  assistant(path.resolve(file), path.join(root, 'resources'), work, problems, true)
  return problems
}

function verify(files) {
  const checks = { '.deb': checkDeb, '.rpm': checkRpm, '.AppImage': checkAppImage }
  let failed = false
  for (const file of files) {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-verify-'))
    try {
      const problems = checks[path.extname(file)](file, work)
      console.log(`[verify-linux] ${path.basename(file)}: ${problems.length ? '' : 'ok'}`)
      for (const problem of problems) console.error(`  - ${problem}`)
      failed ||= problems.length > 0
    } finally {
      fs.rmSync(work, { recursive: true, force: true })
    }
  }
  if (failed) throw new Error('the Linux packages do not follow the distribution rules')
}

if (require.main === module) {
  const files = process.argv.slice(2)
  const folder = path.join(meta.paths.desktopDir, 'dist-electron')
  const built = [`associago_v${pkg.version}.AppImage`, `associago_v${pkg.version}.deb`, `associago_v${pkg.version}.rpm`]
  try {
    verify(files.length ? files : built.map((name) => path.join(folder, name)))
  } catch (error) {
    console.error(`[verify-linux] ${error.message}`)
    process.exit(1)
  }
}

module.exports = { verify }
