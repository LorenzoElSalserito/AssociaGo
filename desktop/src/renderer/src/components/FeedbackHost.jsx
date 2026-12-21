import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { Button, Form, Modal } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { MAX_VISIBLE_TOASTS, dismissToast, getFeedbackState, settleConfirmation, subscribeFeedback } from '../feedback';

// Success and info toasts leave on their own; errors stay until closed, so nobody has to read fast.
const AUTO_DISMISS_MS = 5000;
const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };

function Toast({ toast }) {
  const { t } = useTranslation();
  const timer = useRef(null);
  const Icon = ICONS[toast.type] || Info;
  const autoDismiss = toast.type !== 'error';

  const start = () => {
    if (!autoDismiss) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => dismissToast(toast.id), AUTO_DISMISS_MS);
  };
  const pause = () => clearTimeout(timer.current);

  useEffect(() => {
    start();
    return pause;
  }, [toast.id]);

  return (
    <div
      className={`ag-toast ag-toast-${toast.type}`}
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-atomic="true"
      onMouseEnter={pause}
      onMouseLeave={start}
      onFocus={pause}
      onBlur={start}
    >
      <Icon className="ag-toast-icon" size={18} aria-hidden="true" />
      <div className="ag-toast-text">
        {toast.text}
        {toast.detail && (
          <details className="ag-toast-detail">
            <summary>{t('feedback.details')}</summary>
            <code>{toast.detail}</code>
          </details>
        )}
      </div>
      <button type="button" className="btn btn-link ag-icon-btn ag-toast-close" onClick={() => dismissToast(toast.id)} aria-label={t('feedback.dismiss')} title={t('feedback.dismiss')}>
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

function ConfirmDialog({ request }) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState('');
  const titleId = useId();
  const typedId = useId();
  const cancel = () => settleConfirmation(request.id, false);
  const confirm = () => settleConfirmation(request.id, true);
  const blocked = Boolean(request.requireTyped) && typed.trim() !== request.requireTyped;
  return (
    <Modal show onHide={cancel} centered aria-labelledby={titleId} className="ag-confirm">
      <Modal.Header closeButton closeLabel={t('feedback.close')}>
        <Modal.Title id={titleId}>{request.title}</Modal.Title>
      </Modal.Header>
      {(request.message || request.requireTyped) && (
        <Modal.Body>
          {request.message && <p className="ag-confirm-message mb-0">{request.message}</p>}
          {request.requireTyped && (
            <Form.Group className="ag-confirm-typed" controlId={typedId}>
              <Form.Label>{t('feedback.typeToConfirm', { text: request.requireTyped })}</Form.Label>
              <Form.Control value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" />
            </Form.Group>
          )}
        </Modal.Body>
      )}
      <Modal.Footer>
        {/* For destructive actions the safe choice has the focus, so Enter never deletes by accident. */}
        <Button variant="outline-secondary" onClick={cancel} autoFocus={Boolean(request.danger) && !request.requireTyped}>{t('feedback.cancel')}</Button>
        <Button variant={request.danger ? 'danger' : 'primary'} onClick={confirm} disabled={blocked} autoFocus={!request.danger}>
          {request.confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default function FeedbackHost() {
  const { t } = useTranslation();
  const { toasts, confirmations } = useSyncExternalStore(subscribeFeedback, getFeedbackState);
  return (
    <>
      {confirmations[0] && <ConfirmDialog key={confirmations[0].id} request={confirmations[0]} />}
      <section className="ag-toast-region" aria-label={t('feedback.notifications')}>
        {toasts.slice(0, MAX_VISIBLE_TOASTS).map((toast) => <Toast key={toast.id} toast={toast} />)}
      </section>
    </>
  );
}
