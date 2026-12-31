import { useEffect, useRef } from 'react';
import { confirmAction } from '../feedback';

/** Asks whether to leave a form without saving what was written in it (DS-FRM-006). */
export function askToLeave(t) {
  return confirmAction({
    title: t('confirm.unsaved.title'),
    message: t('confirm.unsaved.message'),
    confirmLabel: t('confirm.unsaved.action'),
    danger: true,
  });
}

/** Forms on screen, in a page or in a dialog, with something written and not saved. */
const forms = new Set();

/** Whether going elsewhere would lose something written, leaving out the forms that stay as they are. */
export function hasUnsavedForm(...kept) {
  return [...forms].some(form => !kept.includes(form));
}

/** A form with its own Save: its `onInput`, and whether something was written. It counts until `editing` changes or it leaves the screen. */
export function useUnsavedForm(editing = true) {
  const form = useRef(null);
  useEffect(() => () => { forms.delete(form); }, [editing]);
  return { form, onInput: () => { if (editing) forms.add(form); }, written: () => forms.has(form) };
}

/** Fields that already know whether they differ from what is saved. */
export function useUnsavedChanges(changed) {
  const form = useRef(null);
  useEffect(() => {
    if (!changed) return undefined;
    forms.add(form);
    return () => { forms.delete(form); };
  }, [changed]);
  return form;
}
