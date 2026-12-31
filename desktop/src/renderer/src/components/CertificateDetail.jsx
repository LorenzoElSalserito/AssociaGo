import { useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { Ban, Download, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { confirmAction, notify } from '../feedback';
import StatusChip from './StatusChip';
import { askToLeave, useUnsavedChanges } from '../utils/unsavedForms';

// One issued certificate: its state, the verification code printed on it, and withdrawal or replacement
// with a reason that stays in the register (TRD-CRT-003).
export default function CertificateDetail({ certificate, recipient, onClose, onChanged, onDownload }) {
    const { t, i18n } = useTranslation();
    const [reason, setReason] = useState('');
    const [busy, setBusy] = useState(false);
    useUnsavedChanges(Boolean(reason));
    if (!certificate) return null;

    const status = certificate.status || 'ISSUED';
    const issued = status === 'ISSUED';
    const date = (value) => value ? new Date(value).toLocaleDateString(i18n.language) : '';
    const number = certificate.certificateNumber || `#${certificate.id}`;

    const act = async (kind) => {
        const replace = kind === 'replace';
        const confirmed = await confirmAction({
            title: t(replace ? 'certificates.replaceTitle' : 'certificates.revokeTitle', { number }),
            message: t(replace ? 'certificates.replaceMessage' : 'certificates.revokeMessage'),
            confirmLabel: t(replace ? 'certificates.replace' : 'certificates.revoke'),
            danger: !replace
        });
        if (!confirmed) return;
        setBusy(true);
        try {
            if (replace) {
                const fresh = await associago.certificates.replace(certificate.id, reason.trim());
                notify.success(t('certificates.replaced', { number: fresh.certificateNumber }));
            } else {
                await associago.certificates.revoke(certificate.id, reason.trim());
                notify.success(t('certificates.revoked'));
            }
            setReason('');
            onChanged();
        } catch (e) {
            notify.error(e.message);
        } finally {
            setBusy(false);
        }
    };

    const close = async () => {
        if (!reason || await askToLeave(t)) onClose();
    };

    return (
        <Modal show onHide={close} centered aria-labelledby="certificate-detail-title">
            <Modal.Header closeButton>
                <Modal.Title id="certificate-detail-title">{t('certificates.detailsTitle', { number })}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <dl className="ag-certificate-facts">
                    <dt>{t('certificates.certificateTitle')}</dt><dd>{certificate.title}</dd>
                    <dt>{t('certificates.recipient')}</dt><dd>{recipient}</dd>
                    <dt>{t('certificates.issuedAt')}</dt><dd className="ag-tabular">{date(certificate.issueDate)}</dd>
                    <dt>{t('common.status')}</dt>
                    <dd><StatusChip domain="certificate" value={status}>{t(`certificates.status.${status}`, { defaultValue: status })}</StatusChip></dd>
                    {!issued && certificate.revokedAt && <><dt>{t('certificates.withdrawnOn')}</dt><dd className="ag-tabular">{date(`${certificate.revokedAt}Z`)}</dd></>}
                    {!issued && certificate.revokedReason && <><dt>{t('certificates.reason')}</dt><dd>{certificate.revokedReason}</dd></>}
                </dl>
                {certificate.verificationCode && (
                    <div className="ag-certificate-code">
                        <div className="fw-semibold" id="certificate-code-label">{t('certificates.verificationCode')}</div>
                        <code aria-labelledby="certificate-code-label" data-testid="certificate-code">{certificate.verificationCode}</code>
                        <div className="small text-muted">{t('certificates.verificationCodeHint')}</div>
                    </div>
                )}
                {issued && (
                    <Form.Group className="mt-3">
                        <Form.Label htmlFor="certificate-withdraw-reason" className="fw-semibold">{t('certificates.withdrawReason')}</Form.Label>
                        <Form.Control id="certificate-withdraw-reason" as="textarea" rows={2} value={reason} maxLength={250}
                            aria-describedby="certificate-withdraw-reason-hint" onChange={e => setReason(e.target.value)} />
                        <Form.Text id="certificate-withdraw-reason-hint">{t('certificates.withdrawReasonHint')}</Form.Text>
                    </Form.Group>
                )}
                {!issued && <Alert variant="light" className="border small mt-3 mb-0">{t('certificates.withdrawnNote')}</Alert>}
            </Modal.Body>
            <Modal.Footer className="justify-content-between">
                <Button variant="outline-secondary" onClick={() => onDownload(certificate.id)}>
                    <Download size={16} className="me-2" aria-hidden="true" />{t('common.downloadPdf')}
                </Button>
                {issued && (
                    <div className="d-flex gap-2">
                        <Button variant="outline-secondary" disabled={busy || !reason.trim()} onClick={() => act('replace')}>
                            <RefreshCw size={16} className="me-2" aria-hidden="true" />{t('certificates.replace')}
                        </Button>
                        <Button variant="outline-danger" disabled={busy || !reason.trim()} onClick={() => act('revoke')}>
                            <Ban size={16} className="me-2" aria-hidden="true" />{t('certificates.revoke')}
                        </Button>
                    </div>
                )}
            </Modal.Footer>
        </Modal>
    );
}
