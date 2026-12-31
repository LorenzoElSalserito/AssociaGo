import { Fragment, useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, ProgressBar, Row, Spinner } from 'react-bootstrap';
import Table from './common/Table';
import { CheckCircle2, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { translateMemberStatus } from '../utils/enumTranslations';
import { MEMBER_ROLES } from '../utils/memberRoles';

import DateField from './DateField';
import { askToLeave, useUnsavedForm } from '../utils/unsavedForms';
const STATUSES = ['ACTIVE', 'EXPIRED', 'SUSPENDED', 'RESIGNED', 'EXCLUDED', 'DECEASED'];
const EXIT_STATUSES = ['RESIGNED', 'EXCLUDED', 'DECEASED'];
const PERSON_FIELDS = ['last_name', 'first_name', 'tax_code', 'email', 'phone', 'birth_date'];

/** Read-only list of label/value pairs, empty values skipped. */
function Facts({ rows }) {
    const shown = rows.filter(([, value]) => value !== null && value !== undefined && value !== '');
    if (!shown.length) return null;
    return (
        <dl className="row small mb-0">
            {shown.map(([label, value]) => (
                <Fragment key={label}>
                    <dt className="col-5 fw-normal text-muted">{label}</dt>
                    <dd className="col-7 mb-1 text-break">{value}</dd>
                </Fragment>
            ))}
        </dl>
    );
}

function personRows(person, t) {
    if (!person) return [];
    return [
        [t('common.lastName'), person.last_name], [t('common.firstName'), person.first_name], [t('common.fiscalCode'), person.tax_code],
        [t('common.email'), person.email], [t('common.phone'), person.phone], [t('dataReview.birthDate'), person.birth_date],
        [t('dataReview.memberships'), (person.memberships || []).map(m => `${m.association_name} (${translateMemberStatus(m.status, t)})`).join(', ')],
    ];
}

/**
 * "Completa i dati" (ADR-015 §2): what a migration or an import could not place
 * on its own, one case at a time. Each case shows what the old archive held and
 * asks the user to enter it the right way. Merging two persons is a last resort,
 * kept apart and explained.
 */
export default function DataReview({ associationId, shell }) {
    const { t, i18n } = useTranslation();
    const [items, setItems] = useState([]);
    const [resolved, setResolved] = useState([]);
    const [index, setIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [members, setMembers] = useState([]);
    const [memberships, setMemberships] = useState([]);
    const [form, setForm] = useState({ person: {}, membership: {} });
    const [fallbackTarget, setFallbackTarget] = useState('');
    const [mergeArmed, setMergeArmed] = useState(false);
    const [pick, setPick] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const [open, done, people, list] = await Promise.all([
                associago.dataReview.list('OPEN'), associago.dataReview.list('RESOLVED'),
                associago.members.getAll().catch(() => []), associago.memberships.getByAssociation(associationId).catch(() => []),
            ]);
            setItems(open || []);
            setResolved(done || []);
            setMembers(people || []);
            setMemberships(list || []);
            setIndex(current => Math.min(current, Math.max((open || []).length - 1, 0)));
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }, [associationId]);

    useEffect(() => { if (associationId) load(); }, [associationId, load]);

    const item = items[index];
    const { onInput, written } = useUnsavedForm(item);
    const move = async (step) => {
        if (!written() || await askToLeave(t)) setIndex(i => i + step);
    };

    // Every step starts from what the archive already holds.
    useEffect(() => {
        if (!item) return;
        const person = {};
        PERSON_FIELDS.forEach(field => { person[field] = item.person?.[field] ?? ''; });
        const suggestion = item.suggestedMembership || {};
        setForm({
            person,
            membership: { status: suggestion.status || 'ACTIVE', role: suggestion.role || 'MEMBER', joinDate: suggestion.joinDate || '',
                expirationDate: '', cardNumber: '', exitDate: '', exitReason: '' },
        });
        setFallbackTarget('');
        setMergeArmed(false);
        setPick('');
        setNotice('');
    }, [item]);

    const resolve = async (resolution, done) => {
        setBusy(true);
        setError('');
        try {
            await associago.dataReview.resolve(item.id, resolution);
            setNotice(done);
            await load();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    const setPerson = (field, value) => setForm(f => ({ ...f, person: { ...f.person, [field]: value } }));
    const setMembership = (field, value) => setForm(f => ({ ...f, membership: { ...f.membership, [field]: value } }));

    const personForm = (
        <Row className="g-2">
            {PERSON_FIELDS.map(field => (
                <Col md={6} key={field}>
                    <Form.Group controlId={`review-${field}`}>
                        <Form.Label className="small mb-1">{t(`dataReview.field.${field}`)}</Form.Label>
                        {field === 'birth_date'
                            ? <DateField size="sm" value={form.person[field] || ''} onChange={e => setPerson(field, e.target.value)} />
                            : <Form.Control size="sm" type="text" value={form.person[field] || ''}
                                required={field === 'first_name' || field === 'last_name'}
                                onChange={e => setPerson(field, e.target.value)} />}
                    </Form.Group>
                </Col>
            ))}
        </Row>
    );

    const membershipForm = (
        <Row className="g-2 mt-1">
            <Col md={6}>
                <Form.Group controlId="review-status">
                    <Form.Label className="small mb-1">{t('common.status')}</Form.Label>
                    <Form.Select size="sm" value={form.membership.status} onChange={e => setMembership('status', e.target.value)}>
                        {STATUSES.map(s => <option key={s} value={s}>{translateMemberStatus(s, t)}</option>)}
                    </Form.Select>
                </Form.Group>
            </Col>
            <Col md={6}>
                <Form.Group controlId="review-role">
                    <Form.Label className="small mb-1">{t('common.role')}</Form.Label>
                    <Form.Select size="sm" value={form.membership.role} onChange={e => setMembership('role', e.target.value)}>
                        {MEMBER_ROLES.map(r => <option key={r.value} value={r.value}>{t(r.labelKey)}</option>)}
                    </Form.Select>
                </Form.Group>
            </Col>
            {[['joinDate', 'date'], ['expirationDate', 'date'], ['cardNumber', 'text']].map(([field, type]) => (
                <Col md={4} key={field}>
                    <Form.Group controlId={`review-${field}`}>
                        <Form.Label className="small mb-1">{t(`dataReview.field.${field}`)}</Form.Label>
                        {type === 'date'
                            ? <DateField size="sm" value={form.membership[field]} required={field === 'joinDate'}
                                onChange={e => setMembership(field, e.target.value)} />
                            : <Form.Control size="sm" type={type} value={form.membership[field]}
                                onChange={e => setMembership(field, e.target.value)} />}
                    </Form.Group>
                </Col>
            ))}
            {EXIT_STATUSES.includes(form.membership.status) && (
                <>
                    <Col md={4}>
                        <Form.Group controlId="review-exitDate">
                            <Form.Label className="small mb-1 ag-required">{t('cease.exitDate')}</Form.Label>
                            <DateField size="sm" required value={form.membership.exitDate}
                                onChange={e => setMembership('exitDate', e.target.value)} />
                        </Form.Group>
                    </Col>
                    <Col md={8}>
                        <Form.Group controlId="review-exitReason">
                            <Form.Label className="small mb-1">{t('cease.notes')}</Form.Label>
                            <Form.Control size="sm" maxLength={500} value={form.membership.exitReason} onChange={e => setMembership('exitReason', e.target.value)} />
                        </Form.Group>
                    </Col>
                </>
            )}
        </Row>
    );

    // The last resort: two records of one person become one. Explained, confirmed, apart.
    const fallback = (candidates, describe) => {
        const kept = candidates.find(c => String(c.id) === String(fallbackTarget));
        const removed = !kept ? null : String(item.person?.id) === String(fallbackTarget) ? item.other : item.person;
        return (
            <details className="mt-4 border-top pt-3" data-testid="review-fallback">
                <summary className="small fw-semibold text-body-secondary">{t('dataReview.fallback.summary')}</summary>
                <Alert variant="warning" className="small mt-2 d-flex gap-2">
                    <AlertTriangle size={16} className="flex-shrink-0 mt-1" aria-hidden="true" />
                    <span>{t('dataReview.fallback.explain')}</span>
                </Alert>
                <Form.Group controlId="review-merge-target" className="mb-2">
                    <Form.Label className="small mb-1">{t('dataReview.fallback.keep')}</Form.Label>
                    <Form.Select size="sm" value={fallbackTarget} disabled={mergeArmed}
                        onChange={e => setFallbackTarget(e.target.value)}>
                        <option value="">{t('dataReview.fallback.choose')}</option>
                        {candidates.map(c => <option key={c.id} value={c.id}>{describe(c)}</option>)}
                    </Form.Select>
                </Form.Group>
                {!mergeArmed ? (
                    <Button size="sm" variant="outline-danger" disabled={busy || !fallbackTarget} onClick={() => setMergeArmed(true)}>
                        {t('dataReview.fallback.merge')}
                    </Button>
                ) : (
                    // Irreversible from the app: the confirmation repeats which record stays and which goes.
                    <Alert variant="danger" className="small mb-0" role="alertdialog" aria-labelledby="merge-confirm-text">
                        <p id="merge-confirm-text" className="mb-2">
                            {t('dataReview.fallback.confirmNames', { kept: kept ? describe(kept) : '', removed: name(removed) })}
                        </p>
                        <p className="mb-2">{t('dataReview.fallback.confirm')}</p>
                        <div className="d-flex flex-wrap gap-2">
                            <Button size="sm" variant="danger" disabled={busy} autoFocus
                                onClick={() => resolve({ action: 'MERGE', targetUserId: Number(fallbackTarget) }, t('dataReview.done.merged'))}>
                                {t('dataReview.fallback.confirmButton')}
                            </Button>
                            <Button size="sm" variant="outline-secondary" disabled={busy} onClick={() => setMergeArmed(false)}>
                                {t('common.cancel')}
                            </Button>
                        </div>
                    </Alert>
                )}
            </details>
        );
    };

    const name = p => p ? `${p.last_name || p.lastName || ''} ${p.first_name || p.firstName || ''}`.trim() : '';
    // Table names from the database, in words (V47 cases).
    const tableName = table => t(`dataReview.table.${table}`, { defaultValue: table });

    const renderStep = () => {
        switch (item.kind) {
            case 'PERSON_WITHOUT_MEMBERSHIP': {
                const legacy = item.legacy || {};
                const submit = e => {
                    e.preventDefault();
                    resolve({ action: 'COMPLETE', person: form.person, membership: form.membership }, t('dataReview.done.completed'));
                };
                return (
                    <Row className="g-4">
                        <Col lg={4}>
                            <h3 className="h6">{t('dataReview.legacy')}</h3>
                            <Facts rows={[[t('common.lastName'), legacy.last_name], [t('common.firstName'), legacy.first_name], [t('common.fiscalCode'), legacy.fiscal_code],
                                [t('common.email'), legacy.email], [t('common.phone'), legacy.phone], [t('dataReview.birthDate'), legacy.birth_date],
                                [t('common.status'), legacy.membership_status], [t('dataReview.legacyType'), legacy.member_type],
                                [t('dataReview.legacyCreated'), legacy.created_at]]} />
                        </Col>
                        <Col lg={8}>
                            <Form onSubmit={submit}>
                                <h3 className="h6">{t('dataReview.person')}</h3>
                                {personForm}
                                <h3 className="h6 mt-3">{t('dataReview.membership')}</h3>
                                {membershipForm}
                                <div className="d-flex flex-wrap gap-2 mt-3">
                                    <Button type="submit" disabled={busy}>{t('dataReview.action.COMPLETE')}</Button>
                                    <Button variant="outline-secondary" disabled={busy}
                                        onClick={() => resolve({ action: 'KEEP', person: form.person }, t('dataReview.done.kept'))}>
                                        {t('dataReview.action.KEEP')}
                                    </Button>
                                </div>
                            </Form>
                            {fallback(members.filter(m => m.id !== item.entityId), m => `${m.lastName} ${m.firstName}${m.fiscalCode ? ` · ${m.fiscalCode}` : ''}`)}
                        </Col>
                    </Row>
                );
            }
            case 'POSSIBLE_DUPLICATE_PERSON':
                return (
                    <>
                        <Row className="g-4">
                            {[item.person, item.other].map((p, i) => (
                                <Col md={6} key={p?.id ?? i}>
                                    <Card className="h-100"><Card.Body>
                                        <h3 className="h6">{t(i === 0 ? 'dataReview.first' : 'dataReview.second')}</h3>
                                        <Facts rows={personRows(p, t)} />
                                    </Card.Body></Card>
                                </Col>
                            ))}
                        </Row>
                        <p className="small text-muted mt-3 mb-2">{t('dataReview.duplicateHint')}</p>
                        <Button disabled={busy} onClick={() => resolve({ action: 'DISTINCT' }, t('dataReview.done.distinct'))}>
                            {t('dataReview.action.DISTINCT')}
                        </Button>
                        {fallback([item.person, item.other].filter(Boolean), p => `${name(p)}${p.tax_code ? ` · ${p.tax_code}` : ''} (#${p.id})`)}
                    </>
                );
            case 'VOLUNTEER_WITHOUT_ASSOCIATION':
                return (
                    <>
                        <Facts rows={personRows(item.person, t)} />
                        <Button className="mt-3" disabled={busy} onClick={() => resolve({ action: 'ASSIGN' }, t('dataReview.done.assigned'))}>
                            {t('dataReview.action.ASSIGN', { association: shell?.currentAssociation?.nome || '' })}
                        </Button>
                    </>
                );
            case 'MEDICAL_CERTIFICATE_PERSON':
                return (
                    <>
                        <Facts rows={[[t('dataReview.certificate'), [item.certificate?.issue_date, item.certificate?.expiry_date].filter(Boolean).join(' → ')],
                            [t('dataReview.currentPerson'), name(item.person)], [t('dataReview.legacyPerson'), name(item.suggested)]]} />
                        <div className="d-flex flex-wrap gap-2 mt-3">
                            <Button disabled={busy} onClick={() => resolve({ action: 'CONFIRM' }, t('dataReview.done.confirmed'))}>
                                {t('dataReview.keepPerson', { name: name(item.person) })}
                            </Button>
                            {item.suggested && (
                                <Button variant="outline-primary" disabled={busy}
                                    onClick={() => resolve({ action: 'REASSIGN', targetUserId: item.suggested.id }, t('dataReview.done.reassigned'))}>
                                    {t('dataReview.movePerson', { name: name(item.suggested) })}
                                </Button>
                            )}
                        </div>
                        <Form.Group controlId="review-pick-person" className="mt-3 d-flex flex-wrap gap-2 align-items-end">
                            <div className="flex-grow-1">
                                <Form.Label htmlFor="data-review-field" className="small mb-1">{t('dataReview.otherPerson')}</Form.Label>
                                <Form.Select id="data-review-field" size="sm" value={pick} onChange={e => setPick(e.target.value)}>
                                    <option value="">{t('dataReview.fallback.choose')}</option>
                                    {members.map(m => <option key={m.id} value={m.id}>{m.lastName} {m.firstName}</option>)}
                                </Form.Select>
                            </div>
                            <Button size="sm" variant="outline-primary" disabled={busy || !pick}
                                onClick={() => resolve({ action: 'REASSIGN', targetUserId: Number(pick) }, t('dataReview.done.reassigned'))}>
                                {t('dataReview.assignTo')}
                            </Button>
                        </Form.Group>
                    </>
                );
            case 'ASSEMBLY_PARTICIPANT_LEGACY_ID':
                return (
                    <>
                        <Facts rows={[[t('dataReview.assembly'), [item.assembly?.title, item.assembly?.date].filter(Boolean).join(' · ')],
                            [t('dataReview.currentPerson'), name(item.current)], [t('dataReview.legacyPerson'), name(item.suggested)]]} />
                        <div className="d-flex flex-wrap gap-2 mt-3">
                            {item.current && (
                                <Button disabled={busy} onClick={() => resolve({ action: 'CONFIRM' }, t('dataReview.done.confirmed'))}>
                                    {t('dataReview.keepPerson', { name: name(item.current) })}
                                </Button>
                            )}
                            {item.suggested && (
                                <Button variant="outline-primary" disabled={busy}
                                    onClick={() => resolve({ action: 'REASSIGN', targetMembershipId: item.suggested.membership_id }, t('dataReview.done.reassigned'))}>
                                    {t('dataReview.movePerson', { name: name(item.suggested) })}
                                </Button>
                            )}
                        </div>
                        <Form.Group controlId="review-pick-membership" className="mt-3 d-flex flex-wrap gap-2 align-items-end">
                            <div className="flex-grow-1">
                                <Form.Label htmlFor="data-review-field-2" className="small mb-1">{t('dataReview.otherPerson')}</Form.Label>
                                <Form.Select id="data-review-field-2" size="sm" value={pick} onChange={e => setPick(e.target.value)}>
                                    <option value="">{t('dataReview.fallback.choose')}</option>
                                    {memberships.map(m => <option key={m.id} value={m.id}>{m.user?.lastName} {m.user?.firstName}</option>)}
                                </Form.Select>
                            </div>
                            <Button size="sm" variant="outline-primary" disabled={busy || !pick}
                                onClick={() => resolve({ action: 'REASSIGN', targetMembershipId: Number(pick) }, t('dataReview.done.reassigned'))}>
                                {t('dataReview.assignTo')}
                            </Button>
                        </Form.Group>
                    </>
                );
            case 'DUPLICATE_CARD_NUMBER': {
                const submit = e => {
                    e.preventDefault();
                    resolve({ action: 'CARD', membership: { cardNumber: form.membership.cardNumber } }, t('dataReview.done.card'));
                };
                return (
                    <>
                        <Facts rows={[[t('dataReview.member'), name(item.current)], [t('dataReview.oldCardNumber'), item.cardNumber],
                            [t('dataReview.cardHolder'), name(item.holder)]]} />
                        <Form onSubmit={submit} className="mt-3 d-flex flex-wrap gap-2 align-items-end">
                            <Form.Group controlId="review-card-number">
                                <Form.Label className="small mb-1 ag-required">{t('dataReview.field.cardNumber')}</Form.Label>
                                <Form.Control size="sm" required value={form.membership.cardNumber || ''}
                                    onChange={e => setMembership('cardNumber', e.target.value)} />
                            </Form.Group>
                            <Button size="sm" type="submit" disabled={busy || !(form.membership.cardNumber || '').trim()}>
                                {t('dataReview.action.CARD')}
                            </Button>
                            <Button size="sm" variant="outline-secondary" disabled={busy}
                                onClick={() => resolve({ action: 'CONFIRM' }, t('dataReview.done.noCard'))}>
                                {t('dataReview.action.NO_CARD')}
                            </Button>
                        </Form>
                    </>
                );
            }
            case 'DANGLING_REFERENCE': {
                const [column] = (item.details || '').split(' -> ');
                return (
                    <>
                        <Facts rows={[[t('dataReview.where'), `${tableName(item.entityType)} #${item.entityId}`],
                            [t('dataReview.link'), column], [t('dataReview.oldValue'), item.relatedId]]} />
                        <Button className="mt-3" disabled={busy} onClick={() => resolve({ action: 'CONFIRM' }, t('dataReview.done.acknowledged'))}>
                            {t('dataReview.action.ACKNOWLEDGE')}
                        </Button>
                    </>
                );
            }
            case 'PARKED_ROW': {
                const parked = item.parked || {};
                const data = parked.data && typeof parked.data === 'object' ? Object.entries(parked.data) : [];
                return (
                    <>
                        <Facts rows={[[t('dataReview.where'), `${tableName(parked.table_name || item.entityType)} #${parked.row_id ?? item.entityId}`],
                            [t('dataReview.reason'), parked.reason || item.details]]} />
                        {data.length > 0 && (
                            <details className="mt-3">
                                <summary className="small">{t('dataReview.parkedData')}</summary>
                                <Table size="sm" className="small mt-2 mb-0">
                                    <tbody>
                                        {data.map(([key, value]) => (
                                            <tr key={key}><th scope="row" className="fw-normal text-muted">{key}</th><td className="text-break">{value === null ? '—' : String(value)}</td></tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </details>
                        )}
                        <Button className="mt-3" disabled={busy} onClick={() => resolve({ action: 'CONFIRM' }, t('dataReview.done.acknowledged'))}>
                            {t('dataReview.action.ACKNOWLEDGE')}
                        </Button>
                    </>
                );
            }
            case 'ROW_WITHOUT_ASSOCIATION':
                return (
                    <>
                        <Facts rows={[[t('dataReview.where'), `${tableName(item.entityType)} #${item.entityId}`], [t('common.name'), item.label]]} />
                        <Button className="mt-3" disabled={busy} onClick={() => resolve({ action: 'ASSIGN' }, t('dataReview.done.assignedRow'))}>
                            {t('dataReview.action.ASSIGN', { association: shell?.currentAssociation?.nome || '' })}
                        </Button>
                    </>
                );
            case 'SUITE_LINK_PROPOSAL': {
                const link = item.link || {};
                return (
                    <>
                        <Facts rows={[[t('dataReview.suite.record'), link.label], [t('dataReview.suite.kind'), String(link.peer_type || item.details || '').replace(/[._]/g, ' ')],
                            [t('dataReview.suite.code'), link.code || '—'], [t('dataReview.suite.suggested'), item.suggested ? name(item.suggested) : t('dataReview.suite.noMatch')]]} />
                        <div className="d-flex flex-wrap gap-2 mt-3">
                            {item.suggested && (
                                <Button disabled={busy} onClick={() => resolve({ action: 'LINK', targetUserId: item.suggested.id }, t('dataReview.done.linked'))}>
                                    {t('dataReview.suite.linkTo', { name: name(item.suggested) })}
                                </Button>
                            )}
                            <Button variant={item.suggested ? 'outline-primary' : 'primary'} disabled={busy}
                                onClick={() => resolve({ action: 'REFERENCE' }, t('dataReview.done.referenced'))}>
                                {t('dataReview.action.REFERENCE')}
                            </Button>
                        </div>
                        <Form.Group controlId="review-pick-suite-person" className="mt-3 d-flex flex-wrap gap-2 align-items-end">
                            <div className="flex-grow-1">
                                <Form.Label htmlFor="data-review-field-suite" className="small mb-1">{t('dataReview.otherPerson')}</Form.Label>
                                <Form.Select id="data-review-field-suite" size="sm" value={pick} onChange={e => setPick(e.target.value)}>
                                    <option value="">{t('dataReview.fallback.choose')}</option>
                                    {members.map(m => <option key={m.id} value={m.id}>{m.lastName} {m.firstName}</option>)}
                                </Form.Select>
                            </div>
                            <Button size="sm" variant="outline-primary" disabled={busy || !pick}
                                onClick={() => resolve({ action: 'LINK', targetUserId: Number(pick) }, t('dataReview.done.linked'))}>
                                {t('dataReview.action.LINK')}
                            </Button>
                        </Form.Group>
                    </>
                );
            }
            case 'SUITE_EVENT_FAILED': {
                const event = item.event || {};
                return (
                    <>
                        <Facts rows={[[t('dataReview.suite.peer'), event.peer_label], [t('dataReview.suite.event'), event.type],
                            [t('dataReview.suite.attempts'), event.attempts], [t('dataReview.reason'), event.last_error || '—']]} />
                        <div className="d-flex flex-wrap gap-2 mt-3">
                            <Button disabled={busy} onClick={() => resolve({ action: 'RETRY' }, t('dataReview.done.retried'))}>
                                {t('dataReview.action.RETRY')}
                            </Button>
                            <Button variant="outline-secondary" disabled={busy} onClick={() => resolve({ action: 'CONFIRM' }, t('dataReview.done.acknowledged'))}>
                                {t('dataReview.action.ACKNOWLEDGE')}
                            </Button>
                        </div>
                    </>
                );
            }
            default:
                return <p className="text-muted">{item.details}</p>;
        }
    };

    return (
        <div className="fade-in ag-page-narrow" data-testid="data-review">
            <div className="mb-4">
                <p className="text-muted mb-0">{t('dataReview.subtitle')}</p>
            </div>
            {error && <Alert variant="danger" role="alert" dismissible onClose={() => setError('')}>{error}</Alert>}
            {notice && <Alert variant="success" role="status" dismissible onClose={() => setNotice('')}>{notice}</Alert>}

            {loading ? (
                <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>
            ) : !item ? (
                <Card className="border-0 shadow-sm"><Card.Body className="text-center py-5">
                    <CheckCircle2 size={40} className="text-success mb-3" aria-hidden="true" />
                    <h2 className="h5">{t('dataReview.emptyTitle')}</h2>
                    <p className="text-muted mb-0">{t('dataReview.emptyText')}</p>
                </Card.Body></Card>
            ) : (
                <Card className="border-0 shadow-sm">
                    <Card.Header className="bg-transparent pt-3">
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                            <Badge bg="primary-subtle" text="primary-emphasis" className="fw-normal">{t(`dataReview.kind.${item.kind}.label`)}</Badge>
                            <span className="small text-muted ms-auto" role="status">{t('dataReview.progress', { current: index + 1, total: items.length })}</span>
                        </div>
                        <ProgressBar now={((index + 1) / items.length) * 100} style={{ height: '4px' }} aria-hidden="true" />
                        <h2 className="h5 mt-3 mb-1">{t(`dataReview.kind.${item.kind}.title`)}</h2>
                        <p className="small text-muted mb-0">{t(`dataReview.kind.${item.kind}.help`)}</p>
                    </Card.Header>
                    <Card.Body onInput={onInput}>{renderStep()}</Card.Body>
                    <Card.Footer className="bg-transparent d-flex justify-content-between">
                        <Button variant="link" className="text-decoration-none" disabled={index === 0 || busy} onClick={() => move(-1)}>
                            <ChevronLeft size={16} aria-hidden="true" /> {t('dataReview.previous')}
                        </Button>
                        <Button variant="link" className="text-decoration-none" disabled={index >= items.length - 1 || busy} onClick={() => move(1)}>
                            {t('dataReview.later')} <ChevronRight size={16} aria-hidden="true" />
                        </Button>
                    </Card.Footer>
                </Card>
            )}

            {resolved.length > 0 && (
                <details className="mt-4">
                    <summary className="fw-semibold">{t('dataReview.resolvedTitle', { count: resolved.length })}</summary>
                    <Table size="sm" responsive className="mt-2 small">
                        <thead><tr><th scope="col">{t('dataReview.case')}</th><th scope="col">{t('dataReview.outcome')}</th><th scope="col">{t('dataReview.when')}</th></tr></thead>
                        <tbody>
                            {resolved.map(r => (
                                <tr key={r.id}>
                                    <td>{t(`dataReview.kind.${r.kind}.label`)}</td>
                                    <td>{t(`dataReview.resolution.${String(r.resolution || '').split(':')[0]}`, { defaultValue: r.resolution })}</td>
                                    <td>{r.resolvedAt ? new Date(`${r.resolvedAt}Z`).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }) : ''}</td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </details>
            )}
        </div>
    );
}
