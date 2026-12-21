import { useId, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { Download, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { downloadPrivacyTemplate, recordAcknowledgement } from '../utils/privacyNotice';

/**
 * Disclaimer on the privacy notice: everyone in the registry must receive it
 * and sign it, and doing so is up to the organisation using the app, not the
 * app. `reason` is "registry" (first use of the members registry) or "remote"
 * (saving a remote database). The user must tick the acknowledgement to go on;
 * `onAcknowledge` runs after it is recorded.
 */
export default function PrivacyNoticeModal({ show, reason = 'registry', associationId, onAcknowledge, onClose }) {
    const { t } = useTranslation();
    const [understood, setUnderstood] = useState(false);
    const [error, setError] = useState('');
    const checkId = useId();

    const acknowledge = () => {
        recordAcknowledgement(associationId);
        setUnderstood(false);
        onAcknowledge?.();
    };

    const download = async () => {
        setError('');
        try { await downloadPrivacyTemplate(`${t('privacyNotice.fileName')}.odt`); }
        catch (e) { setError(t('privacyNotice.downloadFailed', { error: e.message })); }
    };

    return (
        <Modal show={show} onHide={onClose} keyboard={Boolean(onClose)} centered backdrop="static" aria-labelledby="privacy-notice-title" data-testid="privacy-notice">
            <Modal.Header closeButton={Boolean(onClose)}>
                <Modal.Title id="privacy-notice-title" className="d-flex align-items-center gap-2 fs-5">
                    <ShieldCheck size={22} aria-hidden="true" /> {t('privacyNotice.title')}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <p>{t('privacyNotice.duty')}</p>
                <p className="fw-semibold">{t('privacyNotice.responsibility')}</p>
                {reason === 'remote' && <Alert variant="warning" className="small">{t('privacyNotice.remote')}</Alert>}
                <p className="small text-muted mb-3">{t('privacyNotice.template')}</p>
                {error && <Alert variant="danger" className="small" role="alert">{error}</Alert>}
                <Button variant="outline-primary" className="d-inline-flex align-items-center gap-2 mb-3" onClick={download} data-testid="privacy-template-download">
                    <Download size={16} aria-hidden="true" /> {t('privacyNotice.download')}
                </Button>
                <Form.Check id={checkId} type="checkbox" checked={understood} onChange={e => setUnderstood(e.target.checked)}
                    label={t('privacyNotice.acknowledge')} data-testid="privacy-notice-check" />
            </Modal.Body>
            <Modal.Footer>
                {onClose && <Button variant="outline-secondary" onClick={onClose}>{t('common.cancel')}</Button>}
                <Button variant="primary" disabled={!understood} onClick={acknowledge} data-testid="privacy-notice-confirm">
                    {reason === 'remote' ? t('privacyNotice.confirmRemote') : t('privacyNotice.confirm')}
                </Button>
            </Modal.Footer>
        </Modal>
    );
}
