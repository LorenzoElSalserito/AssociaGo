import React, { useState } from 'react';
import { Alert, Button, Modal, Spinner } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, DatabaseBackup, FileDown } from 'lucide-react';
import { associago } from '../api';
import { saveBlob } from '../utils/download';
import { localDay } from '../utils/localDate';

// Database export and verified restore (B-10, TRD-SYN-003/004). The export is a consistent
// snapshot made by the backend. The restore is checked by the backend first, confirmed by
// the user with what the file contains, and applied by the main process with the backend
// stopped, after a copy of the current data. Local database (SQLite) only.
export default function DatabaseRestorePanel({ local }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const native = typeof window !== 'undefined' && window.api?.restoreChoose;

  const exportDatabase = async () => {
    setBusy(true); setError(null);
    try {
      const blob = await associago.exportDatabase();
      const stamp = localDay();
      saveBlob(blob, `${t('restore.exportFileName')}-${stamp}.${local ? 'db' : 'json'}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const choose = async () => {
    setBusy(true); setError(null);
    try {
      const result = await window.api.restoreChoose();
      if (result?.canceled) return;
      if (!result?.ok) { setError(result?.message || t('restore.failed')); return; }
      setPending(result);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setPending(null);
    await window.api.restoreCancel();
  };

  const apply = async () => {
    setBusy(true);
    const result = await window.api.restoreApply();
    setBusy(false);
    setPending(null);
    setOutcome(result);
  };

  return <>
    <div className="d-grid gap-2 mb-2">
      <Button variant="outline-secondary" onClick={exportDatabase} disabled={busy} data-testid="export-database">
        <FileDown size={16} className="me-2" aria-hidden="true" />{t('restore.export')}
      </Button>
      {native && local && (
        <Button variant="outline-danger" onClick={choose} disabled={busy} data-testid="restore-database">
          <DatabaseBackup size={16} className="me-2" aria-hidden="true" />{t('restore.open')}
        </Button>
      )}
    </div>
    <p className="text-muted small mb-0">{t(local ? 'restore.hint' : 'restore.remoteHint')}</p>
    {error && <Alert variant="danger" className="small py-2 mt-2" role="alert">{error}</Alert>}

    <Modal show={Boolean(pending)} onHide={busy ? undefined : cancel} backdrop="static" keyboard={!busy} centered
      aria-labelledby="restore-confirm-title">
      <Modal.Header closeButton={!busy}>
        <Modal.Title id="restore-confirm-title" className="h5">{t('restore.confirmTitle')}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {pending && <>
          <Alert variant="success" className="small py-2">{t('restore.checked')}</Alert>
          <dl className="row small mb-3">
            <dt className="col-5">{t('restore.file')}</dt><dd className="col-7 text-break">{pending.fileName}</dd>
            <dt className="col-5">{t('restore.associations')}</dt><dd className="col-7">{pending.check.associations}</dd>
            <dt className="col-5">{t('restore.people')}</dt><dd className="col-7">{pending.check.people}</dd>
            <dt className="col-5">{t('restore.schema')}</dt>
            <dd className="col-7">{t('restore.schemaValue', { file: pending.check.schemaVersion, app: pending.check.appSchemaVersion })}</dd>
          </dl>
          <Alert variant="warning" className="small d-flex gap-2 mb-0">
            <AlertTriangle size={18} className="flex-shrink-0" aria-hidden="true" />
            <span>{t('restore.warning')}</span>
          </Alert>
        </>}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={cancel} disabled={busy}>{t('common.cancel')}</Button>
        <Button variant="danger" onClick={apply} disabled={busy} data-testid="restore-confirm">
          {busy && <Spinner size="sm" className="me-2" aria-hidden="true" />}
          {t(busy ? 'restore.running' : 'restore.confirm')}
        </Button>
      </Modal.Footer>
    </Modal>

    <Modal show={Boolean(outcome)} backdrop="static" keyboard={false} centered aria-labelledby="restore-outcome-title">
      <Modal.Header>
        <Modal.Title id="restore-outcome-title" className="h5">{t('restore.outcomeTitle')}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {outcome && (outcome.ok
          ? <Alert variant={outcome.rolledBack ? 'warning' : 'success'} className="mb-0">
              {t(outcome.rolledBack ? 'restore.rolledBack' : 'restore.done', { backup: outcome.backup })}
            </Alert>
          : <Alert variant="danger" className="mb-0">{outcome.message || t('restore.failed')}</Alert>)}
      </Modal.Body>
      <Modal.Footer>
        {/* The backend restarted on a new port and token: the page must reload to reach it. */}
        <Button variant="primary" onClick={() => window.location.reload()} autoFocus>{t('restore.reload')}</Button>
      </Modal.Footer>
    </Modal>
  </>;
}
