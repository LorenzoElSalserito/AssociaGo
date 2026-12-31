/** What programs ask of a Linux system, and which Debian packages answer. */
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

/** Library, then the Debian packages that carry it (the names ending in t64 came with Debian 13 and Ubuntu 24.04). */
const DEBIAN = {
  'ld-linux-x86-64.so.2': ['libc6'],
  'libX11.so.6': ['libx11-6'],
  'libX11-xcb.so.1': ['libx11-xcb1'],
  'libXcomposite.so.1': ['libxcomposite1'],
  'libXdamage.so.1': ['libxdamage1'],
  'libXext.so.6': ['libxext6'],
  'libXfixes.so.3': ['libxfixes3'],
  'libXi.so.6': ['libxi6'],
  'libXrandr.so.2': ['libxrandr2'],
  'libXrender.so.1': ['libxrender1'],
  'libXtst.so.6': ['libxtst6'],
  'libasound.so.2': ['libasound2t64', 'libasound2'],
  'libatk-1.0.so.0': ['libatk1.0-0t64', 'libatk1.0-0'],
  'libatk-bridge-2.0.so.0': ['libatk-bridge2.0-0t64', 'libatk-bridge2.0-0'],
  'libatspi.so.0': ['libatspi2.0-0t64', 'libatspi2.0-0'],
  'libc.so.6': ['libc6'],
  'libcairo.so.2': ['libcairo2'],
  'libcups.so.2': ['libcups2t64', 'libcups2'],
  'libdbus-1.so.3': ['libdbus-1-3'],
  'libdl.so.2': ['libc6'],
  'libdrm.so.2': ['libdrm2'],
  'libexpat.so.1': ['libexpat1'],
  'libgbm.so.1': ['libgbm1'],
  'libgcc_s.so.1': ['libgcc-s1'],
  'libgio-2.0.so.0': ['libglib2.0-0t64', 'libglib2.0-0'],
  'libglib-2.0.so.0': ['libglib2.0-0t64', 'libglib2.0-0'],
  'libgobject-2.0.so.0': ['libglib2.0-0t64', 'libglib2.0-0'],
  'libgtk-3.so.0': ['libgtk-3-0t64', 'libgtk-3-0'],
  'libm.so.6': ['libc6'],
  'libnspr4.so': ['libnspr4'],
  'libnss3.so': ['libnss3'],
  'libnssutil3.so': ['libnss3'],
  'libpango-1.0.so.0': ['libpango-1.0-0'],
  'libpthread.so.0': ['libc6'],
  'librt.so.1': ['libc6'],
  'libsmime3.so': ['libnss3'],
  'libstdc++.so.6': ['libstdc++6'],
  'libudev.so.1': ['libudev1'],
  'libxcb.so.1': ['libxcb1'],
  'libxkbcommon.so.0': ['libxkbcommon0'],
  'libz.so.1': ['zlib1g']
}

/** Runs a tool that answers in English, whatever the language of the machine. */
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...options, env: { ...process.env, LC_ALL: 'C' } })
  if (result.error || result.status !== 0) throw new Error(`${command}: ${result.error?.message || `${result.stdout}${result.stderr}`.trim()}`)
  return result.stdout
}

/** Chromium opens this library by name and stops at once without it, so the headers of the program do not list it. */
const OPENED_BY_NAME = 'libX11-xcb.so.1'

const older = (a, b) => a.localeCompare(b, 'en', { numeric: true }) < 0

function isElf(file) {
  const head = Buffer.alloc(4)
  const handle = fs.openSync(file, 'r')
  try { fs.readSync(handle, head, 0, 4, 0) } finally { fs.closeSync(handle) }
  return head.equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]))
}

/** A runtime under `resources` finds its own libraries only, and so do the programs outside it. */
function partOf(folder, file) {
  const [top, runtime, inside] = path.relative(folder, file).split(path.sep)
  return top === 'resources' && inside ? runtime : ''
}

/** Libraries the programs in `folder` look for outside it (each with one program that asks), and the glibc they need. */
function requirementsOf(folder) {
  const own = new Set()
  const needs = []
  let glibc = '0'
  for (const entry of fs.readdirSync(folder, { recursive: true, withFileTypes: true })) {
    const file = path.join(entry.parentPath, entry.name)
    const part = partOf(folder, file)
    own.add(`${part}/${entry.name}`)
    if (!entry.isFile() || !isElf(file)) continue
    if (fs.readFileSync(file).includes(OPENED_BY_NAME)) needs.push({ part, name: OPENED_BY_NAME, program: path.relative(folder, file) })
    const headers = run('objdump', ['-p', file])
    for (const [, name] of headers.matchAll(/^\s+NEEDED\s+(\S+)$/gm)) needs.push({ part, name, program: path.relative(folder, file) })
    for (const [, version] of headers.matchAll(/\bGLIBC_(\d[\d.]*)/g)) if (older(glibc, version)) glibc = version
  }
  const libraries = new Map()
  for (const { part, name, program } of needs) if (!own.has(`${part}/${name}`) && !libraries.has(name)) libraries.set(name, program)
  return { libraries, glibc }
}

module.exports = { DEBIAN, older, requirementsOf, run }
