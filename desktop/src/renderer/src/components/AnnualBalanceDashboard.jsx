import React, { useState, useEffect } from 'react';
import { Card, Button, Spinner, Row, Col, Modal, Form } from 'react-bootstrap';
import Table from './common/Table';
import { Plus, Trash2, Download, CheckCircle, FileText, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { translateBalanceStatus } from '../utils/enumTranslations';
import { confirmAction, notify } from '../feedback';
import { formatMoney } from '../utils/format';

import StatusChip from './StatusChip';
import { saveBlob } from '../utils/download';
import { LoadErrorState } from './ListStates';
import FormModal from './FormModal';
const SIGNER_LABELS = { president: 'common.president', secretary: 'common.secretary', treasurer: 'common.treasurer' };

const AnnualBalanceDashboard = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    const [balances, setBalances] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [selectedBalance, setSelectedBalance] = useState(null);
    const [lines, setLines] = useState([]);
    const [showComputeForm, setShowComputeForm] = useState(false);
    const [computeYear, setComputeYear] = useState(new Date().getFullYear());
    const [missingSigners, setMissingSigners] = useState([]);

    useEffect(() => {
        if (associationId) fetchBalances();
    }, [associationId]);

    const fetchBalances = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const data = await associago.balances.getAll(associationId);
            setBalances(data || []);
        } catch (e) { console.error(e); setFailed(true); }
        finally { setLoading(false); }
    };

    const selectBalance = async (b) => {
        setSelectedBalance(b);
        try {
            const [linesData, missing] = await Promise.all([
                associago.balances.getLines(b.id),
                associago.balances.checkSigners(b.id)
            ]);
            setLines(linesData || []);
            setMissingSigners(missing || []);
        } catch (e) { console.error(e); notify.error(t('list.loadError')); }
    };

    const handleCompute = async () => {
        try {
            const result = await associago.balances.compute(associationId, computeYear);
            setShowComputeForm(false);
            fetchBalances();
            selectBalance(result);
        } catch (e) { notify.error(e.message); }
    };

    const handleApprove = async () => {
        try {
            await associago.balances.approve(selectedBalance.id, shell.currentUser?.id);
            const updated = await associago.balances.getById(selectedBalance.id);
            setSelectedBalance(updated);
            fetchBalances();
        } catch (e) { notify.error(e.message); }
    };

    const handleDownloadPdf = async () => {
        try {
            saveBlob(await associago.balances.downloadPdf(selectedBalance.id), `bilancio_${selectedBalance.year}.pdf`);
        } catch (e) { notify.error(e.message); }
    };

    const handleDelete = async (balance) => {
        const id = balance.id;
        // DESIGN_BRIEF §8.5: an approved balance is legal data, so the year must be typed to delete it.
        const approved = balance.status === 'APPROVED';
        if (!(await confirmAction({ title: t('confirm.balance.title', { name: balance.title }), message: t(approved ? 'confirm.approvedBalanceConsequence' : 'confirm.cannotUndo'), confirmLabel: t('confirm.balance.action'), danger: true, requireTyped: approved ? String(balance.year) : undefined }))) return;
        try {
            await associago.balances.delete(id);
            if (selectedBalance?.id === id) { setSelectedBalance(null); setLines([]); }
            fetchBalances();
        } catch (e) { notify.error(e.message); }
    };

    const incomeLines = lines.filter(l => l.section === 'INCOME');
    const expenseLines = lines.filter(l => l.section === 'EXPENSE');

    if (selectedBalance) {
        return (
            <div className="fade-in">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                        <Button variant="link" className="p-0 mb-1" onClick={() => { setSelectedBalance(null); setLines([]); }}>
                            &larr; {t('balance.backToBalances')}
                        </Button>
                        <h2 className="fw-bold mb-1">{selectedBalance.title || t('balance.titleWithYear', { year: selectedBalance.year })}</h2>
                        <StatusChip domain="balance" value={selectedBalance.status}>{translateBalanceStatus(selectedBalance.status, t)}</StatusChip>
                        {selectedBalance.checksum && <small className="text-muted">SHA-256: {selectedBalance.checksum?.substring(0, 16)}...</small>}
                    </div>
                    <div className="d-flex gap-2">
                        <Button variant="outline-primary" size="sm" onClick={handleDownloadPdf}>
                            <Download size={16} className="me-1" />{t('common.downloadPdf')}
                        </Button>
                        {selectedBalance.status !== 'APPROVED' && (
                            <Button variant="success" size="sm" onClick={handleApprove} disabled={missingSigners.length > 0}>
                                <CheckCircle size={16} className="me-1" />{t('common.approve')}
                            </Button>
                        )}
                    </div>
                </div>

                {missingSigners.length > 0 && (
                    <div className="alert alert-warning d-flex align-items-center mb-4">
                        <AlertTriangle size={18} className="me-2" />
                        {t('balance.missingSigners')}: {missingSigners.map(role => t(SIGNER_LABELS[String(role).toLowerCase()] || role)).join(', ')}
                    </div>
                )}

                <Row className="mb-4">
                    <Col md={4}>
                        <Card className="border-0 shadow-sm text-center p-3">
                            <div className="text-muted small">{t('common.totalIncome')}</div>
                            <div className="fw-bold text-success fs-4">{formatMoney(selectedBalance.totalIncome, i18n.language)}</div>
                        </Card>
                    </Col>
                    <Col md={4}>
                        <Card className="border-0 shadow-sm text-center p-3">
                            <div className="text-muted small">{t('common.totalExpenses')}</div>
                            <div className="fw-bold text-danger fs-4">{formatMoney(selectedBalance.totalExpenses, i18n.language)}</div>
                        </Card>
                    </Col>
                    <Col md={4}>
                        <Card className={`border-0 shadow-sm text-center p-3`}>
                            <div className="text-muted small">{t('balance.netResult')}</div>
                            <div className={`fw-bold fs-4 ${(selectedBalance.netResult || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                                {formatMoney(selectedBalance.netResult, i18n.language)}
                            </div>
                        </Card>
                    </Col>
                </Row>

                <Row>
                    <Col md={6}>
                        <Card className="border-0 shadow-sm mb-4">
                            <Card.Header className="bg-success bg-opacity-10 border-0">
                                <h3 className="h5 mb-0 text-success">{t('common.income')}</h3>
                            </Card.Header>
                            <Card.Body className="p-0">
                                <Table hover className="mb-0">
                                    <tbody>
                                        {incomeLines.map(line => (
                                            <tr key={line.id} className={line.subtotal ? 'fw-bold bg-light' : ''}>
                                                <td className="ps-4">{line.label}</td>
                                                <td className="text-end pe-4">{formatMoney(line.amount, i18n.language)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col md={6}>
                        <Card className="border-0 shadow-sm mb-4">
                            <Card.Header className="bg-danger bg-opacity-10 border-0">
                                <h3 className="h5 mb-0 text-danger">{t('common.expenses')}</h3>
                            </Card.Header>
                            <Card.Body className="p-0">
                                <Table hover className="mb-0">
                                    <tbody>
                                        {expenseLines.map(line => (
                                            <tr key={line.id} className={line.subtotal ? 'fw-bold bg-light' : ''}>
                                                <td className="ps-4">{line.label}</td>
                                                <td className="text-end pe-4">{formatMoney(line.amount, i18n.language)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <p className="text-muted mb-0">{t('balance.annualFinancialStatements')}</p>
                </div>
                <Button variant="primary" onClick={() => setShowComputeForm(true)}>
                    <Plus size={18} className="me-2" />{t('balance.computeBalance')}
                </Button>
            </div>

            <Card className="border-0 shadow-sm">
                <Card.Body className="p-0">
                    {loading ? (
                        <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>
                    ) : failed ? (
                        <LoadErrorState onRetry={fetchBalances} />
                    ) : (
                        <Table hover responsive className="mb-0 align-middle">
                            <thead className="bg-light">
                                <tr>
                                    <th className="border-0 ps-4">{t('common.year')}</th>
                                    <th className="border-0">{t('common.title')}</th>
                                    <th className="border-0">{t('common.status')}</th>
                                    <th className="border-0 text-end">{t('balance.netResult')}</th>
                                    <th className="border-0 text-end pe-4">{t('common.actions')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {balances.map(b => (
                                    <tr key={b.id} style={{ cursor: 'pointer' }} onClick={() => selectBalance(b)}>
                                        <td className="ps-4">
                                            <div className="d-flex align-items-center">
                                                <div className="rounded bg-info bg-opacity-10 text-info d-flex align-items-center justify-content-center me-3" style={{ width: 40, height: 40 }}>
                                                    <FileText size={20} />
                                                </div>
                                                <span className="fw-bold">{b.year}</span>
                                            </div>
                                        </td>
                                        <td>{b.title}</td>
                                        <td><StatusChip domain="balance" value={b.status}>{translateBalanceStatus(b.status, t)}</StatusChip></td>
                                        <td className={`text-end ${(b.netResult || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                                            {formatMoney(b.netResult, i18n.language)}
                                        </td>
                                        <td className="text-end pe-4" onClick={e => e.stopPropagation()}>
                                            <Button aria-label={t('common.delete')} title={t('common.delete')} variant="light" size="sm" className="ag-icon-btn text-danger" onClick={() => handleDelete(b)}>
                                                <Trash2 aria-hidden="true" size={16} />
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                                {balances.length === 0 && (
                                    <tr><td colSpan="5" className="text-center py-5 text-muted">{t('balance.noBalancesComputedYet')}</td></tr>
                                )}
                            </tbody>
                        </Table>
                    )}
                </Card.Body>
            </Card>

            <FormModal show={showComputeForm} onHide={() => setShowComputeForm(false)} aria-labelledby="annual-balance-form-title">
                <Modal.Header closeButton>
                    <Modal.Title id="annual-balance-form-title">{t('balance.computeAnnualBalance')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form.Group>
                        <Form.Label htmlFor="annual-balance-dashboard-field">{t('common.year')}</Form.Label>
                        <Form.Control id="annual-balance-dashboard-field" type="number" value={computeYear} onChange={e => setComputeYear(parseInt(e.target.value))} />
                    </Form.Group>
                    <p className="text-muted mt-3 small">{t('balance.computeHint')}</p>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="outline-secondary" onClick={() => setShowComputeForm(false)}>{t('common.cancel')}</Button>
                    <Button variant="primary" onClick={handleCompute}>{t('balance.compute')}</Button>
                </Modal.Footer>
            </FormModal>
        </div>
    );
};

export default AnnualBalanceDashboard;
