import test from 'node:test';
import assert from 'node:assert/strict';
import { suiteLinkDestination } from '../src/renderer/src/utils/suiteLinks.js';

test('a member or event link opens that record, other known types open their page', () => {
  assert.deepEqual(suiteLinkDestination({ type: 'member', id: '42' }), { page: 'members', target: { membershipId: '42' } });
  assert.deepEqual(suiteLinkDestination({ type: 'event', id: '7' }), { page: 'events', target: { eventId: '7' } });
  assert.deepEqual(suiteLinkDestination({ type: 'transaction', id: '3' }), { page: 'fiscal', target: null });
  assert.deepEqual(suiteLinkDestination({ type: 'resolution', id: '1' }), { page: 'assemblies', target: null });
});

test('home only brings the window forward; unknown kinds are left to a notice', () => {
  assert.deepEqual(suiteLinkDestination({ type: 'home', id: null }), { page: null, target: null });
  assert.equal(suiteLinkDestination({ type: 'grant_call', id: '1' }), null);
  assert.equal(suiteLinkDestination(null), null);
});
