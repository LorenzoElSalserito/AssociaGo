import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Spinner, Badge, Form, Modal, Nav } from 'react-bootstrap';
import Table from './common/Table';
import { useTranslation } from 'react-i18next';
import { FileText, FileSpreadsheet, Download, TrendingUp, TrendingDown, Euro, Mail, Filter, Edit, Trash2, X, Plus, Home, BookOpen, BarChart2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { associago } from '../api';
import { confirmAction, notify } from '../feedback';
import { saveBlob } from '../utils/download';
import { formatMoney } from '../utils/format';

import DateField from './DateField';
import DateRangeShortcuts from './DateRangeShortcuts';
import RefCode from './RefCode';
import PageToolbar from './PageToolbar';
import DataTable from './DataTable';
import { LoadErrorState } from './ListStates';
import { localDay } from '../utils/localDate';
import FormModal from './FormModal';
const FiscalDashboard = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    const [activeTab, setActiveTab] = useState('transactions');
    const [transactions, setTransactions] = useState([]);
    const [journalEntries, setJournalEntries] = useState([]);
    const [yoyData, setYoyData] = useState(null);
    const [paymentMethods, setPaymentMethods] = useState([]);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    // Comparison State
    const [comparisonData, setComparisonData] = useState(null);
    const [year1, setYear1] = useState(new Date().getFullYear() - 1);
    const [year2, setYear2] = useState(new Date().getFullYear());

    // Filters
    const [filters, setFilters] = useState({
        type: '',
        startDate: '',
        endDate: ''
    });
    const [showFilters, setShowFilters] = useState(false);

    // Edit/Create Modal
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);

    useEffect(() => {
        loadData();
    }, [associationId, activeTab]);

    useEffect(() => {
        if (activeTab === 'comparison') {
            loadComparisonData();
        }
    }, [activeTab, year1, year2]);

    const loadData = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const promises = [
                associago.finance.getYoyComparison(new Date().getFullYear()),
                associago.paymentMethods.getActive(associationId),
                associago.memberships.getByAssociation(associationId)
            ];

            if (activeTab === 'transactions') {
                promises.push(associago.finance.getAllTransactions(filters));
            } else if (activeTab === 'journal') {
                promises.push(associago.finance.getJournalEntries(filters));
            }

            const results = await Promise.all(promises);
            setYoyData(results[0]);
            setPaymentMethods(results[1] || []);
            setMembers(results[2] || []);

            if (activeTab === 'transactions') {
                setTransactions(results[3]);
            } else if (activeTab === 'journal') {
                setJournalEntries(results[3]);
            }
        } catch (error) {
            console.error("Error loading fiscal data:", error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    const loadComparisonData = async () => {
        try {
            const data = await associago.finance.getCustomComparison(year1, year2);
            setComparisonData(data);
        } catch (error) {
            console.error("Error loading comparison data:", error);
            notify.error(t('list.loadError'));
        }
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const applyFilters = () => {
        loadData();
    };

    const clearFilters = () => {
        setFilters({ type: '', startDate: '', endDate: '' });
        setTimeout(() => loadData(), 0);
    };

    const handleDelete = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.transaction.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.transaction.action'), danger: true }))) return;
        try {
            await associago.finance.deleteTransaction(id);
            loadData();
        } catch (error) {
            notify.error(t('finance.errorDeletingTransaction'));
        }
    };

    const handleEditClick = (tx) => {
        setEditingTransaction({ ...tx });
        setShowEditModal(true);
    };

    const handleCreateRentClick = () => {
        setEditingTransaction({
            date: localDay(),
            description: t('finance.rentPayment') + ' - ' + new Date().toLocaleString(i18n.language, { month: 'long' }),
            amount: 0,
            type: 'EXPENSE',
            category: t('finance.rent'),
            associationId: associationId,
            paymentMethod: ''
        });
        setShowEditModal(true);
    };

    const handleCreateTransactionClick = () => {
        setEditingTransaction({
            date: localDay(),
            description: '',
            amount: 0,
            type: 'INCOME',
            category: '',
            associationId: associationId,
            paymentMethod: '',
            isRenewal: false,
            quotaPeriod: 'ANNUAL',
            renewalYear: new Date().getFullYear()
        });
        setShowEditModal(true);
    };

    const handleEditSave = async () => {
        try {
            if (editingTransaction.id) {
                await associago.finance.updateTransaction(editingTransaction.id, editingTransaction);
            } else {
                await associago.finance.createTransaction(editingTransaction);
            }
            setShowEditModal(false);
            loadData();
        } catch (error) {
            notify.error(t('finance.errorSavingTransaction'));
        }
    };

    const handleDownloadReport = async () => {
        try {
            const year = new Date().getFullYear();
            saveBlob(await associago.reports.downloadFinancialReport(year), `financial_report_${year}.pdf`);
        } catch (error) {
            console.error("Error downloading report:", error);
            notify.error(t('common.errorDownloadingReport'));
        }
    };

    const handleDownloadSpreadsheet = async () => {
        try {
            const year = new Date().getFullYear();
            saveBlob(await associago.reports.downloadFinanceSpreadsheet(year), `movements_${year}.xlsx`);
        } catch (error) {
            notify.error(t('common.errorDownloadingReport'));
        }
    };

    const handleDownloadComparisonReport = async () => {
        try {
            saveBlob(await associago.reports.downloadComparisonReport(year1, year2), `comparison_${year1}_${year2}.pdf`);
        } catch (error) {
            console.error("Error downloading comparison report:", error);
            notify.error(t('common.errorDownloadingReport'));
        }
    };

    const handleDownloadReceipt = async (transactionId) => {
        try {
            saveBlob(await associago.reports.downloadTransactionReceipt(transactionId), `receipt_${transactionId}.pdf`);
        } catch (error) {
            console.error("Error downloading receipt:", error);
            notify.error(t('finance.errorDownloadingReceipt'));
        }
    };

    const handleSendMail = (tx) => {
        const subject = encodeURIComponent(t('receiptMail.subject', { reference: tx.referenceId || '' }).trim());
        const body = encodeURIComponent(t('receiptMail.body', { amount: tx.amount, date: new Date(tx.date).toLocaleDateString(i18n.language) }));
        window.location.href = `mailto:?subject=${subject}&body=${body}`;
    };

    // Movements newest first; the amount sorts by its signed value, so income and expenses separate.
    const transactionColumns = [
        { id: 'reference', header: t('reference.column'), accessorFn: tx => String(tx.id), enableSorting: false, meta: { className: 'ps-3' },
            cell: ({ row: { original: tx } }) => <RefCode type="transaction" data={tx} /> },
        { id: 'date', header: t('common.date'), accessorFn: tx => tx.date || '',
            cell: ({ getValue }) => getValue() ? <span className="text-muted ag-tabular">{new Date(getValue()).toLocaleDateString(i18n.language)}</span> : '' },
        { id: 'description', header: t('common.description'), accessorFn: tx => tx.description || '',
            cell: ({ row: { original: tx } }) => <button type="button" className="ag-cell-link" onClick={() => handleEditClick(tx)}>{tx.description || tx.category}</button> },
        { id: 'category', header: t('common.category'), accessorFn: tx => tx.category || '',
            cell: ({ getValue }) => <Badge bg="light" text="dark" className="border fw-normal">{getValue()}</Badge> },
        { id: 'amount', header: t('common.amount'), accessorFn: tx => Number(tx.type === 'INCOME' ? tx.amount : -tx.amount) || 0, sortingFn: 'basic',
            meta: { align: 'end', className: 'pe-3' },
            cell: ({ row: { original: tx }, getValue }) => (
                <span className={`fw-bold ${tx.type === 'INCOME' ? 'text-success' : 'text-danger'}`}>
                    {formatMoney(getValue(), i18n.language, { signed: true })}
                    {tx.commissionAmount > 0 && <span className="d-block small text-muted fw-normal">{t('finance.comm')}: {formatMoney(tx.commissionAmount, i18n.language)}</span>}
                </span>
            ) },
        { id: 'actions', header: t('common.actions'), enableSorting: false, meta: { align: 'end', className: 'pe-3' },
            cell: ({ row: { original: tx } }) => (
                <div className="d-flex justify-content-end gap-2">
                    <Button aria-label={t('common.edit')} variant="link" size="sm" className="ag-icon-btn text-muted p-0" onClick={() => handleEditClick(tx)} title={t('common.edit')}>
                        <Edit aria-hidden="true" size={16} />
                    </Button>
                    <Button aria-label={t('common.delete')} variant="link" size="sm" className="ag-icon-btn text-danger p-0" onClick={() => handleDelete(tx.id, tx.description || tx.category)} title={t('common.delete')}>
                        <Trash2 aria-hidden="true" size={16} />
                    </Button>
                    <Button aria-label={t('finance.downloadReceipt')} variant="link" size="sm" className="ag-icon-btn text-muted p-0" onClick={() => handleDownloadReceipt(tx.id)} title={t('finance.downloadReceipt')}>
                        <Download aria-hidden="true" size={16} />
                    </Button>
                    <Button aria-label={t('finance.sendEmail')} variant="link" size="sm" className="ag-icon-btn text-muted p-0" onClick={() => handleSendMail(tx)} title={t('finance.sendEmail')}>
                        <Mail aria-hidden="true" size={16} />
                    </Button>
                </div>
            ) },
    ];

    if (loading && !transactions.length && !journalEntries.length && activeTab !== 'comparison') return (
        <div className="d-flex justify-content-center align-items-center py-5">
            <Spinner animation="border" variant="primary" />
        </div>
    );

    if (failed) return <LoadErrorState onRetry={loadData} />;

    const chartData = yoyData ? [
        {
            name: t('common.income'),
            current: yoyData.incomeCurrent,
            previous: yoyData.incomePrevious
        },
        {
            name: t('common.expenses'),
            current: yoyData.expenseCurrent,
            previous: yoyData.expensePrevious
        }
    ] : [];

    const comparisonChartData = comparisonData ? [
        {
            name: t('common.income'),
            year1: comparisonData.incomeYear1,
            year2: comparisonData.incomeYear2
        },
        {
            name: t('common.expenses'),
            year1: comparisonData.expenseYear1,
            year2: comparisonData.expenseYear2
        }
    ] : [];

    const totalIncome = yoyData?.incomeCurrent || 0;
    const totalExpenses = yoyData?.expenseCurrent || 0;
    const netBalance = totalIncome - totalExpenses;

    return (
        <div className="fade-in">
            <div className="ag-page-heading">
                <p className="text-muted mb-0">{t('finance.taxReportsAndFiscalDocuments')}</p>
                <PageToolbar actions={[
                    { id: 'transaction', primary: true, icon: Plus, label: t('finance.newTransaction'), onClick: handleCreateTransactionClick },
                    { id: 'report', icon: Download, label: t('finance.exportPdfReport'), onClick: handleDownloadReport },
                    { id: 'rent', icon: Home, label: t('finance.recordRent'), onClick: handleCreateRentClick },
                ]} />
            </div>

            {/* KPI Cards */}
            <Row className="g-4 mb-4">
                <Col md={4}>
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <div className="d-flex justify-content-between align-items-start mb-2">
                                <div>
                                    <p className="text-muted small fw-semibold mb-1">{t('common.totalIncome')}</p>
                                    <p className="ag-kpi-value fw-bold text-success mb-0">{formatMoney(totalIncome, i18n.language)}</p>
                                </div>
                                <div className="bg-success bg-opacity-10 text-success rounded-circle p-2">
                                    <TrendingUp size={20} />
                                </div>
                            </div>
                            <small className="text-muted">{t('finance.currentFiscalYear')}</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <div className="d-flex justify-content-between align-items-start mb-2">
                                <div>
                                    <p className="text-muted small fw-semibold mb-1">{t('common.totalExpenses')}</p>
                                    <p className="ag-kpi-value fw-bold text-danger mb-0">{formatMoney(totalExpenses, i18n.language)}</p>
                                </div>
                                <div className="bg-danger bg-opacity-10 text-danger rounded-circle p-2">
                                    <TrendingDown size={20} />
                                </div>
                            </div>
                            <small className="text-muted">{t('finance.currentFiscalYear')}</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body>
                            <div className="d-flex justify-content-between align-items-start mb-2">
                                <div>
                                    <p className="text-muted small fw-semibold mb-1">{t('finance.netBalance')}</p>
                                    <p className={`ag-kpi-value fw-bold mb-0 ${netBalance >= 0 ? 'text-primary' : 'text-danger'}`}>
                                        {formatMoney(netBalance, i18n.language)}
                                    </p>
                                </div>
                                <div className="bg-primary bg-opacity-10 text-primary rounded-circle p-2">
                                    <Euro size={20} />
                                </div>
                            </div>
                            <small className="text-muted">{t('finance.currentFiscalYear')}</small>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <Row className="g-4 mb-4">
                {/* Chart */}
                <Col xl={8}>
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Header className="bg-white border-bottom-0 pt-4 pb-0">
                            <h2 className="h5 fw-bold mb-0">{t('finance.yearOverYearComparison')}</h2>
                        </Card.Header>
                        <Card.Body style={{ height: '300px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                    <YAxis axisLine={false} tickLine={false} />
                                    <Tooltip cursor={{ fill: 'transparent' }} />
                                    <Legend />
                                    <Bar dataKey="current" name={new Date().getFullYear().toString()} fill="var(--primary-color)" radius={[4, 4, 0, 0]} barSize={40} />
                                    <Bar dataKey="previous" name={(new Date().getFullYear() - 1).toString()} fill="var(--chart-secondary)" radius={[4, 4, 0, 0]} barSize={40} />
                                </BarChart>
                            </ResponsiveContainer>
                        </Card.Body>
                    </Card>
                </Col>

                {/* Quick Reports */}
                <Col xl={4}>
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Header className="bg-white border-bottom-0 pt-4 pb-0">
                            <h2 className="h5 fw-bold mb-0">{t('finance.fiscalDashboard')}</h2>
                        </Card.Header>
                        <Card.Body>
                            <div className="ag-card-grid">
                                <div className="p-3 border rounded d-flex align-items-center justify-content-between hover-shadow transition">
                                    <div className="d-flex align-items-center">
                                        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded me-3">
                                            <FileText size={20} />
                                        </div>
                                        <div>
                                            <div className="fw-bold">{t('finance.annualReport')}</div>
                                            <div className="small text-muted">{t('finance.annualReportHint')}</div>
                                        </div>
                                    </div>
                                    <Button variant="link" size="sm" onClick={handleDownloadReport} aria-label={t('finance.annualReport')}>
                                        <Download size={18} aria-hidden="true" />
                                    </Button>
                                </div>
                                <div className="p-3 border rounded d-flex align-items-center justify-content-between hover-shadow transition">
                                    <div className="d-flex align-items-center">
                                        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded me-3">
                                            <FileSpreadsheet size={20} aria-hidden="true" />
                                        </div>
                                        <div>
                                            <div className="fw-bold">{t('finance.movementsSpreadsheet')}</div>
                                            <div className="small text-muted">{t('finance.movementsSpreadsheetHint')}</div>
                                        </div>
                                    </div>
                                    <Button variant="link" size="sm" onClick={handleDownloadSpreadsheet} aria-label={t('finance.movementsSpreadsheet')}>
                                        <Download size={18} aria-hidden="true" />
                                    </Button>
                                </div>

                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Transactions / Journal / Comparison Tabs */}
            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white border-bottom-0 pt-0 px-0">
                    <Nav variant="tabs" className="px-3 pt-3" activeKey={activeTab} onSelect={k => setActiveTab(k)}>
                        <Nav.Item><Nav.Link eventKey="transactions" className="d-flex align-items-center gap-2"><Euro size={18}/> {t('finance.transactions')}</Nav.Link></Nav.Item>
                        <Nav.Item><Nav.Link eventKey="journal" className="d-flex align-items-center gap-2"><BookOpen size={18}/> {t('finance.journalEntries')}</Nav.Link></Nav.Item>
                        <Nav.Item><Nav.Link eventKey="comparison" className="d-flex align-items-center gap-2"><BarChart2 size={18}/> {t('finance.customComparison')}</Nav.Link></Nav.Item>
                    </Nav>
                </Card.Header>

                <Card.Body>
                    {activeTab !== 'comparison' && (
                        <div className="d-flex justify-content-end mb-3">
                            <Button variant="outline-secondary" size="sm" onClick={() => setShowFilters(!showFilters)}>
                                <Filter size={16} className="me-2" /> {t('finance.filter')}
                            </Button>
                        </div>
                    )}

                    {showFilters && activeTab !== 'comparison' && (
                        <div className="bg-light p-3 rounded mb-3">
                            <div className="ag-inline-fields">
                                <div>
                                    <Form.Label htmlFor="fiscal-dashboard-type" className="small">{t('common.type')}</Form.Label>
                                    <Form.Select id="fiscal-dashboard-type" size="sm" name="type" value={filters.type} onChange={handleFilterChange}>
                                        <option value="">{t('finance.allTypes')}</option>
                                        <option value="INCOME">{t('common.income')}</option>
                                        <option value="EXPENSE">{t('common.expenses')}</option>
                                    </Form.Select>
                                </div>
                                <div>
                                    <Form.Label htmlFor="fiscal-dashboard-start-date" className="small">{t('common.startDate')}</Form.Label>
                                    <DateField compact id="fiscal-dashboard-start-date" size="sm" name="startDate" value={filters.startDate} onChange={handleFilterChange} />
                                </div>
                                <div>
                                    <Form.Label htmlFor="fiscal-dashboard-end-date" className="small">{t('common.endDate')}</Form.Label>
                                    <DateField compact id="fiscal-dashboard-end-date" size="sm" name="endDate" value={filters.endDate} onChange={handleFilterChange} />
                                </div>
                                <div className="ag-inline-actions ag-filter-actions">
                                    <Button size="sm" variant="primary" onClick={applyFilters}>{t('finance.applyFilters')}</Button>
                                    <Button size="sm" variant="outline-secondary" onClick={clearFilters}>{t('finance.clearFilters')}</Button>
                                </div>
                                <div style={{ gridColumn: '1 / -1' }}>
                                    <DateRangeShortcuts onPick={(startDate, endDate) => setFilters(prev => ({ ...prev, startDate, endDate }))} />
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'transactions' && (
                        <DataTable id="transactions" caption={t('finance.transactions')} columns={transactionColumns} data={transactions}
                            getRowId={tx => String(tx.id)} initialSort={[{ id: 'date', desc: true }]}
                            filtered={Boolean(filters.type || filters.startDate || filters.endDate)} onClearFilters={clearFilters}
                            emptyText={t('common.noRecentActivity')} />
                    )}

                    {activeTab === 'journal' && (
                        <Table hover responsive className="align-middle mb-0">
                            <thead className="bg-light">
                                <tr>
                                    <th className="border-0 ps-3">{t('common.date')}</th>
                                    <th className="border-0">{t('common.description')}</th>
                                    <th className="border-0">{t('finance.account')}</th>
                                    <th className="border-0 text-end pe-3">{t('finance.debit')}</th>
                                    <th className="border-0 text-end pe-3">{t('finance.credit')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {journalEntries.length > 0 ? (
                                    journalEntries.map(entry => (
                                        <React.Fragment key={entry.id}>
                                            {entry.lines.map((line, idx) => (
                                                <tr key={`${entry.id}-${idx}`} className={idx === 0 ? "border-top" : ""}>
                                                    <td className="ps-3 text-muted">{idx === 0 ? new Date(entry.date).toLocaleDateString(i18n.language) : ''}</td>
                                                    <td className="fw-medium">{idx === 0 ? entry.description : ''}</td>
                                                    <td>
                                                        <Badge bg="light" text="dark" className="border fw-normal">
                                                            {line.account.code} - {line.account.name}
                                                        </Badge>
                                                    </td>
                                                    <td className="text-end pe-3 text-muted">
                                                        {line.debit > 0 ? formatMoney(line.debit, i18n.language) : '–'}
                                                    </td>
                                                    <td className="text-end pe-3 text-muted">
                                                        {line.credit > 0 ? formatMoney(line.credit, i18n.language) : '–'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </React.Fragment>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="text-center py-4 text-muted">
                                            {t('finance.noJournalEntriesFound')}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </Table>
                    )}

                    {activeTab === 'comparison' && (
                        <div className="p-3">
                            <div className="ag-inline-fields mb-4">
                                <div>
                                    <Form.Label htmlFor="fiscal-dashboard-field">{t('finance.firstYear')}</Form.Label>
                                    <Form.Control id="fiscal-dashboard-field" type="number" value={year1} onChange={(e) => setYear1(parseInt(e.target.value))} />
                                </div>
                                <div>
                                    <Form.Label htmlFor="fiscal-dashboard-field-2">{t('finance.secondYear')}</Form.Label>
                                    <Form.Control id="fiscal-dashboard-field-2" type="number" value={year2} onChange={(e) => setYear2(parseInt(e.target.value))} />
                                </div>
                                <div className="ag-inline-actions">
                                    <Button variant="primary" onClick={handleDownloadComparisonReport}>
                                        <Download size={18} className="me-2" /> {t('finance.exportComparisonPdf')}
                                    </Button>
                                </div>
                            </div>

                            {comparisonData && (
                                <Row>
                                    <Col md={12} className="mb-4">
                                        <div style={{ height: '300px' }}>
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={comparisonChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                                    <YAxis axisLine={false} tickLine={false} />
                                                    <Tooltip cursor={{ fill: 'transparent' }} />
                                                    <Legend />
                                                    <Bar dataKey="year1" name={year1.toString()} fill="var(--primary-color)" radius={[4, 4, 0, 0]} barSize={40} />
                                                    <Bar dataKey="year2" name={year2.toString()} fill="var(--chart-secondary)" radius={[4, 4, 0, 0]} barSize={40} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <Card className="border-0 shadow-sm">
                                            <Card.Body>
                                                <h3 className="h6 fw-bold mb-3">{year1}</h3>
                                                <div className="d-flex justify-content-between mb-2">
                                                    <span>{t('common.income')}:</span>
                                                    <span className="text-success fw-bold">{formatMoney(comparisonData.incomeYear1, i18n.language)}</span>
                                                </div>
                                                <div className="d-flex justify-content-between mb-2">
                                                    <span>{t('common.expenses')}:</span>
                                                    <span className="text-danger fw-bold">{formatMoney(comparisonData.expenseYear1, i18n.language)}</span>
                                                </div>
                                                <hr />
                                                <div className="d-flex justify-content-between">
                                                    <span>{t('finance.netBalance')}:</span>
                                                    <span className="fw-bold">{formatMoney((comparisonData.incomeYear1 - comparisonData.expenseYear1), i18n.language)}</span>
                                                </div>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={6}>
                                        <Card className="border-0 shadow-sm">
                                            <Card.Body>
                                                <h3 className="h6 fw-bold mb-3">{year2}</h3>
                                                <div className="d-flex justify-content-between mb-2">
                                                    <span>{t('common.income')}:</span>
                                                    <span className="text-success fw-bold">{formatMoney(comparisonData.incomeYear2, i18n.language)}</span>
                                                </div>
                                                <div className="d-flex justify-content-between mb-2">
                                                    <span>{t('common.expenses')}:</span>
                                                    <span className="text-danger fw-bold">{formatMoney(comparisonData.expenseYear2, i18n.language)}</span>
                                                </div>
                                                <hr />
                                                <div className="d-flex justify-content-between">
                                                    <span>{t('finance.netBalance')}:</span>
                                                    <span className="fw-bold">{formatMoney((comparisonData.incomeYear2 - comparisonData.expenseYear2), i18n.language)}</span>
                                                </div>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                </Row>
                            )}
                        </div>
                    )}
                </Card.Body>
            </Card>

            {/* Edit/Create Modal */}
            <FormModal show={showEditModal} onHide={() => setShowEditModal(false)} aria-labelledby="transaction-form-title">
                <Modal.Header closeButton>
                    <Modal.Title id="transaction-form-title">{editingTransaction?.id ? t('finance.editTransaction') : t('finance.newTransaction')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {editingTransaction && (
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="fiscal-dashboard-date">{t('common.date')}</Form.Label>
                                <DateField id="fiscal-dashboard-date"
                                    value={editingTransaction.date}
                                    onChange={(e) => setEditingTransaction({...editingTransaction, date: e.target.value})}
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="fiscal-dashboard-description">{t('common.description')}</Form.Label>
                                <Form.Control id="fiscal-dashboard-description"
                                    type="text"
                                    value={editingTransaction.description}
                                    onChange={(e) => setEditingTransaction({...editingTransaction, description: e.target.value})}
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="fiscal-dashboard-field-3">{t('common.category')}</Form.Label>
                                <Form.Control id="fiscal-dashboard-field-3"
                                    type="text"
                                    value={editingTransaction.category || ''}
                                    onChange={(e) => setEditingTransaction({...editingTransaction, category: e.target.value})}
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="fiscal-dashboard-amount">{t('common.amount')}</Form.Label>
                                <Form.Control id="fiscal-dashboard-amount"
                                    type="number"
                                    step="0.01"
                                    value={editingTransaction.amount}
                                    onChange={(e) => setEditingTransaction({...editingTransaction, amount: parseFloat(e.target.value)})}
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="fiscal-dashboard-type-2">{t('common.type')}</Form.Label>
                                <Form.Select id="fiscal-dashboard-type-2"
                                    value={editingTransaction.type}
                                    onChange={(e) => setEditingTransaction({...editingTransaction, type: e.target.value})}
                                >
                                    <option value="INCOME">{t('common.income')}</option>
                                    <option value="EXPENSE">{t('common.expenses')}</option>
                                </Form.Select>
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="fiscal-dashboard-field-4">{t('common.paymentMethod')}</Form.Label>
                                <Form.Select id="fiscal-dashboard-field-4"
                                    value={editingTransaction.paymentMethod || ''}
                                    onChange={(e) => setEditingTransaction({...editingTransaction, paymentMethod: e.target.value})}
                                >
                                    <option value="">{t('common.select')}</option>
                                    {paymentMethods.map(method => (
                                        <option key={method.id} value={method.name}>
                                            {method.name} {method.hasCommission ? `(${method.percentageCommission}% + ${formatMoney(method.fixedCommission, i18n.language)})` : ''}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>

                            {editingTransaction.type === 'INCOME' && (
                                <>
                                    <Form.Group className="mb-3">
                                        <Form.Check id="fiscal-dashboard-is-renewal"
                                            type="checkbox"
                                            label={t('finance.isMembershipRenewal')}
                                            checked={editingTransaction.isRenewal || false}
                                            onChange={(e) => setEditingTransaction({...editingTransaction, isRenewal: e.target.checked})}
                                        />
                                    </Form.Group>

                                    {editingTransaction.isRenewal && (
                                        <div className="p-3 bg-light rounded mb-3 border">
                                            <Form.Group className="mb-3">
                                                <Form.Label htmlFor="fiscal-dashboard-field-5">{t('common.member')}</Form.Label>
                                                <Form.Select id="fiscal-dashboard-field-5"
                                                    value={editingTransaction.membershipId || ''}
                                                    onChange={(e) => setEditingTransaction({...editingTransaction, membershipId: e.target.value})}
                                                >
                                                    <option value="">{t('finance.selectMember')}</option>
                                                    {members.map(m => (
                                                        <option key={m.id} value={m.id}>
                                                            {m.user.firstName} {m.user.lastName} ({m.membershipCardNumber})
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                            <Row>
                                                <Col>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label htmlFor="fiscal-dashboard-field-6">{t('finance.period')}</Form.Label>
                                                        <Form.Select id="fiscal-dashboard-field-6"
                                                            value={editingTransaction.quotaPeriod || 'ANNUAL'}
                                                            onChange={(e) => setEditingTransaction({...editingTransaction, quotaPeriod: e.target.value})}
                                                        >
                                                            <option value="ANNUAL">{t('common.annual')}</option>
                                                            <option value="SEMIANNUAL">{t('finance.semiannual')}</option>
                                                            <option value="MONTHLY">{t('common.monthly')}</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label htmlFor="fiscal-dashboard-field-7">{t('common.year')}</Form.Label>
                                                        <Form.Control id="fiscal-dashboard-field-7"
                                                            type="number"
                                                            value={editingTransaction.renewalYear || new Date().getFullYear()}
                                                            onChange={(e) => setEditingTransaction({...editingTransaction, renewalYear: parseInt(e.target.value)})}
                                                        />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                        </div>
                                    )}
                                </>
                            )}
                        </Form>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="outline-secondary" onClick={() => setShowEditModal(false)}>
                        {t('common.cancel')}
                    </Button>
                    <Button variant="primary" onClick={handleEditSave}>
                        {t('common.saveChanges')}
                    </Button>
                </Modal.Footer>
            </FormModal>
        </div>
    );
};

export default FiscalDashboard;
