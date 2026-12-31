import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Form, Modal } from 'react-bootstrap';
import Table from './common/Table';
import { Plus, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { notify } from '../feedback';
import { formatDate } from '../utils/format';
import DateField from './DateField';
import StatusChip from './StatusChip';
import FormModal from './FormModal';
import { useUnsavedChanges } from '../utils/unsavedForms';

const TYPES = ['ACCESS', 'RECTIFICATION', 'ERASURE', 'RESTRICTION', 'PORTABILITY', 'OBJECTION'];
const today = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
const EMPTY = () => ({ subjectName: '', requestType: 'ACCESS', receivedOn: today(), details: '' });
const TITLES = { extend: 'privacyRequests.extendTitle', close: 'privacyRequests.closeTitle', anonymize: 'privacyRequests.anonymizeTitle' };
const isOpen = (request) => request.status === 'OPEN' || request.status === 'EXTENDED';

// Register of requests about personal data (GDPR arts. 15-22): when each arrived, by when it must be
// answered (one month, two more with a reason) and how it ended. Requests are closed, never deleted.
export default function PrivacyRequestsPanel({ associationId, canAnonymize = false }) {
    const { t, i18n } = useTranslation();
    const [requests, setRequests] = useState([]);
    const [draft, setDraft] = useState(EMPTY);
    useUnsavedChanges(Boolean(draft.subjectName || draft.details));
    const [error, setError] = useState(null);
    const [action, setAction] = useState(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        if (!associationId) return;
        try {
            setRequests(await associago.privacyRequests.list() || []);
        } catch (e) {
            setError(e.message);
        }
    }, [associationId]);

    useEffect(() => { load(); }, [load]);

    const add = async (event) => {
        event.preventDefault();
        setError(null);
        try {
            await associago.privacyRequests.create(draft);
            setDraft(EMPTY());
            notify.success(t('privacyRequests.added'));
            await load();
        } catch (e) {
            setError(e.message);
        }
    };

    const submitAction = async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
            if (action.kind === 'extend') {
                await associago.privacyRequests.extend(action.request.id, action.text);
            } else if (action.kind === 'anonymize') {
                await associago.privacyRequests.anonymize(action.request.id, { userId: action.userId ? Number(action.userId) : null, outcome: action.text });
                notify.success(t('privacyRequests.anonymized'));
            } else {
                await associago.privacyRequests.close(action.request.id, { status: action.status, outcome: action.text });
            }
            setAction(null);
            await load();
        } catch (e) {
            setAction(current => ({ ...current, error: e.message }));
        } finally {
            setBusy(false);
        }
    };

    // "Anonymize now" (accepted erasure request, before the 15 years): only people whose memberships have all ended.
    const startAnonymize = async (request) => {
        const next = { kind: 'anonymize', request, userId: request.userId ? String(request.userId) : '', text: t('privacyRequests.anonymizeOutcome'), people: null };
        setAction(next);
        try {
            const people = await associago.privacyRequests.erasablePeople() || [];
            setAction(current => (current?.request?.id === request.id ? { ...current, people } : current));
        } catch (e) {
            setAction(current => (current?.request?.id === request.id ? { ...current, people: [], error: e.message } : current));
        }
    };

    const state = (request) => (isOpen(request) && request.dueOn < today() ? 'OVERDUE' : request.status);
    const openCount = requests.filter(isOpen).length;

    return (
        <Card className="border-0 shadow-sm" as="section" aria-labelledby="privacy-requests-title">
            <Card.Body>
                <div className="d-flex justify-content-between align-items-center mb-1">
                    <h2 id="privacy-requests-title" className="h6 mb-0"><ShieldCheck size={18} className="me-2" aria-hidden="true" />{t('privacyRequests.title')}</h2>
                    <Badge bg="secondary" title={t('privacyRequests.openCount', { count: openCount })}>{openCount}</Badge>
                </div>
                <p className="text-muted small mb-3">{t('privacyRequests.intro')}</p>
                {error && <Alert variant="danger" role="alert" className="small py-2">{error}</Alert>}
                <Form onSubmit={add}>
                    <div className="ag-inline-fields mb-3">
                        <div><Form.Label htmlFor="privacy-request-name" className="small fw-semibold">{t('privacyRequests.person')}</Form.Label><Form.Control id="privacy-request-name" required maxLength={200}
                            value={draft.subjectName} onChange={e => setDraft({ ...draft, subjectName: e.target.value })} /></div>
                        <div><Form.Label htmlFor="privacy-request-type" className="small fw-semibold">{t('common.type')}</Form.Label><Form.Select id="privacy-request-type" value={draft.requestType}
                            onChange={e => setDraft({ ...draft, requestType: e.target.value })}>
                            {TYPES.map(type => <option key={type} value={type}>{t(`privacyRequests.types.${type}`)}</option>)}
                        </Form.Select></div>
                        <div><Form.Label htmlFor="privacy-request-received" className="small fw-semibold">{t('privacyRequests.receivedOn')}</Form.Label><DateField compact id="privacy-request-received" required max={today()}
                            value={draft.receivedOn} onChange={e => setDraft({ ...draft, receivedOn: e.target.value })} /></div>
                        <div><Form.Label htmlFor="privacy-request-details" className="small fw-semibold">{t('privacyRequests.details')}</Form.Label><Form.Control id="privacy-request-details"
                            value={draft.details} onChange={e => setDraft({ ...draft, details: e.target.value })} /></div>
                        <Button type="submit"><Plus size={16} className="me-2" aria-hidden="true" />{t('common.add')}</Button>
                    </div>
                </Form>
                <div className="ag-data-table-frame"><Table responsive hover size="sm" className="mb-0 ag-data-table ag-data-table--wide">
                    <caption className="visually-hidden">{t('privacyRequests.title')}</caption>
                    <thead><tr>
                        <th scope="col">{t('privacyRequests.receivedOn')}</th><th scope="col">{t('privacyRequests.person')}</th>
                        <th scope="col">{t('common.type')}</th><th scope="col">{t('privacyRequests.dueOn')}</th>
                        <th scope="col">{t('common.status')}</th><th scope="col"><span className="visually-hidden">{t('common.actions')}</span></th>
                    </tr></thead>
                    <tbody>
                        {requests.length === 0 && <tr><td colSpan={6} className="text-muted small ag-table-empty">{t('privacyRequests.empty')}</td></tr>}
                        {requests.map(request => (
                            <tr key={request.id} data-testid="privacy-request-row">
                                <td className="ag-tabular" data-label={t('privacyRequests.receivedOn')}>{formatDate(request.receivedOn, i18n.language)}</td>
                                <td data-label={t('privacyRequests.person')}><div>
                                    {request.subjectName}
                                    {request.details && <div className="small text-muted">{request.details}</div>}
                                    {request.outcome && <div className="small text-muted">{t('privacyRequests.outcomeShort', { outcome: request.outcome })}</div>}
                                </div></td>
                                <td data-label={t('common.type')}>{t(`privacyRequests.types.${request.requestType}`)}</td>
                                <td className="ag-tabular" data-label={t('privacyRequests.dueOn')}>{formatDate(request.closedOn || request.dueOn, i18n.language)}</td>
                                <td data-label={t('common.status')}><StatusChip domain="privacyRequest" value={state(request)}>{t(`privacyRequests.status.${state(request)}`)}</StatusChip></td>
                                <td className="text-end">
                                    {isOpen(request) && <div className="d-flex flex-wrap justify-content-end gap-2">
                                        {request.status === 'OPEN' && <Button size="sm" variant="outline-secondary"
                                            onClick={() => setAction({ kind: 'extend', request, text: '' })}>{t('privacyRequests.extend')}</Button>}
                                        {canAnonymize && request.requestType === 'ERASURE' && <Button size="sm" variant="outline-danger"
                                            onClick={() => startAnonymize(request)}>{t('privacyRequests.anonymizeNow')}</Button>}
                                        <Button size="sm" variant="outline-primary"
                                            onClick={() => setAction({ kind: 'close', request, status: 'COMPLETED', text: '' })}>{t('privacyRequests.close')}</Button>
                                    </div>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table></div>
            </Card.Body>

            <FormModal show={Boolean(action)} onHide={() => setAction(null)} centered aria-labelledby="privacy-request-action-title">
                {action && <Form onSubmit={submitAction}>
                    <Modal.Header closeButton>
                        <Modal.Title id="privacy-request-action-title" className="h5">
                            {t(TITLES[action.kind], { name: action.request.subjectName })}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {action.kind === 'close' && <Form.Group as="fieldset" className="mb-3">
                            <legend className="fs-6 fw-semibold">{t('privacyRequests.result')}</legend>
                            {['COMPLETED', 'REJECTED'].map(status => (
                                <Form.Check key={status} type="radio" name="privacy-request-result" id={`privacy-request-result-${status}`}
                                    label={t(`privacyRequests.status.${status}`)} checked={action.status === status}
                                    onChange={() => setAction({ ...action, status })} />
                            ))}
                        </Form.Group>}
                        {action.kind === 'anonymize' && <>
                            <Alert variant="warning" className="small py-2" id="privacy-request-anonymize-warning">{t('privacyRequests.anonymizeWarning')}</Alert>
                            {!action.request.userId && <Form.Group controlId="privacy-request-person" className="mb-3">
                                <Form.Label className="fw-semibold">{t('privacyRequests.anonymizePerson')}</Form.Label>
                                <Form.Select required value={action.userId} disabled={!action.people}
                                    aria-describedby="privacy-request-person-hint"
                                    onChange={e => setAction({ ...action, userId: e.target.value })}>
                                    <option value="">{action.people ? t('privacyRequests.anonymizeChoose') : t('common.loading')}</option>
                                    {(action.people || []).map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
                                </Form.Select>
                                <Form.Text id="privacy-request-person-hint">{t(action.people?.length === 0 ? 'privacyRequests.anonymizeNobody' : 'privacyRequests.anonymizePersonHint')}</Form.Text>
                            </Form.Group>}
                        </>}
                        <Form.Group controlId="privacy-request-text">
                            <Form.Label className="fw-semibold">{t(action.kind === 'extend' ? 'privacyRequests.extensionReason' : 'privacyRequests.outcome')}</Form.Label>
                            <Form.Control as="textarea" rows={3} required value={action.text} aria-describedby="privacy-request-text-hint"
                                onChange={e => setAction({ ...action, text: e.target.value })} />
                            <Form.Text id="privacy-request-text-hint">{t(action.kind === 'extend' ? 'privacyRequests.extensionHint' : action.kind === 'anonymize' ? 'privacyRequests.anonymizeOutcomeHint' : 'privacyRequests.outcomeHint')}</Form.Text>
                        </Form.Group>
                        {action.error && <Alert variant="danger" role="alert" className="small py-2 mt-3 mb-0">{action.error}</Alert>}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="outline-secondary" onClick={() => setAction(null)}>{t('common.cancel')}</Button>
                        <Button type="submit" variant={action.kind === 'anonymize' ? 'danger' : 'primary'} disabled={busy}>
                            {t(action.kind === 'extend' ? 'privacyRequests.extend' : action.kind === 'anonymize' ? 'privacyRequests.anonymizeConfirm' : 'privacyRequests.close')}
                        </Button>
                    </Modal.Footer>
                </Form>}
            </FormModal>
        </Card>
    );
}
