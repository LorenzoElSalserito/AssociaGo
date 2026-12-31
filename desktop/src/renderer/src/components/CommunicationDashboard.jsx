import { useState, useEffect } from 'react';
import { Card, Button, Badge, Spinner, Nav, Modal, Form, Row, Col, Alert } from 'react-bootstrap';
import Table from './common/Table';
import { Plus, Trash2, Edit, Send, Users, Mail, FileText, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import SafeHtmlPreview from './SafeHtmlPreview';
import RichTextEditor from './RichTextEditor';
import { COMMUNICATION_PURPOSES } from '../utils/consents';
import { confirmAction, notify } from '../feedback';

import StatusChip from './StatusChip';
import DataTable from './DataTable';
import { LoadErrorState } from './ListStates';
import FormModal from './FormModal';
const CommunicationDashboard = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    // The fields the backend fills when it sends a message (CommunicationService).
    const messageFields = [
        { token: '{{name}}', label: t('editor.field.name') },
        { token: '{{associationName}}', label: t('editor.field.associationName') },
    ];
    const [tab, setTab] = useState('messages');
    const [communications, setCommunications] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    // Message form
    const [showForm, setShowForm] = useState(false);
    const [editingComm, setEditingComm] = useState(null);
    const [form, setForm] = useState({ subject: '', bodyHtml: '', bodyText: '', senderEmail: '', senderName: '', segmentFilter: '', purpose: 'INSTITUTIONAL' });

    // Template form
    const [showTemplateForm, setShowTemplateForm] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(null);
    const [templateForm, setTemplateForm] = useState({ name: '', subject: '', bodyHtml: '', bodyText: '' });

    // Detail view
    const [selectedComm, setSelectedComm] = useState(null);
    const [recipients, setRecipients] = useState([]);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        if (associationId) fetchData();
    }, [associationId]);

    const fetchData = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const [comms, tpls] = await Promise.all([
                associago.communications.getAll(associationId),
                associago.communications.getTemplates(associationId)
            ]);
            setCommunications(comms || []);
            setTemplates(tpls || []);
        } catch (e) { console.error(e); setFailed(true); }
        finally { setLoading(false); }
    };

    // --- Message CRUD ---
    const handleSaveMessage = async () => {
        try {
            if (editingComm) {
                await associago.communications.update(editingComm.id, { ...form, associationId });
            } else {
                await associago.communications.create({ ...form, associationId, status: 'DRAFT' });
            }
            setShowForm(false);
            resetForm();
            fetchData();
        } catch (e) { notify.error(e.message); }
    };

    const handleDelete = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.communication.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.communication.action'), danger: true }))) return;
        try {
            await associago.communications.delete(id);
            if (selectedComm?.id === id) setSelectedComm(null);
            fetchData();
        } catch (e) { notify.error(e.message); }
    };

    const handleResolveRecipients = async (id) => {
        try {
            const result = await associago.communications.resolveRecipients(id);
            setRecipients(result || []);
            const included = (result || []).filter(r => r.status !== 'EXCLUDED').length;
            setMessage({ type: 'success', text: `${included} ${t('communications.recipientsResolved')}` });
            fetchData();
            // The count enables Send: read it again from the saved message.
            if (selectedComm?.id === id) setSelectedComm(await associago.communications.getById(id));
        } catch (e) { notify.error(e.message); }
    };

    const handleSend = async (communication) => {
        const id = communication.id;
        const count = communication.totalRecipients || 0;
        // DESIGN_BRIEF §8.5: sending to everyone cannot be recalled, so the number of recipients must be typed.
        if (!(await confirmAction({ title: t('confirm.communicationSend.title', { name: communication.subject, count }), message: t('confirm.sendConsequence'), confirmLabel: t('confirm.communicationSend.action', { count }), requireTyped: String(count) }))) return;
        try {
            await associago.communications.send(id, shell.currentUser?.id);
            setMessage({ type: 'success', text: t('communications.communicationSentSuccessfully') });
            fetchData();
            if (selectedComm?.id === id) {
                const updated = await associago.communications.getById(id);
                setSelectedComm(updated);
            }
        } catch (e) { notify.error(e.message); }
    };

    const openDetail = async (comm) => {
        setSelectedComm(comm);
        try {
            const recs = await associago.communications.getRecipients(comm.id);
            setRecipients(recs || []);
        } catch (e) { setRecipients([]); }
    };

    const resetForm = () => {
        setEditingComm(null);
        setForm({ subject: '', bodyHtml: '', bodyText: '', senderEmail: '', senderName: '', segmentFilter: '', purpose: 'INSTITUTIONAL' });
    };

    // --- Template CRUD ---
    const handleSaveTemplate = async () => {
        try {
            if (editingTemplate) {
                await associago.communications.updateTemplate(editingTemplate.id, { ...templateForm, associationId });
            } else {
                await associago.communications.createTemplate({ ...templateForm, associationId });
            }
            setShowTemplateForm(false);
            setEditingTemplate(null);
            setTemplateForm({ name: '', subject: '', bodyHtml: '', bodyText: '' });
            fetchData();
        } catch (e) { notify.error(e.message); }
    };

    const handleDeleteTemplate = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.communicationTemplate.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.communicationTemplate.action'), danger: true }))) return;
        try {
            await associago.communications.deleteTemplate(id);
            fetchData();
        } catch (e) { notify.error(e.message); }
    };

    const applyTemplate = (tpl) => {
        setForm({ ...form, subject: tpl.subject || '', bodyHtml: tpl.bodyHtml || '', bodyText: tpl.bodyText || '' });
    };

    const statusBadge = (status) => {
        return <StatusChip domain="communication" value={status || 'DRAFT'}>{t(`statusCode.${status || 'DRAFT'}`)}</StatusChip>;
    };

    // --- Detail view ---
    if (selectedComm) {
        const excludedCount = recipients.filter(r => r.status === 'EXCLUDED').length;
        return (
            <div className="fade-in">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                        <Button variant="link" className="p-0 mb-1" onClick={() => setSelectedComm(null)}>
                            &larr; {t('common.back')}
                        </Button>
                        <h2 className="fw-bold mb-1">{selectedComm.subject}</h2>
                        {statusBadge(selectedComm.status)}
                        <span className="text-muted small ms-2">{t(`communications.purpose.${selectedComm.purpose || 'INSTITUTIONAL'}`)}</span>
                    </div>
                    <div className="d-flex gap-2">
                        {selectedComm.status === 'DRAFT' && (
                            <>
                                <Button variant="outline-primary" size="sm" onClick={() => handleResolveRecipients(selectedComm.id)}>
                                    <Users size={16} className="me-1" />{t('communications.resolveRecipients')}
                                </Button>
                                <Button variant="success" size="sm" onClick={() => handleSend(selectedComm)} disabled={!selectedComm.totalRecipients}>
                                    <Send size={16} className="me-1" />{t('communications.send')}
                                </Button>
                            </>
                        )}
                    </div>
                </div>

                {message && <Alert variant={message.type} dismissible onClose={() => setMessage(null)}>{message.text}</Alert>}

                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 shadow-sm text-center p-3">
                            <div className="text-muted small">{t('communications.totalRecipients')}</div>
                            <div className="fw-bold fs-4">{selectedComm.totalRecipients || 0}</div>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 shadow-sm text-center p-3">
                            <div className="text-muted small">{t('communications.delivered')}</div>
                            <div className="fw-bold text-success fs-4">{selectedComm.deliveredCount || 0}</div>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 shadow-sm text-center p-3">
                            <div className="text-muted small">{t('communications.failed')}</div>
                            <div className="fw-bold text-danger fs-4">{selectedComm.failedCount || 0}</div>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 shadow-sm text-center p-3">
                            <div className="text-muted small">{t('communications.sentAt')}</div>
                            <div className="fw-bold fs-6">{selectedComm.sentAt ? new Date(selectedComm.sentAt).toLocaleString(i18n.language) : '-'}</div>
                        </Card>
                    </Col>
                </Row>

                <Card className="border-0 shadow-sm mb-4">
                    <Card.Header className="bg-light"><h3 className="h6 mb-0">{t('communications.messageContent')}</h3></Card.Header>
                    <Card.Body>
                        <SafeHtmlPreview title={t('communications.messageContent')} minHeight={240}
                            html={selectedComm.bodyHtml || (selectedComm.bodyText || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\n/g, '<br>')} />
                    </Card.Body>
                </Card>

                {selectedComm.purpose === 'INFORMATIONAL' && (
                    <Alert variant="info" className="ag-consent-note">
                        {t('communications.purposeHint.INFORMATIONAL')}
                        {excludedCount > 0 && <> {t('communications.excludedCount', { count: excludedCount })}</>}
                    </Alert>
                )}

                <Card className="border-0 shadow-sm">
                    <Card.Header className="bg-light"><h3 className="h6 mb-0">{t('communications.recipients')} ({recipients.length})</h3></Card.Header>
                    <Card.Body className="p-0">
                        <Table hover responsive className="mb-0 align-middle">
                            <thead className="bg-light">
                                <tr>
                                    <th className="ps-4">{t('common.name')}</th>
                                    <th>{t('common.email')}</th>
                                    <th>{t('common.status')}</th>
                                    <th>{t('communications.sentAt')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recipients.map(r => (
                                    <tr key={r.id}>
                                        <td className="ps-4">{r.name}</td>
                                        <td>{r.email}</td>
                                        <td><StatusChip domain="communication" value={r.status || 'PENDING'}>{r.status === 'EXCLUDED' ? t('communications.excludedNoConsent') : t(`statusCode.${r.status || 'PENDING'}`)}</StatusChip></td>
                                        <td>{r.sentAt ? new Date(r.sentAt).toLocaleString(i18n.language) : '-'}</td>
                                    </tr>
                                ))}
                                {recipients.length === 0 && <tr><td colSpan="4" className="text-center py-4 text-muted">{t('communications.noRecipientsResolvedYet')}</td></tr>}
                            </tbody>
                        </Table>
                    </Card.Body>
                </Card>
            </div>
        );
    }

    // Newest first; the subject opens the message, from the keyboard too.
    const editDraft = (c) => {
        setEditingComm(c);
        setForm({ subject: c.subject, bodyHtml: c.bodyHtml || '', bodyText: c.bodyText || '', senderEmail: c.senderEmail || '', senderName: c.senderName || '', segmentFilter: c.segmentFilter || '', purpose: c.purpose || 'INSTITUTIONAL' });
        setShowForm(true);
    };
    const messageColumns = [
        { id: 'subject', header: t('communications.subject'), accessorFn: c => c.subject || '', meta: { className: 'ps-4' },
            cell: ({ row: { original: c } }) => (
                <div className="d-flex align-items-center">
                    <div className="rounded bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: 40, height: 40 }} aria-hidden="true">
                        <Mail size={20} />
                    </div>
                    <button type="button" className="ag-cell-link" onClick={() => openDetail(c)}>{c.subject}</button>
                </div>
            ) },
        { id: 'status', header: t('common.status'), accessorFn: c => t(`statusCode.${c.status || 'DRAFT'}`), cell: ({ row: { original: c } }) => statusBadge(c.status) },
        { id: 'recipients', header: t('communications.recipients'), accessorFn: c => Number(c.totalRecipients || 0), sortingFn: 'basic', meta: { align: 'end' } },
        { id: 'date', header: t('common.date'), accessorFn: c => c.createdAt || '',
            cell: ({ getValue }) => getValue() ? <span className="ag-tabular">{new Date(getValue()).toLocaleDateString(i18n.language)}</span> : '-' },
        { id: 'actions', header: t('common.actions'), enableSorting: false, meta: { align: 'end', className: 'pe-4' },
            cell: ({ row: { original: c } }) => (
                <>
                    {c.status === 'DRAFT' && (
                        <Button aria-label={t('common.edit')} title={t('common.edit')} variant="light" size="sm" className="ag-icon-btn me-1" onClick={() => editDraft(c)}>
                            <Edit aria-hidden="true" size={14} />
                        </Button>
                    )}
                    <Button aria-label={t('common.delete')} title={t('common.delete')} variant="light" size="sm" className="ag-icon-btn text-danger" onClick={() => handleDelete(c.id, c.subject)}>
                        <Trash2 aria-hidden="true" size={14} />
                    </Button>
                </>
            ) },
    ];

    return (
        <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <p className="text-muted mb-0">{t('communications.emailCommunicationsAndTemplates')}</p>
                </div>
                <div className="d-flex gap-2">
                    {tab === 'templates' ? (
                        <Button variant="primary" onClick={() => { setEditingTemplate(null); setTemplateForm({ name: '', subject: '', bodyHtml: '', bodyText: '' }); setShowTemplateForm(true); }}>
                            <Plus size={18} className="me-1" />{t('common.newTemplate')}
                        </Button>
                    ) : (
                        <Button variant="primary" onClick={() => { resetForm(); setShowForm(true); }}>
                            <Plus size={18} className="me-1" />{t('communications.newMessage')}
                        </Button>
                    )}
                </div>
            </div>

            {message && <Alert variant={message.type} dismissible onClose={() => setMessage(null)}>{message.text}</Alert>}

            <Nav variant="tabs" className="mb-3">
                <Nav.Item><Nav.Link active={tab === 'messages'} onClick={() => setTab('messages')}>{t('communications.messages')} <Badge bg="secondary" className="ms-1">{communications.length}</Badge></Nav.Link></Nav.Item>
                <Nav.Item><Nav.Link active={tab === 'templates'} onClick={() => setTab('templates')}>{t('common.templates')} <Badge bg="secondary" className="ms-1">{templates.length}</Badge></Nav.Link></Nav.Item>
            </Nav>

            <Card className="border-0 shadow-sm">
                <Card.Body className="p-0">
                    {loading ? (
                        <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>
                    ) : failed ? (
                        <LoadErrorState onRetry={fetchData} />
                    ) : tab === 'messages' ? (
                        <DataTable id="communications" caption={t('communications.messages')} columns={messageColumns} data={communications}
                            getRowId={c => String(c.id)} initialSort={[{ id: 'date', desc: true }]} onRowClick={openDetail}
                            emptyText={t('communications.noCommunicationsYet')} />
                    ) : (
                        <Table hover responsive className="mb-0 align-middle">
                            <thead className="bg-light">
                                <tr>
                                    <th className="border-0 ps-4">{t('common.templateName')}</th>
                                    <th className="border-0">{t('communications.subject')}</th>
                                    <th className="border-0 text-end pe-4">{t('common.actions')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {templates.map(tpl => (
                                    <tr key={tpl.id}>
                                        <td className="ps-4">
                                            <div className="d-flex align-items-center">
                                                <div className="rounded bg-warning bg-opacity-10 text-warning d-flex align-items-center justify-content-center me-3" style={{ width: 40, height: 40 }}>
                                                    <FileText size={20} />
                                                </div>
                                                <span className="fw-bold">{tpl.name}</span>
                                            </div>
                                        </td>
                                        <td>{tpl.subject}</td>
                                        <td className="text-end pe-4">
                                            <Button aria-label={t('common.edit')} title={t('common.edit')} variant="light" size="sm" className="ag-icon-btn me-1" onClick={() => { setEditingTemplate(tpl); setTemplateForm({ name: tpl.name, subject: tpl.subject || '', bodyHtml: tpl.bodyHtml || '', bodyText: tpl.bodyText || '' }); setShowTemplateForm(true); }}>
                                                <Edit aria-hidden="true" size={14} />
                                            </Button>
                                            <Button aria-label={t('common.delete')} title={t('common.delete')} variant="light" size="sm" className="ag-icon-btn text-danger" onClick={() => handleDeleteTemplate(tpl.id, tpl.name)}>
                                                <Trash2 aria-hidden="true" size={14} />
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                                {templates.length === 0 && <tr><td colSpan="3" className="text-center py-5 text-muted">{t('common.noTemplatesYet')}</td></tr>}
                            </tbody>
                        </Table>
                    )}
                </Card.Body>
            </Card>

            {/* New/Edit Message Modal */}
            <FormModal show={showForm} onHide={() => setShowForm(false)} size="lg" aria-labelledby="message-form-title">
                <Modal.Header closeButton>
                    <Modal.Title id="message-form-title">{editingComm ? t('communications.editMessage') : t('communications.newMessage')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {templates.length > 0 && !editingComm && (
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="communication-dashboard-field">{t('communications.applyTemplate')}</Form.Label>
                            <Form.Select id="communication-dashboard-field" onChange={e => { const tpl = templates.find(t => t.id === parseInt(e.target.value)); if (tpl) applyTemplate(tpl); }}>
                                <option value="">{t('common.select')}</option>
                                {templates.map(tpl => <option key={tpl.id} value={tpl.id}>{tpl.name}</option>)}
                            </Form.Select>
                        </Form.Group>
                    )}
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="communication-dashboard-subject">{t('communications.subject')}</Form.Label>
                        <Form.Control id="communication-dashboard-subject" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
                    </Form.Group>
                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="communication-dashboard-sender-name">{t('communications.senderName')}</Form.Label>
                                <Form.Control id="communication-dashboard-sender-name" value={form.senderName} onChange={e => setForm({ ...form, senderName: e.target.value })} />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="communication-dashboard-sender-email">{t('communications.senderEmail')}</Form.Label>
                                <Form.Control id="communication-dashboard-sender-email" type="email" value={form.senderEmail} onChange={e => setForm({ ...form, senderEmail: e.target.value })} />
                            </Form.Group>
                        </Col>
                    </Row>
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="communication-dashboard-segment-filter">{t('communications.segmentFilter')}</Form.Label>
                        <Form.Control id="communication-dashboard-segment-filter" value={form.segmentFilter} onChange={e => setForm({ ...form, segmentFilter: e.target.value })} placeholder={t('communications.statusFilterPlaceholder')} />
                        <Form.Text className="text-muted">{t('communications.filterRecipientsByMemberStatus')}</Form.Text>
                    </Form.Group>
                    <fieldset className="mb-3 ag-purpose">
                        <legend className="form-label fs-6 mb-2">{t('communications.purposeLabel')}</legend>
                        {COMMUNICATION_PURPOSES.map(purpose => (
                            <Form.Check key={purpose} type="radio" id={`communication-purpose-${purpose}`} name="communication-purpose" className="mb-2"
                                checked={form.purpose === purpose} onChange={() => setForm({ ...form, purpose })}
                                label={<><span className="fw-semibold">{t(`communications.purpose.${purpose}`)}</span><span className="d-block text-muted small">{t(`communications.purposeHint.${purpose}`)}</span></>} />
                        ))}
                    </fieldset>
                    <div className="mb-3">
                        <RichTextEditor id="communication-dashboard-body-html" label={t('communications.messageBody')} value={form.bodyHtml}
                            onChange={bodyHtml => setForm(current => ({ ...current, bodyHtml }))} fields={messageFields} hint={t('communications.fieldsHint')} />
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="outline-secondary" onClick={() => setShowForm(false)}>{t('common.cancel')}</Button>
                    <Button variant="primary" onClick={handleSaveMessage} disabled={!form.subject}>{editingComm ? t('common.save') : t('common.create')}</Button>
                </Modal.Footer>
            </FormModal>

            {/* Template Modal */}
            <FormModal show={showTemplateForm} onHide={() => setShowTemplateForm(false)} size="lg" aria-labelledby="message-template-form-title">
                <Modal.Header closeButton>
                    <Modal.Title id="message-template-form-title">{editingTemplate ? t('common.editTemplate') : t('common.newTemplate')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="communication-dashboard-name">{t('common.name')}</Form.Label>
                        <Form.Control id="communication-dashboard-name" value={templateForm.name} onChange={e => setTemplateForm({ ...templateForm, name: e.target.value })} />
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="communication-dashboard-subject-2">{t('communications.subject')}</Form.Label>
                        <Form.Control id="communication-dashboard-subject-2" value={templateForm.subject} onChange={e => setTemplateForm({ ...templateForm, subject: e.target.value })} />
                    </Form.Group>
                    <div className="mb-3">
                        <RichTextEditor id="communication-dashboard-body-html-2" label={t('communications.messageBody')} value={templateForm.bodyHtml}
                            onChange={bodyHtml => setTemplateForm(current => ({ ...current, bodyHtml }))} fields={messageFields} hint={t('communications.fieldsHint')} />
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="outline-secondary" onClick={() => setShowTemplateForm(false)}>{t('common.cancel')}</Button>
                    <Button variant="primary" onClick={handleSaveTemplate} disabled={!templateForm.name}>{editingTemplate ? t('common.save') : t('common.create')}</Button>
                </Modal.Footer>
            </FormModal>
        </div>
    );
};

export default CommunicationDashboard;
