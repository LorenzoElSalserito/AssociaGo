// License gate expressions.
//
//   node --test test/check-licenses.test.mjs

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { expressionAllowed } = require('../scripts/check-licenses.js')

test('permissive and weak-copyleft licenses are allowed', () => {
  for (const id of ['MIT', 'Apache-2.0', 'BSD-3-Clause', 'ISC', 'MPL-2.0', 'LGPL-2.1', 'Apache License, Version 2.0']) {
    assert.equal(expressionAllowed(id), true, id)
  }
})

test('OR needs one allowed alternative, AND needs all of them', () => {
  assert.equal(expressionAllowed('(MIT OR SSPL-1.0)'), true)
  assert.equal(expressionAllowed('(MIT AND SSPL-1.0)'), false)
  assert.equal(expressionAllowed('GPL-2.0-only WITH Classpath-exception-2.0'), true)
})

test('non-free and unknown licenses are rejected', () => {
  for (const id of ['SSPL-1.0', 'BUSL-1.1', 'UNLICENSED', 'Commons-Clause', 'SEE LICENSE IN LICENSE.txt']) {
    assert.equal(expressionAllowed(id), false, id)
  }
})
