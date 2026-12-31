import { useCallback, useEffect, useId, useState } from 'react';
import { Alert, Button, Card, Form, Modal, Spinner } from 'react-bootstrap';
import { Bot, Copy, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { confirmAction, notify } from '../feedback';
import { ASSISTANTS, assistantConfig } from '../utils/assistantConfig';
import StatusChip from './StatusChip';
import { askToLeave, useUnsavedChanges, useUnsavedForm } from '../utils/unsavedForms';

// Names of products are not translated.
const NAMES = { 'claude-code': 'Claude Code', 'claude-desktop': 'Claude Desktop', codex: 'Codex', gemini: 'Gemini CLI' };
const DURATIONS = [7, 30, 90, 365];
const PEOPLE = 'people:read';
const canCreate = (scope) => scope.endsWith(':write');
const scopeKey = (scope) => scope.replace(':', '_');

/**
 * Settings › AI assistants: the association's switches (administrators) and the personal connections of the signed-in
 * account. AssociaGo never starts an assistant: it prepares what to paste in it.
 */
export default function AssistantsPanel() {
    const { t, i18n } = useTranslation();
    const [status, setStatus] = useState(null);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const [connecting, setConnecting] = useState(false);

    const load = useCallback(async () => {
        try {
            setStatus(await associago.assistants.status());
            setError(null);
        } catch (e) {
            setError(e.message);
        }
    }, []);
    useEffect(() => { load(); }, [load]);

    const save = async (settings, message) => {
        setBusy(true);
        try {
            setStatus(await associago.assistants.update(settings));
            setError(null);
            notify.success(message);
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };
    const switchOn = async (on) => {
        if (on && !await confirmAction({
            title: t('assistants.onTitle'),
            message: [t('assistants.provider'), t('assistants.canRead'), t('assistants.never')].join('\n\n'),
            confirmLabel: t('assistants.turnOn'),
        })) return;
        await save({ enabled: on, peopleAllowed: false }, t(on ? 'assistants.turnedOn' : 'assistants.turnedOff'));
    };
    const allowPeople = async (allowed) => {
        if (allowed && !await confirmAction({
            title: t('assistants.peopleTitle'),
            message: [t('assistants.peopleHint'), t('assistants.provider')].join('\n\n'),
            confirmLabel: t('assistants.peopleConfirm'),
        })) return;
        await save({ enabled: true, peopleAllowed: allowed }, t(allowed ? 'assistants.peopleOn' : 'assistants.peopleOff'));
    };
    const revoke = async (connection) => {
        const ok = await confirmAction({
            title: t('assistants.revokeTitle', { name: connection.name }),
            message: t('assistants.revokeMessage'),
            confirmLabel: t('assistants.revoke'),
            danger: true,
        });
        if (!ok) return;
        try {
            await associago.assistants.revoke(connection.id);
            notify.success(t('assistants.revoked'));
        } catch (e) {
            notify.error(e);
        }
        await load();
    };

    // The backend stores UTC without an offset.
    const day = (value) => new Date(`${value}Z`).toLocaleDateString(i18n.language, { dateStyle: 'medium' });
    const on = Boolean(status?.enabled);
    return (
        <Card className="border-0 shadow-sm" as="section" aria-labelledby="assistants-title" data-testid="assistants">
            <Card.Body>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                    <h2 id="assistants-title" className="h6 mb-0"><Bot size={18} className="me-2" aria-hidden="true" />{t('assistants.title')}</h2>
                    {status && <StatusChip domain="assistants" value={on ? 'ON' : 'OFF'}>{t(on ? 'assistants.state.ON' : 'assistants.state.OFF')}</StatusChip>}
                </div>
                <p className="text-muted small mb-3">{t('assistants.intro')}</p>
                {error && (
                    <Alert variant="danger" role="alert" className="small py-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <span>{error}</span>
                        {!status && <Button size="sm" variant="outline-danger" onClick={load}>{t('common.retry')}</Button>}
                    </Alert>
                )}
                {!status && !error && <Spinner animation="border" size="sm" role="status"><span className="visually-hidden">{t('common.loading')}</span></Spinner>}

                {status?.canManage && (
                    <div className="mb-3">
                        <Form.Check type="switch" id="assistants-enabled" checked={on} disabled={busy} onChange={e => switchOn(e.target.checked)}
                            aria-describedby="assistants-enabled-hint" label={t('assistants.enable')} />
                        <Form.Text id="assistants-enabled-hint" className="d-block">{t('assistants.never')}</Form.Text>
                        {on && (
                            <>
                                <Form.Check type="switch" id="assistants-people" className="mt-3" checked={status.peopleAllowed} disabled={busy}
                                    onChange={e => allowPeople(e.target.checked)} aria-describedby="assistants-people-hint" label={t('assistants.people')} />
                                <Form.Text id="assistants-people-hint" className="d-block">{t('assistants.peopleHint')}</Form.Text>
                            </>
                        )}
                    </div>
                )}
                {status && !on && !status.canManage && <p className="mb-0" data-testid="assistants-ask">{t('assistants.askAdministrator')}</p>}

                {status && (on || status.tokens.length > 0) && (
                    <section className="border-top mt-4 pt-3" aria-labelledby="assistants-connections">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                            <h3 id="assistants-connections" className="h6 mb-0">{t('assistants.connections')}</h3>
                            {on && <Button onClick={() => setConnecting(true)}><Plus size={16} className="me-2" aria-hidden="true" />{t('assistants.new')}</Button>}
                        </div>
                        {!on && <p className="small text-muted">{t('assistants.stopped')}</p>}
                        {status.tokens.length === 0 ? <p className="text-muted small mb-0">{t('assistants.empty')}</p> : (
                            <ul className="list-unstyled mb-0">
                                {status.tokens.map(connection => (
                                    <li key={connection.id} className="d-flex flex-wrap justify-content-between align-items-start gap-2 py-3 border-top">
                                        <div className="flex-grow-1" style={{ flexBasis: '16rem' }}>
                                            <div className="fw-semibold text-break">{connection.name} <span className="text-muted small fw-normal ag-tabular">…{connection.hint}</span></div>
                                            <div className="small">{connection.scopes.map(scope => t(`assistants.scope.${scopeKey(scope)}`)).join(' · ')}</div>
                                            <div className="small text-muted">
                                                {t('assistants.expires', { date: day(connection.expiresAt) })}
                                                {' · '}{connection.lastUsedAt ? t('assistants.lastUsed', { date: day(connection.lastUsedAt) }) : t('assistants.neverUsed')}
                                            </div>
                                        </div>
                                        <Button size="sm" variant="outline-danger" onClick={() => revoke(connection)}>
                                            {t('assistants.revoke')}<span className="visually-hidden"> {connection.name}</span>
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                )}
            </Card.Body>
            {connecting && <ConnectionDialog scopes={status.scopes} onCreated={load} onClose={() => setConnecting(false)} />}
        </Card>
    );
}

/** A new connection: what the assistant may do, then what to paste in it. The key is shown this one time. */
function ConnectionDialog({ scopes, onCreated, onClose }) {
    const { t } = useTranslation();
    const id = useId();
    const [assistant, setAssistant] = useState(ASSISTANTS[0]);
    const [typedName, setTypedName] = useState(null);
    // Data about people is chosen on purpose, like what creates something.
    const [chosen, setChosen] = useState(() => scopes.filter(scope => !canCreate(scope) && scope !== PEOPLE));
    const [days, setDays] = useState(90);
    const [tried, setTried] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [config, setConfig] = useState(null);
    const [copied, setCopied] = useState(false);
    const [copyFailed, setCopyFailed] = useState(false);

    const product = NAMES[assistant] ?? t('assistants.other');
    const name = typedName ?? product;
    const nameMissing = tried && !name.trim();
    const nothingChosen = tried && chosen.length === 0;

    const create = async (event) => {
        event.preventDefault();
        setTried(true);
        if (!name.trim() || chosen.length === 0) return;
        setBusy(true);
        setError(null);
        try {
            // First the command: a key nobody can use would stay in the list.
            const launch = await window.api?.assistantLaunch?.();
            if (!launch) throw new Error(t('assistants.launchFailed'));
            const { token } = await associago.assistants.connect({ name: name.trim(), scopes: chosen, days });
            setConfig(assistantConfig(assistant, { ...launch, env: { ...launch.env, ASSOCIAGO_TOKEN: token } }));
            onCreated();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(config);
            setCopied(true);
            setCopyFailed(false);
        } catch {
            setCopyFailed(true);
        }
    };
    const { onInput, written } = useUnsavedForm(!config);
    useUnsavedChanges(Boolean(config && !copied)); // the key is shown only here
    const close = async () => {
        if (busy) return;
        if (written() && !await askToLeave(t)) return;
        if (config && !copied && !await confirmAction({
            title: t('assistants.closeTitle'),
            message: t('assistants.closeMessage'),
            confirmLabel: t('assistants.closeAnyway'),
            danger: true,
        })) return;
        onClose();
    };

    const group = (title, offered) => offered.length > 0 && (
        <Form.Group as="fieldset" className="mb-3">
            <legend className="fs-6 fw-semibold">{title}</legend>
            {offered.map(scope => (
                <Form.Check key={scope} type="checkbox" id={`${id}-${scopeKey(scope)}`} label={t(`assistants.scope.${scopeKey(scope)}`)}
                    checked={chosen.includes(scope)}
                    onChange={e => setChosen(current => (e.target.checked ? [...current, scope] : current.filter(other => other !== scope)))} />
            ))}
        </Form.Group>
    );

    return (
        <Modal show onHide={close} onInput={onInput} backdrop="static" centered aria-labelledby={`${id}-title`}>
            <Modal.Header closeButton closeLabel={t('common.close')}>
                <Modal.Title id={`${id}-title`}>{t('assistants.new')}</Modal.Title>
            </Modal.Header>
            {!config && (
                <Form onSubmit={create} noValidate>
                    <Modal.Body>
                        {error && <Alert variant="danger" role="alert" className="small py-2">{error}</Alert>}
                        <Form.Group controlId={`${id}-assistant`} className="mb-3">
                            <Form.Label className="fw-semibold">{t('assistants.assistant')}</Form.Label>
                            <Form.Select value={assistant} onChange={e => setAssistant(e.target.value)} autoFocus>
                                {ASSISTANTS.map(key => <option key={key} value={key}>{NAMES[key] ?? t('assistants.other')}</option>)}
                            </Form.Select>
                        </Form.Group>
                        <Form.Group controlId={`${id}-name`} className="mb-3">
                            <Form.Label className="fw-semibold">{t('assistants.name')}</Form.Label>
                            <Form.Control value={name} maxLength={80} autoComplete="off" onChange={e => setTypedName(e.target.value)}
                                isInvalid={nameMissing} aria-describedby={nameMissing ? `${id}-name-error` : undefined} />
                            <Form.Control.Feedback type="invalid" id={`${id}-name-error`}>{t('assistants.nameMissing')}</Form.Control.Feedback>
                        </Form.Group>
                        {group(t('assistants.mayRead'), scopes.filter(scope => !canCreate(scope)))}
                        {group(t('assistants.mayCreate'), scopes.filter(canCreate))}
                        {nothingChosen && <p role="alert" className="small text-danger">{t('assistants.nothingChosen')}</p>}
                        <Form.Group controlId={`${id}-days`}>
                            <Form.Label className="fw-semibold">{t('assistants.duration')}</Form.Label>
                            <Form.Select value={days} onChange={e => setDays(Number(e.target.value))}>
                                {DURATIONS.map(count => <option key={count} value={count}>{t('assistants.days', { count })}</option>)}
                            </Form.Select>
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="outline-secondary" onClick={onClose} disabled={busy}>{t('common.cancel')}</Button>
                        <Button type="submit" disabled={busy}>
                            {busy && <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />}{t('assistants.create')}
                        </Button>
                    </Modal.Footer>
                </Form>
            )}
            {config && (
                <>
                    <Modal.Body>
                        <Alert variant="warning" role="status" className="small py-2">{t('assistants.copyNow')}</Alert>
                        <p id={`${id}-where`}>{t(`assistants.where.${assistant.replace('-', '_')}`)}</p>
                        <Form.Group controlId={`${id}-config`} className="mb-2">
                            <Form.Label className="fw-semibold">{t('assistants.config', { name: product })}</Form.Label>
                            <Form.Control as="textarea" rows={8} readOnly autoFocus value={config} spellCheck={false} className="font-monospace small"
                                aria-describedby={`${id}-where`} onFocus={e => e.target.select()} onCopy={() => setCopied(true)} data-testid="assistants-config" />
                        </Form.Group>
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                            <Button variant="outline-primary" onClick={copy}><Copy size={16} className="me-2" aria-hidden="true" />{t('assistants.copy')}</Button>
                            <span role="status" className={`small ${copyFailed ? 'text-danger' : 'text-muted'}`}>
                                {copyFailed ? t('assistants.copyFailed') : copied ? t('assistants.copied') : ''}
                            </span>
                        </div>
                        <p className="small text-muted mb-0">{t('assistants.keepOpen')}</p>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button onClick={close}>{t('assistants.done')}</Button>
                    </Modal.Footer>
                </>
            )}
        </Modal>
    );
}
