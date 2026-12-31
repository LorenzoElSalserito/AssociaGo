import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Form, Modal, Spinner } from 'react-bootstrap';
import Table from './common/Table';
import { KeyRound, Pencil, UserPlus, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { confirmAction, notify } from '../feedback';
import StatusChip from './StatusChip';
import { ACCOUNT_PASSWORD_MIN, ROLES, USERNAME_PATTERN, normalizeUsername } from '../access';
import FormModal from './FormModal';

const EMPTY = { username: '', displayName: '', role: 'READ_ONLY', password: '', active: true };

/**
 * Named accounts of the association (administrators only): who signs in, with which role.
 * New accounts and reset passwords are provisional: the person chooses their own at the next sign-in.
 */
const UsersPanel = ({ currentUser }) => {
    const { t, i18n } = useTranslation();
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    // { mode: 'create' | 'edit' | 'password', account? }
    const [dialog, setDialog] = useState(null);
    const [form, setForm] = useState(EMPTY);
    const [formError, setFormError] = useState(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setAccounts(await associago.accounts.list() || []);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const open = (mode, account = null) => {
        setForm(account ? { ...EMPTY, username: account.username, displayName: account.displayName, role: account.role, active: account.active } : EMPTY);
        setFormError(null);
        setDialog({ mode, account });
    };
    const close = () => { if (!saving) setDialog(null); };
    const isMe = (account) => account.id === currentUser?.id;

    const submit = async (event) => {
        event.preventDefault();
        const { mode, account } = dialog;
        if (mode !== 'password') {
            if (!form.displayName.trim()) { setFormError(t('auth.nameRequired')); return; }
            if (mode === 'create' && !USERNAME_PATTERN.test(normalizeUsername(form.username))) { setFormError(t('auth.usernameFormat')); return; }
        }
        if (mode !== 'edit' && form.password.length < ACCOUNT_PASSWORD_MIN) {
            setFormError(t('auth.passwordMinLengthCount', { count: ACCOUNT_PASSWORD_MIN }));
            return;
        }
        setSaving(true);
        setFormError(null);
        try {
            if (mode === 'create') {
                await associago.accounts.create({ username: normalizeUsername(form.username), displayName: form.displayName.trim(), role: form.role, password: form.password });
                notify.success(t('accounts.created'));
            } else if (mode === 'edit') {
                await associago.accounts.update(account.id, isMe(account)
                    ? { displayName: form.displayName.trim() }
                    : { displayName: form.displayName.trim(), role: form.role });
                notify.success(t('accounts.saved'));
            } else {
                await associago.accounts.resetPassword(account.id, form.password);
                notify.success(t('accounts.passwordReset'));
            }
            setDialog(null);
            await load();
        } catch (e) {
            setFormError(e.message);
        } finally {
            setSaving(false);
        }
    };

    const toggleActive = async (account) => {
        if (account.active && !await confirmAction({
            title: t('accounts.deactivateTitle', { name: account.displayName }),
            message: t('accounts.deactivateConsequence'),
            confirmLabel: t('accounts.deactivate'),
            danger: true,
        })) return;
        try {
            await associago.accounts.update(account.id, { active: !account.active });
            notify.success(t(account.active ? 'accounts.deactivated' : 'accounts.activated'));
            await load();
        } catch (e) {
            notify.error(e);
        }
    };

    const formatDate = (value) => {
        if (!value) return t('accounts.never');
        // The backend stores UTC without an offset.
        const date = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);
        return Number.isNaN(date.getTime()) ? value : date.toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'short' });
    };

    const title = dialog && t(dialog.mode === 'create' ? 'accounts.add' : dialog.mode === 'edit' ? 'accounts.editTitle' : 'accounts.resetTitle',
        { name: dialog.account?.displayName });

    return (
        <div>
            <div className="d-flex align-items-start justify-content-between gap-3 mb-3 flex-wrap">
                <div className="d-flex align-items-start gap-2">
                    <Users size={20} className="text-muted mt-1 flex-shrink-0" aria-hidden="true" />
                    <div>
                        <h2 className="h5 fw-bold mb-1">{t('accounts.title')}</h2>
                        <p className="text-muted small mb-0">{t('accounts.intro')}</p>
                    </div>
                </div>
                <Button onClick={() => open('create')}><UserPlus size={16} className="me-1" aria-hidden="true" />{t('accounts.add')}</Button>
            </div>

            {error && <Alert variant="danger" className="small d-flex align-items-center justify-content-between gap-2">
                <span>{error}</span><Button size="sm" variant="outline-danger" onClick={load}>{t('common.retry')}</Button>
            </Alert>}

            <div aria-live="polite" aria-busy={loading}>
                {loading ? (
                    <div className="text-center p-4"><Spinner animation="border" variant="primary" role="status"><span className="visually-hidden">{t('common.loading')}</span></Spinner></div>
                ) : !error && (
                    <div className="ag-data-table-frame"><Table responsive hover size="sm" className="align-middle mb-3 ag-data-table ag-data-table--wide">
                        <caption className="visually-hidden">{t('accounts.title')}</caption>
                        <thead>
                            <tr>
                                <th scope="col">{t('auth.fullName')}</th>
                                <th scope="col">{t('auth.username')}</th>
                                <th scope="col">{t('accounts.col.role')}</th>
                                <th scope="col">{t('accounts.col.status')}</th>
                                <th scope="col">{t('accounts.col.lastLogin')}</th>
                                <th scope="col"><span className="visually-hidden">{t('accounts.col.actions')}</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {accounts.map(account => (
                                <tr key={account.id} className={account.active ? undefined : 'text-muted'}>
                                    <td data-label={t('auth.fullName')}>{account.displayName}{isMe(account) && <span className="text-muted small"> {t('accounts.you')}</span>}</td>
                                    <td data-label={t('auth.username')}><code>{account.username}</code></td>
                                    <td data-label={t('accounts.col.role')}>{t(`role.${account.role}`)}</td>
                                    <td data-label={t('accounts.col.status')}>
                                        <StatusChip domain="active" value={account.active} className="me-1">{t(account.active ? 'accounts.active' : 'accounts.inactive')}</StatusChip>
                                        {account.active && account.mustChangePassword && <StatusChip domain="account" value="MUST_CHANGE">{t('accounts.mustChange')}</StatusChip>}
                                    </td>
                                    <td data-label={t('accounts.col.lastLogin')} className="small text-nowrap">{formatDate(account.lastLoginAt)}</td>
                                    <td className="text-end text-nowrap">
                                        <Button size="sm" variant="outline-secondary" className="me-1" onClick={() => open('edit', account)}
                                            aria-label={t('accounts.editTitle', { name: account.displayName })}><Pencil size={14} aria-hidden="true" /></Button>
                                        <Button size="sm" variant="outline-secondary" className="me-1" onClick={() => open('password', account)} disabled={isMe(account)}
                                            aria-label={t('accounts.resetTitle', { name: account.displayName })}><KeyRound size={14} aria-hidden="true" /></Button>
                                        <Button size="sm" variant={account.active ? 'outline-danger' : 'outline-success'} onClick={() => toggleActive(account)} disabled={isMe(account)}>
                                            {t(account.active ? 'accounts.deactivate' : 'accounts.activate')}
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table></div>
                )}
            </div>

            <details className="small">
                <summary className="fw-semibold">{t('accounts.rolesSummary')}</summary>
                <dl className="mt-2 mb-0 ag-role-list">
                    {ROLES.map(role => <div key={role}><dt>{t(`role.${role}`)}</dt><dd>{t(`roleHelp.${role}`)}</dd></div>)}
                </dl>
            </details>

            <FormModal show={Boolean(dialog)} onHide={close} centered aria-labelledby="user-form-title">
                <Form onSubmit={submit} noValidate>
                    <Modal.Header closeButton closeLabel={t('common.close')}>
                        <Modal.Title id="user-form-title" as="h2" className="h5">{title}</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {formError && <div className="alert alert-danger py-2 small" role="alert">{formError}</div>}
                        {dialog?.mode !== 'password' && <>
                            <Form.Group className="mb-3" controlId="account-name">
                                <Form.Label className="small fw-semibold ag-required">{t('auth.fullName')}</Form.Label>
                                <Form.Control autoFocus required maxLength={200} value={form.displayName} onChange={e => setForm({ ...form, displayName: e.target.value })} />
                            </Form.Group>
                            <Form.Group className="mb-3" controlId="account-username">
                                <Form.Label className="small fw-semibold ag-required">{t('auth.username')}</Form.Label>
                                <Form.Control required maxLength={64} autoCapitalize="none" spellCheck={false} disabled={dialog?.mode === 'edit'}
                                    aria-describedby="account-username-hint" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
                                <Form.Text id="account-username-hint">{t(dialog?.mode === 'edit' ? 'accounts.usernameFixed' : 'auth.usernameHint')}</Form.Text>
                            </Form.Group>
                            <Form.Group className="mb-3" controlId="account-role">
                                <Form.Label className="small fw-semibold">{t('accounts.col.role')}</Form.Label>
                                <Form.Select value={form.role} disabled={dialog?.mode === 'edit' && isMe(dialog.account)} aria-describedby="account-role-hint"
                                    onChange={e => setForm({ ...form, role: e.target.value })}>
                                    {ROLES.map(role => <option key={role} value={role}>{t(`role.${role}`)}</option>)}
                                </Form.Select>
                                <Form.Text id="account-role-hint">{dialog?.mode === 'edit' && isMe(dialog.account) ? t('accounts.notOnYourself') : t(`roleHelp.${form.role}`)}</Form.Text>
                            </Form.Group>
                        </>}
                        {dialog?.mode !== 'edit' && (
                            <Form.Group className="mb-1" controlId="account-password">
                                <Form.Label className="small fw-semibold ag-required">{t('accounts.provisionalPassword')}</Form.Label>
                                <Form.Control type="password" autoComplete="new-password" required minLength={ACCOUNT_PASSWORD_MIN} autoFocus={dialog?.mode === 'password'}
                                    aria-describedby="account-password-hint" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
                                <Form.Text id="account-password-hint">{t('accounts.provisionalPasswordHint', { count: ACCOUNT_PASSWORD_MIN })}</Form.Text>
                            </Form.Group>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="light" onClick={close} disabled={saving}>{t('common.cancel')}</Button>
                        <Button type="submit" disabled={saving}>{saving ? <Spinner size="sm" animation="border" /> : t('common.save')}</Button>
                    </Modal.Footer>
                </Form>
            </FormModal>
            <style>{`
                .ag-role-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: var(--ag-space-2) var(--ag-space-4); }
                .ag-role-list dt { font-weight: 600; }
                .ag-role-list dd { margin: 0; color: var(--bs-secondary-color); }
            `}</style>
        </div>
    );
};

export default UsersPanel;
