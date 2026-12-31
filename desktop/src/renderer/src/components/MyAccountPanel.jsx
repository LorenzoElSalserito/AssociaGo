import { useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { KeyRound, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { notify } from '../feedback';
import { ACCOUNT_PASSWORD_MIN } from '../access';
import { useUnsavedChanges } from '../utils/unsavedForms';

const EMPTY = { current: '', next: '', confirm: '' };

/** The signed-in person: their name, username and role, and the change of their own password. */
const MyAccountPanel = ({ user }) => {
    const { t } = useTranslation();
    const [form, setForm] = useState(EMPTY);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);
    useUnsavedChanges(form !== EMPTY);

    const submit = async (event) => {
        event.preventDefault();
        if (form.next.length < ACCOUNT_PASSWORD_MIN) { setError(t('auth.passwordMinLengthCount', { count: ACCOUNT_PASSWORD_MIN })); return; }
        if (form.next !== form.confirm) { setError(t('auth.passwordsDoNotMatch')); return; }
        setSaving(true);
        setError(null);
        try {
            await associago.changePassword(form.current, form.next);
            setForm(EMPTY);
            notify.success(t('profile.passwordChanged'));
        } catch (e) {
            setError(e.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="d-flex flex-column gap-4">
            <section aria-labelledby="my-account-title">
                <div className="d-flex align-items-start gap-2 mb-3">
                    <UserRound size={20} className="text-muted mt-1 flex-shrink-0" aria-hidden="true" />
                    <div>
                        <h2 className="h5 fw-bold mb-1" id="my-account-title">{t('profile.myAccount')}</h2>
                        <p className="text-muted small mb-0">{t('profile.intro')}</p>
                    </div>
                </div>
                <dl className="ag-account-facts mb-0">
                    <div><dt>{t('auth.fullName')}</dt><dd>{user?.displayName || '—'}</dd></div>
                    <div><dt>{t('auth.username')}</dt><dd><code>{user?.username || '—'}</code></dd></div>
                    <div><dt>{t('accounts.col.role')}</dt><dd>{user?.role ? t(`role.${user.role}`) : '—'}
                        {user?.role && <span className="d-block small text-muted">{t(`roleHelp.${user.role}`)}</span>}</dd></div>
                </dl>
            </section>

            <section aria-labelledby="my-password-title">
                <div className="d-flex align-items-start gap-2 mb-3">
                    <KeyRound size={20} className="text-muted mt-1 flex-shrink-0" aria-hidden="true" />
                    <div>
                        <h2 className="h6 fw-bold mb-1" id="my-password-title">{t('profile.changePassword')}</h2>
                        <p className="text-muted small mb-0">{t('profile.changePasswordIntro')}</p>
                    </div>
                </div>
                <Form onSubmit={submit} noValidate className="ag-account-form">
                    {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
                    <Form.Group className="mb-3" controlId="my-password-current">
                        <Form.Label className="small fw-semibold">{t('profile.currentPassword')}</Form.Label>
                        <Form.Control type="password" autoComplete="current-password" required value={form.current}
                            onChange={e => setForm({ ...form, current: e.target.value })} />
                    </Form.Group>
                    <Form.Group className="mb-3" controlId="my-password-new">
                        <Form.Label className="small fw-semibold">{t('auth.newPassword')}</Form.Label>
                        <Form.Control type="password" autoComplete="new-password" required minLength={ACCOUNT_PASSWORD_MIN} value={form.next}
                            aria-describedby="my-password-hint" onChange={e => setForm({ ...form, next: e.target.value })} />
                        <Form.Text id="my-password-hint">{t('auth.passwordMinLengthCount', { count: ACCOUNT_PASSWORD_MIN })}</Form.Text>
                    </Form.Group>
                    <Form.Group className="mb-3" controlId="my-password-confirm">
                        <Form.Label className="small fw-semibold">{t('auth.confirmNewPassword')}</Form.Label>
                        <Form.Control type="password" autoComplete="new-password" required value={form.confirm}
                            onChange={e => setForm({ ...form, confirm: e.target.value })} />
                    </Form.Group>
                    <Button type="submit" disabled={saving || !form.current || !form.next}>{t('profile.changePassword')}</Button>
                </Form>
            </section>
            <style>{`
                .ag-account-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: var(--ag-space-3, .75rem); }
                .ag-account-facts > div { border: 1px solid var(--bs-border-color); border-radius: var(--ag-radius-md); padding: .6rem .8rem; }
                .ag-account-facts dt { font-size: var(--ag-font-size-xs); font-weight: 600; color: var(--bs-secondary-color); margin-bottom: .15rem; }
                .ag-account-facts dd { margin: 0; }
                .ag-account-form { max-width: 26rem; }
            `}</style>
        </div>
    );
};

export default MyAccountPanel;
