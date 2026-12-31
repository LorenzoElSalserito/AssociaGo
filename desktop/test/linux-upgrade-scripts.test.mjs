import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const desktopDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const skip = process.platform !== 'linux'
const names = { sanitizedProductName: 'AssociaGo', executable: 'associago' }
const script = (name) => fs.readFileSync(path.join(desktopDir, 'scripts/linux', name), 'utf8').replace(/\$\{(\w+)\}/g, (match, key) => names[key] || match)
const install = script('after-install.tpl')
const WITHDRAWN = '--remove associago-desktop /usr/bin/associago-desktop'
const DURING = '--install /usr/bin/associago-desktop associago-desktop /usr/bin/associago-desktop 1'
const oldCommand = (root) => fs.symlinkSync('/etc/alternatives/associago-desktop', path.join(root, 'usr/bin/associago-desktop'))

/** Runs the script the way RPM or dpkg do, over a folder of its own, and answers what it asked of update-alternatives. */
function asked(script, argument, prepare = () => {}, inspect = () => {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-scripts-'))
  try {
    for (const folder of ['usr/bin', 'etc/apparmor.d', 'opt/AssociaGo', 'tools']) fs.mkdirSync(path.join(root, folder), { recursive: true })
    fs.writeFileSync(path.join(root, 'opt/AssociaGo/chrome-sandbox'), '')
    fs.writeFileSync(path.join(root, 'tools/update-alternatives'), `#!/bin/sh\necho "$*" >> "${root}/asked"\n`, { mode: 0o755 })
    for (const tool of ['apparmor_status', 'update-mime-database', 'update-desktop-database']) fs.writeFileSync(path.join(root, 'tools', tool), '#!/bin/sh\nexit 1\n', { mode: 0o755 })
    fs.writeFileSync(path.join(root, 'asked'), '')
    prepare(root)
    const text = script.replace(/\/(?=usr\/bin\/|etc\/|opt\/)/g, `${root}/`)
    const run = spawnSync('/bin/sh', ['-s', argument], { input: text, encoding: 'utf8', env: { PATH: `${root}/tools:/usr/bin:/bin` } })
    assert.equal(run.status, 0, run.stderr)
    inspect()
    return fs.readFileSync(path.join(root, 'asked'), 'utf8').replaceAll(root, '').split('\n').filter(Boolean)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

test('on an rpm update the removal script of the old version finds the entry it withdraws', { skip }, () => {
  // 1: the package has a new name, so RPM installs it and then removes the old one. 2: an update under the same name.
  for (const argument of ['1', '2']) {
    const calls = asked(install, argument, oldCommand)
    assert.deepEqual(calls.slice(0, 3), [WITHDRAWN, DURING, '--remove associago-desktop /opt/AssociaGo/associago-desktop'])
    assert.equal(calls.at(-1), '--install /usr/bin/associago associago /opt/AssociaGo/associago 100')
  }
})

test('that entry is made only over the old version, and only by an rpm', { skip }, () => {
  for (const argument of ['1', '2']) assert.ok(!asked(install, argument).includes(DURING))
  assert.ok(!asked(install, 'configure', oldCommand).includes(DURING))
})

test('the disabled autostart entry of the old package leaves with it', { skip }, () => {
  let entry
  asked(install, 'configure', (root) => {
    entry = path.join(root, 'etc/xdg/autostart/associago-desktop.desktop')
    fs.mkdirSync(path.dirname(entry), { recursive: true })
    fs.writeFileSync(entry, '[Desktop Entry]\nHidden=true\n')
  }, () => assert.ok(!fs.existsSync(entry)))
})

test('at the end of an rpm transaction that entry is gone in any case', { skip }, () => {
  const calls = asked(install.replace("stage='files'", "stage='end'"), '2', oldCommand)
  assert.equal(calls[0], WITHDRAWN)
  assert.ok(!calls.includes(DURING))
  assert.equal(calls.at(-1), '--install /usr/bin/associago associago /opt/AssociaGo/associago 100')
})

test('the next update and the removal take that entry away if it stayed', { skip }, () => {
  assert.equal(asked(install, '2')[0], WITHDRAWN)
  assert.deepEqual(asked(script('after-remove.tpl'), '0'), [WITHDRAWN, '--remove associago /opt/AssociaGo/associago'])
  assert.deepEqual(asked(script('after-remove.tpl'), '1'), [])
})
