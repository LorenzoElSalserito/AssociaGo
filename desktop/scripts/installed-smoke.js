#!/usr/bin/env node
// Installs the finished package (deb, exe or dmg) as a person would, starts it and checks that it works: its own Java
// runtime, the backend, the first association created in the window, the server for AI assistants, a clean stop and the
// removal. It installs on this computer: it belongs to CI, or to a machine of its own.
//
//   node scripts/installed-smoke.js                 the package of this system in dist-electron
//   node scripts/installed-smoke.js <executable>    an app already unpacked (any system), nothing is installed

const fs = require('fs')
const net = require('net')
const os = require('os')
const path = require('path')
const { spawn, spawnSync } = require('child_process')

const { version, build } = require('../package.json')
const PROGRAM = build.executableName
const PRODUCT = build.productName
const OUTPUT = path.join(__dirname, '..', build.directories.output)
const EVIDENCE = path.join(__dirname, '..', 'test-results', 'installed-smoke')
const PASSWORD = 'Installed-Only-Password42!'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function until(what, check, timeout) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    const value = await check()
    if (value) return value
    await sleep(500)
  }
  throw new Error(`${what}: nothing after ${timeout / 1000} s`)
}

function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 300_000, windowsHide: true })
  if (result.error || result.status !== 0) {
    throw new Error(`${path.basename(command)} ${args.join(' ')}: ${result.error?.message || `exit ${result.status}`}\n${result.stderr || ''}`)
  }
  return result.stdout.trim()
}
const powershell = (script) => run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script])

// Splits the command Windows keeps to uninstall an app: "C:\Program Files\App\Uninstall app.exe" /allusers /S
function uninstallCommand(text) {
  const [, file, rest] = /^"([^"]+)"\s*(.*)$/.exec(String(text).trim()) || []
  if (!file) throw new Error(`Unexpected uninstall command: ${text}`)
  return { file, args: rest.split(/\s+/).filter(Boolean) }
}

// The environment of a computer without Java: only the system's own folders, no JAVA_HOME.
function withoutJava(env, platform) {
  const clean = Object.fromEntries(Object.entries(env).filter(([name]) => !/^(path|java_home.*|jdk_.*|java_tool_options)$/i.test(name)))
  const root = env.SystemRoot || env.SYSTEMROOT || 'C:\\Windows'
  clean.PATH = platform === 'win32' ? `${root}\\System32;${root}` : '/usr/bin:/bin:/usr/sbin:/sbin'
  return clean
}

function installOnWindows() {
  run(path.join(OUTPUT, `associago_v${version}.exe`), ['/S'])
  const keys = "'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'"
  const quiet = powershell(`(Get-ItemProperty ${keys} -ErrorAction SilentlyContinue | Where-Object DisplayName -eq '${PRODUCT} ${version}').QuietUninstallString`)
  const uninstall = uninstallCommand(quiet)
  const executable = path.join(path.dirname(uninstall.file), `${PROGRAM}.exe`)
  return {
    executable,
    async remove() {
      // The uninstaller hands over to a copy of itself and returns at once.
      run(uninstall.file, uninstall.args)
      await until('Uninstall', () => !fs.existsSync(executable), 120_000)
    }
  }
}

function installOnMac() {
  const mount = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-dmg-'))
  run('hdiutil', ['attach', '-nobrowse', '-readonly', '-mountpoint', mount, path.join(OUTPUT, `associago_v${version}-${process.arch}.dmg`)])
  const bundle = path.join('/Applications', `${PRODUCT}.app`)
  try {
    const bundles = fs.readdirSync(mount).filter((name) => name.endsWith('.app'))
    if (bundles.join() !== path.basename(bundle)) throw new Error(`The dmg should hold ${path.basename(bundle)}, it holds: ${bundles.join(', ') || 'no app'}`)
    if (fs.existsSync(bundle)) throw new Error(`${bundle} is already installed`)
    run('ditto', [path.join(mount, bundles[0]), bundle])
  } finally {
    run('hdiutil', ['detach', '-force', mount])
  }
  const executable = run('/usr/libexec/PlistBuddy', ['-c', 'Print :CFBundleExecutable', path.join(bundle, 'Contents', 'Info.plist')])
  return {
    executable: path.join(bundle, 'Contents', 'MacOS', executable),
    async remove() {
      fs.rmSync(bundle, { recursive: true, force: true })
    }
  }
}

function installOnLinux() {
  run('sudo', ['apt-get', 'install', '-y', path.join(OUTPUT, `associago_v${version}.deb`)])
  return {
    executable: fs.realpathSync(`/usr/bin/${PROGRAM}`),
    async remove() {
      run('sudo', ['apt-get', 'purge', '-y', build.deb.packageName])
      const left = [`/usr/bin/${PROGRAM}`, `/etc/apparmor.d/${PROGRAM}`, `/opt/${PRODUCT}`].filter((file) => fs.existsSync(file))
      if (left.length) throw new Error(`Left behind by the removal: ${left.join(', ')}`)
    }
  }
}

function resourcesOf(executable) {
  const folder = path.dirname(executable)
  return process.platform === 'darwin' ? path.join(folder, '..', 'Resources') : path.join(folder, 'resources')
}

function programOf(pid) {
  if (process.platform === 'win32') return powershell(`(Get-Process -Id ${pid}).Path`)
  return process.platform === 'darwin' ? run('ps', ['-o', 'comm=', '-p', String(pid)]) : fs.readlinkSync(`/proc/${pid}/exe`)
}

function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer().once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}

// Only after a failure: a healthy app has already closed by itself, with its backend.
async function stopTree(child) {
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    return
  }
  const signal = (name) => {
    try {
      process.kill(-child.pid, name)
      return true
    } catch {
      return false
    }
  }
  signal('SIGTERM')
  await until('Stop', () => !signal(0), 10_000).catch(() => signal('SIGKILL'))
}

// The administrator allows the assistants, creates a token and gives an assistant the command the app shows.
async function checkAssistantServer(page, backend) {
  let session = 'none'
  const send = async (method, route, body) => {
    const headers = { 'Content-Type': 'application/json', 'X-AssociaGo-Token': backend.apiToken, 'X-Session-Token': session }
    const response = await fetch(`${backend.apiBaseUrl}${route}`, { method, headers, body: body && JSON.stringify(body) })
    if (!response.ok) throw new Error(`${method} ${route}: ${response.status} ${await response.text()}`)
    return response.json()
  }
  const associations = await send('GET', '/auth/associations')
  if (associations.length !== 1 || associations[0].name !== 'Installed Smoke') throw new Error(`The association created in the window is not in the database: ${JSON.stringify(associations)}`)
  session = (await send('POST', '/auth/login', { associationId: associations[0].id, username: 'installed', password: PASSWORD })).sessionToken
  await send('PUT', '/v1/assistants/settings', { enabled: true, peopleAllowed: false })
  const { token } = await send('POST', '/v1/assistants/tokens', { name: 'Installed Smoke', scopes: ['association:read'], days: 7 })
  const launch = await page.evaluate(() => globalThis.api.assistantLaunch())
  if (!launch) throw new Error('The app does not say how an assistant starts its server')

  const child = spawn(launch.command, launch.args, { env: { ...process.env, ...launch.env, ASSOCIAGO_TOKEN: token }, stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true })
  const exited = new Promise((resolve, reject) => child.once('error', reject).once('exit', (code, signal) => resolve(code ?? signal)))
  const answers = []
  let text = ''
  child.stdout.on('data', (chunk) => {
    const lines = (text += chunk).split('\n')
    text = lines.pop()
    answers.push(...lines.map((line) => JSON.parse(line)))
  })
  const _meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} }
  const ask = async (id, method, params) => {
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params: { ...params, _meta } })}\n`)
    const answer = await Promise.race([
      until(`Assistants' server, ${method}`, () => answers.find((item) => item.id === id), 60_000),
      exited.then((code) => { throw new Error(`The assistants' server stopped by itself: ${code}`) })
    ])
    if (answer.error || answer.result.isError) throw new Error(`Assistants' server, ${method}: ${JSON.stringify(answer.error || answer.result)}`)
    return answer.result
  }
  try {
    const { tools } = await ask(1, 'tools/list')
    const summary = await ask(2, 'tools/call', { name: 'get_association_summary', arguments: {} })
    if (summary.structuredContent.name !== 'Installed Smoke') throw new Error(`Unexpected association for the assistant: ${JSON.stringify(summary)}`)
    child.stdin.end()
    const code = await Promise.race([exited, sleep(15_000)])
    if (code !== 0) throw new Error(`The assistants' server closed with ${code ?? 'nothing after 15 s'}`)
    return tools.map(({ name }) => name)
  } finally {
    child.kill()
  }
}

async function checkApp(executable) {
  const { chromium } = require('@playwright/test')
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-installed-'))
  const data = path.join(work, 'data')
  const output = fs.openSync(path.join(EVIDENCE, 'app.log'), 'w')
  const debug = await freePort()
  const app = spawn(executable, [`--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(data, 'electron')}`], {
    cwd: work,
    env: { ...withoutJava(process.env, process.platform), ASSOCIAGO_DATA_PATH: data },
    detached: process.platform !== 'win32',
    stdio: ['ignore', output, output]
  })
  fs.closeSync(output)
  let failed
  app.once('error', (error) => { failed = error })
  const ended = () => app.exitCode !== null || app.signalCode !== null
  const running = () => {
    if (failed) throw failed
    if (ended()) throw new Error(`The app stopped by itself: ${app.exitCode ?? app.signalCode}`)
    return true
  }
  let browser
  let page
  try {
    const connection = path.join(data, 'config', 'connection.json')
    const backend = await until('Backend address', () => {
      if (!running() || !fs.existsSync(connection)) return null
      try {
        return JSON.parse(fs.readFileSync(connection, 'utf8'))
      } catch {
        return null
      }
    }, 180_000)
    const java = fs.realpathSync.native(programOf(backend.pid))
    const runtime = fs.realpathSync.native(path.join(resourcesOf(executable), 'jre'))
    if (!java.startsWith(runtime + path.sep)) throw new Error(`The backend runs ${java}, not the Java runtime of the package`)

    browser = await chromium.connectOverCDP(`http://127.0.0.1:${debug}`)
    const context = browser.contexts()[0]
    const problems = []
    page = await until('Main window', () => running() && context.pages().find((item) => item.url().includes('/renderer/index.html')), 120_000)
    page.on('pageerror', (error) => problems.push(error.message))
    // The first start asks for the association and its administrator.
    await page.locator('#login-page-name').waitFor({ timeout: 90_000 })
    await page.locator('#login-page-name').fill('Installed Smoke')
    await page.locator('#login-page-fiscal-code').fill('12345678901')
    await page.locator('#login-page-admin-name').fill('Installed Smoke')
    await page.locator('#login-page-admin-username').fill('installed')
    await page.locator('#login-page-email').fill('installed@example.invalid')
    await page.locator('#login-page-password').fill(PASSWORD)
    await page.locator('form.ag-view button[type=submit]').click()
    await page.locator('.jl-sidebar').waitFor({ timeout: 60_000 })
    const assistants = await checkAssistantServer(page, backend)
    if (problems.length) throw new Error(`Errors in the window: ${problems.join('; ')}`)
    await page.screenshot({ path: path.join(EVIDENCE, 'window.png') })

    const session = await browser.newBrowserCDPSession()
    // Not awaited: the app can close the connection before it answers.
    session.send('Browser.close').catch(() => {})
    await until('App stop', ended, 45_000)
    if (app.exitCode !== 0) throw new Error(`The app closed with ${app.exitCode ?? app.signalCode}`)
    await until('Backend stop', () => !alive(backend.pid), 30_000)
    return { java, assistants, backendStoppedWithApp: true }
  } catch (error) {
    await page?.screenshot({ path: path.join(EVIDENCE, 'failure.png') }).catch(() => {})
    throw error
  } finally {
    await Promise.race([browser?.close().catch(() => {}), sleep(5000)])
    if (!failed && !ended()) await stopTree(app)
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 20, retryDelay: 500 })
  }
}

async function main(executable) {
  fs.rmSync(EVIDENCE, { recursive: true, force: true })
  fs.mkdirSync(EVIDENCE, { recursive: true })
  const install = { linux: installOnLinux, win32: installOnWindows, darwin: installOnMac }[process.platform]
  const installed = executable ? { executable: path.resolve(executable), async remove() {} } : install()
  console.log(`Installed: ${installed.executable}`)
  let result
  try {
    result = await checkApp(installed.executable)
  } finally {
    await installed.remove()
  }
  const report = { version, platform: process.platform, arch: process.arch, executable: installed.executable, ...result, removed: !executable }
  fs.writeFileSync(path.join(EVIDENCE, 'result.json'), `${JSON.stringify(report, null, 2)}\n`)
  console.log(JSON.stringify(report, null, 2))
}

// One line GitHub shows on the page of the run, with the end of the app's own log.
function annotation(error, log = '') {
  const text = `${error.stack || error}\n--- app log ---\n${log.slice(-2500)}`
  return `::error title=Installed package::${text.replaceAll('%', '%25').replaceAll('\r', '').replaceAll('\n', '%0A')}`
}

module.exports = { annotation, uninstallCommand, withoutJava }

if (require.main === module) {
  // Only a finished check is a success: Node also ends, with 0, when a promise is left waiting for nothing.
  process.exitCode = 1
  main(process.argv[2]).then(
    () => { process.exitCode = 0 },
    (error) => {
      const log = path.join(EVIDENCE, 'app.log')
      console.error(annotation(error, fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : ''))
    }
  )
}
