// Electron security policy (ADR-011).
//
//   node --test test/main-security.test.mjs

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createAppUrlMatcher, isSafeExternalUrl, rendererPageUrl } from '../src/main/security.mjs'

test('only http, https and mailto links leave the app', () => {
  for (const url of ['https://www.lorenzodm.it', 'http://example.org/a?b=c', 'mailto:info@example.org']) {
    assert.equal(isSafeExternalUrl(url), true, url)
  }
  for (const url of [
    'file:///etc/passwd',
    'javascript:alert(1)',
    'smb://host/share',
    'ms-msdt:/id',
    'vbscript:x',
    'data:text/html,<script>',
    'https://user:pass@evil.example',
    'mailto:',
    'not a url',
    ''
  ]) {
    assert.equal(isSafeExternalUrl(url), false, url)
  }
})

test('app pages are files under the renderer folder or the dev server', () => {
  const rendererDir = fs.mkdtempSync(path.join(os.tmpdir(), 'associago-renderer-'))
  const isApp = createAppUrlMatcher({ rendererDir })
  assert.equal(isApp(rendererPageUrl(rendererDir, 'index')), true)
  assert.equal(isApp(`${rendererPageUrl(rendererDir, 'index')}#/members`), true)
  assert.equal(isApp(pathToFileURL(path.join(rendererDir, '..', 'other.html')).toString()), false)
  assert.equal(isApp(pathToFileURL(`${rendererDir}-evil/index.html`).toString()), false)
  assert.equal(isApp('https://example.org/'), false)
  assert.equal(isApp('http://localhost:5173/index.html'), false)

  const dev = createAppUrlMatcher({ rendererDir, devServerUrl: 'http://localhost:5173' })
  assert.equal(dev('http://localhost:5173/index.html'), true)
  assert.equal(dev('http://localhost:5174/index.html'), false)
})

test('the preload never exposes ipcRenderer or the toolkit electronAPI', () => {
  const preload = fs.readFileSync(new URL('../src/preload/index.js', import.meta.url), 'utf8')
  assert.ok(!preload.includes('@electron-toolkit/preload'))
  assert.ok(!/exposeInMainWorld\(\s*['"]electron['"]/.test(preload))
  assert.ok(!/exposeInMainWorld\([^)]*ipcRenderer\s*\)/.test(preload))
})

test('main windows run sandboxed and IPC goes through the trusted-sender guard', () => {
  const main = fs.readFileSync(new URL('../src/main/index.js', import.meta.url), 'utf8')
  assert.ok(!main.includes('sandbox: false'))
  assert.equal((main.match(/sandbox: true/g) || []).length, 2)
  assert.equal((main.match(/^ipcMain\.(handle|on)\(/gm) || []).length, 0, 'register IPC with handleTrusted')
  assert.ok(!/shell\.openExternal\(url\)\s*;?\s*\n\s*return \{ action/.test(main), 'openExternal must be filtered')
})
