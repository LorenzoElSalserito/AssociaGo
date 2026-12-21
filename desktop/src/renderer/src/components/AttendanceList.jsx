import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Form } from 'react-bootstrap';
import { Plus, ArrowLeft, Trash2, Edit } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import AttendanceForm from './AttendanceForm';
import { confirmAction } from '../feedback';
import DataTable from './DataTable';

export default function AttendanceList({ associationId }) {
    const { t, i18n } = useTranslation();
    const [activities, setActivities] = useState([]);
    const [activityId, setActivityId] = useState('');
    const [sessions, setSessions] = useState([]);
    const [editing, setEditing] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    useEffect(() => {
        let active = true;
        associago.activities.getAll(associationId).then(data => {
            if (active) { setActivities(data); setActivityId(String(data[0]?.id || '')); }
        }).catch(error => { if (active) setError(error.message); });
        return () => { active = false; };
    }, [associationId]);
    useEffect(() => {
        let active = true;
        setSessions([]);
        if (!activityId) return;
        setLoading(true);
        associago.attendance.sessions(activityId).then(data => { if (active) setSessions(data); })
            .catch(error => { if (active) setError(error.message); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [activityId, editing]);
    const remove = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.attendanceSession.title', { name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.attendanceSession.action'), danger: true }))) return;
        try { await associago.attendance.deleteSession(id); setSessions(current => current.filter(item => item.id !== id)); }
        catch (error) { setError(error.message); }
    };
    // Sessions newest first; the date opens the session (DESIGN_BRIEF §5.7).
    const columns = useMemo(() => [
        { id: 'date', header: t('common.date'), accessorFn: x => x.date || '',
            cell: ({ row: { original: item } }) => <button type="button" className="ag-cell-link" onClick={() => setEditing(item)}>{item.date ? new Date(`${item.date}T00:00:00`).toLocaleDateString(i18n.language) : '—'}</button> },
        { id: 'start', header: t('attendanceUi.start'), accessorFn: x => x.startTime || '', cell: ({ getValue }) => getValue() || '—' },
        { id: 'end', header: t('attendanceUi.end'), accessorFn: x => x.endTime || '', cell: ({ getValue }) => getValue() || '—' },
        { id: 'notes', header: t('common.notes'), accessorFn: x => x.notes || '', cell: ({ getValue }) => getValue() || '—' },
        { id: 'actions', header: t('common.actions'), enableSorting: false,
            cell: ({ row: { original: item } }) => (
                <div className="d-flex gap-2"><Button size="sm" variant="outline-primary" onClick={() => setEditing(item)}><Edit size={16} /> {t('attendanceUi.manage')}</Button>
                    <Button size="sm" variant="outline-danger" aria-label={t('common.delete')} onClick={() => remove(item.id, item.date)}><Trash2 size={16} /></Button></div>
            ) },
    ], [t, i18n.language]);
    if (editing) return <>
        <Button variant="link" className="mb-3 p-0" onClick={() => setEditing(null)}><ArrowLeft size={16} /> {t('common.back')}</Button>
        <AttendanceForm session={editing} activityId={Number(activityId)} associationId={associationId} onCancel={() => setEditing(null)} />
    </>;
    return <div className="fade-in">
        <div className="ag-page-heading"><div><p className="text-muted mb-0">{t('attendanceUi.description')}</p></div>
            <Button disabled={!activityId} onClick={() => setEditing({})}><Plus size={18} /> {t('attendanceUi.newSession')}</Button></div>
        {error && <Alert variant="danger" dismissible onClose={() => setError(null)}>{error}</Alert>}
        <Card><Card.Body>
            <Form.Group controlId="attendance-activity" className="mb-4"><Form.Label>{t('common.activity')}</Form.Label>
                <Form.Select value={activityId} onChange={event => { setActivityId(event.target.value); setError(null); }}>
                    {!activities.length && <option value="">{t('common.noActivitiesFound')}</option>}
                    {activities.map(item => <option key={item.id} value={item.id}>{item.name || item.title}</option>)}
                </Form.Select>
            </Form.Group>
            <DataTable id="attendance" caption={t('attendanceUi.description')} columns={columns} data={sessions}
                getRowId={x => String(x.id)} loading={loading} initialSort={[{ id: 'date', desc: true }]} emptyText={t('attendanceUi.empty')} />
        </Card.Body></Card>
    </div>;
}
