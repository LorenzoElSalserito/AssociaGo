import { useState, useEffect } from 'react';
import { Card, Button, Badge, Spinner, Row, Col, Modal, Form, Nav, Tab } from 'react-bootstrap';
import Table from './common/Table';
import { Plus, Trash2, Download, Award, FileText, Edit, Eye, Type, Layout, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { translateCertificateType, translateOrientation } from '../utils/enumTranslations';
import SafeHtmlPreview from './SafeHtmlPreview';
import RichTextEditor from './RichTextEditor';
import { confirmAction, notify } from '../feedback';

import StatusChip from './StatusChip';
import PageToolbar from './PageToolbar';
import DataTable from './DataTable';
import { saveBlob } from '../utils/download';
import CertificateDetail from './CertificateDetail';
import CertificateVerify from './CertificateVerify';
import { LoadErrorState } from './ListStates';
import FormModal from './FormModal';

const MERGE_FIELDS = [
    '{{firstName}}', '{{lastName}}', '{{fiscalCode}}',
    '{{associationName}}', '{{date}}',
    '{{activityName}}', '{{activityCategory}}',
    '{{eventName}}', '{{eventType}}'
];

const SIGNATORY_ROLES = ['PRESIDENT', 'SECRETARY', 'TREASURER'];

const DEFAULT_TEMPLATE_FORM = {
    name: '', type: 'PARTICIPATION', bodyHtml: '',
    orientation: 'LANDSCAPE', paperSize: 'A4',
    signatoryRoles: '["PRESIDENT"]', mergeFields: '',
    active: true, minAttendancePercent: ''
};

const sampleData = (t, language) => ({
    '{{firstName}}': 'Mario',
    '{{lastName}}': 'Rossi',
    '{{fiscalCode}}': 'RSSMRA80A01H501U',
    '{{associationName}}': t('certificatePreview.associationName'),
    '{{date}}': new Date().toLocaleDateString(language),
    '{{activityName}}': t('certificatePreview.activityName'),
    '{{activityCategory}}': t('certificatePreview.activityCategory'),
    '{{eventName}}': t('certificatePreview.eventName'),
    '{{eventType}}': 'ASSEMBLY'
});

const CertificateList = ({ associationId }) => {
    const { t, i18n } = useTranslation();
    const [tab, setTab] = useState('templates');
    const [templates, setTemplates] = useState([]);
    const [issued, setIssued] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [showTemplateForm, setShowTemplateForm] = useState(false);
    const [showIssueForm, setShowIssueForm] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(null);
    const [templateForm, setTemplateForm] = useState({ ...DEFAULT_TEMPLATE_FORM, associationId });
    const [issueForm, setIssueForm] = useState({ templateId: '', memberId: '', activityId: '', eventId: '' });
    const [activities, setActivities] = useState([]);
    const [events, setEvents] = useState([]);
    const [members, setMembers] = useState([]);
    const [formTab, setFormTab] = useState('general');
    const [selectedCertificate, setSelectedCertificate] = useState(null);
    const [eligibility, setEligibility] = useState(null);

    // With a minimum attendance, show who would receive the activity's certificates before issuing them.
    const batchTemplate = templates.find(tpl => String(tpl.id) === String(issueForm.templateId));
    const minimum = batchTemplate?.minAttendancePercent;
    useEffect(() => {
        let active = true;
        setEligibility(null);
        if (issueForm.activityId && issueForm.templateId && minimum != null) {
            associago.certificates.eligibility(issueForm.activityId, issueForm.templateId)
                .then(list => { if (active) setEligibility(list); })
                .catch(e => notify.error(e.message));
        }
        return () => { active = false; };
    }, [issueForm.activityId, issueForm.templateId, minimum]);

    useEffect(() => {
        if (associationId) { fetchData(); fetchActivitiesAndEvents(); }
    }, [associationId]);

    const fetchData = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const [tpls, iss] = await Promise.all([
                associago.certificates.getTemplates(associationId),
                associago.certificates.getIssued(associationId)
            ]);
            setTemplates(tpls || []);
            setIssued(iss || []);
        } catch (e) { console.error(e); setFailed(true); }
        finally { setLoading(false); }
    };

    const fetchActivitiesAndEvents = async () => {
        try {
            const [acts, evts, mems] = await Promise.all([
                associago.activities.getAll(associationId),
                associago.events.getAll(),
                associago.memberships.getByAssociation(associationId)
            ]);
            setActivities(acts || []);
            setEvents(evts || []);
            setMembers((mems || []).filter(m => m.user));
        } catch (e) { console.error(e); notify.error(t('list.loadError')); }
    };

    // Issued certificates reference the user behind each membership.
    const recipientName = (userId) => {
        const user = members.find(m => m.user.id === userId)?.user;
        return user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : `#${userId}`;
    };

    const handleSaveTemplate = async () => {
        try {
            const payload = {
                ...templateForm,
                minAttendancePercent: templateForm.minAttendancePercent === '' ? null : Number(templateForm.minAttendancePercent),
                associationId
            };
            if (editingTemplate) {
                await associago.certificates.updateTemplate(editingTemplate.id, payload);
            } else {
                await associago.certificates.createTemplate(payload);
            }
            setShowTemplateForm(false);
            setEditingTemplate(null);
            setTemplateForm({ ...DEFAULT_TEMPLATE_FORM, associationId });
            setFormTab('general');
            fetchData();
        } catch (e) { notify.error(e.message); }
    };

    const handleDeleteTemplate = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.certificateTemplate.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.certificateTemplate.action'), danger: true }))) return;
        try {
            await associago.certificates.deleteTemplate(id);
            fetchData();
        } catch (e) { notify.error(e.message); }
    };

    const handleIssue = async () => {
        try {
            const params = { templateId: issueForm.templateId, associationId };
            if (issueForm.memberId) params.userId = issueForm.memberId;
            await associago.certificates.issue(params);
            setShowIssueForm(false);
            fetchData();
        } catch (e) { notify.error(e.message); }
    };

    const handleBatchActivity = async (activityId, templateId) => {
        try {
            await associago.certificates.batchActivity(activityId, templateId, associationId);
            fetchData();
        } catch (e) { notify.error(e.message); }
    };

    const handleBatchEvent = async (eventId, templateId) => {
        try {
            await associago.certificates.batchEvent(eventId, templateId, associationId);
            fetchData();
        } catch (e) { notify.error(e.message); }
    };

    const handleDownloadPdf = async (id) => {
        try {
            saveBlob(await associago.certificates.downloadPdf(id), `certificate_${id}.pdf`);
        } catch (e) { notify.error(e.message); }
    };

    const toggleSignatoryRole = (role) => {
        let roles = [];
        try { roles = JSON.parse(templateForm.signatoryRoles || '[]'); } catch (e) { roles = []; }
        if (roles.includes(role)) {
            roles = roles.filter(r => r !== role);
        } else {
            roles.push(role);
        }
        setTemplateForm({ ...templateForm, signatoryRoles: JSON.stringify(roles) });
    };

    const getSignatoryRoles = () => {
        try { return JSON.parse(templateForm.signatoryRoles || '[]'); } catch (e) { return []; }
    };

    const getPreviewHtml = () => {
        let html = templateForm.bodyHtml || '';
        for (const [key, val] of Object.entries(sampleData(t, i18n.language))) {
            html = html.replaceAll(key, `<strong class="ag-merge">${val}</strong>`);
        }
        return html;
    };

    const openEditTemplate = (tpl) => {
        setEditingTemplate(tpl);
        setTemplateForm({
            name: tpl.name || '',
            type: tpl.type || 'PARTICIPATION',
            bodyHtml: tpl.bodyHtml || '',
            orientation: tpl.orientation || 'LANDSCAPE',
            paperSize: tpl.paperSize || 'A4',
            signatoryRoles: tpl.signatoryRoles || '["PRESIDENT"]',
            mergeFields: tpl.mergeFields || '',
            active: tpl.active !== false,
            minAttendancePercent: tpl.minAttendancePercent ?? ''
        });
        setFormTab('general');
        setShowTemplateForm(true);
    };

    const openNewTemplate = () => {
        setEditingTemplate(null);
        setTemplateForm({ ...DEFAULT_TEMPLATE_FORM, associationId });
        setFormTab('general');
        setShowTemplateForm(true);
    };

    // Newest first: the certificate just issued is the one people look for.
    const issuedColumns = [
        { id: 'number', header: t('certificates.certificate'), accessorFn: cert => cert.certificateNumber || `#${cert.id}`, meta: { className: 'ps-4' },
            cell: ({ row: { original: cert }, getValue }) => (
                <div className="d-flex align-items-center">
                    <div className="rounded bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center me-3" style={{ width: 40, height: 40 }} aria-hidden="true">
                        <Award size={20} />
                    </div>
                    {/* A link to the certificate's details: the row keeps a single button, the download. */}
                    <a href={`#certificate-${cert.id}`} className="fw-bold" aria-label={t('certificates.openDetails', { number: getValue() })}
                        onClick={event => { event.preventDefault(); setSelectedCertificate(cert); }}>{getValue()}</a>
                </div>
            ) },
        { id: 'status', header: t('common.status'), accessorFn: cert => t(`certificates.status.${cert.status || 'ISSUED'}`, { defaultValue: cert.status || '' }),
            cell: ({ row: { original: cert }, getValue }) => <StatusChip domain="certificate" value={cert.status || 'ISSUED'}>{getValue()}</StatusChip> },
        { id: 'recipient', header: t('certificates.recipient'), accessorFn: cert => recipientName(cert.userId) || '' },
        { id: 'issued', header: t('certificates.issuedAt'), accessorFn: cert => cert.issueDate || '',
            cell: ({ getValue }) => getValue() ? <span className="ag-tabular">{new Date(getValue()).toLocaleDateString(i18n.language)}</span> : '-' },
        { id: 'actions', header: t('common.actions'), enableSorting: false, meta: { align: 'end', className: 'pe-4' },
            cell: ({ row: { original: cert } }) => (
                <Button aria-label={t('common.downloadPdf')} title={t('common.downloadPdf')} className="ag-icon-btn" variant="light" size="sm" onClick={() => handleDownloadPdf(cert.id)}>
                    <Download aria-hidden="true" size={14} />
                </Button>
            ) },
    ];

    return (
        <div className="fade-in">
            <div className="ag-page-heading">
                <p className="text-muted mb-0">{t('certificates.templatesAndIssuedCertificates')}</p>
                <PageToolbar actions={[
                    { id: 'issue', primary: true, icon: Award, label: t('certificates.issueCertificate'), onClick: () => { fetchActivitiesAndEvents(); setShowIssueForm(true); } },
                    { id: 'template', icon: Plus, label: t('common.newTemplate'), onClick: openNewTemplate },
                ]} />
            </div>

            <Nav variant="tabs" className="mb-3">
                <Nav.Item><Nav.Link active={tab === 'templates'} onClick={() => setTab('templates')}>{t('common.templates')}</Nav.Link></Nav.Item>
                <Nav.Item><Nav.Link active={tab === 'issued'} onClick={() => setTab('issued')}>{t('certificates.issued')} <Badge bg="secondary" className="ms-1">{issued.length}</Badge></Nav.Link></Nav.Item>
            </Nav>

            {tab === 'issued' && <CertificateVerify />}

            <Card className="border-0 shadow-sm">
                <Card.Body className="p-0">
                    {loading ? (
                        <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>
                    ) : failed ? (
                        <LoadErrorState onRetry={fetchData} />
                    ) : tab === 'templates' ? (
                        <Table hover responsive className="mb-0 align-middle">
                            <thead className="bg-light">
                                <tr>
                                    <th className="border-0 ps-4">{t('common.templateName')}</th>
                                    <th className="border-0">{t('common.type')}</th>
                                    <th className="border-0">{t('certificates.layout')}</th>
                                    <th className="border-0">{t('common.status')}</th>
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
                                        <td><Badge bg="info" className="fw-normal">{translateCertificateType(tpl.type, t)}</Badge></td>
                                        <td><span className="text-muted small">{translateOrientation(tpl.orientation || 'LANDSCAPE', t)} / {tpl.paperSize || 'A4'}</span></td>
                                        <td><StatusChip domain="active" value={tpl.active !== false}>{tpl.active !== false ? t('common.active') : t('common.inactive')}</StatusChip></td>
                                        <td className="text-end pe-4">
                                            <Button aria-label={t('common.edit')} title={t('common.edit')} variant="light" size="sm" className="ag-icon-btn me-1" onClick={() => openEditTemplate(tpl)}>
                                                <Edit aria-hidden="true" size={14} />
                                            </Button>
                                            <Button aria-label={t('common.delete')} title={t('common.delete')} variant="light" size="sm" className="ag-icon-btn text-danger" onClick={() => handleDeleteTemplate(tpl.id, tpl.name)}>
                                                <Trash2 aria-hidden="true" size={14} />
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                                {templates.length === 0 && (
                                    <tr><td colSpan="5" className="text-center py-5 text-muted">{t('common.noTemplatesYet')}</td></tr>
                                )}
                            </tbody>
                        </Table>
                    ) : (
                        <DataTable id="certificates" caption={t('certificates.issued')} columns={issuedColumns} data={issued}
                            getRowId={cert => String(cert.id)} initialSort={[{ id: 'issued', desc: true }]}
                            emptyText={t('certificates.noCertificatesIssuedYet')} />
                    )}
                </Card.Body>
            </Card>

            {/* ===== TEMPLATE FORM MODAL (Enhanced) ===== */}
            <FormModal show={showTemplateForm} onHide={() => setShowTemplateForm(false)} size="xl" centered aria-labelledby="certificate-template-form-title">
                <Modal.Header closeButton>
                    <Modal.Title id="certificate-template-form-title">{editingTemplate ? t('common.editTemplate') : t('common.newTemplate')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Row>
                        {/* Left: Form Tabs */}
                        <Col md={7}>
                            <Nav variant="pills" className="mb-3 gap-1">
                                <Nav.Item>
                                    <Nav.Link active={formTab === 'general'} onClick={() => setFormTab('general')} className="d-flex align-items-center gap-1 px-3 py-2">
                                        <FileText size={14} /> {t('common.general')}
                                    </Nav.Link>
                                </Nav.Item>
                                <Nav.Item>
                                    <Nav.Link active={formTab === 'body'} onClick={() => setFormTab('body')} className="d-flex align-items-center gap-1 px-3 py-2">
                                        <Type size={14} /> {t('certificates.body')}
                                    </Nav.Link>
                                </Nav.Item>
                                <Nav.Item>
                                    <Nav.Link active={formTab === 'layout'} onClick={() => setFormTab('layout')} className="d-flex align-items-center gap-1 px-3 py-2">
                                        <Layout size={14} /> {t('certificates.layout')}
                                    </Nav.Link>
                                </Nav.Item>
                                <Nav.Item>
                                    <Nav.Link active={formTab === 'signatories'} onClick={() => setFormTab('signatories')} className="d-flex align-items-center gap-1 px-3 py-2">
                                        <Users size={14} /> {t('certificates.signatories')}
                                    </Nav.Link>
                                </Nav.Item>
                            </Nav>

                            {/* TAB: General */}
                            {formTab === 'general' && (
                                <div>
                                    <Form.Group className="mb-3">
                                        <Form.Label htmlFor="certificate-list-name" className="fw-semibold">{t('common.name')}</Form.Label>
                                        <Form.Control id="certificate-list-name" value={templateForm.name} onChange={e => setTemplateForm({ ...templateForm, name: e.target.value })} placeholder={t('certificates.templateName')} />
                                    </Form.Group>
                                    <Row>
                                        <Col md={8}>
                                            <Form.Group className="mb-3">
                                                <Form.Label htmlFor="certificate-list-type" className="fw-semibold">{t('common.type')}</Form.Label>
                                                <Form.Select id="certificate-list-type" value={templateForm.type} onChange={e => setTemplateForm({ ...templateForm, type: e.target.value })}>
                                                    <option value="PARTICIPATION">{t('certificates.participation')}</option>
                                                    <option value="ATTENDANCE">{t('certificates.attendance')}</option>
                                                    <option value="TRAINING">{t('certificates.training')}</option>
                                                    <option value="MEMBERSHIP">{t('certificates.membership')}</option>
                                                    <option value="CUSTOM">{t('certificates.custom')}</option>
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4} className="d-flex align-items-end mb-3">
                                            <Form.Check
                                                type="switch"
                                                id="templateActive"
                                                label={t('common.active')}
                                                checked={templateForm.active}
                                                onChange={e => setTemplateForm({ ...templateForm, active: e.target.checked })}
                                            />
                                        </Col>
                                    </Row>
                                    <Form.Group className="mb-3">
                                        <Form.Label htmlFor="certificate-min-attendance" className="fw-semibold">{t('certificates.minAttendance')}</Form.Label>
                                        <Form.Control id="certificate-min-attendance" type="number" min={0} max={100} step={1} inputMode="numeric"
                                            className="ag-input-narrow" aria-describedby="certificate-min-attendance-hint"
                                            value={templateForm.minAttendancePercent}
                                            onChange={e => setTemplateForm({ ...templateForm, minAttendancePercent: e.target.value })} />
                                        <Form.Text id="certificate-min-attendance-hint">{t('certificates.minAttendanceHint')}</Form.Text>
                                    </Form.Group>
                                </div>
                            )}

                            {/* TAB: Body with Merge Fields */}
                            {formTab === 'body' && (
                                <div>
                                    <RichTextEditor id="certificate-list-body-html" label={t('certificates.bodyTemplate')} value={templateForm.bodyHtml}
                                        onChange={bodyHtml => setTemplateForm(current => ({ ...current, bodyHtml }))} minHeight={280}
                                        fields={MERGE_FIELDS.map(token => ({ token, label: t(`editor.field.${token.slice(2, -2)}`) }))}
                                        hint={t('certificates.mergeFieldsHint')} />
                                </div>
                            )}

                            {/* TAB: Layout */}
                            {formTab === 'layout' && (
                                <div>
                                    <Form.Group className="mb-4">
                                        <Form.Label className="fw-semibold">{t('certificates.orientation')}</Form.Label>
                                        <div className="d-flex gap-3">
                                            <Form.Check
                                                type="radio"
                                                id="orientLandscape"
                                                name="orientation"
                                                label={t('certificates.landscape')}
                                                checked={templateForm.orientation === 'LANDSCAPE'}
                                                onChange={() => setTemplateForm({ ...templateForm, orientation: 'LANDSCAPE' })}
                                            />
                                            <Form.Check
                                                type="radio"
                                                id="orientPortrait"
                                                name="orientation"
                                                label={t('certificates.portrait')}
                                                checked={templateForm.orientation === 'PORTRAIT'}
                                                onChange={() => setTemplateForm({ ...templateForm, orientation: 'PORTRAIT' })}
                                            />
                                        </div>
                                    </Form.Group>
                                    <Form.Group className="mb-4">
                                        <Form.Label htmlFor="certificate-list-paper-size" className="fw-semibold">{t('certificates.paperSize')}</Form.Label>
                                        <Form.Select id="certificate-list-paper-size" value={templateForm.paperSize} onChange={e => setTemplateForm({ ...templateForm, paperSize: e.target.value })} style={{ maxWidth: 200 }}>
                                            <option value="A4">A4</option>
                                            <option value="A3">A3</option>
                                            <option value="LETTER">{t('certificatePreview.letter')}</option>
                                        </Form.Select>
                                    </Form.Group>
                                </div>
                            )}

                            {/* TAB: Signatories */}
                            {formTab === 'signatories' && (
                                <div>
                                    <Form.Label className="fw-semibold mb-3">{t('certificates.signatoryRoles')}</Form.Label>
                                    <p className="text-muted small mb-3">{t('certificates.signatoryRolesHint')}</p>
                                    {SIGNATORY_ROLES.map(role => (
                                        <Form.Check
                                            key={role}
                                            type="checkbox"
                                            id={`sig-${role}`}
                                            label={t(`common.${role.toLowerCase()}`)}
                                            checked={getSignatoryRoles().includes(role)}
                                            onChange={() => toggleSignatoryRole(role)}
                                            className="mb-2"
                                        />
                                    ))}
                                </div>
                            )}
                        </Col>

                        {/* Right: Live Preview */}
                        <Col md={5}>
                            <div className="border rounded p-3 h-100" style={{ backgroundColor: 'var(--bs-tertiary-bg)', minHeight: 300 }}>
                                <div className="d-flex align-items-center gap-2 mb-3">
                                    <Eye size={16} className="text-muted" />
                                    <span className="fw-semibold text-muted small">{t('certificates.preview')}</span>
                                </div>
                                <div
                                    className="ag-paper rounded p-3 shadow-sm"
                                    style={{
                                        aspectRatio: templateForm.orientation === 'LANDSCAPE' ? '297/210' : '210/297',
                                        maxHeight: 400,
                                        overflow: 'auto',
                                        fontSize: 'var(--ag-font-size-xs)',
                                        lineHeight: 1.5
                                    }}
                                >
                                    <div className="text-center mb-2">
                                        <strong style={{ fontSize: '1rem' }}>{templateForm.name || t('certificates.certificateTitle')}</strong>
                                    </div>
                                    <hr style={{ margin: '0.5rem 0' }} />
                                    {getPreviewHtml()
                                        ? <SafeHtmlPreview paper title={t('certificates.certificateTitle')} html={getPreviewHtml()} minHeight={120} />
                                        : <span className="text-muted">{t('certificates.certificateBodyWillAppearHere')}</span>}
                                    {getSignatoryRoles().length > 0 && (
                                        <div className="mt-3 pt-2 border-top d-flex justify-content-around">
                                            {getSignatoryRoles().map(role => (
                                                <div key={role} className="text-center">
                                                    <div className="border-bottom mb-1" style={{ width: 80, margin: '0 auto' }}>&nbsp;</div>
                                                    <small className="text-muted">{t(`common.${role.toLowerCase()}`)}</small>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="mt-2 d-flex justify-content-between">
                                    <small className="text-muted">{translateOrientation(templateForm.orientation, t)} / {templateForm.paperSize}</small>
                                    <StatusChip domain="active" value={!!templateForm.active}>
                                        {templateForm.active ? t('common.active') : t('common.inactive')}
                                    </StatusChip>
                                </div>
                            </div>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="outline-secondary" onClick={() => setShowTemplateForm(false)}>{t('common.cancel')}</Button>
                    <Button variant="primary" onClick={handleSaveTemplate} disabled={!templateForm.name}>
                        {editingTemplate ? t('common.save') : t('common.create')}
                    </Button>
                </Modal.Footer>
            </FormModal>

            {/* ===== ISSUE FORM MODAL ===== */}
            <FormModal show={showIssueForm} onHide={() => setShowIssueForm(false)} aria-labelledby="certificate-issue-form-title">
                <Modal.Header closeButton>
                    <Modal.Title id="certificate-issue-form-title">{t('certificates.issueCertificate')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="certificate-list-template-id">{t('common.template')}</Form.Label>
                        <Form.Select id="certificate-list-template-id" value={issueForm.templateId} onChange={e => setIssueForm({ ...issueForm, templateId: e.target.value })}>
                            <option value="">{t('certificates.selectTemplate')}</option>
                            {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </Form.Select>
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="certificate-recipient">{t('common.member')}</Form.Label>
                        <Form.Select id="certificate-recipient" value={issueForm.memberId} onChange={e => setIssueForm({ ...issueForm, memberId: e.target.value })}>
                            <option value="">{t('common.selectAMember')}</option>
                            {members.map(m => <option key={m.user.id} value={m.user.id}>{`${m.user.lastName || ''} ${m.user.firstName || ''}`.trim()}</option>)}
                        </Form.Select>
                    </Form.Group>
                    <hr />
                    <p className="text-muted small">{t('certificates.batchIssueHint')}</p>
                    <Row>
                        <Col>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="certificate-list-activity-id">{t('common.activity')}</Form.Label>
                                <Form.Select id="certificate-list-activity-id" value={issueForm.activityId} onChange={e => setIssueForm({ ...issueForm, activityId: e.target.value })}>
                                    <option value="">{t('common.select')}</option>
                                    {activities.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                                </Form.Select>
                            </Form.Group>
                            {eligibility && (
                                <div className="small mb-2" role="status" data-testid="certificate-eligibility">
                                    {eligibility.length > 0 && eligibility[0].sessions === 0
                                        ? t('certificates.eligibilityNoSessions')
                                        : t('certificates.eligibilitySummary', { min: minimum, eligible: eligibility.filter(e => e.eligible).length, total: eligibility.length })}
                                    {eligibility.some(e => !e.eligible) && eligibility[0].sessions > 0 && (
                                        <div className="text-muted">{t('certificates.eligibilityExcluded', {
                                            names: eligibility.filter(e => !e.eligible).map(e => `${e.firstName || ''} ${e.lastName || ''} (${e.percent ?? 0}%)`.trim()).join(', ') })}</div>
                                    )}
                                </div>
                            )}
                            {issueForm.activityId && issueForm.templateId && (
                                <Button variant="outline-primary" size="sm" onClick={() => handleBatchActivity(issueForm.activityId, issueForm.templateId)}>
                                    {t('certificates.batchIssueForActivity')}
                                </Button>
                            )}
                        </Col>
                        <Col>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="certificate-list-event-id">{t('certificates.event')}</Form.Label>
                                <Form.Select id="certificate-list-event-id" value={issueForm.eventId} onChange={e => setIssueForm({ ...issueForm, eventId: e.target.value })}>
                                    <option value="">{t('common.select')}</option>
                                    {events.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                                </Form.Select>
                            </Form.Group>
                            {issueForm.eventId && issueForm.templateId && (
                                <Button variant="outline-primary" size="sm" onClick={() => handleBatchEvent(issueForm.eventId, issueForm.templateId)}>
                                    {t('certificates.batchIssueForEvent')}
                                </Button>
                            )}
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="outline-secondary" onClick={() => setShowIssueForm(false)}>{t('common.cancel')}</Button>
                    <Button variant="primary" onClick={handleIssue} disabled={!issueForm.templateId || !issueForm.memberId}>{t('certificates.issue')}</Button>
                </Modal.Footer>
            </FormModal>

            {selectedCertificate && (
                <CertificateDetail certificate={selectedCertificate} recipient={recipientName(selectedCertificate.userId)}
                    onClose={() => setSelectedCertificate(null)} onDownload={handleDownloadPdf}
                    onChanged={() => { setSelectedCertificate(null); fetchData(); }} />
            )}
        </div>
    );
};

export default CertificateList;
