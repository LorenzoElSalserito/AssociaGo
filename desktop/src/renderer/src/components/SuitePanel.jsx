import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Form, Modal, Spinner } from 'react-bootstrap';
import { KeyRound, Link2, Link2Off, Network, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { confirmAction, notify } from '../feedback';
import StatusChip from './StatusChip';
import { useUnsavedForm } from '../utils/unsavedForms';

const STEPS = ['intro', 'pair', 'import', 'done'];
const CODE_PATTERN = /^[A-HJ-KMNP-Z2-9]{8}$/;
const normalizeCode = (value) => (value || '').replace(/[\s-]/g, '').toUpperCase();
const formatTime = (iso, language) => (iso ? new Date(iso).toLocaleString(language, { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const formatDate = (iso, language) => (iso ? new Date(iso).toLocaleDateString(language, { dateStyle: 'long' }) : '—');
// The other app names its own kinds of data; shown as they come, made readable.
const typeLabel = (type) => type.replace(/[._]/g, ' ');
// An https address is on the local network: the pairing needs the other app's certificate fingerprint.
const isLanAddress = (value) => /^\s*https:/i.test(value || '');

/** A certificate fingerprint in groups of four, read as text by screen readers. */
function Fingerprint({ value, testId }) {
    return <code className="ag-fingerprint ag-tabular" data-testid={testId}>{value}</code>;
}

/**
 * Settings › Suite (administrators): pairing the association with LibrePM, on this computer or on the local
 * network, and the adoption wizard, which proposes LibrePM's records in "Complete the data". Each app works alone:
 * nothing here is needed.
 */
export default function SuitePanel({ navigate }) {
    const { t, i18n } = useTranslation();
    const [status, setStatus] = useState(null);
    const [error, setError] = useState(null);
    const [installed, setInstalled] = useState(false);
    const [wizard, setWizard] = useState(null);

    const load = useCallback(async () => {
        try {
            setStatus(await associago.suite.status());
            setError(null);
        } catch (e) {
            setError(e.message);
        }
    }, []);

    useEffect(() => {
        load();
        Promise.resolve(window.api?.isPeerInstalled?.()).then(found => setInstalled(Boolean(found))).catch(() => {});
    }, [load]);

    const unpair = async () => {
        const ok = await confirmAction({
            title: t('suite.unpairTitle'),
            message: t('suite.unpairMessage', { label: status.peer.label }),
            confirmLabel: t('suite.unpair'),
            danger: true,
        });
        if (!ok) return;
        try {
            await associago.suite.unpair(status.peer.id);
            notify.success(t('suite.unpaired'));
            await load();
        } catch (e) {
            setError(e.message);
        }
    };

    const peer = status?.peer;
    return (
        <Card className="border-0 shadow-sm" as="section" aria-labelledby="suite-title">
            <Card.Body>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                    <h2 id="suite-title" className="h6 mb-0"><Link2 size={18} className="me-2" aria-hidden="true" />{t('suite.title')}</h2>
                    {status && <StatusChip domain="suite" value={peer ? 'PAIRED' : 'NOT_PAIRED'}>{t(peer ? 'suite.state.PAIRED' : 'suite.state.NOT_PAIRED')}</StatusChip>}
                </div>
                <p className="text-muted small mb-3">{t('suite.intro')}</p>
                {error && <Alert variant="danger" role="alert" className="small py-2">{error}</Alert>}
                {!status && !error && <Spinner animation="border" size="sm" role="status"><span className="visually-hidden">{t('common.loading')}</span></Spinner>}
                {status && !peer && (
                    <>
                        {installed && <Alert variant="info" className="small py-2" data-testid="suite-installed">{t('suite.installedHint')}</Alert>}
                        <Button onClick={() => setWizard({ step: 'intro' })} data-testid="suite-start">
                            <Link2 size={16} className="me-2" aria-hidden="true" />{t('suite.start')}
                        </Button>
                    </>
                )}
                {peer && (
                    <>
                        <dl className="row small mb-3" data-testid="suite-peer">
                            <dt className="col-sm-4 fw-semibold">{t('suite.pairedWith')}</dt><dd className="col-sm-8 mb-1">{peer.label}</dd>
                            <dt className="col-sm-4 fw-semibold">{t('suite.pairedAt')}</dt><dd className="col-sm-8 mb-1">{formatTime(peer.pairedAt, i18n.language)}</dd>
                            <dt className="col-sm-4 fw-semibold">{t('suite.lastContact')}</dt><dd className="col-sm-8 mb-1">{formatTime(peer.lastContactAt, i18n.language)}</dd>
                            <dt className="col-sm-4 fw-semibold">{t('suite.references')}</dt><dd className="col-sm-8 mb-1">{status.links}</dd>
                            <dt className="col-sm-4 fw-semibold">{t('suite.pending')}</dt><dd className="col-sm-8 mb-1">{status.pending}</dd>
                            <dt className="col-sm-4 fw-semibold">{t('suite.connection')}</dt>
                            <dd className="col-sm-8 mb-1" data-testid="suite-peer-connection">{t(peer.lan ? 'suite.connectionLan' : 'suite.connectionLocal')}</dd>
                            {peer.lan && (
                                <>
                                    <dt className="col-sm-4 fw-semibold">{t('suite.peerFingerprint')}</dt>
                                    <dd className="col-sm-8 mb-0"><Fingerprint value={peer.certFingerprint} /></dd>
                                </>
                            )}
                        </dl>
                        {peer.certChangedAt && (
                            <Alert variant="danger" role="alert" className="small py-2" data-testid="suite-cert-changed">
                                {t('suite.certChanged', { time: formatTime(peer.certChangedAt, i18n.language) })}
                            </Alert>
                        )}
                        <div className="d-flex flex-wrap gap-2">
                            <Button variant="outline-primary" onClick={() => setWizard({ step: 'import' })} data-testid="suite-import">
                                <RefreshCw size={16} className="me-2" aria-hidden="true" />{t('suite.importAgain')}
                            </Button>
                            <Button variant="outline-danger" onClick={unpair}>
                                <Link2Off size={16} className="me-2" aria-hidden="true" />{t('suite.unpair')}
                            </Button>
                        </div>
                    </>
                )}
                {status?.history?.length > 0 && (
                    <details className="mt-3 small">
                        <summary>{t('suite.history', { count: status.history.length })}</summary>
                        <ul className="mb-0 mt-2">
                            {status.history.map(item => (
                                <li key={item.id}>{t('suite.historyItem', { label: item.label, from: formatTime(item.pairedAt, i18n.language), to: formatTime(item.revokedAt, i18n.language) })}</li>
                            ))}
                        </ul>
                    </details>
                )}
                <SuiteLanSection />
            </Card.Body>
            {wizard && <SuiteWizard start={wizard.step} onClose={() => { setWizard(null); load(); }} onChanged={load} navigate={navigate} />}
        </Card>
    );
}

function SuiteWizard({ start, onClose, onChanged, navigate }) {
    const { t, i18n } = useTranslation();
    const [step, setStep] = useState(start);
    const [mode, setMode] = useState('show');
    const [code, setCode] = useState(null);
    const [typed, setTyped] = useState('');
    const [address, setAddress] = useState('');
    const [discovered, setDiscovered] = useState(null);
    const [peerFingerprint, setPeerFingerprint] = useState(null);
    const [fingerprintConfirmed, setFingerprintConfirmed] = useState(false);
    const [types, setTypes] = useState(null);
    const [chosen, setChosen] = useState([]);
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const heading = useRef(null);

    useEffect(() => { heading.current?.focus(); }, [step]);

    // Pairing from this side: where LibrePM answers on this computer, when it is running.
    useEffect(() => {
        if (step !== 'pair') return;
        Promise.resolve(window.api?.discoverPeer?.()).then(found => {
            setDiscovered(found || null);
            if (found?.suiteBaseUrl) setAddress(current => current || found.suiteBaseUrl);
        }).catch(() => setDiscovered(null));
    }, [step]);

    // While a code is shown, LibrePM may type it at any moment: the state is read again every few seconds.
    useEffect(() => {
        if (step !== 'pair' || mode !== 'show' || !code) return undefined;
        const timer = setInterval(async () => {
            try {
                const status = await associago.suite.status();
                if (status.peer) {
                    clearInterval(timer);
                    notify.success(t('suite.paired', { label: status.peer.label }));
                    onChanged();
                    setStep('import');
                }
            } catch {
                // The next round tries again.
            }
        }, 3000);
        return () => clearInterval(timer);
    }, [step, mode, code, onChanged, t]);

    const run = async (task) => {
        setBusy(true);
        setError(null);
        try {
            await task();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    const showCode = () => run(async () => setCode(await associago.suite.pairingCode()));
    const lanAddress = isLanAddress(address);
    const changeAddress = (value) => {
        setAddress(value);
        setPeerFingerprint(null);
        setFingerprintConfirmed(false);
    };
    const readFingerprint = () => run(async () => {
        setFingerprintConfirmed(false);
        setPeerFingerprint((await associago.suite.lanFingerprint(address.trim())).certFingerprint);
    });
    const pairWith = (event) => {
        event.preventDefault();
        if (!CODE_PATTERN.test(normalizeCode(typed))) {
            setError(t('suite.codeFormat'));
            return;
        }
        run(async () => {
            const peer = await associago.suite.pairWith(normalizeCode(typed), address.trim(), lanAddress ? peerFingerprint : undefined);
            notify.success(t('suite.paired', { label: peer.label }));
            onChanged();
            setStep('import');
        });
    };
    const readTypes = () => run(async () => {
        const found = await associago.suite.fetchTypes() || [];
        setTypes(found);
        setChosen(found.filter(item => item.count > item.linked + item.proposed).map(item => item.type));
    });
    const propose = () => run(async () => {
        setResult(await associago.suite.propose(chosen));
        onChanged();
        setStep('done');
    });

    const index = STEPS.indexOf(step);
    return (
        <Modal show onHide={() => !busy && onClose()} centered size="lg" aria-labelledby="suite-wizard-title" backdrop={busy ? 'static' : true}>
            <Modal.Header closeButton={!busy}>
                <Modal.Title id="suite-wizard-title" className="h5">{t('suite.wizardTitle')}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <p className="small text-muted mb-2" aria-live="polite">{t('suite.stepOf', { current: index + 1, total: STEPS.length })}</p>
                <h3 className="h6" tabIndex={-1} ref={heading}>{t(`suite.steps.${step}.title`)}</h3>
                {error && <Alert variant="danger" role="alert" className="small py-2">{error}</Alert>}

                {step === 'intro' && (
                    <>
                        <p>{t('suite.steps.intro.text')}</p>
                        <ul className="small">
                            <li>{t('suite.steps.intro.travels')}</li>
                            <li>{t('suite.steps.intro.never')}</li>
                            <li>{t('suite.steps.intro.alone')}</li>
                        </ul>
                    </>
                )}

                {step === 'pair' && (
                    <>
                        <Form.Group as="fieldset" className="mb-3">
                            <legend className="fs-6 fw-semibold">{t('suite.steps.pair.how')}</legend>
                            <Form.Check type="radio" name="suite-pair-mode" id="suite-pair-show" label={t('suite.steps.pair.show')}
                                checked={mode === 'show'} onChange={() => { setMode('show'); setError(null); }} />
                            <Form.Check type="radio" name="suite-pair-mode" id="suite-pair-type" label={t('suite.steps.pair.type')}
                                checked={mode === 'type'} onChange={() => { setMode('type'); setError(null); }} />
                        </Form.Group>
                        {mode === 'show' && (code ? (
                            <div className="text-center p-3 rounded border" data-testid="suite-code-box">
                                <p className="small mb-1">{t('suite.steps.pair.codeHint')}</p>
                                <p className="ag-tabular fs-3 fw-semibold mb-1" data-testid="suite-code" aria-label={t('suite.steps.pair.codeLabel', { code: code.code.split('').join(' ') })}>
                                    {code.code.slice(0, 4)}-{code.code.slice(4)}
                                </p>
                                <p className="small text-muted mb-0">{t('suite.steps.pair.expires', { time: new Date(code.expiresAt).toLocaleTimeString(i18n.language, { timeStyle: 'short' }) })}</p>
                                {code.lanBaseUrl && (
                                    <div className="text-start small border-top mt-3 pt-2" data-testid="suite-code-lan">
                                        <p className="mb-1">{t('suite.steps.pair.lanHint')}</p>
                                        <dl className="row mb-0">
                                            <dt className="col-sm-3 fw-semibold">{t('suite.steps.pair.lanAddress')}</dt>
                                            <dd className="col-sm-9 mb-1"><code className="ag-tabular">{code.lanBaseUrl}</code></dd>
                                            <dt className="col-sm-3 fw-semibold">{t('suite.steps.pair.lanFingerprint')}</dt>
                                            <dd className="col-sm-9 mb-0"><Fingerprint value={code.certFingerprint} /></dd>
                                        </dl>
                                    </div>
                                )}
                                <p className="small text-muted mb-0 mt-2" role="status"><Spinner animation="grow" size="sm" className="me-2" aria-hidden="true" />{t('suite.steps.pair.waiting')}</p>
                            </div>
                        ) : (
                            <Button onClick={showCode} disabled={busy} data-testid="suite-show-code">{t('suite.steps.pair.showButton')}</Button>
                        ))}
                        {mode === 'type' && (
                            <Form onSubmit={pairWith} noValidate>
                                {!discovered && <Alert variant="warning" className="small py-2">{t('suite.steps.pair.notRunning')}</Alert>}
                                <Form.Group controlId="suite-typed-code" className="mb-3">
                                    <Form.Label className="fw-semibold">{t('suite.steps.pair.codeField')}</Form.Label>
                                    <Form.Control value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" spellCheck={false}
                                        maxLength={12} className="ag-tabular" aria-describedby="suite-typed-code-hint" />
                                    <Form.Text id="suite-typed-code-hint">{t('suite.steps.pair.codeFieldHint')}</Form.Text>
                                </Form.Group>
                                <details className="mb-3 small" open={!discovered}>
                                    <summary>{t('suite.steps.pair.address')}</summary>
                                    <Form.Group controlId="suite-address" className="mt-2">
                                        <Form.Label className="small">{t('suite.steps.pair.addressField')}</Form.Label>
                                        <Form.Control size="sm" value={address} onChange={e => changeAddress(e.target.value)}
                                            spellCheck={false} aria-describedby="suite-address-hint" />
                                        <Form.Text id="suite-address-hint">{t('suite.steps.pair.addressHint')}</Form.Text>
                                    </Form.Group>
                                </details>
                                {lanAddress && (
                                    <div className="mb-3 p-3 rounded border" data-testid="suite-peer-fingerprint">
                                        {!peerFingerprint ? (
                                            <Button variant="outline-primary" size="sm" onClick={readFingerprint} disabled={busy} data-testid="suite-read-fingerprint">
                                                <KeyRound size={16} className="me-2" aria-hidden="true" />{t('suite.steps.pair.readFingerprint')}
                                            </Button>
                                        ) : (
                                            <>
                                                <p className="small fw-semibold mb-1">{t('suite.steps.pair.peerFingerprint')}</p>
                                                <p className="mb-2"><Fingerprint value={peerFingerprint} testId="suite-peer-fingerprint-value" /></p>
                                                <p className="small text-muted mb-2" id="suite-compare-hint">{t('suite.steps.pair.compare')}</p>
                                                <Form.Check type="checkbox" id="suite-fingerprint-confirm" checked={fingerprintConfirmed}
                                                    onChange={e => setFingerprintConfirmed(e.target.checked)} aria-describedby="suite-compare-hint"
                                                    label={t('suite.steps.pair.confirmFingerprint')} />
                                            </>
                                        )}
                                    </div>
                                )}
                                <Button type="submit" disabled={busy || !typed.trim() || !address.trim() || (lanAddress && !fingerprintConfirmed)} data-testid="suite-pair-submit">{t('suite.steps.pair.submit')}</Button>
                            </Form>
                        )}
                    </>
                )}

                {step === 'import' && (
                    <>
                        <p>{t('suite.steps.import.text')}</p>
                        {!types && <Button onClick={readTypes} disabled={busy} data-testid="suite-read">{busy ? <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" /> : null}{t('suite.steps.import.read')}</Button>}
                        {types && types.length === 0 && <Alert variant="info" className="small py-2">{t('suite.steps.import.nothing')}</Alert>}
                        {types && types.length > 0 && (
                            <Form.Group as="fieldset">
                                <legend className="fs-6 fw-semibold">{t('suite.steps.import.choose')}</legend>
                                {types.map(item => (
                                    <Form.Check key={item.type} id={`suite-type-${item.type}`} type="checkbox"
                                        label={t('suite.steps.import.typeLine', { type: typeLabel(item.type), count: item.count, linked: item.linked, proposed: item.proposed })}
                                        checked={chosen.includes(item.type)}
                                        onChange={e => setChosen(current => e.target.checked ? [...current, item.type] : current.filter(type => type !== item.type))} />
                                ))}
                                <Form.Text>{t('suite.steps.import.chooseHint')}</Form.Text>
                            </Form.Group>
                        )}
                    </>
                )}

                {step === 'done' && result && (
                    <p role="status" data-testid="suite-result">{t('suite.steps.done.text', { count: result.proposals, matched: result.matched })}</p>
                )}
            </Modal.Body>
            <Modal.Footer>
                {step === 'intro' && <Button onClick={() => setStep('pair')}>{t('suite.next')}</Button>}
                {step === 'import' && types && types.length > 0 && (
                    <Button onClick={propose} disabled={busy || chosen.length === 0} data-testid="suite-propose">{t('suite.steps.import.propose')}</Button>
                )}
                {step === 'import' && (!types || types.length === 0) && (
                    <Button variant="outline-secondary" onClick={onClose} disabled={busy}>{t('suite.later')}</Button>
                )}
                {step === 'done' && (
                    <>
                        <Button variant="outline-secondary" onClick={onClose}>{t('common.close')}</Button>
                        {result?.proposals > 0 && <Button onClick={() => { onClose(); navigate?.('data-review'); }}>{t('suite.steps.done.open')}</Button>}
                    </>
                )}
                {step === 'pair' && <Button variant="outline-secondary" onClick={onClose} disabled={busy}>{t('common.cancel')}</Button>}
            </Modal.Footer>
        </Modal>
    );
}

/**
 * Settings › Suite › Local network: one switch for this installation, turned on by an administrator after reading the
 * warning, at one of this computer's private addresses. It shows the address and the certificate fingerprint the other
 * app compares, the certificate's expiry and "New certificate", which ends the pairings made on the local network.
 */
function SuiteLanSection() {
    const { t, i18n } = useTranslation();
    const [lan, setLan] = useState(null);
    const [address, setAddress] = useState('');
    const [port, setPort] = useState('47811');
    const [acknowledged, setAcknowledged] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const apply = useCallback((view) => {
        setLan(view);
        setAddress(current => current || view.address || view.candidates?.[0] || '');
        if (view.port) setPort(String(view.port));
    }, []);

    useEffect(() => {
        associago.suite.lan().then(apply).catch(e => setError(e.message));
    }, [apply]);

    const run = async (task) => {
        setBusy(true);
        setError(null);
        try {
            await task();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };
    const turnOn = (event) => {
        event.preventDefault();
        run(async () => {
            apply(await associago.suite.setLan({ enabled: true, address, port: Number(port), acknowledged }));
            setAcknowledged(false);
            notify.success(t('suite.lan.turnedOn'));
        });
    };
    const turnOff = () => run(async () => {
        apply(await associago.suite.setLan({ enabled: false }));
        notify.success(t('suite.lan.turnedOff'));
    });
    const regenerate = async () => {
        const ok = await confirmAction({
            title: t('suite.lan.regenerateTitle'),
            message: t('suite.lan.regenerateMessage'),
            confirmLabel: t('suite.lan.regenerate'),
            danger: true,
        });
        if (!ok) return;
        run(async () => {
            const view = await associago.suite.regenerateLan();
            apply(view);
            notify.success(t('suite.lan.regenerated', { count: view.endedPairings }));
        });
    };

    const on = Boolean(lan?.listening);
    const { onInput } = useUnsavedForm(!on);
    return (
        <section className="border-top mt-4 pt-3" aria-labelledby="suite-lan-title" data-testid="suite-lan">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                <h3 id="suite-lan-title" className="h6 mb-0"><Network size={18} className="me-2" aria-hidden="true" />{t('suite.lan.title')}</h3>
                {lan && <StatusChip domain="suiteLan" value={on ? 'ON' : 'OFF'}>{t(on ? 'suite.lan.state.ON' : 'suite.lan.state.OFF')}</StatusChip>}
            </div>
            <p className="text-muted small mb-3">{t('suite.lan.intro')}</p>
            {error && <Alert variant="danger" role="alert" className="small py-2">{error}</Alert>}
            {!lan && !error && <Spinner animation="border" size="sm" role="status"><span className="visually-hidden">{t('common.loading')}</span></Spinner>}
            {lan && lan.enabled && !on && <Alert variant="warning" className="small py-2">{t('suite.lan.startFailed')}</Alert>}
            {lan && on && (
                <>
                    <dl className="row small mb-3" data-testid="suite-lan-on">
                        <dt className="col-sm-4 fw-semibold">{t('suite.lan.baseUrl')}</dt>
                        <dd className="col-sm-8 mb-1"><code className="ag-tabular" data-testid="suite-lan-url">{lan.baseUrl}</code></dd>
                        <dt className="col-sm-4 fw-semibold">{t('suite.lan.fingerprint')}</dt>
                        <dd className="col-sm-8 mb-1">
                            <Fingerprint value={lan.fingerprint} testId="suite-lan-fingerprint" />
                            <div className="text-muted mt-1">{t('suite.lan.fingerprintHint')}</div>
                        </dd>
                        <dt className="col-sm-4 fw-semibold">{t('suite.lan.expires')}</dt>
                        <dd className="col-sm-8 mb-0">{formatDate(lan.expiresAt, i18n.language)}</dd>
                    </dl>
                    {lan.expiresSoon && <Alert variant="warning" className="small py-2">{t('suite.lan.expiresSoon', { date: formatDate(lan.expiresAt, i18n.language) })}</Alert>}
                    <div className="d-flex flex-wrap gap-2">
                        <Button variant="outline-primary" onClick={regenerate} disabled={busy} data-testid="suite-lan-regenerate">
                            <KeyRound size={16} className="me-2" aria-hidden="true" />{t('suite.lan.regenerate')}
                        </Button>
                        <Button variant="outline-secondary" onClick={turnOff} disabled={busy} data-testid="suite-lan-off">{t('suite.lan.turnOff')}</Button>
                    </div>
                </>
            )}
            {lan && !on && (lan.candidates.length === 0 ? (
                <Alert variant="info" className="small py-2" data-testid="suite-lan-no-address">{t('suite.lan.noAddress')}</Alert>
            ) : (
                <Form onSubmit={turnOn} onInput={onInput} noValidate data-testid="suite-lan-form">
                    <div className="row g-3 mb-3">
                        <Form.Group controlId="suite-lan-address" className="col-sm-8">
                            <Form.Label className="fw-semibold small">{t('suite.lan.address')}</Form.Label>
                            <Form.Select size="sm" value={address} onChange={e => setAddress(e.target.value)}>
                                {lan.candidates.map(candidate => <option key={candidate} value={candidate}>{candidate}</option>)}
                            </Form.Select>
                        </Form.Group>
                        <Form.Group controlId="suite-lan-port" className="col-sm-4">
                            <Form.Label className="fw-semibold small">{t('suite.lan.port')}</Form.Label>
                            <Form.Control size="sm" type="number" min={1024} max={65535} value={port} onChange={e => setPort(e.target.value)}
                                className="ag-tabular" aria-describedby="suite-lan-port-hint" />
                            <Form.Text id="suite-lan-port-hint">{t('suite.lan.portHint')}</Form.Text>
                        </Form.Group>
                    </div>
                    <Alert variant="warning" className="small" data-testid="suite-lan-warning">
                        <p className="fw-semibold mb-1">{t('suite.lan.warningTitle')}</p>
                        <p className="mb-2">{t('suite.lan.warning')}</p>
                        <Form.Check type="checkbox" id="suite-lan-acknowledge" checked={acknowledged}
                            onChange={e => setAcknowledged(e.target.checked)} label={t('suite.lan.acknowledge')} />
                    </Alert>
                    <Button type="submit" disabled={busy || !acknowledged || !address} data-testid="suite-lan-on-submit">
                        {busy ? <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" /> : <Network size={16} className="me-2" aria-hidden="true" />}
                        {t('suite.lan.turnOn')}
                    </Button>
                </Form>
            ))}
        </section>
    );
}
