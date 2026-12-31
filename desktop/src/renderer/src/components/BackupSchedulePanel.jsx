import { useEffect, useId, useState } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { CalendarClock, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { useUnsavedChanges } from '../utils/unsavedForms';

const FREQUENCIES = ['OFF', 'DAILY', 'WEEKLY'];
const MAX_COPIES = 60;

// Automatic backups of this installation (TRD-SYN-002): how often a copy is made and how many are
// kept, with when the last one was made and when the next is due. Times come from the backend in UTC.
export default function BackupSchedulePanel() {
    const { t, i18n } = useTranslation();
    const id = useId();
    const [status, setStatus] = useState(null);
    const [draft, setDraft] = useState({ frequency: 'DAILY', keep: 7 });
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);
    useUnsavedChanges(status !== null && (draft.frequency !== status.frequency || Number(draft.keep) !== status.keep));

    const when = (value) => value ? new Date(`${value}Z`).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }) : '';
    const show = (next) => {
        setStatus(next);
        setDraft({ frequency: next.frequency, keep: next.keep });
    };

    useEffect(() => {
        associago.backupSchedule().then(show).catch(e => setMessage({ variant: 'danger', text: e.message }));
    }, []);

    const save = async (event) => {
        event.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
            show(await associago.saveBackupSchedule({ frequency: draft.frequency, keep: Number(draft.keep) }));
            setMessage({ variant: 'success', text: t('settings.autoBackup.saved') });
        } catch (e) {
            setMessage({ variant: 'danger', text: e.message });
        } finally {
            setBusy(false);
        }
    };

    const summary = () => {
        if (!status) return null;
        if (status.frequency === 'OFF') return t('settings.autoBackup.off');
        const last = status.lastBackupAt ? t('settings.autoBackup.last', { date: when(status.lastBackupAt) }) : t('settings.autoBackup.none');
        return `${last} ${t('settings.autoBackup.next', { date: when(status.nextDueAt) })} ${t('settings.autoBackup.copies', { count: status.copies })}`;
    };

    return (
        <Form className="ag-backup-schedule mt-3 pt-3 border-top" onSubmit={save} aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`} className="h6 d-flex align-items-center gap-2 mb-2">
                <CalendarClock size={16} aria-hidden="true" />{t('settings.autoBackup.title')}
            </h2>
            <div className="ag-backup-schedule-fields">
                <Form.Group controlId="backup-frequency">
                    <Form.Label className="small fw-semibold">{t('settings.autoBackup.frequency')}</Form.Label>
                    <Form.Select size="sm" value={draft.frequency} onChange={e => setDraft(d => ({ ...d, frequency: e.target.value }))}>
                        {FREQUENCIES.map(f => <option key={f} value={f}>{t(`settings.autoBackup.frequencies.${f}`)}</option>)}
                    </Form.Select>
                </Form.Group>
                <Form.Group controlId="backup-keep">
                    <Form.Label className="small fw-semibold">{t('settings.autoBackup.keep')}</Form.Label>
                    <Form.Control size="sm" type="number" min={1} max={MAX_COPIES} required value={draft.keep}
                        disabled={draft.frequency === 'OFF'} aria-describedby={`${id}-keep-hint`}
                        onChange={e => setDraft(d => ({ ...d, keep: e.target.value }))} />
                </Form.Group>
                <Button type="submit" size="sm" variant="outline-primary" disabled={busy || !status}>
                    <Save size={14} className="me-1" aria-hidden="true" />{t('common.save')}
                </Button>
            </div>
            <Form.Text id={`${id}-keep-hint`} className="d-block">{t('settings.autoBackup.hint', { max: MAX_COPIES })}</Form.Text>
            {status && <p className="small text-muted mb-0 mt-2" data-testid="backup-schedule-status">{summary()}</p>}
            {status?.lastError && <Alert variant="warning" className="small py-2 mt-2 mb-0" role="status">{t('settings.autoBackup.failed')}</Alert>}
            {message && <Alert variant={message.variant} className="small py-2 mt-2 mb-0" role={message.variant === 'danger' ? 'alert' : 'status'}>{message.text}</Alert>}
        </Form>
    );
}
