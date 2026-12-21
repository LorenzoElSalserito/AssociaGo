import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dismissToast, getFeedbackState, notify } from '../src/renderer/src/feedback.js';

// A backend error carries a stable code, a message in the interface language and, for technical
// failures, a "detail": the toast shows the message and keeps the detail folded (DESIGN_BRIEF §8.4).

const here = path.dirname(fileURLToPath(import.meta.url));
const rendererRoot = path.join(here, '..', 'src', 'renderer', 'src');

function clear() {
  for (const toast of getFeedbackState().toasts) dismissToast(toast.id);
}

function failure(message, detail) {
  const error = new Error(message);
  error.code = 'error.badRequest';
  if (detail !== undefined) error.detail = detail;
  return error;
}

test('an error toast keeps the technical detail apart from the message', () => {
  clear();
  notify.error(failure('La richiesta non è valida.', 'No enum constant Foo.BAR'));
  const [toast] = getFeedbackState().toasts;
  assert.equal(toast.text, 'La richiesta non è valida.');
  assert.equal(toast.detail, 'No enum constant Foo.BAR');
  clear();
});

test('no detail key without a detail, and never on success or info toasts', () => {
  clear();
  notify.error(failure('Risorsa non trovata.'));
  notify.error(failure('Risorsa non trovata.', '   '));
  notify.success(failure('Salvato.', 'ignored'));
  notify.info('Testo semplice');
  for (const toast of getFeedbackState().toasts) assert.equal('detail' in toast, false);
  clear();
});

test('the API client passes the detail on and the toast host folds it under a translated label', () => {
  const api = fs.readFileSync(path.join(rendererRoot, 'api.js'), 'utf8');
  assert.match(api, /failure\.detail = errorData\.detail/);
  const host = fs.readFileSync(path.join(rendererRoot, 'components', 'FeedbackHost.jsx'), 'utf8');
  assert.match(host, /<details className="ag-toast-detail">/);
  assert.match(host, /t\('feedback\.details'\)/);
  for (const language of ['it', 'en', 'de', 'es', 'fr', 'nl', 'pl', 'pt']) {
    const locale = JSON.parse(fs.readFileSync(path.join(rendererRoot, 'locales', `${language}.json`), 'utf8'));
    assert.ok(locale.feedback.details?.trim(), `${language}: feedback.details`);
  }
});
