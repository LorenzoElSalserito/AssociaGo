import test from 'node:test';
import assert from 'node:assert/strict';
import { SCHEME, parseDeepLink, findDeepLink } from '../src/main/deep-link.mjs';

test('suite links open a known type and a plain id, or just bring the app up', () => {
  assert.equal(SCHEME, 'associago');
  assert.deepEqual(parseDeepLink('associago://open/member/42'), { type: 'member', id: '42' });
  assert.deepEqual(parseDeepLink('associago://open/inventory_item/a-1'), { type: 'inventory_item', id: 'a-1' });
  assert.deepEqual(parseDeepLink('associago://open'), { type: 'home', id: null });
  assert.deepEqual(parseDeepLink('associago://open/'), { type: 'home', id: null });
});

test('anything outside the contract is refused', () => {
  for (const raw of [
    'associago://open/project/1', // a LibrePM type
    'associago://open/home/x', // "home" is only the bare link
    'associago://open/member/4 2', 'associago://open/member/../1', `associago://open/member/${'a'.repeat(65)}`,
    'associago://open/member', 'associago://open/member/1/extra',
    'associago://other/member/1', 'associago://user:pw@open/member/1', 'associago://open:8080/member/1',
    'librepm://open/project/1', 'https://open/member/1', 'not a url', null, 42, `associago://open/member/${'1'.repeat(300)}`,
  ]) assert.equal(parseDeepLink(raw), null, String(raw));
});

test('query strings and fragments are never honoured', () => {
  assert.deepEqual(parseDeepLink('associago://open/member/42?delete=1#x'), { type: 'member', id: '42' });
});

test('the link is found among the start arguments', () => {
  assert.equal(findDeepLink(['/opt/AssociaGo/associago-desktop', '--no-sandbox', 'associago://open/event/7']), 'associago://open/event/7');
  assert.equal(findDeepLink(['app', 'ASSOCIAGO://open']), 'ASSOCIAGO://open');
  assert.equal(findDeepLink(['app', '--flag']), null);
  assert.equal(findDeepLink(undefined), null);
});
