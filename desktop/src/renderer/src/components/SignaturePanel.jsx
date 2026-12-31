import { useState, useEffect, useRef } from 'react';
import { Card, Button, Form, Row, Col, Alert, Spinner, Image } from 'react-bootstrap';
import { Upload, Trash2, Save, PenTool } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { confirmAction, notify } from '../feedback';
import { LoadErrorState } from './ListStates';
import { useUnsavedChanges } from '../utils/unsavedForms';

const ROLES = [
    { key: 'PRESIDENT', titleKey: 'common.president' },
    { key: 'SECRETARY', titleKey: 'common.secretary' },
    { key: 'TREASURER', titleKey: 'common.treasurer' },
];

const SignaturePanel = ({ associationId }) => {
    const { t } = useTranslation();
    const [signatures, setSignatures] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const loaded = useRef(false);
    const [message, setMessage] = useState(null);
    const [imageUrls, setImageUrls] = useState({});

    useEffect(() => {
        if (associationId) loadSignatures();
    }, [associationId]);

    // The cards stay on screen while the list is read again: the others may be being written.
    const loadSignatures = async () => {
        setFailed(false);
        try {
            const data = await associago.signatures.getAll(associationId);
            setSignatures(data || []);
            loaded.current = true;
            const urls = {};
            for (const sig of (data || [])) {
                if (sig.signatureImage || sig.signatureMimeType) {
                    urls[sig.id] = await associago.signatures.getImageUrl(sig.id);
                }
            }
            setImageUrls(urls);
        } catch (e) {
            console.error(e);
            if (loaded.current) notify.error(t('list.loadError'));
            else setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (role, name, title) => {
        try {
            await associago.signatures.upsert({
                associationId,
                signerRole: role,
                signerName: name,
                signerTitle: title,
            });
            setMessage({ type: 'success', text: t('settings.signatureSavedSuccessfully') });
            loadSignatures();
            return true;
        } catch (e) {
            setMessage({ type: 'danger', text: e.message });
            return false;
        }
    };

    const handleUploadImage = async (sigId, file) => {
        try {
            await associago.signatures.uploadImage(sigId, file);
            setMessage({ type: 'success', text: t('settings.signatureImageUploaded') });
            loadSignatures();
        } catch (e) {
            setMessage({ type: 'danger', text: e.message });
        }
    };

    const handleDeleteImage = async (sigId, name) => {
        if (!(await confirmAction({ title: t('confirm.signatureImage.title', { name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.signatureImage.action'), danger: true }))) return;
        try {
            await associago.signatures.deleteImage(sigId);
            setMessage({ type: 'success', text: t('settings.signatureImageRemoved') });
            loadSignatures();
        } catch (e) {
            setMessage({ type: 'danger', text: e.message });
        }
    };

    if (loading) return <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>;
    if (failed) return <LoadErrorState onRetry={() => { setLoading(true); loadSignatures(); }} />;

    return (
        <div>
            <Alert variant="info" className="mb-4 small">
                <PenTool size={16} className="me-2" />
                {t('settings.signaturesReminder')}
            </Alert>
            {message && <Alert variant={message.type} dismissible onClose={() => setMessage(null)} className="small">{message.text}</Alert>}

            <Row className="g-4">
                {ROLES.map(role => {
                    const sig = signatures.find(s => s.signerRole === role.key);
                    return (
                        <Col md={4} key={role.key}>
                            <SignatureCard
                                role={role}
                                signature={sig}
                                imageUrl={sig ? imageUrls[sig.id] : null}
                                onSave={handleSave}
                                onUploadImage={handleUploadImage}
                                onDeleteImage={handleDeleteImage}
                                t={t}
                            />
                        </Col>
                    );
                })}
            </Row>
        </div>
    );
};

const SignatureCard = ({ role, signature, imageUrl, onSave, onUploadImage, onDeleteImage, t }) => {
    const [name, setName] = useState(signature?.signerName || '');
    const [title, setTitle] = useState(signature?.signerTitle || t(role.titleKey));
    const [dirty, setDirty] = useState(false);
    useUnsavedChanges(dirty);

    useEffect(() => {
        setName(signature?.signerName || '');
        setTitle(signature?.signerTitle || t(role.titleKey));
        setDirty(false);
    }, [signature?.signerName, signature?.signerTitle]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file && signature?.id) {
            onUploadImage(signature.id, file);
        }
    };

    return (
        <Card className="border-0 shadow-sm h-100">
            <Card.Header className="bg-white border-bottom">
                <h2 className="h6 mb-0">{t(role.titleKey)}</h2>
            </Card.Header>
            <Card.Body>
                <Form.Group className="mb-3">
                    <Form.Label htmlFor={`signature-${role.key}-name`} className="small fw-bold">{t('common.name')}</Form.Label>
                    <Form.Control id={`signature-${role.key}-name`}
                        size="sm"
                        value={name}
                        onChange={e => { setName(e.target.value); setDirty(true); }}
                        placeholder={t(role.titleKey)}
                    />
                </Form.Group>
                <Form.Group className="mb-3">
                    <Form.Label htmlFor={`signature-${role.key}-title`} className="small fw-bold">{t('common.title')}</Form.Label>
                    <Form.Control id={`signature-${role.key}-title`}
                        size="sm"
                        value={title}
                        onChange={e => { setTitle(e.target.value); setDirty(true); }}
                    />
                </Form.Group>

                {dirty && (
                    <Button variant="primary" size="sm" className="mb-3 w-100" onClick={async () => { if (await onSave(role.key, name, title)) setDirty(false); }}>
                        <Save size={14} className="me-1" /> {t('common.save')}
                    </Button>
                )}

                <div className="border rounded p-3 text-center bg-light" style={{ minHeight: 100 }}>
                    {imageUrl ? (
                        <div>
                            <Image src={imageUrl} alt={signature.signerName || t(role.titleKey)} fluid style={{ maxHeight: 80 }} className="mb-2" />
                            <div>
                                <Button variant="outline-danger" size="sm" onClick={() => onDeleteImage(signature.id, signature.signerName || t(role.titleKey))}>
                                    <Trash2 size={14} className="me-1" /> {t('common.delete')}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-muted small">
                            <PenTool size={24} className="mb-2 opacity-25" />
                            <p className="mb-0">{t('settings.noSignatureImage')}</p>
                        </div>
                    )}
                </div>

                {signature?.id && (
                    <div className="mt-2">
                        <Form.Label htmlFor={`signature-${role.key}-image`} className="small fw-bold">{t('settings.uploadSignatureImage')}</Form.Label>
                        <Form.Control id={`signature-${role.key}-image`} type="file" size="sm" accept="image/png,image/jpeg" onChange={handleFileChange} />
                        <Form.Text className="text-muted">{t('settings.pngOrJpgTransparentBackgroundRecommended')}</Form.Text>
                    </div>
                )}

                {!signature?.id && name && (
                    <p className="text-muted small mt-2">{t('settings.signatureUploadHint')}</p>
                )}
            </Card.Body>
        </Card>
    );
};

export default SignaturePanel;
