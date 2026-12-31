import { useEffect, useId, useState } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { FolderOpen, PlugZap, Save, ShieldCheck, UploadCloud } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { WEBDAV_PRESETS } from '../utils/remoteStorage';
import { useUnsavedChanges } from '../utils/unsavedForms';

const EMPTY = {
    enabled: false, provider: 'webdav', url: '', username: '', password: '', path: '', folder: 'Suite',
    pinnedFingerprint: null, copyBackups: true, copyDocuments: true,
};

const fromView = (view) => ({
    ...EMPTY,
    enabled: view.enabled, provider: view.provider || 'webdav', url: view.url || '', username: view.username || '',
    path: view.path || '', folder: view.folder || 'Suite', pinnedFingerprint: view.pinnedFingerprint || null,
    copyBackups: view.copyBackups, copyDocuments: view.copyDocuments,
});

// Copies of backups and exported documents on the user's own server (WebDAV: Nextcloud, NAS, pCloud…) or
// in a folder that a cloud's desktop client keeps in sync (Google Drive, OneDrive, Dropbox, iCloud Drive…).
// The settings belong to this installation, like the database ones; the password never comes back.
export default function RemoteStoragePanel() {
    const { t, i18n } = useTranslation();
    const id = useId();
    const [view, setView] = useState(null);
    const [draft, setDraft] = useState(EMPTY);
    const [preset, setPreset] = useState('custom');
    const [folders, setFolders] = useState([]);
    const [result, setResult] = useState(null);
    const [trust, setTrust] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);
    useUnsavedChanges(view !== null && JSON.stringify(draft) !== JSON.stringify(fromView(view)));
    const canChoose = typeof window !== 'undefined' && window.api?.chooseSyncedFolder;

    const when = (value) => value ? new Date(`${value}Z`).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }) : '';
    const set = (field) => (event) => {
        const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
        setDraft(d => ({ ...d, [field]: value }));
        setResult(null);
    };
    const show = (next) => {
        setView(next);
        setDraft(fromView(next));
    };

    useEffect(() => {
        associago.remoteStorage.get().then(show).catch(e => setMessage({ variant: 'danger', text: e.message }));
        associago.remoteStorage.folders().then(setFolders).catch(() => setFolders([]));
    }, []);

    const payload = (enabled) => ({
        ...draft,
        enabled,
        pinnedFingerprint: trust && result?.tlsFingerprint ? result.tlsFingerprint : draft.pinnedFingerprint,
    });

    const run = async (action, success) => {
        setBusy(true);
        setMessage(null);
        try {
            await action();
            if (success) setMessage({ variant: 'success', text: success });
        } catch (e) {
            setMessage({ variant: 'danger', text: e.message });
        } finally {
            setBusy(false);
        }
    };

    const test = () => run(async () => {
        const answer = await associago.remoteStorage.test(payload(true));
        setResult(answer);
        setTrust(false);
    });
    const save = (event) => {
        event.preventDefault();
        return run(async () => {
            show(await associago.remoteStorage.save(payload(true)));
            setResult(null);
            setTrust(false);
        }, t('remoteStorage.saved'));
    };
    const pause = () => run(async () => show(await associago.remoteStorage.save(payload(false))), t('remoteStorage.paused'));
    const forget = () => run(async () => {
        show(await associago.remoteStorage.remove());
        setResult(null);
        setPreset('custom');
    }, t('remoteStorage.forgotten'));
    const choose = async () => {
        const chosen = await window.api.chooseSyncedFolder();
        if (chosen) {
            setDraft(d => ({ ...d, path: chosen }));
            setResult(null);
        }
    };
    const usePreset = (event) => {
        const next = WEBDAV_PRESETS.find(p => p.id === event.target.value);
        setPreset(next.id);
        if (next.url) setDraft(d => ({ ...d, url: next.url }));
        setResult(null);
    };

    const webdav = draft.provider === 'webdav';
    const insecure = webdav && /^http:\/\//i.test(draft.url.trim());
    const certificate = result && ['untrustedCertificate', 'certificateChanged'].includes(result.error) && result.tlsFingerprint;
    const status = () => {
        if (!view?.configured) return t('remoteStorage.notConfigured');
        if (!view.enabled) return t('remoteStorage.off');
        return view.lastSuccessAt
            ? t('remoteStorage.lastCopy', { date: when(view.lastSuccessAt), file: view.lastFile })
            : t('remoteStorage.noCopyYet');
    };

    return (
        <Form className="ag-remote-storage mt-3 pt-3 border-top" onSubmit={save} aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`} className="h6 d-flex align-items-center gap-2 mb-1">
                <UploadCloud size={16} aria-hidden="true" />{t('remoteStorage.title')}
            </h2>
            <p className="small text-muted mb-2">{t('remoteStorage.intro')}</p>

            <fieldset className="mb-2">
                <legend className="small fw-semibold mb-1">{t('remoteStorage.provider')}</legend>
                {['webdav', 'folder'].map(p => (
                    <Form.Check key={p} type="radio" name={`${id}-provider`} id={`remote-provider-${p}`}
                        label={t(`remoteStorage.providers.${p}`)} checked={draft.provider === p}
                        onChange={() => { setDraft(d => ({ ...d, provider: p })); setResult(null); }} />
                ))}
            </fieldset>

            {webdav ? (
                <div className="ag-remote-storage-fields">
                    <Form.Group controlId="remote-preset">
                        <Form.Label className="small fw-semibold">{t('remoteStorage.preset')}</Form.Label>
                        <Form.Select size="sm" value={preset} onChange={usePreset}>
                            {WEBDAV_PRESETS.map(p => <option key={p.id} value={p.id}>{p.label || t('remoteStorage.customServer')}</option>)}
                        </Form.Select>
                    </Form.Group>
                    <Form.Group controlId="remote-url" className="ag-remote-storage-wide">
                        <Form.Label className="small fw-semibold">{t('remoteStorage.url')}</Form.Label>
                        <Form.Control size="sm" type="text" inputMode="url" spellCheck={false} required value={draft.url}
                            onChange={set('url')} aria-describedby={`${id}-url-hint`} />
                        <Form.Text id={`${id}-url-hint`}>{t('remoteStorage.urlHint')}</Form.Text>
                    </Form.Group>
                    <Form.Group controlId="remote-username">
                        <Form.Label className="small fw-semibold">{t('remoteStorage.username')}</Form.Label>
                        <Form.Control size="sm" type="text" autoComplete="off" spellCheck={false} required
                            value={draft.username} onChange={set('username')} />
                    </Form.Group>
                    <Form.Group controlId="remote-password">
                        <Form.Label className="small fw-semibold">{t('remoteStorage.password')}</Form.Label>
                        <Form.Control size="sm" type="password" autoComplete="new-password" value={draft.password}
                            onChange={set('password')} aria-describedby={`${id}-password-hint`}
                            placeholder={view?.hasPassword ? t('remoteStorage.passwordKept') : ''} />
                        <Form.Text id={`${id}-password-hint`}>{t('remoteStorage.passwordHint')}</Form.Text>
                    </Form.Group>
                </div>
            ) : (
                <div className="ag-remote-storage-fields">
                    {folders.length > 0 && (
                        <Form.Group controlId="remote-suggestion">
                            <Form.Label className="small fw-semibold">{t('remoteStorage.foundFolders')}</Form.Label>
                            <Form.Select size="sm" value={folders.some(f => f.path === draft.path) ? draft.path : ''}
                                onChange={e => { if (e.target.value) setDraft(d => ({ ...d, path: e.target.value })); setResult(null); }}>
                                <option value="">{t('remoteStorage.chooseFound')}</option>
                                {folders.map(f => <option key={f.path} value={f.path}>{`${f.label} — ${f.path}`}</option>)}
                            </Form.Select>
                        </Form.Group>
                    )}
                    <Form.Group controlId="remote-path" className="ag-remote-storage-wide">
                        <Form.Label className="small fw-semibold">{t('remoteStorage.path')}</Form.Label>
                        <div className="d-flex gap-2">
                            <Form.Control size="sm" type="text" spellCheck={false} required value={draft.path}
                                onChange={set('path')} aria-describedby={`${id}-path-hint`} />
                            {canChoose && (
                                <Button size="sm" variant="outline-secondary" className="text-nowrap" onClick={choose}>
                                    <FolderOpen size={14} className="me-1" aria-hidden="true" />{t('remoteStorage.browse')}
                                </Button>
                            )}
                        </div>
                        <Form.Text id={`${id}-path-hint`}>{t('remoteStorage.pathHint')}</Form.Text>
                    </Form.Group>
                </div>
            )}

            <div className="ag-remote-storage-fields mt-2">
                <Form.Group controlId="remote-folder">
                    <Form.Label className="small fw-semibold">{t('remoteStorage.folder')}</Form.Label>
                    <Form.Control size="sm" type="text" spellCheck={false} value={draft.folder} onChange={set('folder')}
                        aria-describedby={`${id}-folder-hint`} />
                    <Form.Text id={`${id}-folder-hint`}>{t('remoteStorage.folderHint', { folder: draft.folder || '…' })}</Form.Text>
                </Form.Group>
                <div>
                    <Form.Check type="checkbox" id="remote-copy-backups" label={t('remoteStorage.copyBackups')}
                        checked={draft.copyBackups} onChange={set('copyBackups')} />
                    <Form.Check type="checkbox" id="remote-copy-documents" label={t('remoteStorage.copyDocuments')}
                        checked={draft.copyDocuments} onChange={set('copyDocuments')} />
                </div>
            </div>

            {insecure && <Alert variant="warning" className="small py-2 mt-2 mb-0" role="status">{t('remoteStorage.insecure')}</Alert>}
            {webdav && draft.pinnedFingerprint && !certificate && (
                <p className="small text-muted mt-2 mb-0 d-flex align-items-start gap-1">
                    <ShieldCheck size={14} className="flex-shrink-0 mt-1" aria-hidden="true" />
                    <span>{t('remoteStorage.pinned')} <code className="ag-fingerprint">{draft.pinnedFingerprint}</code></span>
                </p>
            )}

            {result && (
                <Alert variant={result.error ? 'warning' : 'success'} className="small py-2 mt-2 mb-0" role="status"
                    data-testid="remote-storage-result">
                    {result.error ? t(`remoteStorage.errors.${result.error}`) : t('remoteStorage.testOk')}
                    {result.suggestedUrl && result.suggestedUrl !== draft.url && (
                        <div className="mt-1">
                            {t('remoteStorage.nextcloudFound')}{' '}
                            <Button size="sm" variant="link" className="p-0 align-baseline"
                                onClick={() => { setDraft(d => ({ ...d, url: result.suggestedUrl })); setResult(null); }}>
                                {t('remoteStorage.useAddress', { url: result.suggestedUrl })}
                            </Button>
                        </div>
                    )}
                    {certificate && (
                        <div className="mt-2">
                            <div>{t('remoteStorage.fingerprint')}</div>
                            <code className="ag-fingerprint d-block my-1">{result.tlsFingerprint}</code>
                            <Form.Check type="checkbox" id="remote-trust" label={t('remoteStorage.trust')}
                                checked={trust} onChange={e => setTrust(e.target.checked)} />
                        </div>
                    )}
                </Alert>
            )}

            <div className="d-flex flex-wrap gap-2 mt-3">
                <Button size="sm" variant="outline-primary" onClick={test} disabled={busy || !view}>
                    <PlugZap size={14} className="me-1" aria-hidden="true" />{t('remoteStorage.test')}
                </Button>
                <Button type="submit" size="sm" variant="primary" disabled={busy || !view}>
                    <Save size={14} className="me-1" aria-hidden="true" />{t('remoteStorage.save')}
                </Button>
                {view?.configured && view.enabled && (
                    <Button size="sm" variant="outline-secondary" onClick={pause} disabled={busy}>{t('remoteStorage.pause')}</Button>
                )}
                {view?.configured && (
                    <Button size="sm" variant="outline-danger" onClick={forget} disabled={busy}>{t('remoteStorage.forget')}</Button>
                )}
            </div>

            {view && <p className="small text-muted mb-0 mt-2" data-testid="remote-storage-status">{status()}</p>}
            {view?.enabled && view.lastError && (
                <Alert variant="warning" className="small py-2 mt-2 mb-0" role="status">
                    {t('remoteStorage.lastFailed', { date: when(view.lastErrorAt) })} {t(`remoteStorage.errors.${view.lastError}`)}
                </Alert>
            )}
            {message && <Alert variant={message.variant} className="small py-2 mt-2 mb-0" role={message.variant === 'danger' ? 'alert' : 'status'}>{message.text}</Alert>}
        </Form>
    );
}
