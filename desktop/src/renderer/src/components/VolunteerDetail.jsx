import React, { useState, useEffect } from 'react';
import { Card, Button, Badge, Nav, Spinner } from 'react-bootstrap';
import Table from './common/Table';
import { ArrowLeft, Plus, Edit, Trash2, Clock, Euro, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { notify } from '../feedback';
import { formatMoney } from '../utils/format';

import StatusChip from './StatusChip';
import { LoadErrorState } from './ListStates';
const VolunteerDetail = ({ volunteerId, shell, onBack }) => {
    const { t, i18n } = useTranslation();
    const [volunteer, setVolunteer] = useState(null);
    const [shifts, setShifts] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [activeTab, setActiveTab] = useState('shifts');

    useEffect(() => {
        loadData();
    }, [volunteerId]);

    const loadData = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const [v, s, e] = await Promise.all([
                associago.volunteers.getById(volunteerId),
                associago.volunteers.getShiftsByVolunteer(volunteerId),
                associago.volunteers.getExpensesByVolunteer(volunteerId)
            ]);
            // The volunteer is a person of the registry (ADR-015): show their name.
            const person = v?.userId ? await associago.members.getById(v.userId).catch(() => null) : null;
            setVolunteer({ ...v, personName: person ? `${person.firstName} ${person.lastName}` : null });
            setShifts(s);
            setExpenses(e);
        } catch (error) {
            console.error("Error loading volunteer details:", error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    const handleExpenseStatusChange = async (expenseId, newStatus) => {
        try {
            await associago.volunteers.updateExpenseStatus(expenseId, newStatus);
            loadData();
        } catch (error) {
            console.error("Error updating expense status:", error);
            notify.error(t('volunteers.errorUpdatingStatus'));
        }
    };

    if (loading) return <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>;
    if (failed) return <LoadErrorState onRetry={loadData} />;
    if (!volunteer) return <div className="text-center p-5 text-muted">{t('volunteers.volunteerNotFound')}</div>;

    return (
        <div className="fade-in">
            <div className="ag-detail-heading">
                <Button aria-label={t('common.back')} title={t('common.back')} variant="link" className="ag-icon-btn p-0 text-dark" onClick={onBack}>
                    <ArrowLeft aria-hidden="true" size={24} />
                </Button>
                <div className="ag-detail-title">
                    <h2 className="fw-bold text-dark mb-0">{volunteer.personName || `${t('volunteers.volunteer')} #${volunteer.id}`}</h2>
                    <div className="text-muted small">
                        {t('volunteers.volunteer')} #{volunteer.id}
                    </div>
                </div>
                <div className="ag-detail-actions">
                    <Button variant="outline-primary" onClick={() => shell.openModal('volunteer-form', { associationId: volunteer.associationId, volunteerId: volunteer.id, onSuccess: loadData })}>
                        <Edit size={18} className="me-2" /> {t('common.edit')}
                    </Button>
                </div>
            </div>

            <div className="row g-4 mb-4">
                <div className="col-md-4">
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <p className="text-muted small fw-semibold mb-2">{t('common.status')}</p>
                            <StatusChip domain="volunteer" value={volunteer.status}>{t(volunteer.status === 'INACTIVE' ? 'common.inactive' : 'common.active')}</StatusChip>
                        </Card.Body>
                    </Card>
                </div>
                <div className="col-md-4">
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <p className="text-muted small fw-semibold mb-2">{t('volunteers.skills')}</p>
                            <p className="mb-0">{volunteer.skills || '-'}</p>
                        </Card.Body>
                    </Card>
                </div>
                <div className="col-md-4">
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <p className="text-muted small fw-semibold mb-2">{t('volunteers.availability')}</p>
                            <p className="mb-0">{volunteer.availability || '-'}</p>
                        </Card.Body>
                    </Card>
                </div>
            </div>

            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white border-bottom-0 pt-0 px-0">
                    <Nav variant="tabs" className="px-3 pt-3" activeKey={activeTab} onSelect={k => setActiveTab(k)}>
                        <Nav.Item><Nav.Link eventKey="shifts" className="d-flex align-items-center gap-2"><Clock size={18}/> {t('volunteers.shifts')}</Nav.Link></Nav.Item>
                        <Nav.Item><Nav.Link eventKey="expenses" className="d-flex align-items-center gap-2"><Euro size={18}/> {t('common.expenses')}</Nav.Link></Nav.Item>
                    </Nav>
                </Card.Header>
                <Card.Body className="p-0">
                    {activeTab === 'shifts' && (
                        <div>
                            <div className="p-3 text-end border-bottom">
                                <Button size="sm" onClick={() => shell.openModal('volunteer-shift-form', { volunteerId, onSuccess: loadData })}>
                                    <Plus size={16} className="me-1"/> {t('volunteers.addShift')}
                                </Button>
                            </div>
                            <Table hover responsive className="mb-0 align-middle">
                                <thead className="bg-light">
                                    <tr>
                                        <th className="ps-4">{t('common.startTime')}</th>
                                        <th>{t('common.endTime')}</th>
                                        <th>{t('common.role')}</th>
                                        <th>{t('volunteers.hours')}</th>
                                        <th>{t('common.status')}</th>
                                        <th className="text-end pe-4">{t('common.actions')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shifts.map(s => (
                                        <tr key={s.id}>
                                            <td className="ps-4">{new Date(s.startTime).toLocaleString(i18n.language)}</td>
                                            <td>{new Date(s.endTime).toLocaleString(i18n.language)}</td>
                                            <td>{s.role}</td>
                                            <td>{s.hoursWorked}</td>
                                            <td><Badge bg="light" text="dark" className="border">{t(`statusCode.${s.status}`, { defaultValue: s.status })}</Badge></td>
                                            <td className="text-end pe-4">
                                                <Button aria-label={t('common.edit')} title={t('common.edit')} variant="link" className="ag-icon-btn text-muted p-0 me-2" onClick={() => shell.openModal('volunteer-shift-form', { volunteerId, shift: s, onSuccess: loadData })}><Edit aria-hidden="true" size={16}/></Button>
                                            </td>
                                        </tr>
                                    ))}
                                    {shifts.length === 0 && <tr><td colSpan="6" className="text-center py-4 text-muted">{t('volunteers.noShifts')}</td></tr>}
                                </tbody>
                            </Table>
                        </div>
                    )}

                    {activeTab === 'expenses' && (
                        <div>
                            <div className="p-3 text-end border-bottom">
                                <Button size="sm" onClick={() => shell.openModal('volunteer-expense-form', { volunteerId, onSuccess: loadData })}>
                                    <Plus size={16} className="me-1"/> {t('volunteers.addExpense')}
                                </Button>
                            </div>
                            <Table hover responsive className="mb-0 align-middle">
                                <thead className="bg-light">
                                    <tr>
                                        <th className="ps-4">{t('common.date')}</th>
                                        <th>{t('common.description')}</th>
                                        <th>{t('common.amount')}</th>
                                        <th>{t('common.status')}</th>
                                        <th className="text-end pe-4">{t('common.actions')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {expenses.map(e => (
                                        <tr key={e.id}>
                                            <td className="ps-4">{new Date(e.expenseDate).toLocaleDateString(i18n.language)}</td>
                                            <td>{e.description}</td>
                                            <td className="fw-bold">{formatMoney(e.amount, i18n.language)}</td>
                                            <td>
                                                <Badge bg={
                                                    e.status === 'PAID' ? 'success' :
                                                    e.status === 'APPROVED' ? 'info' :
                                                    e.status === 'REJECTED' ? 'danger' : 'warning'
                                                }>
                                                    {t(`statusCode.${e.status}`, { defaultValue: e.status })}
                                                </Badge>
                                            </td>
                                            <td className="text-end pe-4">
                                                {e.status === 'PENDING' && (
                                                    <>
                                                        <Button variant="link" size="sm" className="text-success p-0 me-2" onClick={() => handleExpenseStatusChange(e.id, 'APPROVED')}>
                                                            {t('common.approve')}
                                                        </Button>
                                                        <Button variant="link" size="sm" className="text-danger p-0 me-2" onClick={() => handleExpenseStatusChange(e.id, 'REJECTED')}>
                                                            {t('volunteers.reject')}
                                                        </Button>
                                                    </>
                                                )}
                                                {e.status === 'APPROVED' && (
                                                    <Button variant="link" size="sm" className="text-success p-0 me-2" onClick={() => handleExpenseStatusChange(e.id, 'PAID')}>
                                                        {t('volunteers.markPaid')}
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {expenses.length === 0 && <tr><td colSpan="5" className="text-center py-4 text-muted">{t('volunteers.noExpenses')}</td></tr>}
                                </tbody>
                            </Table>
                        </div>
                    )}
                </Card.Body>
            </Card>
        </div>
    );
};

export default VolunteerDetail;
