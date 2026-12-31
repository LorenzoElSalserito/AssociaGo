import React, { useState, useEffect } from 'react';
import { Card, Button, Form, InputGroup, Badge, Spinner, Row, Col, ProgressBar, Modal } from 'react-bootstrap';
import Table from './common/Table';
import { Search, Plus, Trash2, Edit, CheckCircle, RefreshCw, BarChart3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { translateBudgetStatus, translateBudgetSection } from '../utils/enumTranslations';
import { confirmAction, notify } from '../feedback';
import { formatMoney } from '../utils/format';

import StatusChip from './StatusChip';
import { LoadErrorState } from './ListStates';
import FormModal from './FormModal';
const BudgetDashboard = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    const [budgets, setBudgets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [selectedBudget, setSelectedBudget] = useState(null);
    const [lines, setLines] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [showLineForm, setShowLineForm] = useState(false);
    const [editingLine, setEditingLine] = useState(null);
    const [form, setForm] = useState({ title: '', year: new Date().getFullYear(), notes: '' });
    const [lineForm, setLineForm] = useState({ category: '', section: 'INCOME', budgetedAmount: 0 });

    useEffect(() => {
        if (associationId) fetchBudgets();
    }, [associationId]);

    const fetchBudgets = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const data = await associago.budgets.getAll(associationId);
            setBudgets(data || []);
        } catch (e) { console.error(e); setFailed(true); }
        finally { setLoading(false); }
    };

    const fetchLines = async (budgetId) => {
        try {
            const data = await associago.budgets.getLines(budgetId);
            setLines(data || []);
        } catch (e) { console.error(e); notify.error(t('list.loadError')); }
    };

    const selectBudget = (b) => {
        setSelectedBudget(b);
        fetchLines(b.id);
    };

    const handleCreate = async () => {
        try {
            await associago.budgets.create({ ...form, associationId });
            setShowForm(false);
            setForm({ title: '', year: new Date().getFullYear(), notes: '' });
            fetchBudgets();
        } catch (e) { notify.error(e.message); }
    };

    const handleDelete = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.budget.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.budget.action'), danger: true }))) return;
        try {
            await associago.budgets.delete(id);
            if (selectedBudget?.id === id) { setSelectedBudget(null); setLines([]); }
            fetchBudgets();
        } catch (e) { notify.error(e.message); }
    };

    const handleApprove = async (id) => {
        try {
            await associago.budgets.approve(id, shell.currentUser?.id);
            fetchBudgets();
            if (selectedBudget?.id === id) {
                const updated = await associago.budgets.getById(id);
                setSelectedBudget(updated);
            }
        } catch (e) { notify.error(e.message); }
    };

    const handleSyncActuals = async (id) => {
        try {
            await associago.budgets.syncActuals(id);
            fetchLines(id);
        } catch (e) { notify.error(e.message); }
    };

    const handleAddLine = async () => {
        try {
            if (editingLine) {
                await associago.budgets.updateLine(editingLine.id, lineForm);
            } else {
                await associago.budgets.addLine(selectedBudget.id, lineForm);
            }
            setShowLineForm(false);
            setEditingLine(null);
            setLineForm({ category: '', section: 'INCOME', budgetedAmount: 0 });
            fetchLines(selectedBudget.id);
        } catch (e) { notify.error(e.message); }
    };

    const handleDeleteLine = async (lineId, name) => {
        if (!(await confirmAction({ title: t('confirm.budgetLine.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.budgetLine.action'), danger: true }))) return;
        try {
            await associago.budgets.deleteLine(lineId);
            fetchLines(selectedBudget.id);
        } catch (e) { notify.error(e.message); }
    };

    const totalBudgetedIncome = lines.filter(l => l.section === 'INCOME').reduce((s, l) => s + (l.budgetedAmount || 0), 0);
    const totalBudgetedExpense = lines.filter(l => l.section === 'EXPENSE').reduce((s, l) => s + (l.budgetedAmount || 0), 0);
    const totalActualIncome = lines.filter(l => l.section === 'INCOME').reduce((s, l) => s + (l.actualAmount || 0), 0);
    const totalActualExpense = lines.filter(l => l.section === 'EXPENSE').reduce((s, l) => s + (l.actualAmount || 0), 0);

    if (selectedBudget) {
        return (
            <div className="fade-in">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                        <Button variant="link" className="p-0 mb-1" onClick={() => { setSelectedBudget(null); setLines([]); }}>
                            &larr; {t('budget.backToBudgets')}
                        </Button>
                        <h2 className="fw-bold mb-1">{selectedBudget.title}</h2>
                        <StatusChip domain="budget" value={selectedBudget.status}>{translateBudgetStatus(selectedBudget.status, t)}</StatusChip>
                    </div>
                    <div className="d-flex gap-2">
                        <Button variant="outline-primary" size="sm" onClick={() => handleSyncActuals(selectedBudget.id)}>
                            <RefreshCw size={16} className="me-1" />{t('budget.syncActuals')}
                        </Button>
                        {selectedBudget.status !== 'APPROVED' && (
                            <Button variant="success" size="sm" onClick={() => handleApprove(selectedBudget.id)}>
                                <CheckCircle size={16} className="me-1" />{t('common.approve')}
                            </Button>
                        )}
                        <Button variant="primary" size="sm" onClick={() => { setEditingLine(null); setLineForm({ category: '', section: 'INCOME', budgetedAmount: 0 }); setShowLineForm(true); }}>
                            <Plus size={16} className="me-1" />{t('budget.addLine')}
                        </Button>
                    </div>
                </div>

                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 shadow-sm text-center p-3">
                            <div className="text-muted small">{t('budget.budgetedIncome')}</div>
                            <div className="fw-bold text-success fs-5">{formatMoney(totalBudgetedIncome, i18n.language)}</div>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 shadow-sm text-center p-3">
                            <div className="text-muted small">{t('budget.actualIncome')}</div>
                            <div className="fw-bold text-primary fs-5">{formatMoney(totalActualIncome, i18n.language)}</div>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 shadow-sm text-center p-3">
                            <div className="text-muted small">{t('budget.budgetedExpenses')}</div>
                            <div className="fw-bold text-danger fs-5">{formatMoney(totalBudgetedExpense, i18n.language)}</div>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 shadow-sm text-center p-3">
                            <div className="text-muted small">{t('budget.actualExpenses')}</div>
                            <div className="fw-bold text-warning fs-5">{formatMoney(totalActualExpense, i18n.language)}</div>
                        </Card>
                    </Col>
                </Row>

                <Card className="border-0 shadow-sm">
                    <Card.Body className="p-0">
                        <Table hover responsive className="mb-0 align-middle">
                            <thead className="bg-light">
                                <tr>
                                    <th className="border-0 ps-4">{t('common.category')}</th>
                                    <th className="border-0">{t('budget.section')}</th>
                                    <th className="border-0 text-end">{t('budget.budgeted')}</th>
                                    <th className="border-0 text-end">{t('budget.actual')}</th>
                                    <th className="border-0 text-end">{t('budget.variance')}</th>
                                    <th className="border-0">{t('budget.progress')}</th>
                                    <th className="border-0 text-end pe-4">{t('common.actions')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lines.map(line => {
                                    const variance = (line.actualAmount || 0) - (line.budgetedAmount || 0);
                                    const pct = line.budgetedAmount > 0 ? Math.min(((line.actualAmount || 0) / line.budgetedAmount) * 100, 150) : 0;
                                    return (
                                        <tr key={line.id}>
                                            <td className="ps-4 fw-bold">{line.category}</td>
                                            <td><Badge bg={line.section === 'INCOME' ? 'success' : 'danger'} className="fw-normal">{translateBudgetSection(line.section, t)}</Badge></td>
                                            <td className="text-end">{formatMoney(line.budgetedAmount, i18n.language)}</td>
                                            <td className="text-end">{formatMoney(line.actualAmount, i18n.language)}</td>
                                            <td className={`text-end ${variance >= 0 ? 'text-success' : 'text-danger'}`}>
                                                {formatMoney(variance, i18n.language, { signed: true })}
                                            </td>
                                            <td style={{ minWidth: 120 }}>
                                                <ProgressBar now={pct} variant={pct > 100 ? 'danger' : pct > 80 ? 'warning' : 'primary'} style={{ height: 8 }} />
                                            </td>
                                            <td className="text-end pe-4">
                                                <Button aria-label={t('common.edit')} title={t('common.edit')} variant="light" size="sm" className="ag-icon-btn me-1" onClick={() => { setEditingLine(line); setLineForm({ category: line.category, section: line.section, budgetedAmount: line.budgetedAmount }); setShowLineForm(true); }}>
                                                    <Edit aria-hidden="true" size={14} />
                                                </Button>
                                                <Button aria-label={t('common.delete')} title={t('common.delete')} variant="light" size="sm" className="ag-icon-btn text-danger" onClick={() => handleDeleteLine(line.id, line.category)}>
                                                    <Trash2 aria-hidden="true" size={14} />
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {lines.length === 0 && (
                                    <tr><td colSpan="7" className="text-center py-5 text-muted">{t('budget.noBudgetLinesYet')}</td></tr>
                                )}
                            </tbody>
                        </Table>
                    </Card.Body>
                </Card>

                <FormModal show={showLineForm} onHide={() => setShowLineForm(false)} aria-labelledby="budget-line-form-title">
                    <Modal.Header closeButton>
                        <Modal.Title id="budget-line-form-title">{editingLine ? t('budget.editLine') : t('budget.addBudgetLine')}</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="budget-dashboard-category">{t('common.category')}</Form.Label>
                            <Form.Control id="budget-dashboard-category" value={lineForm.category} onChange={e => setLineForm({ ...lineForm, category: e.target.value })} />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="budget-dashboard-section">{t('budget.section')}</Form.Label>
                            <Form.Select id="budget-dashboard-section" value={lineForm.section} onChange={e => setLineForm({ ...lineForm, section: e.target.value })}>
                                <option value="INCOME">{t('common.income')}</option>
                                <option value="EXPENSE">{t('budget.expense')}</option>
                            </Form.Select>
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="budget-dashboard-budgeted-amount">{t('budget.budgetedAmount')}</Form.Label>
                            <Form.Control id="budget-dashboard-budgeted-amount" type="number" step="0.01" value={lineForm.budgetedAmount} onChange={e => setLineForm({ ...lineForm, budgetedAmount: parseFloat(e.target.value) || 0 })} />
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="outline-secondary" onClick={() => setShowLineForm(false)}>{t('common.cancel')}</Button>
                        <Button variant="primary" onClick={handleAddLine}>{editingLine ? t('common.save') : t('common.add')}</Button>
                    </Modal.Footer>
                </FormModal>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <p className="text-muted mb-0">{t('budget.budgetPlanningAndTracking')}</p>
                </div>
                <Button variant="primary" onClick={() => setShowForm(true)}>
                    <Plus size={18} className="me-2" />{t('budget.newBudget')}
                </Button>
            </div>

            <Card className="border-0 shadow-sm">
                <Card.Body className="p-0">
                    {loading ? (
                        <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>
                    ) : failed ? (
                        <LoadErrorState onRetry={fetchBudgets} />
                    ) : (
                        <Table hover responsive className="mb-0 align-middle">
                            <thead className="bg-light">
                                <tr>
                                    <th className="border-0 ps-4">{t('common.title')}</th>
                                    <th className="border-0">{t('common.year')}</th>
                                    <th className="border-0">{t('common.status')}</th>
                                    <th className="border-0 text-end pe-4">{t('common.actions')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {budgets.map(b => (
                                    <tr key={b.id} style={{ cursor: 'pointer' }} onClick={() => selectBudget(b)}>
                                        <td className="ps-4">
                                            <div className="d-flex align-items-center">
                                                <div className="rounded bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center me-3" style={{ width: 40, height: 40 }}>
                                                    <BarChart3 size={20} />
                                                </div>
                                                <div className="fw-bold">{b.title}</div>
                                            </div>
                                        </td>
                                        <td>{b.year}</td>
                                        <td><StatusChip domain="budget" value={b.status}>{translateBudgetStatus(b.status, t)}</StatusChip></td>
                                        <td className="text-end pe-4" onClick={e => e.stopPropagation()}>
                                            <Button aria-label={t('common.delete')} title={t('common.delete')} variant="light" size="sm" className="ag-icon-btn text-danger" onClick={() => handleDelete(b.id, b.title)}>
                                                <Trash2 aria-hidden="true" size={16} />
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                                {budgets.length === 0 && (
                                    <tr><td colSpan="4" className="text-center py-5 text-muted">{t('budget.noBudgetsFound')}</td></tr>
                                )}
                            </tbody>
                        </Table>
                    )}
                </Card.Body>
            </Card>

            <FormModal show={showForm} onHide={() => setShowForm(false)} aria-labelledby="budget-form-title">
                <Modal.Header closeButton>
                    <Modal.Title id="budget-form-title">{t('budget.newBudget')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="budget-dashboard-title">{t('common.title')}</Form.Label>
                        <Form.Control id="budget-dashboard-title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="budget-dashboard-year">{t('common.year')}</Form.Label>
                        <Form.Control id="budget-dashboard-year" type="number" value={form.year} onChange={e => setForm({ ...form, year: parseInt(e.target.value) })} />
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="budget-dashboard-notes">{t('common.notes')}</Form.Label>
                        <Form.Control id="budget-dashboard-notes" as="textarea" rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="outline-secondary" onClick={() => setShowForm(false)}>{t('common.cancel')}</Button>
                    <Button variant="primary" onClick={handleCreate}>{t('common.create')}</Button>
                </Modal.Footer>
            </FormModal>
        </div>
    );
};

export default BudgetDashboard;
