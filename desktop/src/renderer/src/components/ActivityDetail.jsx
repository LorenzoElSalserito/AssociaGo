import React, { useState, useEffect } from 'react';
import { Card, Button, Badge, Nav, Spinner, Dropdown } from 'react-bootstrap';
import Table from './common/Table';
import { ArrowLeft, Plus, Trash2, Edit, Euro, Users, Clock, User, Download, Award, Upload, Ticket, FileSpreadsheet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import CsvImporter from './CsvImporter';
import { CouponBadge } from './CouponField';
import { translateActivityCategory, translateCompensationType, translateCostCategory, translateCertificateType } from '../utils/enumTranslations';
import { confirmAction, notify } from '../feedback';
import { saveBlob } from '../utils/download';
import { formatMoney } from '../utils/format';

import StatusChip from './StatusChip';
import { LoadErrorState } from './ListStates';
const ActivityDetail = ({ activityId, shell, onBack }) => {
    const { t, i18n } = useTranslation();
    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [activeTab, setActiveTab] = useState('participants');

    // Sub-resources data
    const [participants, setParticipants] = useState([]);
    const [costs, setCosts] = useState([]);
    const [instructors, setInstructors] = useState([]);
    const [schedules, setSchedules] = useState([]);
    const [certificateTemplates, setCertificateTemplates] = useState([]);

    useEffect(() => {
        loadData();
    }, [activityId]);

    const loadData = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const [d, p, c, i, s, templates] = await Promise.all([
                associago.activities.getDetails(activityId),
                associago.activities.getParticipants(activityId),
                associago.activities.getCosts(activityId),
                associago.activities.getInstructors(activityId),
                associago.activities.getSchedules(activityId),
                associago.certificates.getTemplates(shell?.currentAssociationId)
            ]);
            setDetails(d);
            setParticipants(p);
            setCosts(c);
            setInstructors(i);
            setSchedules(s);
            setCertificateTemplates(templates || []);
        } catch (error) {
            console.error("Error loading activity details:", error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    const handleBatchCertificates = async (templateId) => {
        try {
            await associago.certificates.batchActivity(activityId, templateId, shell.currentAssociationId);
            notify.success(t('common.certificatesIssuedSuccessfully'));
        } catch (error) {
            notify.error(error.message);
        }
    };

    const handleDeleteSubResource = async (type, id, name) => {
        const entity = { participant: 'activityParticipant', motion: 'assemblyMotion', document: 'assemblyDocument', cost: 'activityCost', instructor: 'activityInstructor', schedule: 'activitySchedule' }[type];
        if (!(await confirmAction({ title: t(`confirm.${entity}.title`, { name }), message: t('confirm.cannotUndo'), confirmLabel: t(`confirm.${entity}.action`), danger: true }))) return;
        try {
            if (type === 'cost') await associago.activities.deleteCost(id);
            if (type === 'instructor') await associago.activities.deleteInstructor(id);
            if (type === 'schedule') await associago.activities.deleteSchedule(id);
            if (type === 'participant') await associago.activities.removeParticipant(id);
            loadData();
        } catch (error) {
            notify.error(t('common.errorDeletingItem'));
        }
    };

    const handleDownloadReport = async () => {
        try {
            saveBlob(await associago.reports.downloadActivityReport(activityId), `activity_report_${activityId}.pdf`);
        } catch (error) {
            notify.error(t('common.errorDownloadingReport'));
        }
    };

    const handleDownloadSpreadsheet = async () => {
        try {
            saveBlob(await associago.reports.downloadActivitySpreadsheet(activityId), `activity_${activityId}.xlsx`);
        } catch (error) {
            notify.error(t('common.errorDownloadingReport'));
        }
    };

    if (loading) return <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>;
    if (failed) return <LoadErrorState onRetry={loadData} />;
    if (!details) return <div className="text-center p-5 text-muted">{t('activities.activityNotFound')}</div>;

    const { activity } = details;

    return (
        <div className="fade-in">
            <div className="ag-detail-heading">
                <Button aria-label={t('common.back')} title={t('common.back')} variant="link" className="ag-icon-btn p-0 text-dark" onClick={onBack}>
                    <ArrowLeft aria-hidden="true" size={24} />
                </Button>
                <div className="ag-detail-title">
                    <h2 className="fw-bold text-dark mb-0">{activity.name}</h2>
                    <div className="text-muted small">
                        <Badge bg="info" className="me-2">{translateActivityCategory(activity.category, t)}</Badge>
                        {new Date(activity.startDate).toLocaleDateString(i18n.language)} - {activity.endDate ? new Date(activity.endDate).toLocaleDateString(i18n.language) : t('activities.ongoing')}
                    </div>
                </div>
                <div className="ag-detail-actions">
                    <Button variant="outline-secondary" onClick={() => shell.navigate('coupons', { activityId: activity.id, name: activity.name })}>
                        <Ticket size={18} className="me-2" aria-hidden="true" /> {t('couponList.applicableLink')}
                    </Button>
                    <Button variant="outline-secondary" onClick={handleDownloadReport}>
                        <Download size={18} className="me-2" aria-hidden="true" /> {t('activities.report')}
                    </Button>
                    <Button variant="outline-secondary" onClick={handleDownloadSpreadsheet}>
                        <FileSpreadsheet size={18} className="me-2" aria-hidden="true" /> {t('activities.reportSpreadsheet')}
                    </Button>
                    <Button variant="outline-primary" onClick={() => shell.openModal('activity-form', { associationId: activity.associationId, activityId: activity.id, onSuccess: loadData })}>
                        <Edit size={18} className="me-2" /> {t('common.edit')}
                    </Button>
                </div>
            </div>

            <div className="row g-4 mb-4">
                <div className="col-md-3">
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <p className="text-muted small fw-semibold mb-2">{t('common.participants')}</p>
                            <p className="ag-kpi-value fw-bold mb-0">{details.activeParticipants} <span className="text-muted fs-6">/ {activity.maxParticipants || '∞'}</span></p>
                        </Card.Body>
                    </Card>
                </div>
                <div className="col-md-3">
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <p className="text-muted small fw-semibold mb-2">{t('common.revenue')}</p>
                            <p className="ag-kpi-value fw-bold text-success mb-0">{formatMoney(details.totalRevenue, i18n.language)}</p>
                        </Card.Body>
                    </Card>
                </div>
                <div className="col-md-3">
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <p className="text-muted small fw-semibold mb-2">{t('activities.costs')}</p>
                            <p className="ag-kpi-value fw-bold text-danger mb-0">{formatMoney(details.totalCosts, i18n.language)}</p>
                        </Card.Body>
                    </Card>
                </div>
                <div className="col-md-3">
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <p className="text-muted small fw-semibold mb-2">{t('activities.netProfit')}</p>
                            <p className={`ag-kpi-value fw-bold mb-0 ${details.netProfit >= 0 ? 'text-primary' : 'text-danger'}`}>
                                {formatMoney(details.netProfit, i18n.language)}
                            </p>
                        </Card.Body>
                    </Card>
                </div>
            </div>

            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white border-bottom-0 pt-0 px-0">
                    <Nav variant="tabs" className="px-3 pt-3" activeKey={activeTab} onSelect={k => setActiveTab(k)}>
                        <Nav.Item><Nav.Link eventKey="participants" className="d-flex align-items-center gap-2"><Users size={18}/> {t('common.participants')}</Nav.Link></Nav.Item>
                        <Nav.Item><Nav.Link eventKey="schedules" className="d-flex align-items-center gap-2"><Clock size={18}/> {t('activities.schedule')}</Nav.Link></Nav.Item>
                        <Nav.Item><Nav.Link eventKey="instructors" className="d-flex align-items-center gap-2"><User size={18}/> {t('activities.instructors')}</Nav.Link></Nav.Item>
                        <Nav.Item><Nav.Link eventKey="costs" className="d-flex align-items-center gap-2"><Euro size={18}/> {t('activities.costs')}</Nav.Link></Nav.Item>
                        <Nav.Item><Nav.Link eventKey="certificates" className="d-flex align-items-center gap-2"><Award size={18}/> {t('common.certificates')}</Nav.Link></Nav.Item>
                        <Nav.Item><Nav.Link eventKey="import" className="d-flex align-items-center gap-2"><Upload size={18}/> {t('common.csvImport')}</Nav.Link></Nav.Item>
                    </Nav>
                </Card.Header>
                <Card.Body className="p-0">
                    {activeTab === 'participants' && (
                        <div>
                            <div className="p-3 text-end border-bottom">
                                <Button size="sm" onClick={() => shell.openModal('activity-participant-form', { activityId, onSuccess: loadData })}>
                                    <Plus size={16} className="me-1"/> {t('common.addParticipant')}
                                </Button>
                            </div>
                            <Table hover responsive className="mb-0 align-middle">
                                <thead className="bg-light"><tr><th className="ps-4">{t('common.name')}</th><th>{t('common.payment')}</th><th>{t('common.status')}</th><th className="text-end pe-4">{t('common.actions')}</th></tr></thead>
                                <tbody>
                                    {participants.map(p => (
                                        <tr key={p.id}>
                                            <td className="ps-4">
                                                {p.user ? `${p.user.firstName} ${p.user.lastName}` : `#${p.id}`}
                                            </td>
                                            <td>
                                                <Badge bg={(p.paid ?? p.isPaid) ? 'success' : 'warning'} text={(p.paid ?? p.isPaid) ? 'white' : 'dark'}>
                                                    {(p.paid ?? p.isPaid) ? t('activities.paid') : t('activities.pending')}
                                                </Badge>
                                                {p.amountPaid > 0
                                                    ? <span className="ms-2 small text-muted">{formatMoney(p.amountPaid, i18n.language)}</span>
                                                    : p.amountDue != null && <span className="ms-2 small text-muted">{formatMoney(p.amountDue, i18n.language)}</span>}
                                                <CouponBadge code={p.couponCode} discount={p.discountAmount} />
                                            </td>
                                            <td><StatusChip domain="active" value={(p.active ?? p.isActive) !== false}>{(p.active ?? p.isActive) !== false ? t('common.active') : t('common.inactive')}</StatusChip></td>
                                            <td className="text-end pe-4">
                                                <Button aria-label={t('common.delete')} title={t('common.delete')} variant="link" className="ag-icon-btn text-danger p-0" onClick={() => handleDeleteSubResource('participant', p.id, p.user ? `${p.user.firstName} ${p.user.lastName}` : `#${p.id}`)}><Trash2 aria-hidden="true" size={16}/></Button>
                                            </td>
                                        </tr>
                                    ))}
                                    {participants.length === 0 && <tr><td colSpan="4" className="text-center py-4 text-muted">{t('common.noParticipants')}</td></tr>}
                                </tbody>
                            </Table>
                        </div>
                    )}

                    {activeTab === 'schedules' && (
                        <div>
                            <div className="p-3 text-end border-bottom">
                                <Button size="sm" onClick={() => shell.openModal('activity-schedule-form', { activityId, onSuccess: loadData })}>
                                    <Plus size={16} className="me-1"/> {t('activities.addSchedule')}
                                </Button>
                            </div>
                            <Table hover responsive className="mb-0 align-middle">
                                <thead className="bg-light"><tr><th className="ps-4">{t('activities.day')}</th><th>{t('activities.time')}</th><th>{t('common.location')}</th><th className="text-end pe-4">{t('common.actions')}</th></tr></thead>
                                <tbody>
                                    {schedules.map(s => (
                                        <tr key={s.id}>
                                            <td className="ps-4">{t(`activities.weekday.${s.dayOfWeek}`)}</td>
                                            <td>{s.startTime} - {s.endTime}</td>
                                            <td>{s.location || '-'}</td>
                                            <td className="text-end pe-4">
                                                <Button aria-label={t('common.edit')} title={t('common.edit')} variant="link" className="ag-icon-btn text-muted p-0 me-2" onClick={() => shell.openModal('activity-schedule-form', { activityId, schedule: s, onSuccess: loadData })}><Edit aria-hidden="true" size={16}/></Button>
                                                <Button aria-label={t('common.delete')} title={t('common.delete')} variant="link" className="ag-icon-btn text-danger p-0" onClick={() => handleDeleteSubResource('schedule', s.id, `${t(`activities.weekday.${s.dayOfWeek}`)} ${s.startTime}–${s.endTime}`)}><Trash2 aria-hidden="true" size={16}/></Button>
                                            </td>
                                        </tr>
                                    ))}
                                    {schedules.length === 0 && <tr><td colSpan="4" className="text-center py-4 text-muted">{t('activities.noSchedules')}</td></tr>}
                                </tbody>
                            </Table>
                        </div>
                    )}

                    {activeTab === 'instructors' && (
                        <div>
                            <div className="p-3 text-end border-bottom">
                                <Button size="sm" onClick={() => shell.openModal('activity-instructor-form', { activityId, onSuccess: loadData })}>
                                    <Plus size={16} className="me-1"/> {t('activities.addInstructor')}
                                </Button>
                            </div>
                            <Table hover responsive className="mb-0 align-middle">
                                <thead className="bg-light"><tr><th className="ps-4">{t('common.name')}</th><th>{t('common.role')}</th><th>{t('activities.compensation')}</th><th className="text-end pe-4">{t('common.actions')}</th></tr></thead>
                                <tbody>
                                    {instructors.map(i => (
                                        <tr key={i.id}>
                                            <td className="ps-4">{i.firstName} {i.lastName}</td>
                                            <td>{i.specialization}</td>
                                            <td>{formatMoney(i.compensation, i18n.language)} ({translateCompensationType(i.compensationType, t)})</td>
                                            <td className="text-end pe-4">
                                                <Button aria-label={t('common.edit')} title={t('common.edit')} variant="link" className="ag-icon-btn text-muted p-0 me-2" onClick={() => shell.openModal('activity-instructor-form', { activityId, instructor: i, onSuccess: loadData })}><Edit aria-hidden="true" size={16}/></Button>
                                                <Button aria-label={t('common.delete')} title={t('common.delete')} variant="link" className="ag-icon-btn text-danger p-0" onClick={() => handleDeleteSubResource('instructor', i.id, `${i.firstName} ${i.lastName}`)}><Trash2 aria-hidden="true" size={16}/></Button>
                                            </td>
                                        </tr>
                                    ))}
                                    {instructors.length === 0 && <tr><td colSpan="4" className="text-center py-4 text-muted">{t('activities.noInstructors')}</td></tr>}
                                </tbody>
                            </Table>
                        </div>
                    )}

                    {activeTab === 'costs' && (
                        <div>
                            <div className="p-3 text-end border-bottom">
                                <Button size="sm" onClick={() => shell.openModal('activity-cost-form', { activityId, onSuccess: loadData })}>
                                    <Plus size={16} className="me-1"/> {t('activities.addCost')}
                                </Button>
                            </div>
                            <Table hover responsive className="mb-0 align-middle">
                                <thead className="bg-light"><tr><th className="ps-4">{t('common.description')}</th><th>{t('common.category')}</th><th>{t('common.amount')}</th><th className="text-end pe-4">{t('common.actions')}</th></tr></thead>
                                <tbody>
                                    {costs.map(c => (
                                        <tr key={c.id}>
                                            <td className="ps-4">{c.description} <small className="text-muted d-block">{new Date(c.date).toLocaleDateString(i18n.language)}</small></td>
                                            <td><Badge bg="light" text="dark" className="border">{translateCostCategory(c.category, t)}</Badge></td>
                                            <td className="text-danger">{formatMoney(-c.amount, i18n.language)}</td>
                                            <td className="text-end pe-4">
                                                <Button aria-label={t('common.edit')} title={t('common.edit')} variant="link" className="ag-icon-btn text-muted p-0 me-2" onClick={() => shell.openModal('activity-cost-form', { activityId, cost: c, onSuccess: loadData })}><Edit aria-hidden="true" size={16}/></Button>
                                                <Button aria-label={t('common.delete')} title={t('common.delete')} variant="link" className="ag-icon-btn text-danger p-0" onClick={() => handleDeleteSubResource('cost', c.id, c.description)}><Trash2 aria-hidden="true" size={16}/></Button>
                                            </td>
                                        </tr>
                                    ))}
                                    {costs.length === 0 && <tr><td colSpan="4" className="text-center py-4 text-muted">{t('activities.noCosts')}</td></tr>}
                                </tbody>
                            </Table>
                        </div>
                    )}

                    {activeTab === 'certificates' && (
                        <div className="p-3">
                            <Card className="border-0 bg-light">
                                <Card.Body>
                                    <h2 className="h6 mb-3">{t('activities.batchCertificateIssuance')}</h2>
                                    <Table responsive hover size="sm" className="mb-0">
                                        <thead><tr><th>{t('common.template')}</th><th>{t('common.type')}</th><th className="text-end">{t('common.actions')}</th></tr></thead>
                                        <tbody>
                                            {certificateTemplates.map((template) => (
                                                <tr key={template.id}>
                                                    <td>{template.name}</td>
                                                    <td>{translateCertificateType(template.type, t)}</td>
                                                    <td className="text-end">
                                                        <Button size="sm" onClick={() => handleBatchCertificates(template.id)}>
                                                            <Award size={14} className="me-2" />{t('common.issueBatch')}
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                            {certificateTemplates.length === 0 && <tr><td colSpan="3" className="text-center py-4 text-muted">{t('common.noCertificateTemplatesAvailable')}</td></tr>}
                                        </tbody>
                                    </Table>
                                </Card.Body>
                            </Card>
                        </div>
                    )}

                    {activeTab === 'import' && (
                        <div className="p-3">
                            <CsvImporter
                                title={t('activities.activityParticipantsCsvImport')}
                                onPreview={(file) => associago.csvImport.previewActivityParticipants(file, shell.currentAssociationId, activityId)}
                                onConfirm={(importId) => associago.csvImport.confirmImport(importId)}
                            />
                        </div>
                    )}
                </Card.Body>
            </Card>
        </div>
    );
};

export default ActivityDetail;
