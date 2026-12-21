import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONSENT_TYPES, LAWFUL_BASES, COMMUNICATION_PURPOSES, consentState } from '../src/renderer/src/utils/consents.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const enumValues = (file) => {
  const source = fs.readFileSync(path.join(root, 'src', 'main', 'java', 'com', 'associago', file), 'utf8');
  const body = source.slice(source.indexOf('{', source.indexOf(' enum ')) + 1, source.indexOf(';', source.indexOf(' enum ')));
  return body.replace(/\/\*\*[\s\S]*?\*\//g, '').split(',').map(value => value.trim()).filter(Boolean);
};

test('the interface offers exactly the values the backend accepts', () => {
  assert.deepEqual([...CONSENT_TYPES].sort(), enumValues('member/ConsentType.java').sort());
  assert.deepEqual([...LAWFUL_BASES].sort(), enumValues('member/LawfulBasis.java').sort());
  assert.deepEqual([...COMMUNICATION_PURPOSES].sort(), enumValues('communication/CommunicationPurpose.java').sort());
});

test('a consent is valid until it is withdrawn or reaches its end', () => {
  const now = new Date('2026-12-12T12:00:00');
  assert.equal(consentState({ granted: true }, now), 'ACTIVE');
  assert.equal(consentState({ granted: true, expiresAt: '2026-12-13T00:00:00' }, now), 'ACTIVE');
  assert.equal(consentState({ granted: true, expiresAt: '2026-12-12T00:00:00' }, now), 'EXPIRED');
  assert.equal(consentState({ granted: false, revokedAt: '2026-12-01T10:00:00' }, now), 'REVOKED');
  assert.equal(consentState({ granted: true, revokedAt: '2026-12-01T10:00:00', expiresAt: '2026-11-01T00:00:00' }, now), 'REVOKED', 'withdrawal wins over expiry');
});

test('every consent value, state and purpose has a label in every language', () => {
  const dir = path.join(root, 'desktop', 'src', 'renderer', 'src', 'locales');
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.json'))) {
    const { consents, communications } = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    for (const type of CONSENT_TYPES) assert.ok(consents.type[type], `${file}: consents.type.${type}`);
    for (const basis of LAWFUL_BASES) assert.ok(consents.basis[basis], `${file}: consents.basis.${basis}`);
    for (const state of ['ACTIVE', 'EXPIRED', 'REVOKED']) assert.ok(consents.state[state], `${file}: consents.state.${state}`);
    for (const purpose of COMMUNICATION_PURPOSES) {
      assert.ok(communications.purpose[purpose] && communications.purposeHint[purpose], `${file}: communications.purpose.${purpose}`);
    }
  }
});
