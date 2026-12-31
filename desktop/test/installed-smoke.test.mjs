import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'

const { annotation, uninstallCommand, withoutJava } = createRequire(import.meta.url)('../scripts/installed-smoke.js')
const workflow = (name) => fs.readFileSync(new URL(`../../.github/workflows/${name}`, import.meta.url), 'utf8')

test('the uninstall command Windows keeps is split into program and options', () => {
  assert.deepEqual(uninstallCommand('"C:\\Program Files\\AssociaGo\\Uninstall AssociaGo.exe" /allusers /S'), {
    file: 'C:\\Program Files\\AssociaGo\\Uninstall AssociaGo.exe',
    args: ['/allusers', '/S']
  })
  assert.throws(() => uninstallCommand(''), /Unexpected uninstall command/)
})

test('the installed app starts without the Java of the computer', () => {
  const env = { Path: 'C:\\jdk\\bin', JAVA_HOME: 'C:\\jdk', JAVA_HOME_21_X64: 'C:\\jdk', SystemRoot: 'C:\\Windows', TEMP: 'C:\\t' }
  assert.deepEqual(withoutJava(env, 'win32'), { SystemRoot: 'C:\\Windows', TEMP: 'C:\\t', PATH: 'C:\\Windows\\System32;C:\\Windows' })
  assert.deepEqual(withoutJava({ PATH: '/opt/jdk/bin', JAVA_HOME: '/opt/jdk', HOME: '/h' }, 'darwin'), { HOME: '/h', PATH: '/usr/bin:/bin:/usr/sbin:/sbin' })
})

test('the deb is removed under the name of its package, not of the project', () => {
  const script = fs.readFileSync(new URL('../scripts/installed-smoke.js', import.meta.url), 'utf8')
  assert.ok(script.includes("run('sudo', ['apt-get', 'purge', '-y', build.deb.packageName])"))
})

test('a failure is one line for GitHub, with the end of the app log', () => {
  assert.equal(annotation({ stack: 'Error: 100%\nat x' }, 'first\r\nlast'), '::error title=Installed package::Error: 100%25%0Aat x%0A--- app log ---%0Afirst%0Alast')
})

for (const [name, built, offered] of [
  ['build.yml', '- name: Build for macOS', '- name: Upload Artifacts'],
  ['release.yml', '- name: Build the packages (no version change)', 'name: packages-${{ matrix.os }}']
]) {
  test(`${name} installs and starts every package before offering it`, () => {
    const text = workflow(name)
    const step = (title) => {
      const start = text.indexOf(`- name: ${title}`)
      assert.ok(start > text.indexOf(built) && start < text.indexOf(offered), `"${title}" comes after the build and before the download`)
      return text.slice(start, text.indexOf('- name:', start + 1))
    }
    assert.match(step('Install and start the package'), /if: matrix\.os != 'ubuntu-latest'[\s\S]*node scripts\/installed-smoke\.js/)
    assert.match(step('Install and start the deb'), /if: matrix\.os == 'ubuntu-latest'[\s\S]*xvfb-run -a node scripts\/installed-smoke\.js/)
  })

  test(`${name} has the tools that build and read the Linux packages, and carries the rpm`, () => {
    const text = workflow(name)
    const tools = text.indexOf('- name: Install Linux packaging tools')
    assert.ok(tools >= 0 && tools < text.search(/- name: Build (?:for Linux|the packages)/))
    for (const tool of ['fakeroot', 'rpm', 'cpio', 'desktop-file-utils', 'appstream', 'lintian']) assert.match(text.slice(tools), new RegExp(`apt-get install -y [^\\n]*\\b${tool}\\b`))
    assert.match(text, /USE_SYSTEM_FPM/)
    assert.match(text, /desktop\/dist-electron\/\S*\.rpm/)
    assert.doesNotMatch(text, /alien/)
  })
}
