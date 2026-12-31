import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Form } from 'react-bootstrap';
import Table from './common/Table';
import { Archive, UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { confirmAction, notify } from '../feedback';
import { formatDate } from '../utils/format';

// Retention of personal data: people whose last relationship with any association ended more than the
// retention period ago (15 years) are listed here and anonymized only once someone confirms.
// The legal members register, accounting entries and the audit log stay as they are.
export default function RetentionPanel({ associationId }) {
    const { t, i18n } = useTranslation();
    const [overview, setOverview] = useState(null);
    const [selected, setSelected] = useState(() => new Set());
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        if (!associationId) return;
        try {
            const data = await associago.privacyRetention.overview();
            setOverview(data);
            setSelected(new Set((data?.people || []).map(person => person.id)));
            setError(null);
        } catch (e) {
            setError(e.message);
        }
    }, [associationId]);

    useEffect(() => { load(); }, [load]);

    const people = overview?.people || [];
    const guests = overview?.guests || 0;
    const total = selected.size + guests;
    const allSelected = people.length > 0 && selected.size === people.length;

    const toggle = (id) => setSelected(current => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id); else next.add(id);
        return next;
    });

    const run = async () => {
        const confirmed = await confirmAction({
            title: t('retention.confirmTitle', { count: total }),
            message: t('retention.confirmMessage'),
            confirmLabel: t('retention.run'),
            danger: true,
            requireTyped: String(total),
        });
        if (!confirmed) return;
        setBusy(true);
        try {
            const result = await associago.privacyRetention.anonymize([...selected]);
            notify.success(t('retention.done', { people: result.people, guests: result.guests }));
            await load();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card className="border-0 shadow-sm" as="section" aria-labelledby="retention-title" data-testid="retention-panel">
            <Card.Body>
                <div className="d-flex justify-content-between align-items-center mb-1">
                    <h2 id="retention-title" className="h6 mb-0"><Archive size={18} className="me-2" aria-hidden="true" />{t('retention.title')}</h2>
                    <Badge bg={people.length + guests > 0 ? 'warning' : 'secondary'} text={people.length + guests > 0 ? 'dark' : undefined}
                        title={t('retention.dueCount', { count: people.length + guests })}>{people.length + guests}</Badge>
                </div>
                <p className="text-muted small mb-1">{t('retention.intro', { years: overview?.years ?? 15 })}</p>
                <p className="text-muted small mb-3">{t('retention.kept')}</p>
                {error && <Alert variant="danger" role="alert" className="small py-2">{error}</Alert>}
                {overview && <>
                    <p className="small fw-semibold mb-2">{t('retention.cutoff', { date: formatDate(overview.cutoff, i18n.language) })}</p>
                    {people.length === 0
                        ? <p className="text-muted small mb-2">{t('retention.empty')}</p>
                        : <Table responsive hover size="sm" className="mb-2">
                            <caption className="visually-hidden">{t('retention.title')}</caption>
                            <thead><tr>
                                <th scope="col">
                                    <Form.Check id="retention-select-all" aria-label={t('retention.selectAll')} checked={allSelected}
                                        onChange={() => setSelected(allSelected ? new Set() : new Set(people.map(person => person.id)))} />
                                </th>
                                <th scope="col">{t('retention.person')}</th>
                                <th scope="col">{t('retention.lastRelationship')}</th>
                            </tr></thead>
                            <tbody>
                                {people.map(person => (
                                    <tr key={person.id} data-testid="retention-row">
                                        <td><Form.Check id={`retention-select-${person.id}`} aria-label={t('retention.select', { name: person.name })}
                                            checked={selected.has(person.id)} onChange={() => toggle(person.id)} /></td>
                                        <td>{person.name}</td>
                                        <td className="ag-tabular">{formatDate(person.lastRelationship, i18n.language)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>}
                    {guests > 0 && <p className="small mb-2">{t('retention.guests', { count: guests })}</p>}
                    <div className="d-flex justify-content-end">
                        <Button variant="outline-danger" disabled={busy || total === 0} onClick={run}>
                            <UserX size={16} className="me-2" aria-hidden="true" />{t('retention.run')}
                        </Button>
                    </div>
                </>}
            </Card.Body>
        </Card>
    );
}
