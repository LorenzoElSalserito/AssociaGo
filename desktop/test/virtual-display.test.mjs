import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'

const { virtualDisplayCommand } = createRequire(import.meta.url)('./lib/virtual-display.cjs')
const suite = { execPath: '/usr/bin/node', execArgv: [], argv: ['test/ui-e2e.cjs'] }

test('on Linux an e2e suite moves to a virtual display by itself', () => {
  const env = { DISPLAY: ':0', WAYLAND_DISPLAY: 'wayland-0', XAUTHORITY: '/run/user/1000/.mutter-Xwaylandauth' }
  assert.deepEqual(virtualDisplayCommand({ ...suite, platform: 'linux', env }), {
    command: 'xvfb-run',
    args: ['-a', '/usr/bin/node', 'test/ui-e2e.cjs'],
    env: { DISPLAY: ':0', XAUTHORITY: env.XAUTHORITY, ELECTRON_OZONE_PLATFORM_HINT: 'x11' }
  })
})

test('a suite already there, or on another system, goes on', () => {
  assert.equal(virtualDisplayCommand({ ...suite, platform: 'linux', env: { DISPLAY: ':99', XAUTHORITY: '/tmp/xvfb-run.a1B2c3/Xauthority' } }), null)
  assert.equal(virtualDisplayCommand({ ...suite, platform: 'win32', env: {} }), null)
  assert.equal(virtualDisplayCommand({ ...suite, platform: 'darwin', env: {} }), null)
})

test('every e2e suite does it before anything else', () => {
  const folder = new URL('./', import.meta.url)
  const suites = fs.readdirSync(folder).filter((name) => name.endsWith('-e2e.cjs'))
  assert.ok(suites.length >= 8, suites.join())
  for (const name of suites) {
    const [first] = fs.readFileSync(new URL(name, folder), 'utf8').split('\n')
    assert.equal(first, "require('./lib/virtual-display.cjs').moveToVirtualDisplay();", name)
  }
})
