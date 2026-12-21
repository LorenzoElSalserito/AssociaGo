import { useCallback, useEffect, useState } from 'react';
import { Alert, Card, Form } from 'react-bootstrap';
import { FileCheck2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import DataTable from './DataTable';

const hex = (buffer) => Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('');

// Register of the documents the association exported (PDF and spreadsheets), newest first, and the
// check of a file someone shows: its fingerprint is computed here and looked up in the register.
export default function DocumentRegisterPanel({ associationId }) {
    const { t, i18n } = useTranslation();
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [check, setCheck] = useState(null);
    const when = (value) => value ? new Date(`${value}Z`).toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'short' }) : '';
    const kind = (row) => t(`documents.type.${row.documentType}`, { defaultValue: row.documentType });

    const load = useCallback(async () => {
        if (!associationId) return;
        setLoading(true);
        setError(null);
        try {
            setRows(await associago.documents.exports(100) || []);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }, [associationId]);

    useEffect(() => { load(); }, [load]);

    const verify = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        setCheck({ busy: true, name: file.name });
        try {
            const fingerprint = hex(await window.crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
            const found = await associago.documents.verify(fingerprint);
            setCheck({ name: file.name, found: found?.[0] || null });
        } catch (e) {
            setCheck({ name: file.name, error: e.message });
        }
    };

    const columns = [
        { id: 'number', header: t('documents.number'), accessorFn: row => row.number || '', meta: { className: 'ps-4' },
            cell: ({ getValue }) => <span className="ag-tabular fw-semibold">{getValue()}</span> },
        { id: 'type', header: t('common.type'), accessorFn: row => kind(row) },
        { id: 'file', header: t('documents.fileName'), accessorFn: row => row.fileName || '',
            cell: ({ getValue }) => <span className="ag-document-file">{getValue()}</span> },
        { id: 'generated', header: t('documents.generatedAt'), accessorFn: row => row.generatedAt || '',
            cell: ({ getValue }) => <span className="ag-tabular">{when(getValue())}</span> },
    ];

    const outcome = () => {
        if (!check || check.busy) return null;
        if (check.error) return <Alert variant="danger" role="alert" className="mb-0 mt-3">{check.error}</Alert>;
        if (!check.found) return <Alert variant="warning" role="status" className="mb-0 mt-3">{t('documents.verifyUnknown', { name: check.name })}</Alert>;
        return <Alert variant="success" role="status" className="mb-0 mt-3">{t('documents.verifyFound', {
            name: check.name, number: check.found.number, type: kind(check.found), date: when(check.found.generatedAt) })}</Alert>;
    };

    return (
        <section className="mt-4" aria-labelledby="document-register-title">
            <h3 id="document-register-title" className="h6 fw-bold mb-1">{t('documents.title')}</h3>
            <p className="text-muted small mb-3">{t('documents.intro')}</p>
            <Card className="border-0 shadow-sm mb-3">
                <Card.Body>
                    <Form.Group controlId="document-verify-file">
                        <Form.Label className="fw-semibold d-flex align-items-center gap-2">
                            <FileCheck2 size={16} aria-hidden="true" />{t('documents.verifyLabel')}
                        </Form.Label>
                        <Form.Control type="file" accept=".pdf,.xlsx,.csv" onChange={verify} aria-describedby="document-verify-hint" />
                        <Form.Text id="document-verify-hint">{t('documents.verifyHint')}</Form.Text>
                    </Form.Group>
                    {outcome()}
                </Card.Body>
            </Card>
            {error && <Alert variant="danger" role="alert">{error}</Alert>}
            <Card className="border-0 shadow-sm">
                <Card.Body className="p-0">
                    <DataTable id="document-exports" caption={t('documents.title')} columns={columns} data={rows} loading={loading}
                        getRowId={row => String(row.id)} initialSort={[{ id: 'generated', desc: true }]}
                        emptyText={t('documents.empty')} />
                </Card.Body>
            </Card>
        </section>
    );
}
