import { useState } from 'react';
import { Alert, Button, Card, Form } from 'react-bootstrap';
import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';

// Checks a certificate someone shows: the number and the verification code printed on it (also in its QR code).
export default function CertificateVerify() {
    const { t, i18n } = useTranslation();
    const [number, setNumber] = useState('');
    const [code, setCode] = useState('');
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);
    const date = (value) => value ? new Date(value).toLocaleDateString(i18n.language) : '';

    const verify = async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
            setResult(await associago.certificates.verify(number.trim(), code.trim()));
        } catch (e) {
            setResult({ valid: false, error: e.message });
        } finally {
            setBusy(false);
        }
    };

    const outcome = () => {
        if (!result) return null;
        if (result.error) return <Alert variant="danger" role="alert" className="mb-0 mt-3">{result.error}</Alert>;
        if (!result.certificateNumber) return <Alert variant="warning" role="status" className="mb-0 mt-3">{t('certificates.verifyNotFound')}</Alert>;
        if (result.valid) {
            return <Alert variant="success" role="status" className="mb-0 mt-3">{t('certificates.verifyValid', {
                title: result.title, holder: result.holder || '', date: date(result.issueDate), association: result.associationName || '' })}</Alert>;
        }
        if (result.status === 'REPLACED') {
            return <Alert variant="warning" role="status" className="mb-0 mt-3">{t('certificates.verifyReplaced', { number: result.replacedBy || '', date: date(`${result.revokedAt}Z`) })}</Alert>;
        }
        return <Alert variant="danger" role="status" className="mb-0 mt-3">{t('certificates.verifyRevoked', { date: date(`${result.revokedAt}Z`), reason: result.revokedReason || '' })}</Alert>;
    };

    return (
        <Card className="border-0 shadow-sm mb-3" as="section" aria-labelledby="certificate-verify-title">
            <Card.Body>
                <h2 id="certificate-verify-title" className="h6 fw-bold d-flex align-items-center gap-2 mb-1">
                    <ShieldCheck size={18} aria-hidden="true" />{t('certificates.verifyTitle')}
                </h2>
                <p className="text-muted small mb-3">{t('certificates.verifyIntro')}</p>
                <Form onSubmit={verify} className="ag-certificate-verify">
                    <Form.Group>
                        <Form.Label htmlFor="certificate-verify-number">{t('certificates.number')}</Form.Label>
                        <Form.Control id="certificate-verify-number" value={number} autoComplete="off" onChange={e => setNumber(e.target.value)} />
                    </Form.Group>
                    <Form.Group className="ag-certificate-verify-code">
                        <Form.Label htmlFor="certificate-verify-code">{t('certificates.verificationCode')}</Form.Label>
                        <Form.Control id="certificate-verify-code" value={code} autoComplete="off" spellCheck={false} onChange={e => setCode(e.target.value)} />
                    </Form.Group>
                    <Button type="submit" variant="outline-primary" disabled={busy || !number.trim() || !code.trim()}>{t('certificates.verify')}</Button>
                </Form>
                {outcome()}
            </Card.Body>
        </Card>
    );
}
