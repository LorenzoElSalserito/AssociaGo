import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_VISIBLE_TOASTS, confirmAction, dismissToast, getFeedbackState, notify, settleConfirmation, subscribeFeedback } from '../src/renderer/src/feedback.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const rendererRoot = path.join(here, '..', 'src', 'renderer', 'src');

function clear() {
  for (const toast of getFeedbackState().toasts) dismissToast(toast.id);
  for (const pending of getFeedbackState().confirmations) settleConfirmation(pending.id, false);
}

test('notify queues every toast in order (the host shows the first three) and skips empty messages', () => {
  clear();
  notify.error('errore da leggere');
  for (const text of ['one', 'two', 'three']) notify.success(text);
  assert.equal(notify.error('   '), null);
  assert.equal(MAX_VISIBLE_TOASTS, 3);
  // DESIGN_BRIEF §5.9: an error stays until closed, so a burst of successes never evicts it.
  assert.deepEqual(getFeedbackState().toasts.map((toast) => toast.text), ['errore da leggere', 'one', 'two', 'three']);
  clear();
});

test('an Error becomes its message, and dismissing removes only that toast', () => {
  clear();
  const first = notify.error(new Error('Salvataggio non riuscito'));
  notify.info('Pronto');
  assert.equal(getFeedbackState().toasts[0].type, 'error');
  assert.equal(getFeedbackState().toasts[0].text, 'Salvataggio non riuscito');
  dismissToast(first);
  assert.deepEqual(getFeedbackState().toasts.map((toast) => toast.text), ['Pronto']);
  clear();
});

test('confirmAction resolves true only on confirm, false on cancel, and notifies subscribers', async () => {
  clear();
  let calls = 0;
  const unsubscribe = subscribeFeedback(() => { calls += 1; });
  const accepted = confirmAction({ title: 'Eliminare il socio Mario Rossi?', confirmLabel: 'Elimina socio', danger: true });
  const refused = confirmAction({ title: 'Inviare la comunicazione?', confirmLabel: 'Invia' });
  const [first, second] = getFeedbackState().confirmations;
  assert.equal(first.danger, true);
  settleConfirmation(first.id, true);
  settleConfirmation(second.id, false);
  settleConfirmation(second.id, true); // already settled: ignored
  assert.equal(await accepted, true);
  assert.equal(await refused, false);
  assert.equal(getFeedbackState().confirmations.length, 0);
  assert.ok(calls >= 4);
  unsubscribe();
});

test('the renderer never calls the browser alert() or confirm() (B-42)', () => {
  const offenders = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { if (entry.name !== 'locales') walk(full); continue; }
      if (!/\.(jsx?|mjs)$/.test(entry.name)) continue;
      fs.readFileSync(full, 'utf8').split('\n').forEach((line, index) => {
        if (/(^|[^\w.])(window\.)?(alert|confirm|prompt)\(/.test(line.replace(/\/\/.*$/, ''))) offenders.push(`${path.relative(rendererRoot, full)}:${index + 1}`);
      });
    }
  };
  walk(rendererRoot);
  assert.deepEqual(offenders, []);
});
