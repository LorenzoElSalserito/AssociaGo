import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { constraintMessage } from '../src/renderer/src/utils/useFormValidation.js';

// Translator over the real Italian dictionary, with i18next-style plurals and {{placeholders}}.
const it = JSON.parse(fs.readFileSync(new URL('../src/renderer/src/locales/it.json', import.meta.url)));
const t = (key, values = {}) => {
  const lookup = (k) => k.split('.').reduce((node, part) => node?.[part], it);
  const text = ('count' in values && lookup(`${key}_${values.count === 1 ? 'one' : 'other'}`)) || lookup(key);
  assert.equal(typeof text, 'string', `missing translation ${key}`);
  return text.replace(/{{(\w+)}}/g, (_, name) => values[name]);
};
const field = (validity, extra = {}) => ({ validity: { valid: false, ...validity }, type: 'text', ...extra });

test('every broken constraint gets a specific translated message', () => {
  assert.equal(constraintMessage(t, field({ valueMissing: true })), 'Compila questo campo.');
  assert.equal(constraintMessage(t, field({ badInput: true })), 'Il valore inserito è incompleto o non valido.');
  assert.equal(constraintMessage(t, field({ rangeUnderflow: true }, { min: '0' })), 'Il valore deve essere almeno 0.');
  assert.equal(constraintMessage(t, field({ rangeOverflow: true }, { max: '100' })), 'Il valore deve essere al massimo 100.');
  assert.equal(constraintMessage(t, field({ typeMismatch: true }, { type: 'email' })), t('form.validation.emailFormat'));
  assert.equal(constraintMessage(t, field({ tooShort: true }, { minLength: 6 })), 'Inserisci almeno 6 caratteri.');
  assert.equal(constraintMessage(t, field({ patternMismatch: true })), 'Il valore inserito non è valido.');
});

test('step errors say how many decimals are allowed', () => {
  assert.equal(constraintMessage(t, field({ stepMismatch: true }, { step: '' })), 'Inserisci un numero intero.');
  assert.equal(constraintMessage(t, field({ stepMismatch: true }, { step: '0.1' })), 'Usa al massimo 1 cifra decimale.');
  assert.equal(constraintMessage(t, field({ stepMismatch: true }, { step: '0.01' })), 'Usa al massimo 2 cifre decimali.');
});
