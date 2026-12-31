import React, { useState, useEffect } from 'react';
import { Card, Button, Badge, Nav, Spinner } from 'react-bootstrap';
import Table from './common/Table';
import { ArrowLeft, Plus, Edit, Trash2, RefreshCw, History } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { confirmAction, notify } from '../feedback';

import StatusChip from './StatusChip';
import { LoadErrorState } from './ListStates';
// The same labels as the condition options of the inventory form.
const CONDITION_KEYS = { NEW: 'inventory.new', GOOD: 'inventory.good', FAIR: 'inventory.fair', POOR: 'inventory.poor', BROKEN: 'inventory.broken' };

const InventoryDetail = ({ itemId, shell, onBack }) => {
    const { t, i18n } = useTranslation();
    const [item, setItem] = useState(null);
    const [loans, setLoans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [activeTab, setActiveTab] = useState('loans');

    useEffect(() => {
        loadData();
    }, [itemId]);

    const loadData = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const [i, l] = await Promise.all([
                associago.inventory.getById(itemId),
                associago.inventory.getLoansByItem(itemId)
            ]);
            setItem(i);
            setLoans(l);
        } catch (error) {
            console.error("Error loading inventory details:", error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    const handleReturnLoan = async (loanId) => {
        if (!(await confirmAction({ title: t('confirm.loanReturn.title', { name: item?.name }), confirmLabel: t('confirm.loanReturn.action') }))) return;
        try {
            await associago.inventory.returnLoan(loanId);
            loadData();
        } catch (error) {
            notify.error(t('inventory.errorReturningItem'));
        }
    };

    if (loading) return <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>;
    if (failed) return <LoadErrorState onRetry={loadData} />;
    if (!item) return <div className="text-center p-5 text-muted">{t('inventory.itemNotFound')}</div>;

    return (
        <div className="fade-in">
            <div className="ag-detail-heading">
                <Button aria-label={t('common.back')} title={t('common.back')} variant="link" className="ag-icon-btn p-0 text-dark" onClick={onBack}>
                    <ArrowLeft aria-hidden="true" size={24} />
                </Button>
                <div className="ag-detail-title">
                    <h2 className="fw-bold text-dark mb-0">{item.name}</h2>
                    <div className="text-muted small">
                        <Badge bg="secondary" className="me-2">{item.category}</Badge>
                        {item.location}
                    </div>
                </div>
                <div className="ag-detail-actions">
                    <Button variant="outline-primary" onClick={() => shell.openModal('inventory-form', { associationId: item.associationId, itemId: item.id, onSuccess: loadData })}>
                        <Edit size={18} className="me-2" /> {t('common.edit')}
                    </Button>
                </div>
            </div>

            <div className="row g-4 mb-4">
                <div className="col-md-3">
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <p className="text-muted small fw-semibold mb-2">{t('inventory.quantity')}</p>
                            <p className="ag-kpi-value fw-bold mb-0">{item.quantity}</p>
                        </Card.Body>
                    </Card>
                </div>
                <div className="col-md-3">
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <p className="text-muted small fw-semibold mb-2">{t('inventory.condition')}</p>
                            <p className="ag-kpi-value fw-bold mb-0 text-primary">{CONDITION_KEYS[item.condition] ? t(CONDITION_KEYS[item.condition]) : item.condition}</p>
                        </Card.Body>
                    </Card>
                </div>
                <div className="col-md-3">
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <p className="text-muted small fw-semibold mb-2">{t('common.status')}</p>
                            <StatusChip domain="item" value={item.status}>{t(`statusCode.${item.status}`, { defaultValue: item.status })}</StatusChip>
                        </Card.Body>
                    </Card>
                </div>
            </div>

            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white border-bottom-0 pt-0 px-0">
                    <Nav variant="tabs" className="px-3 pt-3" activeKey={activeTab} onSelect={k => setActiveTab(k)}>
                        <Nav.Item><Nav.Link eventKey="loans" className="d-flex align-items-center gap-2"><History size={18}/> {t('inventory.loansHistory')}</Nav.Link></Nav.Item>
                    </Nav>
                </Card.Header>
                <Card.Body className="p-0">
                    {activeTab === 'loans' && (
                        <div>
                            <div className="p-3 text-end border-bottom">
                                <Button size="sm" onClick={() => shell.openModal('inventory-loan-form', { itemId, onSuccess: loadData })}>
                                    <Plus size={16} className="me-1"/> {t('inventory.registerLoan')}
                                </Button>
                            </div>
                            <Table hover responsive className="mb-0 align-middle">
                                <thead className="bg-light">
                                    <tr>
                                        <th className="ps-4">{t('inventory.memberId')}</th>
                                        <th>{t('inventory.loanDate')}</th>
                                        <th>{t('inventory.returnDate')}</th>
                                        <th>{t('common.status')}</th>
                                        <th className="text-end pe-4">{t('common.actions')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loans.map(l => (
                                        <tr key={l.id}>
                                            <td className="ps-4">#{l.userAssociationId}</td>
                                            <td>{new Date(l.loanDate).toLocaleDateString(i18n.language)}</td>
                                            <td>{l.actualReturnDate ? new Date(l.actualReturnDate).toLocaleDateString(i18n.language) : (l.expectedReturnDate ? new Date(l.expectedReturnDate).toLocaleDateString(i18n.language) + ' ' + t('inventoryLoan.expectedSuffix') : '-')}</td>
                                            <td>
                                                <StatusChip domain="loan" value={l.status}>{t(`statusCode.${l.status}`, { defaultValue: l.status })}</StatusChip>
                                            </td>
                                            <td className="text-end pe-4">
                                                {l.status === 'ACTIVE' && (
                                                    <Button variant="outline-success" size="sm" onClick={() => handleReturnLoan(l.id)}>
                                                        <RefreshCw size={14} className="me-1"/> {t('inventory.return')}
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {loans.length === 0 && <tr><td colSpan="5" className="text-center py-4 text-muted">{t('inventory.noLoansHistory')}</td></tr>}
                                </tbody>
                            </Table>
                        </div>
                    )}
                </Card.Body>
            </Card>
        </div>
    );
};

export default InventoryDetail;
