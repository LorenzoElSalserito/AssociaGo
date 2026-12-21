// Shared feedback for the whole renderer (B-42, RD-01, TRD-A11Y-009): toasts and
// confirmation dialogs drawn by <FeedbackHost />, in place of the browser's alert()/confirm(),
// which block the window, ignore the theme and cannot be read in the interface language.
// The API is imperative on purpose: an event handler calls notify.error() or
// `await confirmAction()` exactly where it used to call alert() or confirm().

// DESIGN_BRIEF §5.9: at most three toasts on screen; the rest wait their turn, errors included.
export const MAX_VISIBLE_TOASTS = 3;

let state = { toasts: [], confirmations: [] };
let nextId = 1;
const listeners = new Set();

function update(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export function subscribeFeedback(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getFeedbackState() {
  return state;
}

function textOf(message) {
  if (message instanceof Error) return message.message;
  return message == null ? '' : String(message);
}

// Technical details of a backend error (the "detail" of its answer), shown folded under the message.
function detailOf(message) {
  const detail = message instanceof Error && typeof message.detail === 'string' ? message.detail.trim() : '';
  return detail || null;
}

function push(type, message) {
  const text = textOf(message).trim();
  if (!text) return null;
  const id = nextId++;
  const detail = type === 'error' ? detailOf(message) : null;
  update({ toasts: [...state.toasts, detail ? { id, type, text, detail } : { id, type, text }] });
  return id;
}

export function dismissToast(id) {
  update({ toasts: state.toasts.filter((toast) => toast.id !== id) });
}

export const notify = {
  success: (message) => push('success', message),
  error: (message) => push('error', message),
  info: (message) => push('info', message),
};

/**
 * Asks the user to confirm an action; resolves to true only on an explicit "confirm".
 * Escape, the close button and a click outside all count as "cancel".
 * Title = the question naming the object, message = the consequence, confirmLabel = verb + object
 * (DESIGN_BRIEF §5.8, §8.5). requireTyped: text the user must type first, for irreversible
 * actions on legal data or on many recipients.
 * @param {{title: string, message?: string, confirmLabel: string, danger?: boolean, requireTyped?: string}} request
 */
export function confirmAction(request) {
  return new Promise((resolve) => {
    const id = nextId++;
    update({ confirmations: [...state.confirmations, { id, ...request, resolve }] });
  });
}

export function settleConfirmation(id, confirmed) {
  const pending = state.confirmations.find((item) => item.id === id);
  if (!pending) return;
  update({ confirmations: state.confirmations.filter((item) => item.id !== id) });
  pending.resolve(Boolean(confirmed));
}
