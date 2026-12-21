import { useEffect, useMemo, useState } from 'react';
import { Alert, Card, Form } from 'react-bootstrap';
import { Download, FileSpreadsheet, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { translateMemberStatus } from '../utils/enumTranslations';
import { saveBlob } from '../utils/download';

import RefCode from './RefCode';
import StatusChip from './StatusChip';
import PageToolbar from './PageToolbar';
import DataTable from './DataTable';
const EXIT_STATUSES = ['RESIGNED', 'EXCLUDED', 'DECEASED', 'REMOVED'];

/**
 * The legal members register (libro soci, ADR-015). The database writes it in
 * the same transaction as every admission, change and exit: here it is only
 * read, filtered by year and exported.
 */
export default function MembersRegister({ associationId }) {
    const { t, i18n } = useTranslation();
    const [year, setYear] = useState('');
    const [lines, setLines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const years = useMemo(() => {
        const current = new Date().getFullYear();
        return Array.from({ length: 12 }, (_, i) => current - i);
    }, []);

    useEffect(() => {
        if (!associationId) return;
        let active = true;
        setLoading(true);
        setError('');
        associago.memberships.register(year || undefined)
            .then(data => { if (active) setLines(data || []); })
            .catch(e => { if (active) setError(e.message); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [associationId, year]);

    const date = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString(i18n.language) : '';

    const exportFile = async (format) => {
        setBusy(true);
        setError('');
        try {
            const blob = await associago.memberships.exportRegister(format, year || undefined);
            saveBlob(blob, `${t('register.fileName')}${year ? `-${year}` : ''}.${format}`);
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    const active = lines.filter(line => !EXIT_STATUSES.includes(line.status)).length;

    // The register reads in its legal order, by register number; every column can re-sort it (DESIGN_BRIEF §5.7).
    const columns = useMemo(() => [
        { id: 'number', header: t('register.number'), accessorFn: l => Number(l.registerNumber || 0), sortingFn: 'basic', meta: { className: 'ps-4' },
            cell: ({ row: { original: line } }) => <RefCode type="register" data={line} /> },
        { id: 'name', header: t('common.name'), accessorFn: l => `${l.lastName || ''} ${l.firstName || ''}`,
            cell: ({ row: { original: line } }) => (
                <>
                    <div className="fw-semibold">{line.lastName} {line.firstName}</div>
                    {line.fromMigration && <div className="small text-muted">{t('register.fromMigration')}</div>}
                </>
            ) },
        { id: 'taxCode', header: t('common.fiscalCode'), accessorFn: l => l.taxCode || '', meta: { className: 'small' } },
        { id: 'birthDate', header: t('register.birthDate'), accessorFn: l => l.birthDate || '', meta: { className: 'small' }, cell: ({ getValue }) => date(getValue()) },
        { id: 'card', header: t('register.card'), accessorFn: l => l.cardNumber || '', meta: { className: 'small ag-tabular' } },
        { id: 'admission', header: t('register.admission'), accessorFn: l => l.admissionDate || '', meta: { className: 'small' }, cell: ({ getValue }) => date(getValue()) },
        { id: 'exit', header: t('register.exit'), accessorFn: l => l.exitDate || '', meta: { className: 'small' },
            cell: ({ row: { original: line } }) => (
                <>
                    {date(line.exitDate)}
                    {line.exitReason && line.exitReason !== line.status && <div className="text-muted">{line.exitReason}</div>}
                </>
            ) },
        { id: 'status', header: t('common.status'), accessorFn: l => translateMemberStatus(l.status || 'ACTIVE', t), meta: { className: 'pe-4' },
            cell: ({ row: { original: line }, getValue }) => <StatusChip domain="member" value={line.status || 'ACTIVE'}>{getValue()}</StatusChip> },
    ], [t, i18n.language]);

    return (
        <div className="fade-in" data-testid="members-register">
            <div className="ag-page-heading">
                <p className="text-muted mb-0">{t('register.subtitle')}</p>
                <PageToolbar actions={[
                    { id: 'pdf', primary: true, icon: Download, label: t('register.exportPdf'), onClick: () => exportFile('pdf'), disabled: busy || loading, testId: 'register-export-pdf' },
                    { id: 'xlsx', icon: FileSpreadsheet, label: t('register.exportXlsx'), onClick: () => exportFile('xlsx'), disabled: busy || loading, testId: 'register-export-xlsx' },
                    { id: 'csv', icon: Download, label: t('register.exportCsv'), onClick: () => exportFile('csv'), disabled: busy || loading },
                ]} />
            </div>

            <Alert variant="light" className="border d-flex gap-2 align-items-start small">
                <Lock size={16} className="mt-1 flex-shrink-0" aria-hidden="true" />
                <span>{t('register.legalNote')}</span>
            </Alert>
            {error && <Alert variant="danger" role="alert">{error}</Alert>}

            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-transparent border-bottom-0 pt-4 d-flex flex-wrap align-items-center gap-3">
                    <Form.Group controlId="register-year" className="d-flex align-items-center gap-2 mb-0">
                        <Form.Label className="mb-0 text-nowrap">{t('register.year')}</Form.Label>
                        <Form.Select value={year} onChange={e => setYear(e.target.value)} style={{ maxWidth: '12rem' }}>
                            <option value="">{t('register.allYears')}</option>
                            {years.map(y => <option key={y} value={y}>{y}</option>)}
                        </Form.Select>
                    </Form.Group>
                    {!loading && (
                        <span className="text-muted small ms-auto" role="status">
                            {t('register.summary', { total: lines.length, active })}
                        </span>
                    )}
                </Card.Header>
                <Card.Body className="p-0">
                    <DataTable id="register" caption={t('register.subtitle')} columns={columns} data={lines}
                        getRowId={l => String(l.userAssociationId ?? `n${l.registerNumber}`)} loading={loading}
                        initialSort={[{ id: 'number', desc: false }]} emptyText={t('register.empty')} />
                </Card.Body>
            </Card>
        </div>
    );
}
